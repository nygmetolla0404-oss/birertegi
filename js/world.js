// Ертегі әлемі: рендерер, аспан, жер бедері, жол, өзен, табиғат, камера, таңдау (picking).
(function () {
  const T = THREE, PI = Math.PI, W = (BQ.W = {});
  const canvas = document.getElementById('gl');
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: BQ.TEST });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, 0.1, 1400);
  W.R = R; W.scene = scene; W.cam = cam;
  const HORIZON = new T.Color('#d7eefb');
  scene.fog = new T.Fog(HORIZON, 120, 420);

  // ---------- жарық ----------
  const hemi = new T.HemisphereLight(0xd6ecff, 0x6a8a3a, 0.55); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d2, 1.75); sun.position.set(-40, 70, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 220 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  W.sun = sun;
  // орта картасы (жылтыр беттер үшін)
  (function () {
    const pm = new T.PMREMGenerator(R), es = new T.Scene();
    const g = new T.SphereGeometry(50, 32, 16), cols = [];
    const top = new T.Color('#8fc8f0'), hz = new T.Color('#fff6e0'), gr = new T.Color('#6f9a45');
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 50; const c = y > 0 ? hz.clone().lerp(top, Math.pow(y, 0.6)) : hz.clone().lerp(gr, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const s = new T.Mesh(new T.SphereGeometry(6, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.0, 1.7) })); s.position.set(-20, 30, 15); es.add(s);
    scene.environment = pm.fromScene(es, 0.03).texture;
  })();

  // ---------- аспан ----------
  const sky = new T.Mesh(new T.SphereGeometry(900, 48, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: new T.Vector3(-0.45, 0.55, 0.3).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 sunDir;
      void main(){ float h = clamp(vP.y,0.0,1.0);
        vec3 zen = vec3(0.27,0.6,0.92), hor = vec3(0.86,0.94,0.99);
        vec3 c = mix(hor, zen, pow(h,0.55));
        float s = max(dot(vP, sunDir),0.0);
        c += vec3(1.0,0.9,0.65)*pow(s,180.0)*1.6 + vec3(1.0,0.85,0.6)*pow(s,8.0)*0.22;
        if (vP.y<0.0) c = hor;
        gl_FragColor = vec4(c,1.0); }`,
  }));
  scene.add(sky);

  // ---------- жол мен өзеннің қисықтары ----------
  const V2 = (x, z) => new T.Vector3(x, 0, z);
  const ROAD = [[-84, 70], [-70, 58], [-58, 44], [-44, 30], [-30, 26], [-18, 35], [-8, 40], [2, 33], [8, 20], [12, 10], [17, 1], [28, -5], [40, -8], [47, -18], [38, -30], [20, -38], [23, -50], [36, -58], [47, -63]];
  const road = new T.CatmullRomCurve3(ROAD.map((p) => V2(p[0], p[1])), false, 'centripetal');
  const rd = new T.Vector2(0.87, 0.48).normalize(), rn = new T.Vector2(-rd.y, rd.x);
  const RIV = []; for (let s = -150; s <= 150; s += 15) { const w = 7 * Math.sin(s / 24); RIV.push(V2(12 + rd.x * s + rn.x * w, 10 + rd.y * s + rn.y * w)); }
  const river = new T.CatmullRomCurve3(RIV);
  W.road = road; W.river = river;
  W.STOPS = [
    { n: 0, name: 'Бастау', p: [-70, 58] }, { n: 1, name: 'Дыбыстар қақпасы', p: [-44, 30] }, { n: 2, name: 'Күзгі бақ', p: [-8, 40] },
    { n: 3, name: 'Достық көпірі', p: [12, 10] }, { n: 4, name: 'Сергек қадам', p: [40, -8] }, { n: 5, name: 'Жылы сөз', p: [20, -38] }, { n: 6, name: 'Ата мен әженің үйі', p: [47, -63] },
  ];
  // жолдың ұзындық бойынша үлгілері
  const RS = road.getSpacedPoints(1400), RL = road.getLength();
  W.roadLen = RL;
  W.roadAt = (u) => road.getPointAt(BQ.clamp(u, 0, 1));
  W.roadTan = (u) => road.getTangentAt(BQ.clamp(u, 0, 1));
  W.STOPS.forEach((s) => { let best = 1e9, bu = 0; RS.forEach((p, i) => { const d = (p.x - s.p[0]) ** 2 + (p.z - s.p[1]) ** 2; if (d < best) { best = d; bu = i / (RS.length - 1); } }); s.u = bu; });

  // ---------- қашықтық торлары ----------
  const N = 321, OFF = 160; // 1 бірлік қадам, [-160,160]
  const dRoad = new Float32Array(N * N).fill(99), dRiv = new Float32Array(N * N).fill(99), H = new Float32Array(N * N);
  function stamp(arr, pts, rad) {
    pts.forEach((p) => {
      const cx = Math.round(p.x + OFF), cz = Math.round(p.z + OFF);
      for (let z = Math.max(0, cz - rad); z <= Math.min(N - 1, cz + rad); z++) for (let x = Math.max(0, cx - rad); x <= Math.min(N - 1, cx + rad); x++) {
        const d = Math.hypot(x - OFF - p.x, z - OFF - p.z), k = z * N + x; if (d < arr[k]) arr[k] = d;
      }
    });
  }
  stamp(dRoad, road.getSpacedPoints(900), 16);
  stamp(dRiv, river.getSpacedPoints(900), 16);
  const ss = (a, b, x) => { const t = BQ.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fbm = BQ.fbm;
  const low = (x, z) => (fbm(x * 0.012 + 5, 0, z * 0.012 + 9, 3) - 0.5) * 4.5;
  for (let zi = 0; zi < N; zi++) for (let xi = 0; xi < N; xi++) {
    const x = xi - OFF, z = zi - OFF, k = zi * N + xi;
    let h = low(x, z) + (fbm(x * 0.05, 1, z * 0.05, 3) - 0.5) * 2.2;
    const r = Math.hypot(x * 0.9, z);
    h += ss(95, 155, r) * 22 * (0.6 + fbm(x * 0.03, 3, z * 0.03, 3));
    const base = low(x, z);
    h = BQ.lerp(base, h, ss(3.5, 13, dRoad[k]));
    W.STOPS.forEach((s) => { const d = Math.hypot(x - s.p[0], z - s.p[1]); if (d < 22) h = BQ.lerp(low(s.p[0], s.p[1]), h, ss(11, 22, d)); });
    const dr = dRiv[k];
    if (dr < 14) { const bank = Math.max(h, 0.3); h = BQ.lerp(-1.8, BQ.lerp(bank, h, ss(8, 14, dr)), ss(2.6, 7.5, dr)); }
    H[k] = h;
  }
  const hAt = (W.h = (x, z) => {
    const fx = BQ.clamp(x + OFF, 0, N - 1.001), fz = BQ.clamp(z + OFF, 0, N - 1.001), xi = Math.floor(fx), zi = Math.floor(fz), tx = fx - xi, tz = fz - zi;
    const a = H[zi * N + xi], b = H[zi * N + xi + 1], c = H[(zi + 1) * N + xi], d = H[(zi + 1) * N + xi + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  });
  const gridAt = (arr, x, z) => arr[BQ.clamp(Math.round(z + OFF), 0, N - 1) * N + BQ.clamp(Math.round(x + OFF), 0, N - 1)];
  W.dRoad = (x, z) => gridAt(dRoad, x, z); W.dRiv = (x, z) => gridAt(dRiv, x, z);
  W.WATER = -0.5;

  // ---------- жер бедері ----------
  (function () {
    const g = new T.PlaneGeometry(320, 320, 256, 256); g.rotateX(-PI / 2);
    const p = g.attributes.position, cols = [], c = new T.Color();
    const g1 = new T.Color('#6aae34'), g2 = new T.Color('#93c84a'), g3 = new T.Color('#4f8f2e'), sand = new T.Color('#d9c08a'), mud = new T.Color('#8f8a5a'), rock = new T.Color('#9aa07a');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = hAt(x, z); p.setY(i, y);
      const n = fbm(x * 0.04, 7, z * 0.04, 3), n2 = BQ.noise(x * 0.3, 2, z * 0.3);
      c.copy(g1).lerp(g2, BQ.clamp(n * 1.6 - 0.3, 0, 1)).lerp(g3, BQ.clamp((0.45 - n) * 2, 0, 0.7));
      c.offsetHSL(0, 0, (n2 - 0.5) * 0.05);
      const dr = W.dRiv(x, z); if (dr < 8) c.lerp(dr < 4.5 ? mud : sand, ss(8, 4, dr) * 0.85);
      const dd = W.dRoad(x, z); if (dd < 4.2) c.lerp(sand, ss(4.2, 2.6, dd) * 0.6);
      if (y > 9) c.lerp(rock, ss(9, 22, y) * 0.5);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    m.receiveShadow = true; scene.add(m); W.terrain = m;
  })();

  // ---------- жол (лента) ----------
  function ribbon(curve, n, half, yOff, mat, skip) {
    const pts = curve.getSpacedPoints(n), pos = [], uv = [], idx = [];
    let len = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], t = curve.getTangentAt(i / (pts.length - 1)), nx = -t.z, nz = t.x;
      if (i) len += p.distanceTo(pts[i - 1]);
      [-1, 1].forEach((s) => { const x = p.x + nx * half * s, z = p.z + nz * half * s; pos.push(x, (yOff === null ? W.WATER : Math.max(hAt(x, z), hAt(p.x, p.z) - 0.2) + yOff), z); uv.push((s + 1) / 2, len / (half * 2)); });
      if (i && !(skip && skip(p))) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); scene.add(m); return m;
  }
  const roadTex = BQ.tex(BQ.canvas(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(201,170,112,0)'); gr.addColorStop(0.12, 'rgba(201,170,112,1)'); gr.addColorStop(0.5, '#e3c994'); gr.addColorStop(0.88, 'rgba(201,170,112,1)'); gr.addColorStop(1, 'rgba(201,170,112,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = 30 + Math.random() * 196, y = Math.random() * h, r = Math.random() * 3 + 0.6; { const v = Math.random(); g.fillStyle = `rgba(${130 + v * 70 | 0},${105 + v * 60 | 0},${75 + v * 45 | 0},${0.35 + Math.random() * 0.4})`; } g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(150,120,70,.25)'; g.lineWidth = 6; [90, 166].forEach((x) => { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.05) * 4, y); g.stroke(); });
  }));
  roadTex.wrapT = T.RepeatWrapping;
  ribbon(road, 900, 2.7, 0.07, new T.MeshStandardMaterial({ map: roadTex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), (p) => W.dRiv(p.x, p.z) < 5.2).receiveShadow = true;

  // ---------- су ----------
  const waterMat = new T.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { time: { value: 0 } }]),
    vertexShader: `varying vec2 vUv; varying vec3 vW; #include <fog_pars_vertex>
      void main(){ vUv=uv; vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position=projectionMatrix*mvPosition; #include <fog_vertex> }`.replace(/#include <(\w+)>/g, '\n#include <$1>\n'),
    fragmentShader: `uniform float time; varying vec2 vUv; varying vec3 vW; #include <fog_pars_fragment>
      float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      void main(){ float e = abs(vUv.x-0.5)*2.0;
        vec3 deep=vec3(0.13,0.52,0.72), sh=vec3(0.45,0.82,0.86);
        vec3 c = mix(deep, sh, smoothstep(0.35,1.0,e));
        float r = sin(vUv.y*3.0 - time*2.2 + sin(vUv.x*12.0)*0.8)*sin(vUv.y*1.3+time*1.1+vUv.x*5.0);
        c += vec3(0.9,0.97,1.0)*smoothstep(0.82,0.99,r)*0.35;
        float sp = hsh(floor(vW.xz*3.0)+floor(time*3.0)); c += step(0.995,sp)*0.6;
        gl_FragColor = vec4(c, mix(0.88,0.0,smoothstep(0.86,1.0,e)));
        #include <fog_fragment> }`.replace(/#include <(\w+)>/g, '\n#include <$1>\n'),
  });
  W.water = ribbon(river, 700, 7.2, null, waterMat);

  // ---------- таулар ----------
  (function () {
    const geo = new T.ConeGeometry(1, 1, 40, 12), cols = [];
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i);
      const n = BQ.fbm(x * 3 + 1, y * 3, z * 3, 4);
      const k = 1 + (n - 0.5) * 0.5 * (1 - y);
      p.setXYZ(i, x * k, y - 0.5 + (n - 0.5) * 0.08, z * k);
    }
    geo.computeVertexNormals();
    const pos = geo.attributes.position, snow = new T.Color('#f6fbff'), rk = new T.Color('#7b8fa6'), gr = new T.Color('#6f9b56');
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + 0.5, n = BQ.noise(pos.getX(i) * 8, y * 8, pos.getZ(i) * 8); const c = y > 0.62 + n * 0.12 ? snow : y < 0.18 + n * 0.1 ? gr : rk.clone().lerp(new T.Color('#9fb0c2'), n); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: false });
    const n = 34, im = new T.InstancedMesh(geo, mat, n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < n; i++) {
      const a = -PI * 0.95 + (i / (n - 1)) * PI * 1.25 + BQ.rnd(-0.04, 0.04), r = BQ.rnd(210, 300);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9 - 40, s = BQ.rnd(55, 95), hgt = s * BQ.rnd(0.85, 1.3);
      e.set(0, BQ.rnd(0, PI), 0); q.setFromEuler(e); m4.compose(new T.Vector3(x, hgt / 2 - 6, z), q, new T.Vector3(s, hgt, s * BQ.rnd(0.8, 1.1))); im.setMatrixAt(i, m4);
    }
    scene.add(im);
  })();

  // ---------- инстанс көмекшісі ----------
  function inst(geo, mat, list, shadow = true) {
    const im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
    list.forEach((o, i) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e); m4.compose(new T.Vector3(o.x, o.y, o.z), q, new T.Vector3(o.sx || o.s, o.sy || o.s, o.sz || o.s)); im.setMatrixAt(i, m4); if (o.c) im.setColorAt(i, c.set(o.c)); });
    im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
  }
  W.inst = inst;
  function blobGeo(seed, detail = 3) {
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position;
    const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (BQ.noise(x * 2.3 + seed, y * 2.3, z * 2.3) - 0.5) * 0.35; p.setXYZ(i, x * k, y * k, z * k); nr.setXYZ(i, x, y, z); }
    return g;
  }
  W.blobGeo = blobGeo;

  // ---------- ағаштар ----------
  const free = (x, z, rr = 5, rv = 7, rs = 16) => W.dRoad(x, z) > rr && W.dRiv(x, z) > rv && W.STOPS.every((s) => Math.hypot(x - s.p[0], z - s.p[1]) > rs);
  W.free = free;
  const trunks = [], crownsG = [], crownsP = [], apples = [], pines = [], birchT = [];
  function tree(kind, x, z, s = 1) {
    const y = hAt(x, z);
    if (kind === 'pine') { for (let k = 0; k < 3; k++) pines.push({ x, y: y + s * (1.6 + k * 1.3), z, s: s * (2.2 - k * 0.55), sy: s * 2.2, ry: Math.random() * PI, c: new T.Color('#2f6b3a').offsetHSL(BQ.rnd(-0.02, 0.02), 0, BQ.rnd(-0.04, 0.04)).getHex() }); trunks.push({ x, y: y + s * 0.8, z, s: s * 0.35, sy: s * 1.6, c: 0x6b4a2e }); return; }
    if (kind === 'birch') { birchT.push({ x, y: y + s * 2.6, z, s: s * 0.22, sy: s * 5.2, rz: BQ.rnd(-0.05, 0.05) }); for (let k = 0; k < 4; k++) crownsG.push({ x: x + BQ.rnd(-1, 1) * s, y: y + s * BQ.rnd(4.6, 6.4), z: z + BQ.rnd(-1, 1) * s, s: s * BQ.rnd(1.1, 1.6), c: new T.Color('#8fcf55').offsetHSL(BQ.rnd(-0.03, 0.03), 0, BQ.rnd(-0.05, 0.05)).getHex() }); return; }
    trunks.push({ x, y: y + s * 1.4, z, s: s * 0.42, sy: s * 2.8, rz: BQ.rnd(-0.08, 0.08), c: 0x7a5233 });
    const n = kind === 'round' ? 5 : 6;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * PI * 2 + BQ.rnd(-0.3, 0.3), r = k === 0 ? 0 : s * BQ.rnd(0.9, 1.5);
      const o = { x: x + Math.cos(a) * r, y: y + s * (k === 0 ? 4.4 : BQ.rnd(3.2, 4.2)), z: z + Math.sin(a) * r, s: s * BQ.rnd(1.3, 1.9), ry: Math.random() * PI };
      if (kind === 'blossom') { o.c = new T.Color(['#f7b9cc', '#fbd3df', '#f49ab5', '#ffe6ee'][k % 4]).getHex(); crownsP.push(o); }
      else { o.c = new T.Color(kind === 'apple' ? '#5aa335' : '#5fae3e').offsetHSL(BQ.rnd(-0.03, 0.03), 0, BQ.rnd(-0.06, 0.05)).getHex(); crownsG.push(o); }
      if (kind === 'apple') for (let j = 0; j < 4; j++) { const v = new T.Vector3().randomDirection().multiplyScalar(o.s * 0.98); if (v.y > -0.6) apples.push({ x: o.x + v.x, y: o.y + v.y, z: o.z + v.z, s: 0.24 }); }
    }
  }
  W.tree = tree;
  // ағаш орналастыру
  let placed = 0;
  for (let i = 0; i < 2400 && placed < 210; i++) {
    const a = Math.random() * PI * 2, r = Math.sqrt(Math.random()) * 140, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, 7, 9, 17)) continue;
    const rr = Math.hypot(x, z), n = BQ.noise(x * 0.04, 5, z * 0.04);
    const kind = rr > 105 ? 'pine' : n > 0.62 ? 'birch' : n < 0.3 ? 'blossom' : Math.random() < 0.25 ? 'apple' : 'round';
    tree(kind, x, z, BQ.rnd(0.8, 1.25)); placed++;
  }
  // жол бойындағы гүлді ағаштар
  for (let u = 0.02; u < 0.98; u += 0.045) { const p = W.roadAt(u), t = W.roadTan(u), s = Math.random() < 0.5 ? 1 : -1, d = BQ.rnd(7, 10); const x = p.x - t.z * d * s, z = p.z + t.x * d * s; if (free(x, z, 6, 8, 13)) tree(Math.random() < 0.6 ? 'blossom' : 'round', x, z, BQ.rnd(0.85, 1.1)); }
  W.finishTrees = function () {
    inst(new T.CylinderGeometry(0.5, 0.7, 1, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), trunks);
    const birchTex = BQ.tex(BQ.canvas(64, 256, (g) => { g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#2b2b2b'; for (let i = 0; i < 26; i++) g.fillRect(Math.random() * 64, Math.random() * 256, BQ.rnd(6, 22), BQ.rnd(2, 5)); }));
    inst(new T.CylinderGeometry(0.5, 0.6, 1, 10), new T.MeshStandardMaterial({ map: birchTex, roughness: 0.8 }), birchT);
    const bg = blobGeo(1.7);
    inst(bg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), crownsG);
    inst(bg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, emissive: 0x3a1020, emissiveIntensity: 0.15 }), crownsP);
    inst(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: 0xd8262a, roughness: 0.35 }), apples, false);
    inst(new T.ConeGeometry(1, 1, 9), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), pines);
  };

  // ---------- шөп, гүлдер, тастар ----------
  (function () {
    const tufts = [], tul = [], dai = [], rocks = [];
    for (let i = 0; i < 26000 && (tufts.length < 5200 || tul.length < 900); i++) {
      const a = Math.random() * PI * 2, r = Math.sqrt(Math.random()) * 125, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (W.dRoad(x, z) < 3.4 || W.dRiv(x, z) < 6) continue;
      const y = hAt(x, z), n = BQ.noise(x * 0.08, 9, z * 0.08);
      if (tufts.length < 5200) tufts.push({ x, y, z, s: BQ.rnd(0.35, 0.7), ry: Math.random() * PI, c: new T.Color('#6fb23a').offsetHSL(BQ.rnd(-0.03, 0.04), 0, BQ.rnd(-0.08, 0.06)).getHex() });
      if (n > 0.56 && tul.length < 900 && Math.random() < 0.5) tul.push({ x, y, z, s: BQ.rnd(0.8, 1.15), ry: Math.random() * PI, rz: BQ.rnd(-0.12, 0.12), c: ['#e3332d', '#ef4a3a', '#ffcc33', '#ff7aa8', '#e3332d', '#ff8a2a'][(Math.random() * 6) | 0] });
      if (n < 0.4 && dai.length < 1100 && Math.random() < 0.6) dai.push({ x, y: y + 0.32, z, s: BQ.rnd(0.8, 1.2), ry: Math.random() * PI, c: Math.random() < 0.8 ? '#ffffff' : '#c9b7ff' });
      if (Math.random() < 0.006 && rocks.length < 70) rocks.push({ x, y: y + 0.1, z, s: BQ.rnd(0.4, 1.3), sy: BQ.rnd(0.3, 0.8), ry: Math.random() * PI, c: new T.Color('#9b9a92').offsetHSL(0, 0, BQ.rnd(-0.08, 0.08)).getHex() });
    }
    // шөп шоғыры: 5 жапырақ
    const blade = new T.ConeGeometry(0.06, 1, 3); blade.translate(0, 0.5, 0);
    const parts = []; for (let k = 0; k < 5; k++) { const b = blade.clone(); b.rotateZ(BQ.rnd(-0.4, 0.4)); b.rotateY(k * 1.3); b.translate(Math.cos(k) * 0.12, 0, Math.sin(k) * 0.12); parts.push(b); }
    const tg = mergeGeos(parts);
    inst(tg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), tufts, false);
    // қызғалдақ: сабақ + тостаған
    const stem = new T.CylinderGeometry(0.025, 0.03, 0.8, 5); stem.translate(0, 0.4, 0);
    const cup = new T.LatheGeometry([new T.Vector2(0, 0), new T.Vector2(0.1, 0.03), new T.Vector2(0.14, 0.14), new T.Vector2(0.12, 0.28), new T.Vector2(0.07, 0.33)], 10); cup.translate(0, 0.78, 0);
    inst(stem, new T.MeshStandardMaterial({ color: 0x3f8f2f, roughness: 0.8 }), tul.map((o) => Object.assign({}, o, { c: null })), false);
    inst(cup, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, side: T.DoubleSide }), tul, false);
    // түймедақ
    const petals = []; for (let k = 0; k < 8; k++) { const pg = new T.SphereGeometry(0.06, 6, 4); pg.scale(1, 0.25, 2.2); pg.translate(0, 0, 0.13); pg.rotateY((k / 8) * PI * 2); petals.push(pg); }
    inst(mergeGeos(petals), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), dai, false);
    inst(new T.SphereGeometry(0.06, 8, 6), new T.MeshStandardMaterial({ color: 0xffc928, roughness: 0.5 }), dai.map((o) => Object.assign({}, o, { c: null, y: o.y + 0.02 })), false);
    inst(new T.DodecahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), rocks);
  })();
  function mergeGeos(list) {
    let pos = [], nor = [], idx = [], off = 0;
    list.forEach((g) => { g = g.index ? g : g; const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off); off += p.count; });
    const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
  }
  W.merge = mergeGeos;

  // ---------- бұлттар ----------
  const clouds = [];
  (function () {
    const bg = blobGeo(4, 3), mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdde8f5, emissiveIntensity: 0.35, fog: false });
    for (let i = 0; i < 16; i++) {
      const g = new T.Group(); const n = 5 + ((Math.random() * 4) | 0);
      for (let k = 0; k < n; k++) { const m = new T.Mesh(bg, mat); m.position.set((k - n / 2) * BQ.rnd(3, 4.5), BQ.rnd(-0.5, 1.5) + (k > 0 && k < n - 1 ? 1.5 : 0), BQ.rnd(-2, 2)); m.scale.setScalar(BQ.rnd(3, 5.2)); g.add(m); }
      g.position.set(BQ.rnd(-220, 220), BQ.rnd(48, 75), BQ.rnd(-230, 120)); g.scale.y = 0.7; scene.add(g); clouds.push(g);
    }
  })();

  // ---------- көбелектер мен құстар ----------
  const flyers = [];
  (function () {
    const wcol = ['#ffcf3a', '#ff7aa8', '#7ec8ff', '#ffffff', '#ff9d3a'];
    for (let i = 0; i < 18; i++) {
      const c = wcol[i % wcol.length];
      const tex = BQ.tex(BQ.canvas(64, 64, (g) => { g.fillStyle = c; g.beginPath(); g.ellipse(32, 24, 26, 20, 0.3, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(26, 50, 14, 11, -0.3, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(36, 22, 6, 0, PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.stroke(); }));
      const m = new T.MeshStandardMaterial({ map: tex, transparent: true, side: T.DoubleSide, alphaTest: 0.3, roughness: 0.6 });
      const b = new T.Group(); const wl = new T.Group(), wr = new T.Group();
      const pl = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), m); pl.position.x = -0.25; wl.add(pl);
      const pr = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), m); pr.position.x = 0.25; pr.scale.x = -1; wr.add(pr);
      b.add(wl, wr); b.rotation.x = -PI / 2.4;
      const s = W.STOPS[i % W.STOPS.length];
      b.userData = { wl, wr, cx: s.p[0] + BQ.rnd(-12, 12), cz: s.p[1] + BQ.rnd(-12, 12), ph: Math.random() * 10, r: BQ.rnd(2, 5) };
      scene.add(b); flyers.push(b);
    }
  })();
  const geese = new T.Group();
  (function () {
    const m = new T.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.8, side: T.DoubleSide });
    for (let i = 0; i < 9; i++) { const b = new T.Group(); const body = new T.Mesh(new T.SphereGeometry(0.4, 10, 8), m); body.scale.set(0.6, 0.6, 2); b.add(body); [-1, 1].forEach((s) => { const w = new T.Mesh(new T.PlaneGeometry(1.8, 0.6), m); w.position.x = s * 0.9; w.userData.s = s; b.add(w); }); const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1; b.position.set(side * row * 2.2, 0, row * 2.4); geese.add(b); }
    geese.position.set(-200, 55, -60); scene.add(geese);
  })();

  // =============================================================
  //                         КАМЕРА
  // =============================================================
  const C = (W.camCtl = { target: new T.Vector3(-70, 1, 58), theta: 0.6, phi: 1.12, dist: 16, follow: null, user: true, auto: 0 });
  let goal = null;
  W.flyTo = (o, dur = 1.6) => {
    const from = { tx: C.target.x, ty: C.target.y, tz: C.target.z, theta: C.theta, phi: C.phi, dist: C.dist };
    let th = o.theta === undefined ? C.theta : o.theta; while (th - from.theta > PI) th -= PI * 2; while (th - from.theta < -PI) th += PI * 2;
    const to = { tx: o.target.x, ty: o.target.y, tz: o.target.z, theta: th, phi: o.phi === undefined ? C.phi : o.phi, dist: o.dist === undefined ? C.dist : o.dist };
    const my = (goal = {});
    return BQ.anim(dur, (k) => { if (goal !== my) return; C.target.set(BQ.lerp(from.tx, to.tx, k), BQ.lerp(from.ty, to.ty, k), BQ.lerp(from.tz, to.tz, k)); C.theta = BQ.lerp(from.theta, to.theta, k); C.phi = BQ.lerp(from.phi, to.phi, k); C.dist = BQ.lerp(from.dist, to.dist, k); });
  };
  W.stopFly = () => (goal = null);
  function camUpdate() {
    if (C.auto) C.theta += C.auto;
    const sp = Math.sin(C.phi);
    cam.position.set(C.target.x + C.dist * sp * Math.sin(C.theta), C.target.y + C.dist * Math.cos(C.phi), C.target.z + C.dist * sp * Math.cos(C.theta));
    const gy = (W.alt ? W.alt.ground(cam.position.x, cam.position.z) : hAt(cam.position.x, cam.position.z)) + 1.2; if (cam.position.y < gy) cam.position.y = gy;
    cam.lookAt(C.target);
    if (!W.alt) { sun.position.set(C.target.x - 40, C.target.y + 70, C.target.z + 30); sun.target.position.copy(C.target); }
  }
  // тінтуір / сенсор
  let drag = null, moved = 0; W.lastDrag = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && C.user) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { goal = null; W.lastDrag = performance.now(); C.theta -= dx * 0.005; C.phi = BQ.clamp(C.phi - dy * 0.004, 0.35, 1.42); } drag = { x: e.clientX, y: e.clientY }; }
    hover(e);
  });
  canvas.addEventListener('pointerup', (e) => { if (drag && moved < 8) click(e); drag = null; });
  canvas.addEventListener('wheel', (e) => { if (!C.user) return; goal = null; C.dist = BQ.clamp(C.dist * (e.deltaY > 0 ? 1.1 : 0.9), 4, W.alt ? 140 : 90); e.preventDefault(); }, { passive: false });

  // ---------- таңдау ----------
  const ray = new T.Raycaster(), mp = new T.Vector2(), picks = new Set();
  W.pick = (obj, fn, tip) => { obj.userData.pick = { fn, tip }; picks.add(obj); return obj; };
  W.unpick = (obj) => { picks.delete(obj); if (hov === obj) setHover(null); };
  let hov = null;
  function hit(e) {
    mp.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mp, cam);
    const sc = W.alt ? W.alt.scene : scene; const root = (o) => { while (o.parent) { if (!o.visible) return null; o = o.parent; } return o; };
    const arr = [...picks].filter((o) => o.visible && o.parent && root(o) === sc); if (!arr.length) return null;
    const h = ray.intersectObjects(arr, true)[0]; if (!h) return null;
    let o = h.object; while (o && !picks.has(o)) o = o.parent; return o;
  }
  function setHover(o) {
    if (hov === o) return;
    if (hov && hov.userData.hs) hov.scale.copy(hov.userData.hs);
    hov = o; canvas.style.cursor = o ? 'pointer' : '';
    const hint = document.getElementById('hint3d');
    if (o) { o.userData.hs = o.scale.clone(); o.scale.multiplyScalar(1.07); if (o.userData.pick.tip) { hint.innerHTML = BQ.icon('hand').replace('<svg', '<i data-i><svg').replace('</svg>', '</svg></i>') + o.userData.pick.tip; hint.classList.add('on'); } }
    else hint.classList.remove('on');
  }
  function hover(e) { if (drag && moved > 6) return; setHover(hit(e)); }
  function click(e) { const o = hit(e); if (o) { BQ.sfx('click'); o.userData.pick.fn(o, e); } }
  W.hitTest = hit;

  // =============================================================
  //                         ЦИКЛ
  // =============================================================
  W.chars = new Set();
  W.addChar = (c) => { W.chars.add(c); scene.add(c); return c; };
  const clock = new T.Clock(); let time = 0;
  let shift = 0;
  function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; if (shift && innerWidth > 900) cam.setViewOffset(innerWidth, innerHeight, -shift, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  W.setShift = (px) => { shift = px; resize(); };
  W.look = (cp, tg) => { const d = cp.clone().sub(tg), dist = d.length(); W.stopFly(); Object.assign(C, { theta: Math.atan2(d.x, d.z), phi: Math.acos(d.y / dist), dist }); C.target.copy(tg); };
  addEventListener('resize', resize); resize();
  W.paused = false;
  W.frame = function (dtOverride) {
    const dt = dtOverride !== undefined ? dtOverride : Math.min(0.05, clock.getDelta()); time += dt;
    const now = performance.now();
    BQ.tasks = BQ.tasks.filter((f) => !f(now));
    BQ.ticks.forEach((f) => f(dt, time));
    if (W.paused) return;
    if (W.alt) { W.alt.update(dt, time); camUpdate(); R.render(W.alt.scene, cam); return; }
    W.chars.forEach((c) => c.visible && c.userData.rig && c.userData.rig.update(dt));
    waterMat.uniforms.time.value = time;
    clouds.forEach((c, i) => { c.position.x += dt * (0.8 + (i % 3) * 0.3); if (c.position.x > 260) c.position.x = -260; });
    flyers.forEach((b) => { const u = b.userData, t = time * 0.7 + u.ph; b.position.set(u.cx + Math.cos(t) * u.r, hAt(u.cx, u.cz) + 1.6 + Math.sin(t * 2.3) * 0.5, u.cz + Math.sin(t * 1.3) * u.r); b.rotation.z = -t; const f = Math.sin(time * 18 + u.ph) * 0.9; u.wl.rotation.y = f; u.wr.rotation.y = -f; });
    geese.position.x += dt * 9; geese.children.forEach((b, i) => b.children.forEach((w) => w.userData.s && (w.rotation.z = Math.sin(time * 6 + i) * 0.5 * w.userData.s))); if (geese.position.x > 260) geese.position.x = -260;
    camUpdate();
    R.render(scene, cam);
  };
  function loop() { requestAnimationFrame(loop); W.frame(); }
  W.start = () => { if (BQ.TEST) { for (let i = 0; i < 3; i++) W.frame(0.016); } else loop(); };
})();
