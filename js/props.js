// 3D заттар: киіз үй, қақпа, белгі тақтасы, себет, алма, әріп тастары, дабыл, көпір, тәжірибе ыдыстары, пішіндер, жүректер.
(function () {
  const T = THREE, PI = Math.PI, W = BQ.W, add = BQ.add, std = BQ.std, G = BQ.G;
  const P = (BQ.P = {});

  // ---------- мәтін тақтасы (canvas) ----------
  P.label = function (text, o = {}) {
    o = Object.assign({ w: 512, h: 160, bg: '#fff7e6', fg: '#1d2a57', border: '#d6a43a', font: '800 64px Nunito, sans-serif', r: 40, sw: 2.6 }, o);
    const c = BQ.canvas(o.w, o.h, (g, w, h) => {
      g.fillStyle = o.bg; g.strokeStyle = o.border; g.lineWidth = 10;
      g.beginPath(); g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, o.r) : g.rect(6, 6, w - 12, h - 12); g.fill(); g.stroke();
      g.fillStyle = o.fg; g.font = o.font; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = String(text).split('\n'); lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * parseInt(o.font.match(/(\d+)px/)[1]) * 1.05));
    });
    const m = new T.Mesh(new T.PlaneGeometry(o.sw, (o.sw * o.h) / o.w), new T.MeshBasicMaterial({ map: BQ.tex(c), transparent: true, side: T.DoubleSide }));
    return m;
  };
  P.sprite = function (text, o = {}) {
    const m = P.label(text, o); const s = new T.Sprite(new T.SpriteMaterial({ map: m.material.map, depthTest: o.depthTest !== false }));
    s.scale.set(m.geometry.parameters.width, m.geometry.parameters.height, 1); return s;
  };

  // ---------- киіз үй ----------
  P.yurt = function (o = {}) {
    o = Object.assign({ r: 3, felt: '#f7f1e3', band: '#c8344a', bandFg: '#f2d27a', door: '#c0392b', roof: '#efe6d2' }, o);
    const g = new T.Group(), r = o.r, wallH = r * 0.62;
    const feltM = new T.MeshPhysicalMaterial({ color: o.felt, roughness: 0.95, sheen: 0.7, sheenColor: new T.Color('#ffffff') });
    const wall = add(g, new T.CylinderGeometry(r, r * 1.02, wallH, 64, 1, true), feltM, 0, wallH / 2, 0); wall.receiveShadow = true;
    const roofG = new T.CylinderGeometry(r * 0.28, r * 1.04, r * 0.62, 64, 1, true);
    add(g, roofG, new T.MeshPhysicalMaterial({ color: o.roof, roughness: 0.95, sheen: 0.6, sheenColor: new T.Color('#fff') }), 0, wallH + r * 0.29, 0);
    const bm = BQ.bandMats(o.band, o.bandFg, 14);
    add(g, new T.CylinderGeometry(r * 1.025, r * 1.03, wallH * 0.22, 64, 1, true), std(0xffffff, { map: bm.map, metalnessMap: bm.mm, metalness: 0.7, roughness: 0.5 }), 0, wallH * 0.86, 0);
    add(g, new T.CylinderGeometry(r * 1.045, r * 1.05, wallH * 0.12, 64, 1, true), std(0xffffff, { map: bm.map, roughness: 0.6 }), 0, wallH + r * 0.05, 0);
    // шаңырақ
    const sh = add(g, new T.TorusGeometry(r * 0.28, r * 0.035, 10, 40), std(0xb07a3c, { roughness: 0.6 }), 0, wallH + r * 0.6, 0); sh.rotation.x = PI / 2;
    for (let i = 0; i < 3; i++) { const b = add(g, G.cyl(r * 0.018, r * 0.018, r * 0.56, 8), std(0xb07a3c), 0, wallH + r * 0.62, 0); b.rotation.z = PI / 2; b.rotation.y = (i * PI) / 3; }
    add(g, new T.CylinderGeometry(r * 0.26, r * 0.26, 0.02, 32), new T.MeshStandardMaterial({ color: 0xf8f3e8, roughness: 1 }), 0, wallH + r * 0.6, 0);
    // есік
    const doorTex = BQ.tex(BQ.canvas(256, 384, (c, w, h) => {
      c.fillStyle = o.door; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2d27a'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24); c.beginPath(); c.moveTo(w / 2, 12); c.lineTo(w / 2, h - 12); c.stroke();
      BQ.ornament(c, w * 0.27, h * 0.33, 2.2, '#f2d27a', 7); BQ.ornament(c, w * 0.73, h * 0.33, 2.2, '#f2d27a', 7); BQ.ornament(c, w * 0.27, h * 0.7, 2.2, '#f2d27a', 7); BQ.ornament(c, w * 0.73, h * 0.7, 2.2, '#f2d27a', 7);
    }));
    const door = new T.Group(); door.position.set(0, 0, r * 0.99); g.add(door);
    add(door, new T.BoxGeometry(r * 0.5, wallH * 0.9, 0.12), std(0xffffff, { map: doorTex, roughness: 0.5 }), 0, wallH * 0.45, 0.02);
    add(door, new T.BoxGeometry(r * 0.58, 0.1, 0.18), std(0x8a5a2b), 0, wallH * 0.92, 0.03);
    g.userData = { wall, door, feltM };
    g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return g;
  };

  // ---------- белгі бағаны ----------
  P.sign = function (n, title, col) {
    const g = new T.Group(); const wood = std(0x8a5a2b, { roughness: 0.8 });
    add(g, G.cyl(0.12, 0.15, 3.2, 10), wood, 0, 1.6, 0);
    const disc = BQ.tex(BQ.canvas(256, 256, (c) => { c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(128, 128, 124, 0, PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(128, 128, 104, 0, PI * 2); c.fill(); c.strokeStyle = '#f6d77c'; c.lineWidth = 10; c.stroke(); c.fillStyle = '#fff'; c.font = '900 130px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 128, 138); }));
    const d = add(g, new T.CylinderGeometry(0.62, 0.62, 0.1, 40), [std(0xd6a43a, { metalness: 0.6, roughness: 0.4 }), std(0xffffff, { map: disc }), std(0xffffff, { map: disc })], 0, 3.4, 0); d.rotation.x = PI / 2;
    const lb = P.label(title, { sw: 2.8, font: '800 54px Nunito, sans-serif', h: 130 }); lb.position.set(0, 2.45, 0.12); g.add(lb);
    const lb2 = lb.clone(); lb2.position.z = -0.12; lb2.rotation.y = PI; g.add(lb2);
    return g;
  };

  // ---------- себет ----------
  P.basket = function (r = 1) {
    const g = new T.Group();
    const weave = BQ.tex(BQ.canvas(256, 64, (c, w, h) => { c.fillStyle = '#b98345'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) { c.fillStyle = (x / 16 + y / 8) % 2 ? '#d8a865' : '#9b6a34'; c.fillRect(x, y, 15, 7); } }), [4, 2]);
    const prof = [new T.Vector2(0, 0), new T.Vector2(r * 0.7, 0.02), new T.Vector2(r * 0.95, r * 0.3), new T.Vector2(r * 1.05, r * 0.55), new T.Vector2(r * 1.0, r * 0.56), new T.Vector2(r * 0.9, r * 0.32), new T.Vector2(r * 0.66, r * 0.08), new T.Vector2(0, r * 0.08)];
    add(g, new T.LatheGeometry(prof, 48), std(0xffffff, { map: weave, roughness: 0.85, side: T.DoubleSide }));
    add(g, new T.TorusGeometry(r * 1.04, r * 0.06, 10, 48), std(0xc79552, { roughness: 0.7 }), 0, r * 0.56, 0).rotation.x = PI / 2;
    const bt = BQ.bandMats('#0d7a78', '#f2d27a', 10);
    add(g, new T.CylinderGeometry(r * 1.0, r * 0.94, r * 0.14, 48, 1, true), std(0xffffff, { map: bt.map, metalnessMap: bt.mm, metalness: 0.8, roughness: 0.4 }), 0, r * 0.42, 0);
    return g;
  };
  // ---------- алма ----------
  const appleGeo = (() => { const pts = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI; const r = Math.sin(a) * (1 + 0.12 * Math.sin(a * 2)) * (1 - 0.18 * Math.pow(Math.cos(a), 8)); pts.push(new T.Vector2(Math.max(0.001, r), -Math.cos(a) * 0.92 + (a < 0.25 ? 0.12 * (1 - a / 0.25) * -1 : 0))); } return new T.LatheGeometry(pts, 32); })();
  P.apple = function (s = 0.3, col = 0xd8232a) {
    const g = new T.Group();
    add(g, appleGeo, new T.MeshPhysicalMaterial({ color: col, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3 }), 0, 0, 0, s);
    add(g, G.cyl(0.02, 0.025, 0.22, 6), std(0x5a3a1a), 0, s * 1.0, 0).rotation.z = 0.2;
    const leaf = add(g, G.sph(0.08, 12, 8), std(0x4caf3a, { roughness: 0.6 }), 0.07, s * 1.05, 0, 1.4, 0.25, 0.7); leaf.rotation.z = -0.5;
    return g;
  };
  P.banana = function () {
    const g = new T.Group(); const curve = new T.CatmullRomCurve3([new T.Vector3(-0.5, 0.25, 0), new T.Vector3(-0.2, -0.05, 0), new T.Vector3(0.2, -0.05, 0), new T.Vector3(0.5, 0.25, 0)]);
    const tg = new T.TubeGeometry(curve, 40, 0.13, 16); const p = tg.attributes.position;
    add(g, tg, new T.MeshPhysicalMaterial({ color: 0xf6d23a, roughness: 0.4, clearcoat: 0.4 }));
    add(g, G.sph(0.06, 8, 6), std(0x4a3a1a), 0.52, 0.28, 0); add(g, G.cyl(0.05, 0.07, 0.16, 8), std(0x8a7a2a), -0.56, 0.32, 0).rotation.z = 0.8;
    return g;
  };
  P.pear = function () {
    const g = new T.Group(); const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24); const y = -0.5 + a * 1.2; const r = a < 0.55 ? Math.sin((a / 0.55) * PI * 0.5 + 0.0) * 0.5 : 0.5 - (a - 0.55) * 0.75; pts.push(new T.Vector2(Math.max(0.001, a === 1 ? 0.001 : r * (1 - Math.pow(a, 12))), y)); }
    add(g, new T.LatheGeometry(pts, 32), new T.MeshPhysicalMaterial({ color: 0xb9cf3a, roughness: 0.45, clearcoat: 0.4 }));
    add(g, G.cyl(0.025, 0.03, 0.25, 6), std(0x5a3a1a), 0, 0.78, 0).rotation.z = 0.25;
    return g;
  };
  P.honey = function () {
    const g = new T.Group(); const pts = [new T.Vector2(0.001, 0), new T.Vector2(0.4, 0.02), new T.Vector2(0.52, 0.3), new T.Vector2(0.45, 0.62), new T.Vector2(0.32, 0.7), new T.Vector2(0.34, 0.8), new T.Vector2(0.001, 0.8)];
    add(g, new T.LatheGeometry(pts, 32), new T.MeshPhysicalMaterial({ color: 0xe8a020, roughness: 0.2, transmission: 0.3, clearcoat: 1 }));
    const lb = P.label('БАЛ', { w: 256, h: 120, sw: 0.6, font: '900 70px Nunito' }); lb.position.set(0, 0.35, 0.5); g.add(lb);
    return g;
  };

  // ---------- әріп тасы ----------
  P.letterBlock = function (ch, col) {
    const tx = BQ.tex(BQ.canvas(256, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#f3e0b8'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#d6a43a'; c.lineWidth = 14; c.strokeRect(10, 10, 236, 236); c.fillStyle = col; c.font = '700 170px Lora, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 128, 140); }));
    const m = new T.Mesh(new (T.BoxGeometry)(1.1, 1.1, 1.1, 1, 1, 1), new T.MeshPhysicalMaterial({ map: tx, roughness: 0.35, clearcoat: 0.6 }));
    m.castShadow = true; return m;
  };

  // ---------- дабыл (барабан) ----------
  P.drum = function () {
    const g = new T.Group(); const bm = BQ.bandMats('#a8322d', '#f2d27a', 8);
    add(g, new T.CylinderGeometry(0.9, 0.9, 0.9, 48, 1, true), std(0xffffff, { map: bm.map, metalnessMap: bm.mm, metalness: 0.6, roughness: 0.45 }), 0, 0.45, 0);
    const skin = add(g, new T.CylinderGeometry(0.88, 0.88, 0.03, 48), new T.MeshPhysicalMaterial({ color: 0xf6ead0, roughness: 0.6, sheen: 0.5 }), 0, 0.91, 0);
    [0.02, 0.9].forEach((y) => add(g, new T.TorusGeometry(0.91, 0.05, 10, 48), std(0x6b3a17), 0, y, 0).rotation.x = PI / 2);
    g.userData.skin = skin; return g;
  };

  // ---------- 3D пішіндер ----------
  P.shape = function (kind) {
    const mats = { circle: 0x2f6fe0, tri: 0xf6c62a, sq: 0xe13a2f, rect: 0x2fae4a, oval: 0x8a3fd6 };
    const mat = new T.MeshPhysicalMaterial({ color: mats[kind], roughness: 0.3, clearcoat: 0.8 });
    let geo;
    if (kind === 'circle') geo = new T.CylinderGeometry(0.75, 0.75, 0.3, 48);
    else if (kind === 'tri') geo = new T.CylinderGeometry(0.85, 0.85, 0.3, 3);
    else if (kind === 'sq') geo = new T.BoxGeometry(1.2, 0.3, 1.2);
    else if (kind === 'rect') geo = new T.BoxGeometry(1.9, 0.3, 1.0);
    else { geo = new T.CylinderGeometry(0.75, 0.75, 0.3, 48); geo.scale(1.45, 1, 0.85); }
    const m = new T.Mesh(geo, mat); m.rotation.x = PI / 2; if (kind === 'tri') m.rotation.y = PI / 2; m.castShadow = true;
    const g = new T.Group(); g.add(m); return g;
  };

  // ---------- жүрек ----------
  const heartGeo = (() => { const s = new T.Shape(); s.moveTo(0, 0.25); s.bezierCurveTo(0, 0.5, -0.5, 0.5, -0.5, 0.15); s.bezierCurveTo(-0.5, -0.15, -0.1, -0.3, 0, -0.5); s.bezierCurveTo(0.1, -0.3, 0.5, -0.15, 0.5, 0.15); s.bezierCurveTo(0.5, 0.5, 0, 0.5, 0, 0.25); const g = new T.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 20 }); g.center(); return g; })();
  P.heart = (col = 0xff4a6a) => { const m = new T.Mesh(heartGeo, new T.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 1, emissive: col, emissiveIntensity: 0.15 })); m.castShadow = true; return m; };
  // жүректер ұшыру
  P.burst = function (pos, n = 8, col) {
    for (let i = 0; i < n; i++) {
      const h = P.heart(col || [0xff4a6a, 0xff86a8, 0xffc04a][i % 3]); h.scale.setScalar(0.35); h.position.copy(pos); W.scene.add(h);
      const v = new T.Vector3(BQ.rnd(-1, 1), BQ.rnd(1.5, 3), BQ.rnd(-1, 1));
      BQ.anim(1.6, (k) => { h.position.set(pos.x + v.x * k * 2, pos.y + v.y * k * 1.5, pos.z + v.z * k * 2); h.rotation.y = k * 6; h.scale.setScalar(0.35 * (1 - k * 0.6)); }, BQ.ease.out).then(() => W.scene.remove(h));
    }
  };
  P.sparkles = function (pos, col = 0xffe27a, n = 16) {
    const m = new T.MeshBasicMaterial({ color: col, transparent: true });
    for (let i = 0; i < n; i++) {
      const s = new T.Mesh(new T.OctahedronGeometry(0.09), m); s.position.copy(pos); W.scene.add(s);
      const v = new T.Vector3().randomDirection().multiplyScalar(BQ.rnd(1, 2.5)); v.y = Math.abs(v.y) + 0.5;
      BQ.anim(1.1, (k) => { s.position.set(pos.x + v.x * k, pos.y + v.y * k - k * k, pos.z + v.z * k); m.opacity = 1 - k; s.rotation.y = k * 8; }, BQ.ease.out).then(() => W.scene.remove(s));
    }
  };

  // ---------- орындық, қоршау ----------
  P.fence = function (a, b, h = 1.1) {
    const g = new T.Group(), wood = std(0x9a6a3a, { roughness: 0.85 }), len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.round(len / 2));
    for (let i = 0; i <= n; i++) { const x = BQ.lerp(a.x, b.x, i / n), z = BQ.lerp(a.z, b.z, i / n); add(g, new T.BoxGeometry(0.18, h, 0.18), wood, x, W.h(x, z) + h / 2, z); }
    [0.4, 0.85].forEach((k) => { const m = add(g, new T.BoxGeometry(len, 0.1, 0.08), wood, (a.x + b.x) / 2, W.h((a.x + b.x) / 2, (a.z + b.z) / 2) + h * k, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); });
    return g;
  };
  P.stump = function (r = 0.6, h = 0.6) {
    const g = new T.Group(); add(g, G.cyl(r, r * 1.15, h, 20), std(0x7a5233, { roughness: 0.9 }), 0, h / 2, 0);
    const rings = BQ.tex(BQ.canvas(128, 128, (c) => { c.fillStyle = '#e8c48a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#b8874a'; c.lineWidth = 2; for (let r2 = 6; r2 < 64; r2 += 7) { c.beginPath(); c.arc(64, 64, r2, 0, PI * 2); c.stroke(); } }));
    add(g, new T.CircleGeometry(r * 0.98, 24), std(0xffffff, { map: rings }), 0, h + 0.005, 0).rotation.x = -PI / 2;
    return g;
  };
  P.table = function (w = 2.4, d = 1.4, h = 1.0) {
    const g = new T.Group(), wood = std(0xb07a44, { roughness: 0.6 });
    add(g, new T.BoxGeometry(w, 0.1, d), wood, 0, h, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(g, new T.BoxGeometry(0.1, h, 0.1), wood, a * (w / 2 - 0.15), h / 2, b * (d / 2 - 0.15)));
    const cl = BQ.bandMats('#0d7a78', '#f2d27a', 12);
    add(g, new T.BoxGeometry(w + 0.02, 0.18, d + 0.02), std(0xffffff, { map: cl.map }), 0, h - 0.12, 0);
    return g;
  };
  P.glass = function () {
    const g = new T.Group();
    const glassM = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.92, thickness: 0.2, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false });
    add(g, new T.CylinderGeometry(0.62, 0.55, 1.7, 48, 1, true), glassM, 0, 0.85, 0).castShadow = false;
    const water = add(g, new T.CylinderGeometry(0.58, 0.53, 1.25, 48), new T.MeshPhysicalMaterial({ color: 0x9fd6f2, roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0.66, 0); water.castShadow = false;
    add(g, new T.CylinderGeometry(0.56, 0.56, 0.04, 48), std(0xdbe8f0, { roughness: 0.2, transparent: true, opacity: 0.5 }), 0, 0.02, 0);
    g.userData.water = water; return g;
  };
  P.foamCloud = function () {
    const g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, emissive: 0xeaf2ff, emissiveIntensity: 0.25 });
    const bg = W.blobGeo(9, 2);
    for (let i = 0; i < 9; i++) { const s = add(g, bg, m, BQ.rnd(-0.35, 0.35), BQ.rnd(0, 0.35), BQ.rnd(-0.35, 0.35), BQ.rnd(0.22, 0.34)); }
    g.userData.mat = m; return g;
  };
  P.dropper = function () {
    const g = new T.Group();
    add(g, G.cyl(0.07, 0.07, 0.8, 16), new T.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.8, roughness: 0.05, transparent: true, opacity: 0.6 }), 0, 0.4, 0);
    add(g, G.cyl(0.07, 0.015, 0.2, 16), new T.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.8, transparent: true, opacity: 0.6 }), 0, -0.1, 0);
    add(g, G.cyl(0.05, 0.05, 0.5, 16), std(0x2a7fe0, { roughness: 0.4 }), 0, 0.33, 0);
    add(g, G.sph(0.13, 16, 12), std(0x2a5fd0, { roughness: 0.35 }), 0, 0.88, 0, 1, 1.4, 1);
    return g;
  };
  P.can = function () {
    const g = new T.Group(); const lb = BQ.tex(BQ.canvas(256, 128, (c) => { c.fillStyle = '#e8f4ff'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#2a7fe0'; c.fillRect(0, 40, 256, 48); c.fillStyle = '#fff'; c.font = '800 34px Nunito'; c.textAlign = 'center'; c.fillText('КӨБІК', 128, 76); }));
    add(g, G.cyl(0.25, 0.25, 0.9, 32), std(0xffffff, { map: lb, metalness: 0.5, roughness: 0.3 }), 0, 0.45, 0);
    add(g, G.cyl(0.18, 0.25, 0.15, 32), std(0xcfd6de, { metalness: 0.9, roughness: 0.25 }), 0, 0.97, 0);
    add(g, G.cyl(0.05, 0.05, 0.14, 12), std(0x2a7fe0), 0.04, 1.1, 0);
    return g;
  };
  P.bottle = function (col = 0x1f6fe8) {
    const g = new T.Group();
    add(g, new T.LatheGeometry([new T.Vector2(0.001, 0), new T.Vector2(0.28, 0), new T.Vector2(0.3, 0.5), new T.Vector2(0.12, 0.72), new T.Vector2(0.1, 0.9), new T.Vector2(0.001, 0.9)], 32), new T.MeshPhysicalMaterial({ color: col, roughness: 0.1, transmission: 0.4, clearcoat: 1 }));
    return g;
  };
  P.plank = function (col, orn) {
    const g = new T.Group();
    const mat = orn ? (() => { const b = BQ.bandMats('#' + new T.Color(col).getHexString(), '#f6e3a0', 3); return std(0xffffff, { map: b.map, roughness: 0.45 }); })() : new T.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5 });
    const m = add(g, new T.BoxGeometry(1.0, 0.32, 4.2), [mat, mat, mat, mat, mat, mat]);
    [-0.25, 0.25].forEach((x) => [-1.5, -0.5, 0.5, 1.5].forEach((z) => add(g, G.cyl(0.11, 0.11, 0.12, 16), new T.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5 }), x, 0.2, z)));
    return g;
  };
})();
