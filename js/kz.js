// «Қазақстан әлемі»: 3D карта, қалалар мен ғажайып жерлер, табиғат құбылыстары, «Адал азамат».
(function () {
  const T = THREE, PI = Math.PI, W = BQ.W, P = BQ.P, V3 = T.Vector3, $ = BQ.$, add = BQ.add, std = BQ.std, G = BQ.G;
  const KZ = (BQ.kz = {}); const t0 = performance.now();
  const scene = new T.Scene();
  const TOP = 1.2; // карта бетінің биіктігі
  const K = 2.4, LON0 = 66.9, LAT0 = 48.0, CL = Math.cos((48.5 * PI) / 180);
  const px = (lon) => (lon - LON0) * K * CL, pz = (lat) => -(lat - LAT0) * K;
  const at = (lon, lat, y = TOP) => new V3(px(lon), y, pz(lat));

  // ---------- аспан, жарық ----------
  const SKY = { day: ['#5fb3f0', '#dff3ff'], rain: ['#7d8ea3', '#cfd8e2'], snow: ['#a9bfd6', '#eef4fa'], storm: ['#2e3a4f', '#6b7688'], sun: ['#3fa6f5', '#fff3cf'], wind: ['#79bde8', '#e7f4fb'], rainbow: ['#62b6ef', '#fff1d8'] };
  const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256;
  const skyTex = BQ.tex(skyCv);
  let skyCur = SKY.day.map((c) => new T.Color(c)), skyGoal = skyCur.map((c) => c.clone());
  function paintSky() { const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + skyCur[0].getHexString()); gr.addColorStop(1, '#' + skyCur[1].getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true; }
  paintSky(); scene.background = skyTex;
  const hemi = new T.HemisphereLight(0xe6f4ff, 0x8a7a50, 0.75); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d2, 1.7); sun.position.set(-30, 60, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 160 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  (function () { // орта картасы
    const pm = new T.PMREMGenerator(W.R), es = new T.Scene();
    const g = new T.SphereGeometry(50, 32, 16), cols = [], top = new T.Color('#8fc8f0'), hz = new T.Color('#fff6e0'), gr = new T.Color('#c8b78a');
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 50; const c = y > 0 ? hz.clone().lerp(top, Math.pow(y, 0.6)) : hz.clone().lerp(gr, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const s = new T.Mesh(new T.SphereGeometry(6, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.0, 1.7) })); s.position.set(-20, 30, 15); es.add(s);
    scene.environment = pm.fromScene(es, 0.03).texture;
  })();

  // ---------- тұғыр (ою-өрнекті дөңгелек үстел) ----------
  (function () {
    const ring = BQ.tex(BQ.ornBand(2048, 96, '#0d7a78', '#f6d77c'), [6, 1]);
    const base = new T.Mesh(new T.CylinderGeometry(50, 51.5, 2.4, 96, 1, true), std(0xffffff, { map: ring, roughness: 0.6 })); base.position.y = -1.2; base.receiveShadow = true; scene.add(base);
    const topTex = BQ.tex(BQ.canvas(1024, 1024, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff8e8'); gr.addColorStop(0.85, '#f6e7c6'); gr.addColorStop(1, '#e8cf9a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(214,164,58,.55)'; g.lineWidth = 6; for (let r = 470; r > 440; r -= 14) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, PI * 2); g.stroke(); }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; BQ.ornament(g, w / 2 + Math.cos(a) * 455, h / 2 + Math.sin(a) * 455, 0.9, 'rgba(13,122,120,.6)', 4); }
    }));
    const top = new T.Mesh(new T.CircleGeometry(50, 96), std(0xffffff, { map: topTex, roughness: 0.9 })); top.rotation.x = -PI / 2; top.receiveShadow = true; scene.add(top);
  })();

  // ---------- Каспий ----------
  const CASP = [[46.8, 44.6], [47.3, 45.6], [47.2, 46.4], [48.6, 46.9], [50.2, 47.0], [51.8, 47.05], [53.1, 46.7], [53.2, 45.6], [52.4, 45.3], [51.3, 45.15], [50.3, 44.7], [51.0, 44.0], [51.3, 43.5], [52.2, 42.7], [52.8, 41.7], [53.0, 40.6], [53.9, 40.0], [49.3, 40.0], [48.8, 41.2], [48.2, 42.3], [47.4, 43.3]];
  const waterMat = new T.MeshPhysicalMaterial({ color: 0x2f8fd6, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true, opacity: 0.92 });
  (function () {
    const sh = new T.Shape(CASP.map(([lo, la]) => new T.Vector2(px(lo), -pz(la))));
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.25, bevelSegments: 3 }), waterMat);
    m.rotation.x = -PI / 2; m.receiveShadow = true; scene.add(m);
    const lbl = P.sprite('Каспий теңізі', { w: 640, h: 150, sw: 6.4, bg: 'rgba(255,255,255,.85)', fg: '#1d5fa8', border: '#7fb8e8', font: '800 62px Nunito, sans-serif' }); lbl.position.copy(at(49.6, 42.4, 2.2)); scene.add(lbl);
  })();

  // ---------- карта ----------
  const B = window.KZ_BORDER || [];
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  const shapePts = B.map(([lo, la]) => { const v = new T.Vector2(px(lo), -pz(la)); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); return v; });
  const insideKZ = (x, z) => { const y = -z; let c = false; for (let i = 0, j = shapePts.length - 1; i < shapePts.length; j = i++) { const a = shapePts[i], b = shapePts[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; };
  KZ.inside = insideKZ;
  const RIVERS = [
    [[87.0, 48.6], [85.6, 48.0], [84.0, 47.9], [82.6, 49.9], [80.2, 50.4], [78.4, 51.9], [76.9, 52.3], [75.6, 53.5], [74.5, 54.2], [73.4, 55.1]], // Ертіс
    [[80.6, 43.9], [79.0, 43.8], [77.4, 44.0], [76.2, 44.6], [75.0, 45.4], [74.6, 45.9]], // Іле
    [[68.6, 40.9], [68.2, 42.2], [67.0, 43.9], [65.6, 44.6], [64.0, 45.0], [62.5, 45.6], [61.4, 46.1]], // Сырдария
    [[59.0, 51.7], [55.0, 51.3], [52.0, 51.3], [51.4, 50.3], [51.8, 48.6], [51.9, 47.1]], // Жайық
    [[73.0, 50.1], [71.4, 51.2], [69.8, 50.6], [68.0, 48.5], [66.4, 46.6]], // Нұра/Сарысу
  ];
  const LAKES = [
    [[73.6, 46.1], [74.6, 46.5], [76.0, 46.75], [77.6, 46.85], [79.3, 46.55], [79.1, 46.1], [77.6, 46.15], [76.2, 45.95], [75.0, 45.4], [74.1, 45.1]], // Балқаш
    [[59.6, 46.4], [61.3, 46.9], [61.8, 46.2], [61.2, 45.5], [60.0, 45.3], [59.2, 45.6]], // Арал
    [[80.7, 46.4], [81.6, 46.6], [82.1, 46.25], [81.2, 46.05]], // Алакөл
    [[83.3, 48.3], [84.5, 48.5], [85.0, 48.2], [83.8, 47.95]], // Зайсан
  ];
  const TW = 2048, TH = Math.round((2048 * (maxY - minY)) / (maxX - minX));
  const toPx = (lo, la) => [((px(lo) - minX) / (maxX - minX)) * TW, (1 - (-pz(la) - minY) / (maxY - minY)) * TH];
  const mapTex = BQ.tex(BQ.canvas(TW, TH, (g, w, h) => {
    const sw = 384, shh = Math.round((h / w) * sw), small = document.createElement('canvas'); small.width = sw; small.height = shh; const sg = small.getContext('2d');
    const img = sg.createImageData(sw, shh), d = img.data; { const w = sw, h = shh;
    const cA = [new T.Color('#4f9a3c'), new T.Color('#8fbf4e'), new T.Color('#c9c868'), new T.Color('#e8cf86'), new T.Color('#5c9e44')];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = minX + (i / w) * (maxX - minX), y = maxY - (j / h) * (maxY - minY);
      const lon = x / (K * CL) + LON0, lat = y / K + LAT0;
      const n = BQ.fbm(lon * 0.35, lat * 0.35, 0.5, 3) - 0.5;
      let c;
      const north = BQ.clamp((lat - 49.5 + n * 2) / 3, 0, 1), desert = BQ.clamp((47 - lat + n * 2) / 2.5, 0, 1) * BQ.clamp((73.5 - lon + n * 3) / 3, 0, 1);
      c = cA[2].clone().lerp(cA[1], north).lerp(cA[0], BQ.clamp((lat - 52.5 + n) / 2, 0, 1));
      c.lerp(cA[3], desert);
      const se = BQ.clamp((lon - 74 + n * 2) / 3, 0, 1) * BQ.clamp((45.6 - lat + n * 2) / 1.5, 0, 1), ea = BQ.clamp((lon - 81.5 + n * 2) / 2, 0, 1) * BQ.clamp((lat - 47 + n) / 1.5, 0, 1);
      c.lerp(cA[4], Math.max(se, ea));
      const k = (j * w + i) * 4, sh = 1 + n * 0.18; d[k] = Math.min(255, c.r * 255 * sh); d[k + 1] = Math.min(255, c.g * 255 * sh); d[k + 2] = Math.min(255, c.b * 255 * sh); d[k + 3] = 255;
    }
    sg.putImageData(img, 0, 0); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, h);
    g.lineCap = g.lineJoin = 'round';
    RIVERS.forEach((r) => { g.strokeStyle = '#3d8fd8'; g.lineWidth = 9; g.beginPath(); r.forEach(([lo, la], i) => { const [a, b] = toPx(lo, la); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); });
    LAKES.forEach((l) => { g.fillStyle = '#3d9be0'; g.strokeStyle = '#c9e9ff'; g.lineWidth = 6; g.beginPath(); l.forEach(([lo, la], i) => { const [a, b] = toPx(lo, la); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill(); g.stroke(); });
    g.font = 'italic 800 34px Nunito, sans-serif'; g.fillStyle = 'rgba(255,255,255,.9)'; g.textAlign = 'center';
    [['Балқаш', 76.6, 46.35], ['Арал', 60.6, 46.0], ['Ертіс', 79.5, 51.0], ['Сырдария', 64.6, 45.25], ['Жайық', 53.0, 50.9], ['Іле', 77.6, 44.25]].forEach(([t, lo, la]) => { const [a, b] = toPx(lo, la); g.fillText(t, a, b); });
    g.strokeStyle = 'rgba(214,164,58,.95)'; g.lineWidth = 14; g.beginPath(); B.forEach(([lo, la], i) => { const [a, b] = toPx(lo, la); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.stroke();
  }));
  mapTex.repeat.set(1 / (maxX - minX), 1 / (maxY - minY)); mapTex.offset.set(-minX / (maxX - minX), -minY / (maxY - minY)); mapTex.anisotropy = 8;
  const mapTop = std(0xffffff, { map: mapTex, roughness: 0.85 });
  const sideTex = BQ.tex(BQ.ornBand(1024, 64, '#c99a3a', '#fff0c0'), [40, 1]);
  const mapSide = std(0xffffff, { map: sideTex, roughness: 0.5, metalness: 0.2 });
  const mapMesh = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(shapePts), { depth: TOP, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.2, bevelSegments: 2, curveSegments: 1 }), [mapTop, mapSide]);
  mapMesh.rotation.x = -PI / 2; mapMesh.receiveShadow = true; mapMesh.castShadow = true; scene.add(mapMesh);
  // жан-жағына түсетін көлеңкелі жиек (бүйір беттің UV-ін қалыпқа келтіру)
  (function () { const g = mapMesh.geometry, uv = g.attributes.uv, gr = g.groups[1]; if (!gr) return; for (let i = gr.start; i < gr.start + gr.count; i++) { const idx = g.index ? g.index.getX(i) : i; uv.setY(idx, uv.getY(idx) / (TOP + 0.3)); } uv.needsUpdate = true; })();

  // ---------- таулар ----------
  const mountMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: false });
  const mountains = [];
  function mountain(lon, lat, h, r) {
    const g = new T.ConeGeometry(r, h, 18, 6), p = g.attributes.position, cols = [];
    const c1 = new T.Color('#5c8f3c'), c2 = new T.Color('#8a7f6e'), c3 = new T.Color('#ffffff'), seed = lon * 3.1 + lat;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (y + h / 2) / h, nn = BQ.noise(x * 1.3 + seed, y * 1.3, z * 1.3) - 0.5;
      if (k < 0.999) { p.setX(i, x * (1 + nn * 0.5)); p.setZ(i, z * (1 + nn * 0.5)); p.setY(i, y + nn * 0.3); }
      const c = k < 0.35 ? c1.clone().lerp(c2, k / 0.35) : k < 0.62 + nn * 0.2 ? c2.clone() : c3.clone(); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, mountMat); m.position.copy(at(lon, lat, TOP + h / 2 - 0.1)); m.rotation.y = Math.random() * PI; m.castShadow = true; m.receiveShadow = true; scene.add(m); mountains.push(m);
  }
  [[75.2, 43.15, 2.6, 1.6], [76.2, 43.05, 3.4, 1.9], [77.1, 43.0, 3.8, 2.0], [78.1, 42.95, 3.2, 1.8], [79.2, 42.85, 2.9, 1.7], [80.2, 42.6, 3.6, 1.9], [74.2, 43.0, 2.2, 1.4],
    [79.6, 45.0, 2.4, 1.5], [80.6, 45.15, 2.8, 1.6], [81.6, 45.3, 2.3, 1.4],
    [84.6, 49.2, 2.6, 1.6], [85.7, 49.4, 3.2, 1.8], [86.6, 49.0, 2.7, 1.6], [83.5, 50.1, 2.0, 1.4],
    [82.2, 47.2, 1.8, 1.3], [83.4, 47.1, 1.6, 1.2], [69.2, 43.6, 1.4, 1.2], [70.0, 43.1, 1.6, 1.2], [73.5, 49.5, 1.1, 1.1], [75.8, 49.8, 1.0, 1.0]].forEach((a) => mountain(...a));
  KZ.ground = (x, z) => (insideKZ(x, z) ? TOP : 0.2);

  // ---------- ағаштар (қарағай) ----------
  const pineGeo = new T.ConeGeometry(0.45, 1.3, 9), pineMat = std(0x2f6b3a, { roughness: 0.8 }), trunkGeo = G.cyl(0.08, 0.1, 0.4, 6), trunkMat = std(0x6b4a2b);
  const trees = new T.Group(); scene.add(trees);
  function pine(x, z, s = 1, y = TOP) { const t = new T.Group(); add(t, trunkGeo, trunkMat, 0, 0.2 * s, 0, s); add(t, pineGeo, pineMat, 0, 0.9 * s, 0, s); add(t, pineGeo, pineMat, 0, 1.35 * s, 0, s * 0.75); t.position.set(x, y, z); t.userData.ph = Math.random() * 6; trees.add(t); return t; }
  for (let i = 0; i < 70; i++) { const lon = BQ.rnd(62, 86), lat = BQ.rnd(51.5, 54.8); const x = px(lon), z = pz(lat); if (insideKZ(x, z) && BQ.noise(lon * 0.6, lat * 0.6, 2) > 0.45) pine(x, z, BQ.rnd(0.6, 0.95)); }
  for (let i = 0; i < 26; i++) { const lon = BQ.rnd(82.5, 86.5), lat = BQ.rnd(48.6, 50.5); const x = px(lon), z = pz(lat); if (insideKZ(x, z)) pine(x, z, BQ.rnd(0.6, 0.9)); }

  // далада: киіз үйлер мен жылқылар
  [[61.5, 49.2], [72.6, 47.4], [66.2, 50.6], [78.4, 48.4], [56.0, 47.6]].forEach(([lo, la], i) => { const y = P.yurt({ r: 0.55, band: i % 2 ? '#c8344a' : '#2f64c8', door: '#c8344a' }); y.position.copy(at(lo, la)); y.rotation.y = Math.random() * PI; scene.add(y); });

  // ---------- қала белгілері ----------
  const white = std(0xf7f4ee, { roughness: 0.35 }), gold = std(0xffc94a, { metalness: 0.9, roughness: 0.22 }), red = std(0xd23a3a, { roughness: 0.45 }), blue = std(0x1f78d1, { roughness: 0.25, metalness: 0.2 }), sand = std(0xe2c48e, { roughness: 0.8 }), dark = std(0x30343d);
  const LM = {
    astana() {
      const g = new T.Group(); add(g, G.cyl(1.1, 1.3, 0.3, 32), white, 0, 0.15, 0);
      const pts = [[0.001, 0], [0.32, 0], [0.24, 0.6], [0.2, 1.8], [0.26, 2.5], [0.55, 2.9], [0.82, 3.25], [0.9, 3.4], [0.001, 3.4]].map(([a, b]) => new T.Vector2(a, b));
      const lath = add(g, new T.LatheGeometry(pts, 40), std(0xf2f2f2, { roughness: 0.25, metalness: 0.1 }), 0, 0.3, 0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, r = add(g, G.cyl(0.035, 0.035, 1.2, 6), white, Math.cos(a) * 0.5, 3.15, Math.sin(a) * 0.5); r.rotation.z = Math.cos(a) * 0.5; r.rotation.x = -Math.sin(a) * 0.5; }
      const ball = add(g, G.sph(0.62, 40, 28), new T.MeshPhysicalMaterial({ color: 0xffc23a, metalness: 0.85, roughness: 0.12, clearcoat: 1, emissive: 0x6a4300, emissiveIntensity: 0.25 }), 0, 4.15, 0); g.userData.spin = ball;
      return g;
    },
    almaty() {
      const g = new T.Group();
      const seg = 7; for (let i = 0; i < seg; i++) add(g, G.cyl(0.12 - i * 0.008, 0.14 - i * 0.008, 0.6, 12), i % 2 ? white : red, 0, 0.3 + i * 0.6, 0);
      add(g, G.cyl(0.32, 0.32, 0.3, 16), white, 0, 2.6, 0); add(g, G.cyl(0.02, 0.02, 1.2, 6), red, 0, 4.6, 0);
      const ap = P.apple(0.75); ap.position.set(1.4, 0.75, 0.5); g.add(ap); g.userData.bob = ap;
      const ap2 = P.apple(0.45, 0xe8402a); ap2.position.set(-1.1, 0.45, 0.6); g.add(ap2);
      return g;
    },
    aktobe() {
      const g = new T.Group();
      const hill = add(g, W.blobGeo(5, 3), std(0xfbfbf6, { roughness: 0.7 }), -1.1, 0.1, -0.3, 1.5); hill.scale.set(1.6, 0.9, 1.4);
      const sch = new T.Group(); add(sch, new T.BoxGeometry(2.2, 1.2, 1.2), std(0xf4e2c2), 0, 0.6, 0); add(sch, new T.BoxGeometry(2.4, 0.18, 1.4), blue, 0, 1.29, 0);
      for (let i = 0; i < 4; i++) add(sch, new T.BoxGeometry(0.32, 0.36, 0.05), std(0x8fd3ff, { roughness: 0.1, metalness: 0.3 }), -0.75 + i * 0.5, 0.75, 0.61);
      add(sch, new T.BoxGeometry(0.42, 0.62, 0.06), std(0x8a5a2a), 0, 0.31, 0.61);
      const lb = P.label('№85', { w: 256, h: 110, sw: 0.9, font: '900 66px Nunito, sans-serif', bg: '#0d7a78', fg: '#ffe08a', border: '#f6d77c', r: 30 }); lb.position.set(0, 1.62, 0.62); sch.add(lb);
      sch.position.set(0.8, 0, 0.4); g.add(sch);
      const h = P.heart(0xff4a6a); h.scale.setScalar(0.42); h.position.set(0.8, 2.45, 0.4); g.add(h); g.userData.bob = h;
      return g;
    },
    turkistan() {
      const g = new T.Group();
      add(g, new T.BoxGeometry(3.0, 1.3, 1.8), sand, 0, 0.65, 0);
      add(g, new T.BoxGeometry(1.5, 2.2, 0.5), sand, 0, 1.1, 1.0);
      add(g, new T.BoxGeometry(0.7, 1.3, 0.1), std(0x5a3a20), 0, 0.65, 1.27);
      [-1, 1].forEach((s) => add(g, G.cyl(0.18, 0.2, 2.6, 12), sand, s * 0.95, 1.3, 1.1));
      add(g, G.cyl(0.78, 0.82, 0.5, 32), sand, 0.4, 1.55, -0.2);
      const dome = add(g, new T.SphereGeometry(0.85, 32, 16, 0, PI * 2, 0, PI / 2), std(0x2a9ad8, { roughness: 0.25, metalness: 0.25 }), 0.4, 1.78, -0.2); dome.scale.y = 1.3;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; const rib = add(g, new T.TorusGeometry(0.86, 0.03, 6, 24, PI / 2), std(0x7fd0ff), 0.4, 1.78, -0.2); rib.rotation.set(0, a, PI / 2); rib.scale.set(1.3, 1, 1); }
      add(g, G.sph(0.42, 24, 12), std(0x1aa36f, { roughness: 0.3 }), -0.8, 1.55, -0.3).scale.y = 1.2;
      const band = BQ.tex(BQ.ornBand(512, 64, '#1f78d1', '#ffffff'), [2, 1]); add(g, new T.BoxGeometry(1.52, 0.28, 0.52), std(0xffffff, { map: band }), 0, 2.05, 1.0);
      return g;
    },
    baikonur() {
      const g = new T.Group();
      add(g, G.cyl(1.2, 1.4, 0.3, 24), std(0x9aa0a8), 0, 0.15, 0);
      const rk = new T.Group(); add(rk, G.cyl(0.32, 0.32, 2.4, 24), white, 0, 1.5, 0); add(rk, new T.ConeGeometry(0.32, 0.8, 24), red, 0, 3.1, 0);
      add(rk, G.cyl(0.33, 0.33, 0.18, 24), blue, 0, 2.2, 0);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; const b = add(rk, G.cyl(0.14, 0.18, 1.3, 12), white, Math.cos(a) * 0.42, 0.95, Math.sin(a) * 0.42); add(rk, new T.ConeGeometry(0.14, 0.35, 12), red, Math.cos(a) * 0.42, 1.75, Math.sin(a) * 0.42); }
      const flame = add(rk, new T.ConeGeometry(0.28, 1.1, 16), new T.MeshBasicMaterial({ color: 0xffb02a, transparent: true, opacity: 0.9 }), 0, -0.05, 0); flame.rotation.x = PI; flame.visible = false;
      rk.position.y = 0.3; g.add(rk); g.userData.rocket = rk; g.userData.flame = flame;
      const tw = new T.Group(); for (let i = 0; i < 8; i++) add(tw, new T.BoxGeometry(0.5, 0.05, 0.5), red, 0, 0.5 + i * 0.45, 0); [-1, 1].forEach((s) => [-1, 1].forEach((t) => add(tw, G.cyl(0.03, 0.03, 3.8, 6), red, s * 0.22, 2.2, t * 0.22)));
      tw.position.set(-1.0, 0.2, 0); g.add(tw);
      return g;
    },
    burabay() {
      const g = new T.Group();
      const lake = add(g, G.cyl(1.6, 1.6, 0.06, 40), waterMat, 0.6, 0.04, 0.4); lake.scale.z = 0.7;
      const rock = std(0x8c8478, { roughness: 0.9 }); [[-1.0, 0.5, -0.4, 0.75], [-1.1, 1.3, -0.5, 0.55], [-0.95, 1.95, -0.45, 0.42]].forEach(([x, y, z, s], i) => add(g, W.blobGeo(i + 3, 2), rock, x, y, z, s));
      for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; const t = pine(0, 0, BQ.rnd(0.8, 1.1), 0); trees.remove(t); t.position.set(0.6 + Math.cos(a) * 2.2, 0, 0.4 + Math.sin(a) * 1.6); g.add(t); }
      return g;
    },
    charyn() {
      const g = new T.Group(); const rock = std(0xc4552c, { roughness: 0.9 }), rock2 = std(0xe07a3c, { roughness: 0.9 });
      [[-1, 0, 1.6, 0.7], [0, -0.5, 2.3, 0.8], [1.0, 0.2, 1.8, 0.6], [0.4, 0.9, 1.3, 0.55], [-0.6, -1.0, 1.1, 0.5]].forEach(([x, z, h, r], i) => {
        const m = add(g, new T.CylinderGeometry(r * 0.75, r, h, 7, 3), i % 2 ? rock : rock2, x, h / 2, z); const p = m.geometry.attributes.position;
        for (let k = 0; k < p.count; k++) { const nn = BQ.noise(p.getX(k) * 3 + i, p.getY(k) * 3, p.getZ(k) * 3) - 0.5; p.setX(k, p.getX(k) * (1 + nn * 0.5)); p.setZ(k, p.getZ(k) * (1 + nn * 0.5)); } m.geometry.computeVertexNormals();
        add(g, G.cyl(r * 0.8, r * 0.8, 0.12, 7), std(0xf0b070), x, h + 0.03, z);
      });
      return g;
    },
    caspian() {
      const g = new T.Group(); const grey = std(0x8f99a6, { roughness: 0.4 });
      const body = add(g, G.sph(0.6, 24, 16), grey, 0, 0.35, 0); body.scale.set(0.8, 0.6, 1.5);
      const head = add(g, G.sph(0.36, 24, 16), grey, 0, 0.75, 0.75);
      [-1, 1].forEach((s) => { add(g, G.sph(0.07, 10, 8), dark, s * 0.13, 0.84, 1.05); add(g, G.sph(0.17, 12, 8), grey, s * 0.45, 0.2, 0.5).scale.set(0.5, 0.25, 1.2); });
      add(g, G.sph(0.06, 8, 6), dark, 0, 0.72, 1.1);
      const tail = add(g, G.sph(0.25, 12, 8), grey, 0, 0.2, -0.9); tail.scale.set(1.3, 0.3, 0.8);
      g.userData.bob = g; g.scale.setScalar(1.25);
      return g;
    },
  };
  const CITIES = [
    { k: 'astana', n: 'Астана', lon: 71.43, lat: 51.13, q: [{ t: 'Алтын шар', ok: 1, ic: 'ball' }, { t: 'Жұлдыз', ic: 'star' }, { t: 'Ай', ic: 'moon' }] },
    { k: 'almaty', n: 'Алматы', lon: 76.9, lat: 43.5, q: [{ t: 'Апорт алмасы', ok: 1, ic: 'apple' }, { t: 'Банан', ic: 'banana' }, { t: 'Жүзім', ic: 'grape' }] },
    { k: 'aktobe', n: 'Ақтөбе', lon: 57.2, lat: 50.28, q: [{ t: 'Ақ', ok: 1, sw: '#ffffff' }, { t: 'Қара', sw: '#222' }, { t: 'Қызыл', sw: '#e0473c' }] },
    { k: 'turkistan', n: 'Түркістан', lon: 68.25, lat: 43.3, q: [{ t: 'Көк', ok: 1, sw: '#2a9ad8' }, { t: 'Қызыл', sw: '#e0473c' }, { t: 'Сары', sw: '#f3c13a' }] },
    { k: 'baikonur', n: 'Байқоңыр', lon: 63.3, lat: 45.75, q: [{ t: 'Зымыран', ok: 1, ic: 'rocket' }, { t: 'Пойыз', ic: 'train' }, { t: 'Кеме', ic: 'boat' }] },
    { k: 'burabay', n: 'Бурабай', lon: 70.3, lat: 53.08, q: [{ t: 'Қарағай', ok: 1, ic: 'pine' }, { t: 'Пальма', ic: 'palm' }, { t: 'Кактус', ic: 'cactus' }] },
    { k: 'charyn', n: 'Шарын', lon: 79.1, lat: 43.9, q: [{ t: 'Қызыл', ok: 1, sw: '#c4552c' }, { t: 'Көк', sw: '#2a9ad8' }, { t: 'Ақ', sw: '#ffffff' }] },
    { k: 'caspian', n: 'Каспий · Ақтау', lon: 50.2, lat: 44.1, water: true, q: [{ t: 'Итбалық', ok: 1, ic: 'seal' }, { t: 'Түйе', ic: 'camel' }, { t: 'Пингвин', ic: 'penguin' }] },
  ];
  const ICO = {
    ball: '<circle cx="50" cy="52" r="30" fill="#ffc23a" stroke="#b98510" stroke-width="4"/><circle cx="40" cy="42" r="9" fill="#fff6c8"/>',
    star: '<path d="M50 14l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="#ffd34d" stroke="#c99a10" stroke-width="4" stroke-linejoin="round"/>',
    moon: '<path d="M62 16a36 36 0 1 0 22 52A30 30 0 1 1 62 16z" fill="#ffe27a" stroke="#c9a020" stroke-width="4"/>',
    apple: '<path d="M50 32c-14-8-34-2-32 22 2 22 16 34 32 28 16 6 30-6 32-28 2-24-18-30-32-22z" fill="#d8232a"/><path d="M50 32c0-8 2-14 8-18" stroke="#6b4a2b" stroke-width="5" fill="none"/><path d="M54 22c8-8 18-6 20-2-6 6-14 6-20 2z" fill="#4caf50"/><ellipse cx="36" cy="46" rx="6" ry="9" fill="#ff8a8a" opacity=".7"/>',
    banana: '<path d="M20 30c4 30 28 48 62 40 4-2 4-6 0-6-26 2-44-12-52-36-2-6-10-4-10 2z" fill="#ffd23a" stroke="#c9a020" stroke-width="4" stroke-linejoin="round"/>',
    grape: '<g fill="#7b3fb0" stroke="#4e2275" stroke-width="2">' + [[40, 36], [56, 36], [32, 50], [48, 50], [64, 50], [40, 64], [56, 64], [48, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('') + '</g><path d="M48 28c0-8 4-12 10-14" stroke="#4caf50" stroke-width="5" fill="none"/>',
    rocket: '<path d="M50 10c14 12 18 34 14 56H36c-4-22 0-44 14-56z" fill="#f4f4f4" stroke="#555" stroke-width="3"/><circle cx="50" cy="38" r="7" fill="#2f8fd6" stroke="#555" stroke-width="3"/><path d="M36 54l-12 18h14zM64 54l12 18H62z" fill="#e0473c"/><path d="M42 68l8 20 8-20z" fill="#ffb02a"/>',
    train: '<rect x="18" y="26" width="64" height="42" rx="8" fill="#2f8fd6" stroke="#1d4f8a" stroke-width="3"/><rect x="26" y="34" width="20" height="14" rx="3" fill="#cfeaff"/><rect x="54" y="34" width="20" height="14" rx="3" fill="#cfeaff"/><circle cx="32" cy="74" r="8" fill="#333"/><circle cx="68" cy="74" r="8" fill="#333"/>',
    boat: '<path d="M14 60h72l-10 18H24z" fill="#c0703a" stroke="#7a4420" stroke-width="3"/><path d="M50 14v44M50 16l26 36H50z" fill="#fff" stroke="#555" stroke-width="3"/>',
    pine: '<path d="M50 10l22 30H58l18 24H58l16 18H26l16-18H24l18-24H28z" fill="#2f6b3a"/><rect x="45" y="82" width="10" height="12" fill="#6b4a2b"/>',
    palm: '<path d="M48 40c2 20 0 38-4 52h10c2-16 2-34 0-52z" fill="#a0723a"/><path d="M50 40c-10-14-26-14-36-8 14-2 24 2 36 8zM50 40c10-14 26-14 36-8-14-2-24 2-36 8zM50 40c-4-16-14-24-26-26 12 6 20 14 26 26zM50 40c4-16 14-24 26-26-12 6-20 14-26 26z" fill="#3fa34d"/>',
    cactus: '<path d="M42 92V24c0-10 16-10 16 0v68zM42 60H30c-6 0-8-4-8-10V40c0-8 10-8 10 0v10h10zM58 52h10V36c0-8 10-8 10 0v14c0 6-2 10-8 10H58z" fill="#3fa34d" stroke="#25702f" stroke-width="3"/>',
    seal: '<ellipse cx="50" cy="62" rx="30" ry="18" fill="#8f99a6"/><circle cx="66" cy="42" r="16" fill="#8f99a6"/><circle cx="62" cy="38" r="3" fill="#222"/><circle cx="72" cy="38" r="3" fill="#222"/><circle cx="68" cy="46" r="3" fill="#333"/><path d="M20 62c-8-6-10 4-12 8 6 0 10-2 12-8z" fill="#8f99a6"/>',
    camel: '<path d="M18 64c0-14 8-22 16-22 4-12 14-12 18 0 4-10 14-10 16 2 4-6 10-12 16-10l2 10c-6 0-8 6-8 12v8z" fill="#d8a45a"/><path d="M28 64v24M40 64v24M64 64v24M74 64v24" stroke="#a87a3a" stroke-width="6"/>',
    penguin: '<ellipse cx="50" cy="56" rx="22" ry="30" fill="#2b2f3a"/><ellipse cx="50" cy="62" rx="14" ry="22" fill="#fff"/><circle cx="44" cy="38" r="3" fill="#fff"/><circle cx="56" cy="38" r="3" fill="#fff"/><path d="M46 44h8l-4 6z" fill="#ffa21a"/>',
  };
  const pic = (o) => (o.sw ? `<span class="sw" style="background:${o.sw}"></span>` : `<svg viewBox="0 0 100 100" class="opic">${ICO[o.ic] || ''}</svg>`);

  const pinMat = new T.MeshPhysicalMaterial({ color: 0xe0473c, roughness: 0.25, clearcoat: 1 }), pinGold = new T.MeshPhysicalMaterial({ color: 0xffc23a, metalness: 0.8, roughness: 0.2, clearcoat: 1 });
  CITIES.forEach((c, i) => {
    const pos = at(c.lon, c.lat, c.water ? 0.62 : TOP);
    const g = new T.Group(); g.position.copy(pos); scene.add(g);
    const lm = LM[c.k](); lm.scale.multiplyScalar(c.k === 'caspian' ? 1.2 : 1.45); lm.traverse((o) => o.isMesh && (o.castShadow = true)); g.add(lm); c.lm = lm;
    const pin = new T.Group(); const head = add(pin, G.sph(0.42, 24, 16), pinMat, 0, 0.55, 0); add(pin, new T.ConeGeometry(0.3, 0.6, 16), pinMat, 0, 0.18, 0).rotation.x = PI;
    pin.position.set(-2.5, 0, 1.8); g.add(pin); c.pin = pin; c.head = head;
    const lbl = P.sprite(c.n, { w: 600, h: 150, sw: 6.4, font: '900 74px Nunito, sans-serif', bg: 'rgba(255,250,238,.95)', fg: '#1d2a57', border: '#d6a43a' }); lbl.position.set(0, c.k === 'astana' ? 7.6 : 6.2, 0); g.add(lbl); c.lbl = lbl;
    c.g = g; c.i = i;
    W.pick(g, () => visit(i), c.n + ' — басып саяхатта');
  });

  // ---------- Бауырсақ ----------
  const baur = BQ.makeBaursak(); baur.scale.multiplyScalar(1.35); scene.add(baur);
  const brig = baur.userData.rig;
  let bHome = at(67.5, 48.4); baur.position.copy(bHome);
  W.pick(baur, () => { brig.act = 'happy'; BQ.sfx('pop'); setTimeout(() => (brig.act = 'idle'), 1200); });
  async function hopTo(target) {
    const from = baur.position.clone(), to = target.clone(), d = from.distanceTo(to);
    const yaw = Math.atan2(to.x - from.x, to.z - from.z); baur.rotation.y = yaw;
    brig.act = 'jump'; BQ.sfx('whoosh');
    await BQ.anim(BQ.clamp(d / 18, 0.8, 2.2), (k) => { baur.position.lerpVectors(from, to, k); baur.position.y = BQ.lerp(from.y, to.y, k) + Math.sin(k * PI) * Math.min(9, 2 + d * 0.25); }, BQ.ease.io);
    brig.act = 'idle'; BQ.sfx('drop');
  }

  // ---------- ауа райы ----------
  const clouds = new T.Group(); scene.add(clouds);
  for (let i = 0; i < 9; i++) { const c = P.foamCloud(); c.scale.setScalar(BQ.rnd(5, 8)); c.position.set(BQ.rnd(-30, 30), BQ.rnd(13, 17), BQ.rnd(-16, 14)); c.userData.v = BQ.rnd(0.6, 1.2); c.userData.y = c.position.y; c.userData.z = c.position.z; c.userData.s = c.scale.x; clouds.add(c); }
  const cloudMats = []; clouds.children.forEach((c) => cloudMats.push(c.userData.mat));
  // жаңбыр
  const RN = 2600, rainGeo = new T.BufferGeometry(), rainPos = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = BQ.rnd(-34, 34), y = BQ.rnd(0, 16), z = BQ.rnd(-20, 20); rainPos.set([x, y, z, x, y - 0.6, z], i * 6); }
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.75 })); rain.visible = false; scene.add(rain);
  // қар
  const SN = 1800, snowGeo = new T.BufferGeometry(), snowPos = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) snowPos.set([BQ.rnd(-34, 34), BQ.rnd(0, 16), BQ.rnd(-20, 20)], i * 3);
  snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
  const flake = BQ.tex(BQ.canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ map: flake, size: 0.55, transparent: true, depthWrite: false })); snow.visible = false; scene.add(snow);
  // күн
  const sunG = new T.Group(); sunG.position.set(-22, 20, -16); scene.add(sunG);
  add(sunG, G.sph(2.6, 40, 24), new T.MeshBasicMaterial({ color: 0xffd34d }));
  const halo = new T.Sprite(new T.SpriteMaterial({ map: flake, color: 0xffe08a, transparent: true, opacity: 0.8, depthWrite: false })); halo.scale.setScalar(13); sunG.add(halo);
  const rays = new T.Group(); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, r = new T.Mesh(new T.ConeGeometry(0.5, 2.2, 8), new T.MeshBasicMaterial({ color: 0xffc23a })); r.position.set(Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0); r.rotation.z = a - PI / 2; rays.add(r); } sunG.add(rays);
  // кемпірқосақ
  const rainbow = new T.Group(); ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#29b6f6', '#1e5fd8', '#8e24aa'].forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(22 - i * 0.9, 0.46, 8, 96, PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })); rainbow.add(m); });
  rainbow.position.set(2, 0, -14); rainbow.visible = false; rainbow.scale.setScalar(0.01); scene.add(rainbow);
  // найзағай
  function boltGeo() { const pts = []; let x = BQ.rnd(-20, 20), y = 15, z = BQ.rnd(-10, 8); while (y > TOP) { pts.push(new V3(x, y, z)); x += BQ.rnd(-1.4, 1.4); z += BQ.rnd(-0.6, 0.6); y -= BQ.rnd(0.8, 1.8); } pts.push(new V3(x, TOP, z)); return new T.BufferGeometry().setFromPoints(pts); }
  const bolt = new T.Line(boltGeo(), new T.LineBasicMaterial({ color: 0xfff7b0 })); bolt.visible = false; scene.add(bolt);
  // батпырауық (жел)
  const kite = new T.Group(); (function () { const sh = new T.Shape([new T.Vector2(0, 1.2), new T.Vector2(0.8, 0), new T.Vector2(0, -1.4), new T.Vector2(-0.8, 0)]); add(kite, new T.ShapeGeometry(sh), std(0xe0473c, { side: T.DoubleSide }), 0, 0, 0); add(kite, new T.ShapeGeometry(new T.Shape([new T.Vector2(0, 1.2), new T.Vector2(0.8, 0), new T.Vector2(0, 0)])), std(0xffd34d, { side: T.DoubleSide }), 0, 0, 0.01); for (let i = 0; i < 5; i++) add(kite, new T.BoxGeometry(0.3, 0.12, 0.02), std([0x2f8fd6, 0xffd34d, 0x4caf50][i % 3]), 0, -1.7 - i * 0.45, 0); })();
  kite.visible = false; scene.add(kite);

  let weather = 'day', flashT = 0, windK = 0, snowK = 0;
  function setWeather(w) {
    weather = w;
    const sk = SKY[w] || SKY.day; skyGoal = sk.map((c) => new T.Color(c));
    rain.visible = w === 'rain' || w === 'storm'; snow.visible = w === 'snow';
    const dark = w === 'storm' ? 0.35 : w === 'rain' ? 0.7 : w === 'snow' ? 0.92 : 1;
    cloudMats.forEach((m) => { m.color.setScalar(dark); m.emissiveIntensity = w === 'storm' ? 0.02 : 0.25; });
    clouds.visible = w !== 'sun';
    const heavy = w === 'rain' || w === 'storm' || w === 'snow';
    clouds.children.forEach((c, i) => { c.visible = heavy || i < 4; c.position.y = heavy ? c.userData.y : 26; c.scale.setScalar(heavy ? c.userData.s : c.userData.s * 0.55); c.position.z = heavy ? c.userData.z : i % 2 ? -42 : 44; });
    sunG.visible = w === 'sun' || w === 'day' || w === 'rainbow' || w === 'wind';
    sunG.scale.setScalar(w === 'sun' ? 1.25 : 0.8);
    kite.visible = w === 'wind';
    if (w === 'rainbow') { rainbow.visible = true; rainbow.scale.setScalar(0.01); BQ.anim(2.2, (k) => rainbow.scale.setScalar(Math.max(0.01, k)), BQ.ease.out); } else rainbow.visible = false;
    sun.intensity = w === 'storm' ? 0.35 : w === 'rain' ? 0.8 : w === 'snow' ? 1.1 : w === 'sun' ? 2.1 : 1.7;
    hemi.intensity = w === 'storm' ? 0.35 : 0.75;
    if (w === 'rain') BQ.sfx('rain'); if (w === 'wind') BQ.sfx('wind');
  }

  // ---------- «Адал азамат» саябағы ----------
  const PARK = new V3(0, 0, 33);
  const park = new T.Group(); park.position.copy(PARK); scene.add(park);
  (function () {
    const grass = add(park, G.cyl(10.5, 11, 0.6, 64), std(0x6fb548, { roughness: 0.95 }), 0, 0.3, 0); grass.receiveShadow = true;
    const path = add(park, G.cyl(1.4, 1.4, 0.04, 32), std(0xe8d3a8), 0, 0.62, 0); path.scale.set(5, 1, 0.9); path.receiveShadow = true;
    const lbl = P.sprite('«Таза табиғат» саябағы', { w: 900, h: 150, sw: 8, font: '900 68px Nunito, sans-serif', bg: '#0d7a78', fg: '#ffe7a6', border: '#f6d77c' }); lbl.position.set(0, 6.4, -7); park.add(lbl);
    for (let i = 0; i < 9; i++) { const a = PI + (i / 8) * PI, r = BQ.rnd(7.8, 9.4); const t = new T.Group(); add(t, G.cyl(0.18, 0.25, 1.6, 8), trunkMat, 0, 0.8, 0); [[0, 2.2, 0, 1.1], [0.5, 1.9, 0.2, 0.8], [-0.5, 1.95, -0.1, 0.8]].forEach(([x, y, z, s], k) => add(t, W.blobGeo(k + i, 2), std(0x4f9a3c, { roughness: 0.8 }), x, y, z, s)); t.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r * 0.85); park.add(t); }
    // орындық
    const bench = new T.Group(); const wood = std(0xb07a42); add(bench, new T.BoxGeometry(2.2, 0.12, 0.6), wood, 0, 0.55, 0); add(bench, new T.BoxGeometry(2.2, 0.5, 0.1), wood, 0, 0.85, -0.28); [-0.9, 0.9].forEach((x) => add(bench, new T.BoxGeometry(0.1, 0.55, 0.5), dark, x, 0.28, 0)); bench.position.set(-5.4, 0.6, -3.4); bench.rotation.y = 0.5; park.add(bench);
    // гүлдер
    for (let i = 0; i < 40; i++) { const a = Math.random() * PI * 2, r = BQ.rnd(3, 9.5); add(park, G.sph(0.14, 8, 6), std([0xff6b8a, 0xffd34d, 0xffffff, 0xb36bff][i % 4], { roughness: 0.6 }), Math.cos(a) * r, 0.68, Math.sin(a) * r * 0.85); }
  })();
  const BINS = [
    { k: 'plastic', t: 'Пластик', c: 0xf3c13a, css: '#f3c13a' },
    { k: 'paper', t: 'Қағаз', c: 0x2f7fd6, css: '#2f7fd6' },
    { k: 'food', t: 'Тамақ қалдығы', c: 0x43a047, css: '#43a047' },
  ];
  BINS.forEach((b, i) => {
    const g = new T.Group(); const m = std(b.c, { roughness: 0.35 });
    const body = add(g, G.cyl(0.75, 0.62, 1.6, 24), m, 0, 0.8, 0); add(g, G.cyl(0.82, 0.82, 0.18, 24), std(b.c, { roughness: 0.3 }), 0, 1.68, 0);
    const lb = P.label(b.t, { w: 512, h: 128, sw: 2.1, font: '900 60px Nunito, sans-serif', bg: '#ffffff', fg: '#1d2a57', border: b.css }); lb.position.set(0, 1.0, 0.74); g.add(lb); g.scale.setScalar(1.25);
    g.position.set(-3.2 + i * 3.2, 0.6, 4.6); park.add(g); b.g = g;
    W.pick(g, () => KZ.onBin && KZ.onBin(b), b.t + ' жәшігі');
  });
  const LITTER = [
    { k: 'plastic', make: () => P.bottle(0x3fa9f5), p: [-5.5, 0.9] }, { k: 'plastic', make: () => { const g = new T.Group(); add(g, G.cyl(0.22, 0.17, 0.5, 16), std(0xffffff, { roughness: 0.4 }), 0, 0.25, 0); add(g, G.cyl(0.23, 0.23, 0.06, 16), std(0xe0473c), 0, 0.5, 0); return g; }, p: [4.6, -2.0] },
    { k: 'paper', make: () => { const g = new T.Group(); add(g, W.blobGeo(7, 1), std(0xf4f1e8, { roughness: 1, flatShading: true }), 0, 0.3, 0, 0.32); return g; }, p: [2.6, 1.4] }, { k: 'paper', make: () => { const g = new T.Group(); add(g, new T.BoxGeometry(0.8, 0.5, 0.6), std(0xc9a06a, { roughness: 0.9 }), 0, 0.25, 0); return g; }, p: [-2.4, -2.2] },
    { k: 'food', make: () => { const g = P.banana(); g.scale.setScalar(0.8); return g; }, p: [-0.4, 2.6] }, { k: 'food', make: () => { const g = new T.Group(); const a = P.apple(0.3, 0xc8b05a); a.scale.y = 1.3; g.add(a); return g; }, p: [6.2, 0.8] },
  ];

  // =============================================================
  //                       HUD және тапсырмалар
  // =============================================================
  const st = BQ.store.get(); const S = (KZ.S = { cities: st.kzC || {}, ph: st.kzP || {}, adal: !!st.kzA });
  const save = () => BQ.store.set({ kzC: S.cities, kzP: S.ph, kzA: S.adal });
  let run = 0; const alive = (my) => my === run;
  const ui = {
    head(t, sub, ic) { $('#kzTitle').textContent = t; $('#kzSub').textContent = sub; $('#kzIc').innerHTML = BQ.icon(ic); },
    body(html) { const b = $('#kzBody'); b.innerHTML = html; BQ.icons(b); return b; },
    foot(btns = []) { const f = $('#kzFoot'); f.innerHTML = ''; btns.forEach((b) => { const e = BQ.h(`<button class="btn ${b.cls || 'ghost'}">${b.ic ? `<i data-i="${b.ic}"></i>` : ''}${b.t}</button>`); e.onclick = b.fn; f.append(e); }); BQ.icons(f); },
    tabs(i) { BQ.$$('#kzTabs button').forEach((b, k) => b.classList.toggle('on', k === i)); },
  };
  function stars() { const n = Object.keys(S.cities).length; $('#kzStars').innerHTML = `${BQ.icon('star')}<b>${n}</b>/8 қала`; CITIES.forEach((c) => (c.head.material = S.cities[c.k] ? pinGold : pinMat)); }
  const view = (tg, dist, phi = 0.95, theta) => W.flyTo({ target: tg, dist, phi, theta: theta === undefined ? W.camCtl.theta : theta }, 1.6);
  const overview = () => view(new V3(1, 0, 4), 62, 0.82, 0.02);

  // ---------- 1. Қалалар ----------
  function citiesTab() {
    run++; ui.tabs(0); ui.head('Қалалар мен ғажайып жерлер', 'Қазақстанды аралайық', 'pin');
    setWeather('day'); overview();
    hopTo(bHome);
    ui.body(`<p class="say">Картадағы қаланы немесе төмендегі батырманы бас — Бауырсақ сол жерге секіріп барады!</p><div class="city-grid">${CITIES.map((c) => `<button class="city ${S.cities[c.k] ? 'done' : ''}" data-c="${c.i}"><i data-i="${S.cities[c.k] ? 'star' : 'pin'}"></i>${c.n}</button>`).join('')}</div>`);
    BQ.$$('#kzBody .city').forEach((b) => (b.onclick = () => visit(+b.dataset.c)));
    ui.foot([{ t: 'Бүкіл карта', ic: 'map', fn: overview }]);
    BQ.guide.say('kz_intro');
  }
  async function visit(i) {
    if (mode !== 'cities') { mode = 'cities'; ui.tabs(0); }
    const my = ++run, c = CITIES[i];
    ui.head(c.n, 'Қалалар мен ғажайып жерлер', 'pin');
    ui.body(`<div class="city-card"><h3>${c.n}</h3><p>${BQ.guide.t('c_' + c.k)}</p></div><p class="q"><b>Сұрақ:</b> ${BQ.guide.t('q_' + c.k)}</p><div class="opts kzopts"></div>`);
    ui.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say(['c_' + c.k, 'q_' + c.k]) }, { t: 'Қалалар', ic: 'map', fn: citiesTab }]);
    const box = $('#kzBody .kzopts');
    BQ.shuffle(c.q.slice()).forEach((o) => { const b = BQ.h(`<button class="opt">${pic(o)}<span>${o.t}</span></button>`); b.onclick = async () => {
      if (!alive(my)) return;
      if (o.ok) { b.classList.add('ok'); BQ.sfx('ok'); S.cities[c.k] = 1; save(); stars(); P.sparkles(c.g.position.clone().add(new V3(0, 3, 0)), 0xffe27a, 26); brig.act = 'happy';
        const all = Object.keys(S.cities).length >= CITIES.length; await BQ.guide.say(all ? ['kz_ok', 'kz_all'] : 'kz_ok'); if (all) BQ.confetti(); brig.act = 'idle';
        if (alive(my)) { const nx = CITIES.find((x) => !S.cities[x.k]); ui.foot([{ t: 'Қалалар', ic: 'map', fn: citiesTab }].concat(nx ? [{ t: 'Келесі: ' + nx.n, ic: 'next', cls: 'gold', fn: () => visit(nx.i) }] : [])); }
      } else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('no1'); setTimeout(() => b.classList.remove('no'), 700); }
    }; box.append(b); });
    const g = c.g.position, side = new V3(-1.6, 0, 2.6); const tp = g.clone().add(side); tp.y = c.water ? 0.62 + 0.25 : TOP;
    if (c.k === 'caspian') tp.copy(at(51.2, 43.65));
    view(g.clone().add(new V3(-0.8, 3.2, 0.6)), 25, 1.02, 0.25);
    await hopTo(tp); if (!alive(my)) return;
    baur.rotation.y = Math.atan2(W.cam.position.x - baur.position.x, W.cam.position.z - baur.position.z);
    if (c.k === 'baikonur') launch(c);
    await BQ.guide.say(['c_' + c.k, 'q_' + c.k]);
  }
  let launching = false;
  async function launch(c) {
    if (launching) return; launching = true; const rk = c.lm.userData.rocket, fl = c.lm.userData.flame; await BQ.sleep(2500);
    fl.visible = true; BQ.sfx('rocket');
    await BQ.anim(3.2, (k) => { rk.position.y = 0.3 + k * k * 22; fl.scale.set(1, 1 + Math.sin(k * 60) * 0.25, 1); P.sparkles && Math.random() < 0.3 && P.sparkles(c.g.position.clone().add(rk.position).add(new V3(0, -0.5, 0)), 0xffc070, 3); });
    rk.visible = false; fl.visible = false; await BQ.sleep(1500); rk.position.y = 0.3; rk.visible = true; launching = false;
  }

  // ---------- 2. Табиғат құбылыстары ----------
  const PH = [
    { k: 'sun', t: 'Күн', sv: '<circle cx="50" cy="50" r="20" fill="#ffc23a"/><g stroke="#ffb000" stroke-width="7" stroke-linecap="round"><path d="M50 8v12M50 80v12M8 50h12M80 50h12M20 20l9 9M71 71l9 9M80 20l-9 9M29 71l-9 9"/></g>' },
    { k: 'rain', t: 'Жаңбыр', sv: '<path d="M28 58a16 16 0 0 1 4-31 20 20 0 0 1 38 4 14 14 0 0 1 2 27z" fill="#9fb4c8"/><g stroke="#2f8fd6" stroke-width="6" stroke-linecap="round"><path d="M34 68l-4 12M50 68l-4 14M66 68l-4 12"/></g>' },
    { k: 'snow', t: 'Қар', sv: '<g stroke="#5ab0f0" stroke-width="7" stroke-linecap="round"><path d="M50 12v76M17 31l66 38M17 69l66-38"/><path d="M42 18l8 8 8-8M42 82l8-8 8 8"/></g>' },
    { k: 'wind', t: 'Жел', sv: '<g fill="none" stroke="#5aa0d0" stroke-width="7" stroke-linecap="round"><path d="M10 40h52a10 10 0 1 0-10-10M10 58h66a10 10 0 1 1-10 10M10 76h30"/></g>' },
    { k: 'rainbow', t: 'Кемпірқосақ', sv: '<g fill="none" stroke-width="7"><path d="M10 80a40 40 0 0 1 80 0" stroke="#e53935"/><path d="M18 80a32 32 0 0 1 64 0" stroke="#fdd835"/><path d="M26 80a24 24 0 0 1 48 0" stroke="#43a047"/><path d="M34 80a16 16 0 0 1 32 0" stroke="#1e5fd8"/></g>' },
    { k: 'storm', t: 'Найзағай', sv: '<path d="M26 52a16 16 0 0 1 4-31 20 20 0 0 1 38 4 14 14 0 0 1 2 27z" fill="#5a6678"/><path d="M52 50l-12 22h12l-6 20 20-28H54l8-14z" fill="#ffd34d" stroke="#c99a10" stroke-width="3" stroke-linejoin="round"/>' },
  ];
  const phBtns = () => `<div class="ph-grid">${PH.map((p) => `<button class="ph ${S.ph[p.k] ? 'done' : ''}" data-p="${p.k}"><svg viewBox="0 0 100 100">${p.sv}</svg><span>${p.t}</span></button>`).join('')}</div>`;
  function phTab() {
    run++; mode = 'ph'; ui.tabs(1); ui.head('Табиғат құбылыстары', 'Бақыла · ойлан · түсіндір', 'sun');
    view(new V3(0, 4, -2), 62, 1.08, 0.05); hopTo(bHome);
    ui.body(`<p class="say">Батырманы бас та, аспанға қара! Бауырсақ түсіндіреді.</p>${phBtns()}<div id="phTxt"></div>`);
    bindPh();
    ui.foot([{ t: 'Жұмбақтар', ic: 'puzzle', cls: 'gold', fn: riddles }]);
    BQ.guide.say('ph_intro');
  }
  function bindPh() { BQ.$$('#kzBody .ph').forEach((b) => (b.onclick = () => showPh(b.dataset.p))); }
  async function showPh(k) {
    const my = ++run; setWeather(k); S.ph[k] = 1; save();
    BQ.$$('#kzBody .ph').forEach((b) => { b.classList.toggle('on', b.dataset.p === k); if (b.dataset.p === k) b.classList.add('done'); });
    const t = $('#phTxt'); if (t) t.innerHTML = `<p class="say">${BQ.guide.t('ph_' + k)}</p>`;
    brig.act = k === 'storm' ? 'scared' : k === 'wind' ? 'balance' : k === 'sun' || k === 'rainbow' ? 'happy' : 'idle';
    await BQ.guide.say('ph_' + k); if (alive(my)) brig.act = 'idle';
  }
  async function riddles() {
    const my = ++run; ui.head('Жұмбақтар', 'Табиғат құбылыстары', 'puzzle'); setWeather('day');
    const R3 = [{ k: 'r1', a: 'snow' }, { k: 'r2', a: 'rainbow' }, { k: 'r3', a: 'wind' }];
    await BQ.guide.say('r_intro'); if (!alive(my)) return;
    for (const r of R3) {
      ui.body(`<p class="q"><b>Жұмбақ:</b> ${BQ.guide.t(r.k)}</p>${phBtns()}`);
      ui.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say(r.k) }, { t: 'Құбылыстар', ic: 'sun', fn: phTab }]);
      const done = new Promise((res) => BQ.$$('#kzBody .ph').forEach((b) => (b.onclick = async () => {
        if (!alive(my)) return;
        if (b.dataset.p === r.a) { b.classList.add('ok'); BQ.sfx('ok'); setWeather(r.a); await BQ.guide.say(['ok1']); res(); }
        else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('no1'); setTimeout(() => b.classList.remove('no'), 700); }
      })));
      BQ.guide.say(r.k); await done; if (!alive(my)) return; await BQ.sleep(1500);
    }
    BQ.confetti(); ui.body(`<p class="say">Барлық жұмбақты шештің! Сен — нағыз табиғат зерттеушісісің!</p>${phBtns()}`); bindPh();
  }

  // ---------- 3. Адал азамат ----------
  let litter = [], sel = null;
  function resetLitter() {
    litter.forEach((l) => { park.remove(l.o); W.unpick(l.o); }); litter = []; sel = null;
    LITTER.forEach((L) => { const o = L.make(); o.scale.multiplyScalar(1.7); o.position.set(L.p[0], 0.62, L.p[1]); o.rotation.y = Math.random() * PI; o.traverse((m) => m.isMesh && (m.castShadow = true)); park.add(o); const it = { o, k: L.k }; litter.push(it); W.pick(o, () => pickLitter(it), 'Қоқысты көтер'); });
  }
  function pickLitter(it) {
    if (mode !== 'adal' || it.done) return;
    if (sel && sel !== it) sel.o.position.y = 0.62;
    sel = it; it.o.position.y = 1.4; BQ.sfx('pop');
    $('#adSel') && ($('#adSel').innerHTML = 'Қай жәшікке саламыз? Жәшікті бас!');
  }
  KZ.onBin = async (b) => {
    if (mode !== 'adal' || !sel) { BQ.toast('Алдымен қоқысты бас!', 'hand'); return; }
    const it = sel;
    if (it.k === b.k) {
      sel = null; it.done = true; W.unpick(it.o); BQ.sfx('bin');
      const from = it.o.position.clone(), to = b.g.position.clone().add(new V3(0, 1.9, 0));
      await BQ.anim(0.8, (k) => { it.o.position.lerpVectors(from, to, k); it.o.position.y += Math.sin(k * PI) * 2.2; it.o.scale.setScalar(1.7 * (1 - k * 0.6)); });
      park.remove(it.o); const left = litter.filter((l) => !l.done).length;
      $('#adCnt') && ($('#adCnt').textContent = `${LITTER.length - left} / ${LITTER.length}`);
      if (left) { BQ.guide.say('ad_ok'); $('#adSel') && ($('#adSel').innerHTML = 'Келесі қоқысты бас.'); }
      else { P.sparkles(PARK.clone().add(new V3(0, 2, 0)), 0x9fff8a, 40); BQ.confetti(); brig.act = 'happy'; await BQ.guide.say('ad_clean'); brig.act = 'idle'; situations(); }
    } else { BQ.sfx('no'); BQ.guide.say('ad_no'); it.o.position.y = 0.62; sel = null; }
  };
  function adalTab() {
    run++; mode = 'adal'; ui.tabs(2); ui.head('Адал азамат', 'Таза табиғат · адалдық · мейірім', 'heart'); setWeather('day');
    resetLitter();
    view(PARK.clone().add(new V3(0, 1.2, 1.2)), 22, 0.95, 0.0);
    hopTo(PARK.clone().add(new V3(0, 0.62, -1.5)));
    ui.body(`<p class="say">Саябақта қоқыс шашылып жатыр! Қоқысты бас, содан кейін дұрыс жәшікті бас.</p><div class="bins">${BINS.map((b) => `<div><span class="sw" style="background:${b.css}"></span>${b.t}</div>`).join('')}</div><p id="adSel" class="hint">Қоқысты бас.</p><p class="cnt">Жиналды: <b id="adCnt">0 / ${LITTER.length}</b></p>`);
    ui.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say('ad_intro') }, { t: 'Жағдаяттар', ic: 'chat', fn: situations }]);
    BQ.guide.say('ad_intro');
  }
  async function situations() {
    const my = ++run; mode = 'adal-sit'; ui.head('Адал азамат', 'Қалай істеймін?', 'heart');
    const SIT = [
      { k: 'sit1', o: [{ t: 'Иесіне қайтарамын', ok: 1, ic: 'give' }, { t: 'Өзіме аламын', ic: 'take' }, { t: 'Лақтырып жіберемін', ic: 'throw' }] },
      { k: 'sit2', o: [{ t: 'Тұрғызып, жұбатамын', ok: 1, ic: 'hug' }, { t: 'Күлемін', ic: 'laugh' }, { t: 'Өтіп кетемін', ic: 'walk' }] },
      { k: 'sit3', o: [{ t: 'Шынын айтамын', ok: 1, ic: 'truth' }, { t: 'Жасырамын', ic: 'hide' }, { t: 'Мысықты кінәлаймын', ic: 'cat' }] },
    ];
    const SI = { give: 'hand', take: 'award', throw: 'close', hug: 'heart', laugh: 'chat', walk: 'run', truth: 'check', hide: 'close', cat: 'puzzle' };
    await BQ.guide.say('sit_intro'); if (!alive(my)) return;
    for (const s of SIT) {
      ui.body(`<p class="q"><b>Жағдаят:</b> ${BQ.guide.t(s.k)}</p><div class="opts sit"></div>`);
      ui.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say(s.k) }]);
      const done = new Promise((res) => BQ.shuffle(s.o.slice()).forEach((o) => { const b = BQ.h(`<button class="opt"><i data-i="${SI[o.ic]}"></i><span>${o.t}</span></button>`); BQ.icons(b); b.onclick = async () => {
        if (!alive(my)) return;
        if (o.ok) { b.classList.add('ok'); BQ.sfx('ok'); brig.act = 'happy'; await BQ.guide.say(s.k + '_ok'); brig.act = 'idle'; res(); }
        else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('sit_no'); setTimeout(() => b.classList.remove('no'), 700); }
      }; $('#kzBody .sit').append(b); }));
      BQ.guide.say(s.k); await done; if (!alive(my)) return; await BQ.sleep(600);
    }
    S.adal = true; save(); BQ.confetti(); BQ.sfx('win');
    ui.body(`<div style="text-align:center"><svg viewBox="0 0 120 120" style="width:130px"><path d="M38 70 L28 115 L50 104 L60 118 L66 72Z M82 70 L92 115 L70 104 L60 118 L54 72Z" fill="#0d7a78"/><circle cx="60" cy="52" r="40" fill="#ffc94a" stroke="#fff3c9" stroke-width="4"/><path d="M60 30c-8-10-26-6-24 8 2 12 24 24 24 24s22-12 24-24c2-14-16-18-24-8z" fill="#e84a8a"/></svg><h3 class="medal">«Адал азамат» медалі</h3><p>Адал бол, мейірімді бол, табиғатты аяла!</p></div>`);
    ui.foot([{ t: 'Қайта ойнау', ic: 'replay', fn: adalTab }]);
    await BQ.guide.say('ad_end');
  }

  // ---------- кіру / шығу ----------
  let mode = 'cities', entered = false;
  const TABS = [citiesTab, phTab, adalTab];
  KZ.world = {
    scene, ground: (x, z) => 0.3,
    update(dt, t) {
      baur.userData.rig.update(dt);
      if (skyCur.some((c, i) => Math.abs(c.r - skyGoal[i].r) + Math.abs(c.g - skyGoal[i].g) + Math.abs(c.b - skyGoal[i].b) > 0.004)) { skyCur.forEach((c, i) => c.lerp(skyGoal[i], 0.04)); paintSky(); }
      const wk = weather === 'wind' ? 6 : weather === 'storm' ? 2.5 : 0.8; windK += (wk - windK) * 0.03;
      clouds.children.forEach((c) => { c.position.x += dt * c.userData.v * windK; if (c.position.x > 40) c.position.x = -40; });
      trees.children.forEach((tr) => (tr.rotation.z = Math.sin(t * 3 + tr.userData.ph) * 0.02 * windK));
      CITIES.forEach((c, i) => { c.pin.position.y = Math.sin(t * 2.4 + i) * 0.15 + 0.15; const u = c.lm.userData; if (u.spin) u.spin.rotation.y += dt; if (u.bob) u.bob.position.y = (u.bob === c.lm ? 0 : u.bob.userData.y0 || (u.bob.userData.y0 = u.bob.position.y)) + Math.sin(t * 2 + i) * 0.12; });
      rays.rotation.z += dt * 0.3;
      if (rain.visible) { const p = rain.geometry.attributes.position; for (let i = 0; i < RN; i++) { let y = p.array[i * 6 + 1] - dt * 26; if (y < 0) y += 16; p.array[i * 6 + 1] = y; p.array[i * 6 + 4] = y - 0.6; p.array[i * 6 + 3] = p.array[i * 6] + windK * 0.04; } p.needsUpdate = true; }
      snowK += ((weather === 'snow' ? 1 : 0) - snowK) * 0.01;
      mapTop.emissive.setScalar(snowK * 0.45); mapTop.color.setScalar(1 - snowK * 0.1);
      if (snow.visible) { const p = snow.geometry.attributes.position; for (let i = 0; i < SN; i++) { let y = p.array[i * 3 + 1] - dt * 2.2; if (y < 0) y += 16; p.array[i * 3 + 1] = y; p.array[i * 3] += Math.sin(t + i) * dt * 0.4; } p.needsUpdate = true; }
      if (weather === 'storm') {
        flashT -= dt;
        if (flashT < 0) { flashT = BQ.rnd(2.2, 4.5); bolt.geometry.dispose(); bolt.geometry = boltGeo(); bolt.visible = true; hemi.intensity = 2.4; setTimeout(() => { bolt.visible = false; hemi.intensity = 0.35; }, 160); setTimeout(() => BQ.sfx('thunder'), 500); }
      } else bolt.visible = false;
      if (kite.visible) { kite.position.set(px(71.4) + 4 + Math.sin(t * 1.3) * 2, 9 + Math.sin(t * 2.1) * 1.2, pz(51.1)); kite.rotation.set(0.2, Math.sin(t) * 0.4, Math.sin(t * 1.7) * 0.3); }
      sun.position.set(W.camCtl.target.x - 30, 60, W.camCtl.target.z + 30); sun.target.position.copy(W.camCtl.target);
    },
  };
  KZ.enter = function () {
    W.alt = KZ.world; stars();
    if (!entered) { entered = true; setWeather('day'); W.look(new V3(1, 46, 46), new V3(1, 0, 4)); }
    TABS[mode === 'ph' ? 1 : mode.startsWith('adal') ? 2 : 0]();
  };
  KZ.leave = function () { run++; W.alt = null; };
  document.addEventListener('DOMContentLoaded', () => { BQ.$$('#kzTabs button').forEach((b, i) => (b.onclick = () => { BQ.sfx('click'); TABS[i](); })); });
  KZ.tab = (i) => TABS[i]();
  KZ.visit = visit; KZ.showPh = showPh; KZ.situations = situations;
  KZ.ms = Math.round(performance.now() - t0);
})();
