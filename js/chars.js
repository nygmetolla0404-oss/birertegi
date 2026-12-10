// 3D кейіпкерлер: Бауырсақ, балалар (Ару, Алтай), Ата, Әже, Қоян, Аю, Қасқыр, Түлкі.
// Әр кейіпкер: { root, rig } ; rig.act = 'idle'|'walk'|'wave'|'jump'|'march'|'rise'|'balance'|'turn'|'clap'|'scared'|'hug'
(function () {
  const T = THREE, PI = Math.PI;
  // ---------- шу (noise) ----------
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function vnoise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const L = (a, b, t) => a + (b - a) * t;
    const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
  }
  const fbm = (x, y, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
  BQ.noise = vnoise; BQ.fbm = fbm;

  const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0 }, o));
  const phys = (c, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.7, metalness: 0 }, o));
  function add(parent, geo, mat, x = 0, y = 0, z = 0, sx, sy, sz) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
    if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
    m.castShadow = true; m.receiveShadow = false; parent.add(m); return m;
  }
  const G = {
    sph: (r = 1, w = 32, h = 24) => new T.SphereGeometry(r, w, h),
    cyl: (a, b, h, s = 24) => new T.CylinderGeometry(a, b, h, s),
    cap: (r, l) => new T.CapsuleGeometry ? new T.CapsuleGeometry(r, l, 8, 16) : new T.CylinderGeometry(r, r, l + r * 2, 16),
  };
  BQ.G = G; BQ.std = std; BQ.add = add;

  // ---------- текстуралар ----------
  const eyeTex = {};
  function eyeMap(iris = '#6b3a14', iris2 = '#c98a3a') {
    const k = iris + iris2; if (eyeTex[k]) return eyeTex[k];
    const c = BQ.canvas(512, 256, (g) => {
      g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, 512, 256);
      const cx = 128, cy = 128;
      const gr = g.createRadialGradient(cx, cy, 6, cx, cy, 48); gr.addColorStop(0, iris2); gr.addColorStop(0.65, iris); gr.addColorStop(1, '#24120a');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 48, 0, PI * 2); g.fill();
      g.fillStyle = '#0b0705'; g.beginPath(); g.arc(cx, cy, 24, 0, PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 14, cy - 18, 11, 0, PI * 2); g.fill();
      g.globalAlpha = 0.85; g.beginPath(); g.arc(cx + 14, cy + 14, 5, 0, PI * 2); g.fill(); g.globalAlpha = 1;
      // қабақ көлеңкесі
      const sh = g.createLinearGradient(0, 0, 0, 90); sh.addColorStop(0, 'rgba(120,80,60,.35)'); sh.addColorStop(1, 'rgba(120,80,60,0)'); g.fillStyle = sh; g.fillRect(0, 0, 512, 90);
    });
    return (eyeTex[k] = BQ.tex(c));
  }
  let blushT; const blush = () => blushT || (blushT = BQ.tex(BQ.canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,110,110,.75)'); r.addColorStop(1, 'rgba(255,110,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); })));
  let poreT; const pores = () => poreT || (poreT = (() => { const c = BQ.canvas(512, 256, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 5200; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = Math.random() * 2.4 + 0.4; g.fillStyle = Math.random() < 0.6 ? 'rgba(40,40,40,.55)' : 'rgba(220,220,220,.5)'; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); } }); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })());
  let furT; const furBump = () => furT || (furT = (() => { const c = BQ.canvas(256, 256, (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); g.lineWidth = 1.2; for (let i = 0; i < 2600; i++) { const x = Math.random() * 256, y = Math.random() * 256; g.strokeStyle = Math.random() < 0.5 ? 'rgba(20,20,20,.35)' : 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + BQ.rnd(-2, 2), y + BQ.rnd(4, 9)); g.stroke(); } }); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); return t; })());

  // ою-өрнекті жолақ (тақия, етік, кереге)
  const bandCache = {};
  function bandMats(bg, fg, n = 8) {
    const k = bg + fg + n; if (bandCache[k]) return bandCache[k];
    const col = BQ.ornBand(1024, 128, bg, fg, { n, lw: 5 });
    const mask = BQ.ornBand(1024, 128, '#000', '#fff', { n, lw: 5 });
    const map = BQ.tex(col), mm = new T.CanvasTexture(mask);
    return (bandCache[k] = { map, mm });
  }
  BQ.bandMats = bandMats;

  // ---------- ортақ бөлшектер ----------
  function makeEye(parent, x, y, z, r, iris, iris2) {
    const piv = new T.Group(); piv.position.set(x, y, z); parent.add(piv);
    const m = add(piv, G.sph(r, 40, 28), std(0xffffff, { map: eyeMap(iris, iris2), roughness: 0.12 }));
    // текстурадағы қарашық u=0.25 нүктесінде, яғни +Z бағытына қарайды
    m.scale.z = 0.75; m.castShadow = false;
    return piv;
  }
  function makeBlush(parent, x, y, z, r = 0.16) {
    const m = new T.Mesh(new T.CircleGeometry(r, 24), new T.MeshBasicMaterial({ map: blush(), transparent: true, depthWrite: false }));
    m.position.set(x, y, z); m.lookAt(x * 3, y * 3, z * 3 + 0.0001); m.position.multiplyScalar(1.0); parent.add(m); return m;
  }
  function makeMouth(parent, x, y, z, w = 0.12, col = 0x5a1a12) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    const smile = add(g, new T.TorusGeometry(w, w * 0.18, 8, 24, PI), std(col, { roughness: 0.5 }));
    smile.rotation.z = PI; smile.castShadow = false;
    const open = add(g, G.sph(1, 24, 16), std(0x6e1712, { roughness: 0.4 }), 0, -w * 0.45, -0.02, w * 1.05, 0.02, w * 0.5);
    const tongue = add(open, G.sph(0.5, 16, 12), std(0xe8737a), 0, -0.55, 0.25, 0.7, 0.35, 0.6);
    open.castShadow = tongue.castShadow = false;
    return { g, smile, open, w };
  }
  function mouthUpdate(M, lip, mood) {
    const sad = mood === 'sad' || mood === 'scared';
    M.smile.rotation.z = sad ? 0 : PI;
    M.smile.position.y = sad ? -M.w * 0.9 : 0;
    const o = mood === 'scared' ? 0.35 : lip;
    M.open.visible = o > 0.04;
    M.open.scale.y = M.w * (0.15 + o * 0.95);
    M.smile.scale.set(1 - o * 0.25, 1, 1);
  }

  // ---------- Негізгі «rig» ----------
  function Rig(o) {
    Object.assign(this, { act: 'idle', mood: 'happy', voices: [], t: Math.random() * 10, blinkT: 2 + Math.random() * 3, speed: 0, look: 0 }, o);
  }
  Rig.prototype.talking = function () { return BQ.speaking && this.voices.indexOf(BQ.speaker) >= 0; };
  Rig.prototype.blink = function (dt, eyes) {
    this.blinkT -= dt; let s = 1;
    if (this.blinkT < 0) { s = Math.max(0.08, Math.abs(this.blinkT + 0.08) / 0.08); if (this.blinkT < -0.16) this.blinkT = 2 + Math.random() * 3.5; }
    const big = this.mood === 'scared' ? 1.15 : 1;
    eyes.forEach((e) => e.scale.set(big, s * big, big));
  };

  // =============================================================
  //                         БАУЫРСАҚ
  // =============================================================
  BQ.makeBaursak = function () {
    const root = new T.Group(), inner = new T.Group(), body = new T.Group();
    root.add(inner); inner.add(body); body.position.y = 1.43;
    // қамыр денесі: шу арқылы бұдырлы, түсі әркелкі
    const geo = new T.SphereGeometry(1, 128, 96), p = geo.attributes.position, cols = [];
    const ca = new T.Color('#e88a26'), cb = new T.Color('#9c4a10'), cc = new T.Color('#f9b24a'), tmp = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n1 = fbm(x * 2.2 + 3, y * 2.2, z * 2.2, 4), n2 = vnoise(x * 14, y * 14, z * 14);
      const d = (n1 - 0.5) * 0.09 + (n2 - 0.5) * 0.022;
      const k = 1 + d; p.setXYZ(i, x * k, y * k * 0.97, z * k);
      tmp.copy(ca).lerp(cb, BQ.clamp((0.55 - n1) * 2.2 + (n2 > 0.78 ? 0.35 : 0), 0, 0.85)).lerp(cc, BQ.clamp((n1 - 0.62) * 2, 0, 0.5));
      if (y < -0.6) tmp.lerp(cb, (-0.6 - y) * 0.6);
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const dough = phys(0xffffff, { vertexColors: true, roughness: 0.58, bumpMap: pores(), bumpScale: 0.018, clearcoat: 0.22, clearcoatRoughness: 0.5, sheen: 0.35, sheenColor: new T.Color('#ff9a3a'), sheenRoughness: 0.6 });
    const bm = add(body, geo, dough);
    const limbM = phys(0xd8741c, { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    // бет
    const face = new T.Group(); body.add(face);
    const eyes = [makeEye(face, -0.3, 0.2, 0.83, 0.2), makeEye(face, 0.3, 0.2, 0.83, 0.2)];
    const browM = std(0x6b3510, { roughness: 0.7 });
    const brows = [-1, 1].map((s) => { const b = add(face, new T.TorusGeometry(0.15, 0.03, 8, 16, 1.5), browM, s * 0.31, 0.44, 0.86); b.rotation.z = PI / 2 - 0.75; b.userData.s = s; return b; });
    add(face, G.sph(0.085, 20, 14), limbM, 0, 0.02, 1.0);
    makeBlush(face, -0.55, -0.07, 0.84, 0.17); makeBlush(face, 0.55, -0.07, 0.84, 0.17);
    const mouth = makeMouth(face, 0, -0.24, 0.98, 0.13);
    // тақия
    const hat = new T.Group(); hat.position.set(0, 0.7, -0.1); hat.rotation.set(-0.26, 0, 0.06); body.add(hat);
    const bmats = bandMats('#0b4a2e', '#e9c25a', 9);
    const side = add(hat, new T.CylinderGeometry(0.8, 0.86, 0.44, 72, 1, true), std(0xffffff, { map: bmats.map, metalnessMap: bmats.mm, metalness: 1, roughness: 0.42, side: T.DoubleSide }));
    const velvet = phys(0x0b4a2e, { roughness: 0.85, sheen: 1, sheenColor: new T.Color('#3fbf86'), sheenRoughness: 0.4 });
    add(hat, new T.SphereGeometry(0.8, 64, 16, 0, PI * 2, 0, PI / 2), velvet, 0, 0.21, 0, 1, 0.34, 1);
    add(hat, new T.TorusGeometry(0.86, 0.035, 8, 72), std(0xe2b24a, { metalness: 1, roughness: 0.3 }), 0, -0.22, 0).rotation.x = PI / 2;
    add(hat, new T.TorusGeometry(0.8, 0.03, 8, 72), std(0xe2b24a, { metalness: 1, roughness: 0.3 }), 0, 0.22, 0).rotation.x = PI / 2;
    // қолдар
    const arms = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.9, -0.08, 0.05); body.add(piv);
      const curve = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(s * 0.2, -0.16, 0.03), new T.Vector3(s * 0.32, -0.42, 0.08)]);
      add(piv, new T.TubeGeometry(curve, 16, 0.095, 12), limbM);
      const hand = new T.Group(); hand.position.set(s * 0.34, -0.5, 0.1); piv.add(hand);
      add(hand, G.sph(0.17, 24, 16), limbM, 0, 0, 0, 1, 0.85, 0.62);
      add(hand, G.sph(0.06, 16, 12), limbM, s * -0.1, 0.05, 0.05);
      [-0.06, 0, 0.06].forEach((fx, i) => add(hand, G.cap(0.032, 0.08), limbM, fx, -0.13, 0.01 * i).rotation.z = fx * 1.5);
      return piv;
    });
    // аяқтар + алтын етік
    const gold = std(0xe9b44c, { metalness: 1, roughness: 0.26 });
    const shoeB = bandMats('#c99633', '#fff0b0', 6);
    const shoeM = std(0xffffff, { map: shoeB.map, metalness: 1, roughness: 0.3 });
    const legs = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.33, -0.86, 0.02); body.add(piv);
      add(piv, G.cyl(0.11, 0.1, 0.46, 16), limbM, 0, -0.2, 0);
      const shoe = new T.Group(); shoe.position.set(0, -0.48, 0.07); piv.add(shoe);
      add(shoe, G.sph(0.24, 36, 20), gold, 0, 0.05, 0.04, 1, 0.8, 1.35);
      add(shoe, new T.CylinderGeometry(0.245, 0.245, 0.08, 36, 1, true), shoeM, 0, 0.02, 0.04, 1, 1, 1.45);
      add(shoe, G.cyl(0.25, 0.25, 0.035, 36), std(0xa8771f, { metalness: 0.8, roughness: 0.4 }), 0, -0.11, 0.04, 1, 1, 1.45);
      return piv;
    });
    root.scale.setScalar(0.62);
    const rig = new Rig({ voices: ['b', 'nar'], eyes, brows, mouth, arms, legs, body, inner, face, hat, baseY: 1.43 });
    rig.update = function (dt) {
      const t = (this.t += dt), a = this.act;
      this.blink(dt, eyes);
      let by = this.baseY + Math.sin(t * 2.2) * 0.02, rx = 0, rz = 0, ry = 0;
      let aL = 0.15 + Math.sin(t * 1.7) * 0.05, aR = 0.15 + Math.sin(t * 1.7 + 1) * 0.05, aLx = 0, aRx = 0, lL = 0, lR = 0;
      const talk = this.talking();
      if (a === 'walk' || a === 'march') {
        const ph = t * (a === 'march' ? 7 : 9);
        lL = Math.sin(ph) * (a === 'march' ? 0.9 : 0.6); lR = -lL; by += Math.abs(Math.sin(ph)) * 0.1; rx = 0.08;
        aLx = -lL * 0.6; aRx = lL * 0.6; aL = 0.35; aR = 0.35;
        if (a === 'march') { lL = Math.max(0, Math.sin(ph)) * -1.2; lR = Math.max(0, -Math.sin(ph)) * -1.2; }
        if (a === 'walk' && Math.sin(ph) * Math.sin(ph - dt * 9) < 0) BQ.sfx && 0;
      } else if (a === 'wave') { aR = 2.5 + Math.sin(t * 9) * 0.35; aL = 0.3; rz = Math.sin(t * 3) * 0.05; }
      else if (a === 'jump') { by += Math.abs(Math.sin(t * 5)) * 0.75; aL = aR = 1.2 + Math.abs(Math.sin(t * 5)); lL = lR = -0.3 * Math.abs(Math.cos(t * 5)); }
      else if (a === 'rise') { const k = (Math.sin(t * 2) + 1) / 2; by += k * 0.22; aL = aR = 1.2 + k * 1.6; }
      else if (a === 'balance') { lL = -1.1; aL = aR = 1.55; rz = Math.sin(t * 2.5) * 0.08; }
      else if (a === 'turn') { ry = (t * 3) % (PI * 2); aL = aR = 0.9; by += Math.abs(Math.sin(t * 6)) * 0.08; }
      else if (a === 'clap') { aL = aR = 1.0; aLx = aRx = -1.1 + Math.abs(Math.sin(t * 8)) * 0.5; }
      else if (a === 'scared') { rz = Math.sin(t * 38) * 0.03; aL = aR = 0.6; aLx = aRx = -0.9; by -= 0.05; }
      else if (a === 'hug') { aL = aR = 1.1; aLx = aRx = -1.3; by += Math.sin(t * 6) * 0.03; }
      else if (a === 'happy') { by += Math.abs(Math.sin(t * 4)) * 0.3; aL = aR = 1.8 + Math.sin(t * 8) * 0.3; }
      if (talk && (a === 'idle' || a === 'wave')) { aL = 0.55 + Math.sin(t * 2.3) * 0.25 + BQ.lip * 0.4; aLx = -0.35; rx = -0.04 + BQ.lip * 0.04; }
      body.position.y = by; body.rotation.set(rx, 0, rz); inner.rotation.y = ry;
      arms[0].rotation.set(aLx, 0, -aL); arms[1].rotation.set(aRx, 0, aR);
      legs[0].rotation.x = lL; legs[1].rotation.x = lR;
      const mood = a === 'scared' ? 'scared' : this.mood;
      brows.forEach((b) => { const s = b.userData.s; b.rotation.z = PI / 2 - 0.75 + (mood === 'sad' || mood === 'scared' ? -s * 0.45 : 0); b.position.y = mood === 'scared' ? 0.48 : 0.44; });
      mouthUpdate(mouth, talk ? BQ.lip : 0, mood);
    };
    root.userData.rig = rig; rig.root = root;
    return root;
  };

  // =============================================================
  //                         АДАМДАР (балалар, ата, әже)
  // =============================================================
  BQ.makeHuman = function (o) {
    o = Object.assign({ kind: 'girl', skin: 0xf3c6a0, hair: 0x1b120d, cloth: 0x12897f, trim: '#e8c25a', pants: 0x1d2550, h: 1, voices: [] }, o);
    const root = new T.Group(), inner = new T.Group(), body = new T.Group(); root.add(inner); inner.add(body);
    const skin = phys(o.skin, { roughness: 0.55, sheen: 0.4, sheenColor: new T.Color('#ffd8c0') });
    const hairM = phys(o.hair, { roughness: 0.45, sheen: 1, sheenColor: new T.Color('#55443a'), sheenRoughness: 0.3 });
    const clothM = phys(o.cloth, { roughness: 0.75, sheen: 0.8, sheenColor: new T.Color('#7fe6da') });
    const goldM = std(0xe4b34c, { metalness: 1, roughness: 0.3 });
    const tb = bandMats('#' + new T.Color(o.cloth).getHexString(), o.trim, 10);
    const trimM = std(0xffffff, { map: tb.map, metalnessMap: tb.mm, metalness: 1, roughness: 0.4, side: T.DoubleSide });
    const elder = o.kind === 'ata' || o.kind === 'aje';
    const headY = elder ? 2.05 : 1.62, headR = elder ? 0.36 : 0.42;
    // бас
    const head = new T.Group(); head.position.y = headY; body.add(head);
    add(head, G.sph(headR, 48, 32), skin);
    add(head, G.sph(0.07, 12, 10), skin, -headR * 0.98, -0.02, 0); add(head, G.sph(0.07, 12, 10), skin, headR * 0.98, -0.02, 0);
    const er = elder ? 0.075 : 0.105;
    const eyes = [makeEye(head, -0.15, 0.0, headR * 0.86, er, '#3a1d0e', '#7a4a22'), makeEye(head, 0.15, 0.0, headR * 0.86, er, '#3a1d0e', '#7a4a22')];
    const browM = std(o.kind === 'ata' ? 0xe8e8e8 : 0x2a1a10);
    [-1, 1].forEach((s) => { const b = add(head, new T.TorusGeometry(0.07, 0.014, 6, 12, 1.4), browM, s * 0.15, 0.14, headR * 0.9); b.rotation.z = PI / 2 - 0.7; });
    add(head, G.sph(0.035, 12, 10), skin, 0, -0.07, headR * 0.98);
    makeBlush(head, -0.24, -0.1, headR * 0.83, 0.08); makeBlush(head, 0.24, -0.1, headR * 0.83, 0.08);
    const mouth = makeMouth(head, 0, -0.19, headR * 0.92, 0.06);
    // шаш
    if (o.kind === 'girl' || o.kind === 'boy') {
      add(head, new T.SphereGeometry(headR * 1.05, 48, 24, 0, PI * 2, 0, PI * 0.56), hairM, 0, 0.02, -0.03).rotation.x = -0.32;
      for (let i = -2; i <= 2; i++) add(head, G.sph(0.11, 16, 12), hairM, i * 0.085, 0.27, headR * 0.72, 1, 0.6, 0.6).rotation.z = i * 0.2;
      if (o.kind === 'girl') {
        [-1, 1].forEach((s) => { for (let k = 0; k < 11; k++) { const b = add(head, G.sph(0.07 - k * 0.002, 14, 10), hairM, s * (headR * 0.88 + k * 0.006), -0.1 - k * 0.065, -0.06 + k * 0.016, 1, 0.75, 1); b.rotation.z = (k % 2 ? 0.5 : -0.5) * s; } add(head, G.sph(0.05, 12, 8), std(0xd8392f), s * (headR * 0.9 + 0.07), -0.82, 0.1); add(head, G.sph(0.06, 12, 8), hairM, s * (headR * 0.95 + 0.065), -0.9, 0.12, 0.8, 1.3, 0.8); });
      }
    }
    // бас киім
    if (o.kind === 'girl' || o.kind === 'boy') {
      const hat = new T.Group(); hat.position.set(0, headR * 0.72, -0.03); hat.rotation.x = -0.2; head.add(hat);
      const hb = bandMats(o.kind === 'girl' ? '#0f7f78' : '#0b6a63', '#efcb63', 8);
      add(hat, new T.CylinderGeometry(headR * 0.78, headR * 0.86, 0.2, 48, 1, true), std(0xffffff, { map: hb.map, metalnessMap: hb.mm, metalness: 1, roughness: 0.45, side: T.DoubleSide }));
      add(hat, new T.SphereGeometry(headR * 0.78, 40, 12, 0, PI * 2, 0, PI / 2), phys(0x0f7f78, { sheen: 1, sheenColor: new T.Color('#6fe0d0') }), 0, 0.1, 0, 1, 0.38, 1);
      if (o.kind === 'girl') { // үкі
        const uk = new T.Group(); uk.position.set(0.05, 0.2, 0); uk.rotation.z = -0.25; hat.add(uk);
        const fm = phys(0xffffff, { roughness: 0.9, sheen: 1, sheenColor: new T.Color('#ffffff') });
        for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; const m = add(uk, G.sph(0.06, 10, 8), fm, Math.cos(a) * 0.05, 0.12 + Math.random() * 0.2, Math.sin(a) * 0.05, 0.6, 2.4, 0.6); m.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
        add(uk, G.sph(0.045, 12, 8), goldM, 0, 0.02, 0);
      }
    } else if (o.kind === 'ata') { // ақ қалпақ
      const hat = new T.Group(); hat.position.y = headR * 0.62; head.add(hat);
      const felt = phys(0xf4f0e6, { roughness: 0.95, sheen: 0.6, sheenColor: new T.Color('#ffffff') });
      add(hat, new T.CylinderGeometry(0.16, headR * 0.92, 0.5, 40), felt, 0, 0.22, 0);
      add(hat, G.sph(0.16, 20, 12), felt, 0, 0.47, 0, 1, 0.5, 1);
      const brim = add(hat, new T.CylinderGeometry(headR * 1.02, headR * 0.98, 0.12, 40, 1, true), std(0x1a1a1a, { side: T.DoubleSide, roughness: 0.8 }), 0, 0.02, 0);
      // сақал, мұрт
      const wh = phys(0xf2f2ee, { roughness: 0.9, sheen: 1, sheenColor: new T.Color('#ffffff') });
      add(head, new T.ConeGeometry(0.17, 0.42, 24), wh, 0, -0.36, headR * 0.6).rotation.x = PI + 0.25;
      [-1, 1].forEach((s) => add(head, G.sph(0.08, 14, 10), wh, s * 0.07, -0.13, headR * 0.93, 1.3, 0.55, 0.7));
    } else if (o.kind === 'aje') { // кимешек
      const wm = phys(0xfbfbf6, { roughness: 0.85, sheen: 0.8, sheenColor: new T.Color('#ffffff') });
      add(head, new T.SphereGeometry(headR * 1.14, 48, 32, PI * 0.12, PI * 1.76), wm, 0, 0.03, -0.02).rotation.y = PI / 2 + PI * 0.38 - PI * 0.38;
      add(head, new T.TorusGeometry(headR * 0.98, 0.07, 12, 48), wm, 0, 0.02, 0.06).rotation.y = 0;
      add(head, G.sph(0.3, 24, 16), wm, 0, -0.38, 0.12, 1, 0.75, 0.55);
      const bt = bandMats('#fbfbf6', '#c8344a', 10);
      add(head, new T.CylinderGeometry(headR * 1.12, headR * 1.12, 0.1, 48, 1, true), std(0xffffff, { map: bt.map, side: T.DoubleSide }), 0, 0.24, -0.02);
    }
    // дене / киім
    const torsoTop = headY - headR * 0.85;
    if (o.kind === 'girl' || o.kind === 'aje') {
      const hem = o.kind === 'aje' ? 0.06 : 0.42, wid = o.kind === 'aje' ? 0.55 : 0.5;
      const prof = [new T.Vector2(0.001, torsoTop), new T.Vector2(0.2, torsoTop - 0.02), new T.Vector2(0.27, torsoTop - 0.25), new T.Vector2(0.24, torsoTop - 0.5), new T.Vector2(wid * 0.8, hem + 0.25), new T.Vector2(wid, hem), new T.Vector2(0.001, hem)];
      add(body, new T.LatheGeometry(prof, 48), clothM);
      add(body, new T.CylinderGeometry(wid * 0.9, wid + 0.005, 0.14, 48, 1, true), trimM, 0, hem + 0.08, 0);
      add(body, new T.TorusGeometry(wid, 0.04, 8, 48), phys(o.kind === 'aje' ? 0x7a1630 : 0xfffaf0, { roughness: 0.9 }), 0, hem, 0).rotation.x = PI / 2;
      // камзол
      const vest = phys(o.kind === 'aje' ? 0x1f4d3b : 0x0d5f5a, { roughness: 0.7, sheen: 0.8, sheenColor: new T.Color('#6fd8c8') });
      add(body, new T.CylinderGeometry(0.23, 0.29, 0.5, 32, 1, true, PI * 0.12, PI * 1.76), vest, 0, torsoTop - 0.27, 0).rotation.y = PI;
      add(body, new T.TorusGeometry(0.27, 0.025, 8, 40), goldM, 0, torsoTop - 0.5, 0).rotation.x = PI / 2;
    } else {
      // шапан / көйлек
      const long = o.kind === 'ata';
      const bot = long ? 0.08 : 0.72;
      const prof = [new T.Vector2(0.001, torsoTop), new T.Vector2(0.21, torsoTop - 0.02), new T.Vector2(0.29, torsoTop - 0.3), new T.Vector2(long ? 0.4 : 0.3, bot + 0.1), new T.Vector2(long ? 0.44 : 0.31, bot), new T.Vector2(0.001, bot)];
      add(body, new T.LatheGeometry(prof, 48), clothM);
      add(body, new T.CylinderGeometry(long ? 0.44 : 0.31, long ? 0.445 : 0.315, 0.1, 48, 1, true), trimM, 0, bot + 0.05, 0);
      add(body, G.cyl(0.03, 0.03, torsoTop - bot, 8), goldM, 0, (torsoTop + bot) / 2, long ? 0.33 : 0.29).scale.z = 0.4;
      add(body, new T.TorusGeometry(long ? 0.33 : 0.29, 0.035, 8, 40), std(0x5a3418, { roughness: 0.6 }), 0, torsoTop - 0.55, 0).rotation.x = PI / 2;
      add(body, G.sph(0.045, 12, 8), goldM, 0, torsoTop - 0.55, long ? 0.34 : 0.3);
    }
    // қолдар
    const sleeve = o.kind === 'aje' ? phys(0x7a1630, { roughness: 0.8 }) : clothM;
    const arms = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.27, torsoTop - 0.1, 0); body.add(piv);
      add(piv, G.cap(0.075, 0.42), sleeve, s * 0.02, -0.26, 0);
      add(piv, new T.TorusGeometry(0.08, 0.02, 6, 20), goldM, s * 0.02, -0.5, 0).rotation.x = PI / 2;
      add(piv, G.sph(0.085, 20, 14), skin, s * 0.02, -0.6, 0.01, 0.9, 1, 0.8);
      return piv;
    });
    // аяқтар
    const bootM = phys(o.kind === 'girl' ? 0x0f7f78 : 0x1d1b22, { roughness: 0.4, clearcoat: 0.6 });
    const legs = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.13, 0.72, 0); body.add(piv);
      if (o.kind === 'boy') add(piv, G.cyl(0.1, 0.09, 0.5, 16), phys(o.pants, { roughness: 0.8 }), 0, -0.25, 0);
      else add(piv, G.cyl(0.07, 0.065, 0.5, 12), o.kind === 'girl' ? phys(0xfff8ec) : phys(0x3a2a2a), 0, -0.25, 0);
      add(piv, G.cyl(0.095, 0.09, 0.22, 16), bootM, 0, -0.52, 0);
      add(piv, G.sph(0.1, 16, 12), bootM, 0, -0.63, 0.07, 1, 0.55, 1.5);
      return piv;
    });
    root.scale.setScalar(o.h);
    const rig = new Rig({ voices: o.voices, eyes, mouth, arms, legs, body, inner, head });
    rig.update = function (dt) {
      const t = (this.t += dt), a = this.act;
      this.blink(dt, eyes);
      let by = Math.sin(t * 2) * 0.01, rz = 0, ry = 0, aL = 0.12, aR = 0.12, aLx = 0, aRx = 0, lL = 0, lR = 0, hy = Math.sin(t * 0.7) * 0.15, hx = 0;
      if (a === 'walk' || a === 'march') {
        const ph = t * (a === 'march' ? 6 : 8);
        lL = Math.sin(ph) * 0.55; lR = -lL; aLx = -lL; aRx = lL; by = Math.abs(Math.sin(ph)) * 0.05;
        if (a === 'march') { lL = Math.max(0, Math.sin(ph)) * -1.3; lR = Math.max(0, -Math.sin(ph)) * -1.3; aLx = Math.sin(ph) * 0.9; aRx = -aLx; }
      } else if (a === 'wave') { aR = 2.6 + Math.sin(t * 9) * 0.35; }
      else if (a === 'jump') { const j = Math.abs(Math.sin(t * 5)); by = j * 0.45; aL = aR = 0.6 + j * 2; lL = lR = -0.4 * (1 - j); }
      else if (a === 'rise') { const k = (Math.sin(t * 2) + 1) / 2; by = k * 0.12; aL = aR = 0.4 + k * 2.4; hx = -k * 0.2; }
      else if (a === 'balance') { lL = -1.2; aL = aR = 1.55; rz = Math.sin(t * 2.5) * 0.06; }
      else if (a === 'turn') { ry = (t * 3) % (PI * 2); aL = aR = 1.2; }
      else if (a === 'clap') { aL = aR = 0.5; aLx = aRx = -1.3; arms[0].rotation.y = 0; const c = Math.abs(Math.sin(t * 8)); aL = aR = 0.15 + c * 0.35; }
      else if (a === 'hug') { aL = aR = 1.2; aLx = aRx = -1.2; }
      else if (a === 'happy') { by = Math.abs(Math.sin(t * 4)) * 0.2; aL = aR = 2.4 + Math.sin(t * 8) * 0.3; }
      const talk = this.talking();
      if (talk) { hx = Math.sin(t * 5) * 0.05; aR = Math.max(aR, 0.4 + BQ.lip * 0.5); aRx = Math.min(aRx, -0.4); }
      body.position.y = by; body.rotation.z = rz; inner.rotation.y = ry;
      head.rotation.set(hx, hy * (a === 'idle' ? 1 : 0.3), 0);
      arms[0].rotation.set(aLx, 0, -aL); arms[1].rotation.set(aRx, 0, aR);
      legs[0].rotation.x = lL; legs[1].rotation.x = lR;
      mouthUpdate(mouth, talk ? BQ.lip : 0, this.mood);
    };
    root.userData.rig = rig; rig.root = root;
    return root;
  };

  // =============================================================
  //                         ЖАНУАРЛАР (екі аяқты, мультфильм стилі)
  // =============================================================
  const ANIM = {
    fox: { fur: 0xe8722a, belly: 0xfff3e2, dark: 0x3a2418, ear: 'tri', snout: 'pointy', tail: 'fox', iris: '#6a3c0c', iris2: '#e0a030', h: 0.95 },
    wolf: { fur: 0x7c8796, belly: 0xe7e9ee, dark: 0x3b4250, ear: 'tri', snout: 'long', tail: 'wolf', iris: '#4a5a24', iris2: '#c9c040', h: 1.08 },
    hare: { fur: 0xd9d0c4, belly: 0xffffff, dark: 0xc9bcab, ear: 'long', snout: 'hare', tail: 'puff', iris: '#3a2416', iris2: '#8a5a30', h: 0.85 },
    bear: { fur: 0x8a5631, belly: 0xd9a877, dark: 0x5a3420, ear: 'round', snout: 'bear', tail: 'none', iris: '#2a160a', iris2: '#6a3a1a', h: 1.25 },
  };
  BQ.makeAnimal = function (kind, voices) {
    const A = ANIM[kind];
    const root = new T.Group(), inner = new T.Group(), body = new T.Group(); root.add(inner); inner.add(body);
    const fur = phys(A.fur, { roughness: 0.9, bumpMap: furBump(), bumpScale: 0.012, sheen: 1, sheenColor: new T.Color(A.fur).lerp(new T.Color('#ffffff'), 0.45), sheenRoughness: 0.5 });
    const bel = phys(A.belly, { roughness: 0.95, bumpMap: furBump(), bumpScale: 0.01, sheen: 1, sheenColor: new T.Color('#ffffff') });
    const dark = phys(A.dark, { roughness: 0.85 });
    const black = std(0x141010, { roughness: 0.25 });
    // дене
    add(body, G.sph(0.5, 40, 28), fur, 0, 0.82, 0, 1, 1.18, 0.95);
    add(body, G.sph(0.4, 32, 24), bel, 0, 0.78, 0.17, 0.95, 1.1, 0.75);
    // бас
    const head = new T.Group(); head.position.set(0, 1.68, 0.03); body.add(head);
    add(head, G.sph(0.5, 48, 32), fur, 0, 0, 0, 1.06, 0.95, 0.95);
    const eyes = [makeEye(head, -0.19, 0.08, 0.4, 0.115, A.iris, A.iris2), makeEye(head, 0.19, 0.08, 0.4, 0.115, A.iris, A.iris2)];
    [-1, 1].forEach((s) => { const b = add(head, new T.TorusGeometry(0.07, 0.016, 6, 12, 1.4), dark, s * 0.2, 0.25, 0.43); b.rotation.z = PI / 2 - 0.7; });
    let mouthY = -0.2, mouthZ = 0.45;
    if (A.snout === 'pointy' || A.snout === 'long') {
      const L = A.snout === 'long' ? 0.5 : 0.42;
      const sn = add(head, new T.ConeGeometry(0.2, L, 32), bel, 0, -0.1, 0.38 + L * 0.35); sn.rotation.x = PI / 2; sn.scale.set(1.15, 1, 0.75);
      add(head, G.sph(0.065, 16, 12), black, 0, -0.07, 0.38 + L * 0.82);
      [-1, 1].forEach((s) => { const c = add(head, new T.ConeGeometry(0.12, 0.3, 16), bel, s * 0.38, -0.16, 0.18); c.rotation.z = s * 1.9; });
      mouthY = -0.24; mouthZ = 0.42 + L * 0.3;
    } else if (A.snout === 'bear') {
      add(head, G.sph(0.22, 32, 20), bel, 0, -0.12, 0.38, 1.1, 0.85, 0.85);
      add(head, G.sph(0.08, 16, 12), black, 0, -0.04, 0.56, 1.3, 0.9, 0.9);
      mouthY = -0.26; mouthZ = 0.52;
    } else {
      [-1, 1].forEach((s) => add(head, G.sph(0.12, 20, 14), bel, s * 0.09, -0.15, 0.4));
      add(head, G.sph(0.05, 14, 10), std(0xf08aa0), 0, -0.07, 0.49);
      add(head, new T.BoxGeometry(0.09, 0.08, 0.03), std(0xffffff, { roughness: 0.3 }), 0, -0.27, 0.43);
      mouthY = -0.22; mouthZ = 0.47;
    }
    const mouth = makeMouth(head, 0, mouthY, mouthZ, 0.075, 0x2a1410);
    makeBlush(head, -0.33, -0.1, 0.36, 0.09); makeBlush(head, 0.33, -0.1, 0.36, 0.09);
    // құлақтар
    const ears = [-1, 1].map((s) => {
      const e = new T.Group(); head.add(e);
      if (A.ear === 'tri') { e.position.set(s * 0.28, 0.4, -0.02); e.rotation.z = -s * 0.32; add(e, new T.ConeGeometry(0.16, 0.38, 24), fur, 0, 0.15, 0, 1, 1, 0.55); add(e, new T.ConeGeometry(0.1, 0.27, 16), dark, 0, 0.12, 0.04, 1, 1, 0.4); }
      else if (A.ear === 'long') { e.position.set(s * 0.17, 0.4, -0.05); e.rotation.z = -s * 0.15; add(e, G.sph(0.11, 24, 16), fur, 0, 0.36, 0, 1, 3.6, 0.5); add(e, G.sph(0.07, 16, 12), std(0xf3a6b5), 0, 0.36, 0.035, 1, 3.6, 0.4); }
      else { e.position.set(s * 0.32, 0.36, 0); add(e, G.sph(0.14, 20, 14), fur, 0, 0, 0, 1, 1, 0.6); add(e, G.sph(0.08, 16, 12), bel, 0, 0, 0.05, 1, 1, 0.4); }
      return e;
    });
    // қолдар, аяқтар
    const arms = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.4, 1.12, 0.05); body.add(piv);
      add(piv, G.cap(0.09, 0.3), fur, s * 0.03, -0.2, 0);
      add(piv, G.sph(0.1, 16, 12), dark, s * 0.03, -0.42, 0.02);
      return piv;
    });
    const legs = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * 0.22, 0.42, 0.02); body.add(piv);
      add(piv, G.cap(0.12, 0.18), fur, 0, -0.14, 0);
      add(piv, G.sph(0.14, 18, 12), dark, 0, -0.33, 0.08, 1, 0.6, 1.5);
      return piv;
    });
    // құйрық
    const tail = new T.Group(); tail.position.set(0, 0.55, -0.42); body.add(tail);
    if (A.tail === 'fox' || A.tail === 'wolf') {
      for (let i = 0; i < 7; i++) { const k = i / 6; add(tail, G.sph(0.14 + Math.sin(k * PI) * 0.14, 20, 14), i >= 5 && A.tail === 'fox' ? bel : fur, 0, k * 0.55 - 0.1, -k * 0.5 - Math.sin(k * PI) * 0.1); }
    } else if (A.tail === 'puff') add(tail, G.sph(0.15, 20, 14), bel, 0, 0.05, 0);
    root.scale.setScalar(A.h);
    const rig = new Rig({ voices: voices || [kind], eyes, mouth, arms, legs, body, inner, head, ears, tail });
    rig.update = function (dt) {
      const t = (this.t += dt), a = this.act;
      this.blink(dt, eyes);
      let by = Math.sin(t * 2.1) * 0.015, aL = 0.25, aR = 0.25, aLx = 0, aRx = 0, lL = 0, lR = 0, ry = 0;
      if (a === 'walk' || a === 'march') { const ph = t * 8; lL = Math.sin(ph) * 0.6; lR = -lL; aLx = -lL; aRx = lL; by = Math.abs(Math.sin(ph)) * 0.06; }
      else if (a === 'wave') aR = 2.5 + Math.sin(t * 9) * 0.35;
      else if (a === 'jump') { const j = Math.abs(Math.sin(t * 5)); by = j * 0.5; aL = aR = 1 + j; }
      else if (a === 'happy') { by = Math.abs(Math.sin(t * 4)) * 0.25; aL = aR = 2.2 + Math.sin(t * 8) * 0.3; }
      else if (a === 'clap') { aLx = aRx = -1.2; aL = aR = 0.2 + Math.abs(Math.sin(t * 8)) * 0.3; }
      else if (a === 'shy') { aLx = aRx = -1.0; aL = aR = 0.5; head.rotation.x = 0.2; }
      const talk = this.talking();
      body.position.y = by; inner.rotation.y = ry;
      head.rotation.set(talk ? Math.sin(t * 5) * 0.06 : (a === 'shy' ? 0.2 : 0), Math.sin(t * 0.6) * 0.2, Math.sin(t * 0.9) * 0.05);
      arms[0].rotation.set(aLx, 0, -aL); arms[1].rotation.set(aRx, 0, aR);
      legs[0].rotation.x = lL; legs[1].rotation.x = lR;
      ears.forEach((e, i) => (e.rotation.x = Math.sin(t * 3 + i) * 0.06 + (BQ.speaking && talk ? 0.05 : 0)));
      tail.rotation.y = Math.sin(t * 3) * 0.35; tail.rotation.x = Math.sin(t * 1.5) * 0.1;
      mouthUpdate(mouth, talk ? BQ.lip : 0, this.mood);
    };
    root.userData.rig = rig; rig.root = root;
    return root;
  };
})();
