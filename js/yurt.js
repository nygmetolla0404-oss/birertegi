// «Онлайн киіз үй»: төрде апай отырады, айналада топтағы балалар (шынайы 3D модельдер) — аты мен жұлдыздарымен.
// Ертегі әлемінде де басқа балалар өздері тұрған аялдамада көрінеді (тек «қатысу», орын ағыны жоқ).
(function () {
  const T = THREE, PI = Math.PI, W = BQ.W, V3 = T.Vector3, $ = BQ.$, PP = BQ.people;
  const Y = (BQ.yurt = {});
  const ONLINE_MS = 6 * 60 * 1000;
  let kidsData = [], unwatch = null, built = false, entered = false;
  const scene = new T.Scene();
  const R = 9, HW = 2.7, HT = 6.6, SH = 1.5; // радиус, кереге биіктігі, шаңырақ биіктігі мен радиусы

  // ---------- деректер ----------
  const DEMO = BQ.Q.has('demo') ? [['Айару', 0, 14], ['Нұрасыл', 3, 11], ['Томирис', 2, 9], ['Алихан', 4, 16], ['Аружан', 1, 12], ['Ерасыл', 5, 8], ['Іңкәр', 0, 13], ['Санжар', 3, 10]].map(([n, av, s], i) => ({ id: 'demo' + i, name: n, av, stars: s, seen: Date.now(), at: 'yurt', demo: 1 })) : [];
  function roster() {
    const me = BQ.me.get(), now = Date.now(), p = BQ.progress();
    const list = kidsData.filter((k) => k && k.id && (!me || k.id !== me.id) && now - (k.seen || 0) < ONLINE_MS);
    if (me) list.unshift({ id: me.id, name: me.name, av: me.av, stars: p.stars, me: 1 });
    return list.concat(DEMO).slice(0, 24);
  }
  Y.roster = roster;
  function watch() {
    if (unwatch || !BQ.cloud) return;
    unwatch = BQ.cloud.watchRoom((list) => { kidsData = list; BQ.emit('kids', list); if (entered) layout(); worldPresence(); });
  }
  BQ.on('room', () => { if (unwatch) { unwatch(); unwatch = null; kidsData = []; } watch(); });
  BQ.on('cloud', (s) => s === 'on' && watch());
  BQ.on('progress', () => entered && layout());

  // ---------- киіз үй ішкі көрінісі ----------
  function build() {
    if (built) return; built = true;
    const pm = new T.PMREMGenerator(W.R), es = new T.Scene();
    es.add(new T.Mesh(new T.SphereGeometry(40, 24, 12), new T.MeshBasicMaterial({ color: 0xffe9c8, side: T.BackSide })));
    const lamp = new T.Mesh(new T.SphereGeometry(5, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(2.4, 2.2, 1.8) })); lamp.position.set(0, 30, 0); es.add(lamp);
    scene.environment = pm.fromScene(es, 0.04).texture;
    scene.background = new T.Color('#f6e7cf'); scene.fog = new T.Fog('#f6e7cf', 26, 60);
    scene.add(new T.HemisphereLight(0xfff3dc, 0x8a6040, 0.9));
    const sun = new T.DirectionalLight(0xfff1d0, 1.5); sun.position.set(2, 14, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
    [[-5, 2.2, -2], [5, 2.2, -2], [0, 2.4, 5]].forEach(([x, y, z]) => { const l = new T.PointLight(0xffc98a, 0.55, 14, 1.6); l.position.set(x, y, z); scene.add(l); });
    // сыртқы дала (есіктен көрінеді)
    const out = new T.Mesh(new T.CircleGeometry(60, 48), BQ.std(0x9ccc65, { roughness: 1 })); out.rotation.x = -PI / 2; out.position.y = -0.02; scene.add(out);
    // еден: үлкен текемет
    const rugTex = BQ.tex(BQ.canvas(1024, 1024, (g, w) => {
      g.fillStyle = '#b8323a'; g.fillRect(0, 0, w, w);
      g.strokeStyle = '#f2d27a'; g.lineWidth = 18; [470, 400, 250].forEach((r) => { g.beginPath(); g.arc(512, 512, r, 0, PI * 2); g.stroke(); });
      g.fillStyle = '#1f3a6b'; g.beginPath(); g.arc(512, 512, 240, 0, PI * 2); g.fill();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; BQ.ornament(g, 512 + Math.cos(a) * 330, 512 + Math.sin(a) * 330, 1.9, '#f2d27a', 7); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; BQ.ornament(g, 512 + Math.cos(a) * 130, 512 + Math.sin(a) * 130, 1.5, '#f6c62a', 6); }
    }));
    const floor = new T.Mesh(new T.CircleGeometry(R, 72), BQ.std(0xffffff, { map: rugTex, roughness: 0.95 })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
    // кереге (ішкі тор) + киіз (сырты)
    const latt = BQ.tex(BQ.canvas(512, 256, (g) => { g.fillStyle = '#f3e6cc'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#b07a3c'; g.lineWidth = 9; for (let x = -256; x < 768; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 256, 256); g.stroke(); g.beginPath(); g.moveTo(x + 256, 0); g.lineTo(x, 256); g.stroke(); } }), [10, 1]);
    const door = 0.42; // есік ойығы (радиан)
    const wall = new T.Mesh(new T.CylinderGeometry(R, R, HW, 96, 1, true, PI / 2 + door / 2, PI * 2 - door), BQ.std(0xffffff, { map: latt, roughness: 0.85, side: T.BackSide })); wall.position.y = HW / 2; wall.receiveShadow = true; scene.add(wall);
    // түскиіздер (қабырғадағы кілемдер)
    for (let k = 0; k < 6; k++) {
      const a = PI + (k - 2.5) * 0.62; if (Math.abs(Math.sin(a)) < 0.05 && Math.cos(a) > 0) continue;
      const tx = BQ.tex(BQ.canvas(256, 192, (g, w, h) => { g.fillStyle = ['#7a1630', '#0d5f5d', '#1f3a6b'][k % 3]; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d27a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); BQ.ornament(g, w / 2, h / 2, 2.6, '#f2d27a', 7); BQ.ornament(g, 50, h / 2, 1.2, '#f6c62a', 4); BQ.ornament(g, w - 50, h / 2, 1.2, '#f6c62a', 4); }));
      const m = new T.Mesh(new T.PlaneGeometry(2.4, 1.6), BQ.std(0xffffff, { map: tx, roughness: 0.8 }));
      m.position.set(Math.sin(a) * (R - 0.08), 1.55, Math.cos(a) * (R - 0.08)); m.lookAt(0, 1.55, 0); scene.add(m);
    }
    // уықтар мен шаңырақ
    const uyqM = BQ.std(0xc8443a, { roughness: 0.5 });
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * PI * 2, p1 = new V3(Math.cos(a) * R, HW, Math.sin(a) * R), p2 = new V3(Math.cos(a) * SH, HT, Math.sin(a) * SH);
      const m = new T.Mesh(BQ.G.cyl(0.05, 0.05, p1.distanceTo(p2), 6), uyqM); m.position.copy(p1).add(p2).multiplyScalar(0.5); m.lookAt(p2); m.rotateX(PI / 2); scene.add(m);
    }
    const roofTex = BQ.tex(BQ.canvas(64, 64, (g) => { g.fillStyle = '#efe2c6'; g.fillRect(0, 0, 64, 64); }));
    const roof = new T.Mesh(new T.CylinderGeometry(SH + 0.05, R + 0.05, HT - HW, 96, 1, true), BQ.std(0xffffff, { map: roofTex, roughness: 0.95, side: T.BackSide })); roof.position.y = (HW + HT) / 2 + 0.03; scene.add(roof);
    const gold = BQ.std(0xe4b34c, { metalness: 0.7, roughness: 0.3 });
    const ring = new T.Mesh(new T.TorusGeometry(SH, 0.16, 14, 64), gold); ring.rotation.x = PI / 2; ring.position.y = HT; scene.add(ring);
    for (let i = 0; i < 3; i++) { const b = new T.Mesh(BQ.G.cyl(0.08, 0.08, SH * 2, 10), gold); b.position.y = HT + 0.1; b.rotation.set(0, (i * PI) / 3, PI / 2); scene.add(b); }
    for (let i = 0; i < 2; i++) { const b = new T.Mesh(BQ.G.cyl(0.07, 0.07, SH * 2, 10), BQ.std(0xb5442a)); b.position.y = HT + 0.2; b.rotation.set(0, PI / 2 * i + PI / 4, PI / 2); scene.add(b); }
    const sky = new T.Mesh(new T.CircleGeometry(SH, 48), new T.MeshBasicMaterial({ color: 0xbfe6ff })); sky.rotation.x = PI / 2; sky.position.y = HT + 0.25; scene.add(sky);
    // шаңырақтан түскен жарық шоқтары
    const beam = new T.Mesh(new T.CylinderGeometry(SH * 0.95, 2.6, HT, 40, 1, true), new T.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.08, depthWrite: false, side: T.DoubleSide })); beam.position.y = HT / 2; scene.add(beam);
    // есік
    const dTex = BQ.tex(BQ.canvas(256, 384, (g, w, h) => { g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d27a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); BQ.ornament(g, w / 2, 110, 2.6, '#f2d27a', 7); BQ.ornament(g, w / 2, 270, 2.6, '#f2d27a', 7); }));
    [-1, 1].forEach((s) => { const d = new T.Mesh(new T.BoxGeometry(1.0, 2.2, 0.08), BQ.std(0xffffff, { map: dTex, roughness: 0.5 })); d.position.set(s * 1.55, 1.1, R - 0.25); d.rotation.y = s * 0.9; scene.add(d); });
    // дастарқан: аласа дөңгелек үстел + бауырсақтар, кесе
    const tbl = new T.Group(); scene.add(tbl);
    const top = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 0.12, 48), BQ.std(0x8a5a2b, { roughness: 0.45 })); top.position.y = 0.42; top.castShadow = top.receiveShadow = true; tbl.add(top);
    const cloth = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.02, 48), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(256, 256, (g) => { g.fillStyle = '#fff8e8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c8344a'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 116, 0, PI * 2); g.stroke(); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; BQ.ornament(g, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 0.9, '#c8344a', 4); } })), roughness: 0.8 })); cloth.position.y = 0.49; tbl.add(cloth);
    for (let i = 0; i < 4; i++) { const l = new T.Mesh(BQ.G.cyl(0.08, 0.1, 0.38, 8), BQ.std(0x6e4a2c)); const a = (i / 4) * PI * 2 + PI / 4; l.position.set(Math.cos(a) * 1.1, 0.19, Math.sin(a) * 1.1); tbl.add(l); }
    const bM = new T.MeshPhysicalMaterial({ color: 0xd99a3c, roughness: 0.55, clearcoat: 0.4 });
    const plate = new T.Mesh(new T.CylinderGeometry(0.5, 0.36, 0.08, 32), BQ.std(0xf4f6fb, { roughness: 0.25 })); plate.position.y = 0.54; tbl.add(plate);
    for (let i = 0; i < 14; i++) { const b = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), bM); const a = i * 2.4, r = Math.sqrt(i / 14) * 0.34; b.position.set(Math.cos(a) * r, 0.62 + (i < 4 ? 0.07 : 0), Math.sin(a) * r); b.scale.y = 0.85; b.castShadow = true; tbl.add(b); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; const k = new T.Mesh(new T.CylinderGeometry(0.11, 0.07, 0.12, 16), BQ.std(0xffffff, { roughness: 0.2 })); k.position.set(Math.cos(a) * 1.05, 0.56, Math.sin(a) * 1.05); tbl.add(k); }
    const teapot = new T.Mesh(new T.SphereGeometry(0.2, 18, 14), BQ.std(0x1f6fd0, { roughness: 0.25 })); teapot.position.set(0.85, 0.66, -0.55); teapot.scale.y = 0.85; tbl.add(teapot);
    // төрдегі жүк (сандықтар мен көрпелер)
    const chest = new T.Mesh(new T.BoxGeometry(2.6, 0.9, 0.9), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(256, 96, (g) => { g.fillStyle = '#8a3a1a'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#e4b34c'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 84); for (let k = 0; k < 3; k++) BQ.ornament(g, 50 + k * 78, 48, 1.1, '#e4b34c', 4); })), roughness: 0.5 })); chest.position.set(0, 0.45, -R + 0.8); chest.castShadow = true; scene.add(chest);
    ['#c8344a', '#2f64c8', '#2fae4a', '#e8a925', '#8a3fd6'].forEach((c, i) => { const q = new T.Mesh(new T.BoxGeometry(2.4, 0.16, 0.8), BQ.std(new T.Color(c).getHex(), { roughness: 0.9 })); q.position.set(0, 0.98 + i * 0.16, -R + 0.8); q.castShadow = true; scene.add(q); });
    // апайдың орны (төр)
    const tseat = cushion('#7a1630', 1.25); tseat.position.set(0, 0, -5.4); scene.add(tseat);
    // атау
    scene.add(people);
  }
  function cushion(col, s = 1) {
    const g = new T.Group();
    const tx = BQ.tex(BQ.canvas(128, 128, (c) => { c.fillStyle = col; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#f2d27a'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 52, 0, PI * 2); c.stroke(); BQ.ornament(c, 64, 64, 1.3, '#f2d27a', 4); }));
    const m = new T.Mesh(new T.CylinderGeometry(0.46 * s, 0.5 * s, 0.24 * s, 28), new T.MeshPhysicalMaterial({ map: tx, roughness: 0.8, sheen: 0.7, sheenColor: new T.Color('#fff') })); m.position.y = 0.12 * s; m.castShadow = m.receiveShadow = true; g.add(m);
    return g;
  }

  // ---------- адамдар ----------
  const people = new T.Group();
  const live = new Map(); // id -> {p, tag, seat}
  let teacher = null, loading = null;
  const ensureModels = () => loading || (loading = PP.load().catch((e) => { console.warn('Модель жүктелмеді', e); BQ.toast('3D модельдер жүктелмеді', 'user'); }));
  function seatPos(i, n) {
    // тағашық: есік жағы (+z) бос қалады, апай — төрде (−z)
    const ring = i < 14 ? 0 : 1, k = ring ? i - 14 : i, m = ring ? Math.min(10, n - 14) : Math.min(14, n);
    const r = ring ? 6.0 : 3.7, a0 = 0.62, a1 = PI * 2 - 0.62;
    const a = m <= 1 ? PI * 0.62 : a0 + ((a1 - a0) * (k + 0.5)) / m;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, a };
  }
  function layout() {
    if (!built || !PP.ready()) return;
    if (!teacher) {
      teacher = PP.person({ g: 'girl', top: '#0d7a78', legs: '#7a1630', hair: '#2a1a12', pose: 'sit', height: 1.78, capOn: false });
      teacher.g.position.set(0, 0.3, -5.35); teacher.g.rotation.y = 0; people.add(teacher.g);
      const tg = PP.tag('Апай', '', '#7a1630'); tg.scale.multiplyScalar(1.5); document.fonts && document.fonts.ready.then(() => tg.userData.set('Апай', '')); tg.position.set(0, 2.3, -5.35); people.add(tg); teacher.tag = tg;
      W.pick(teacher.g, () => { BQ.sfx('pop'); BQ.guide.say('yurt_hi'); }, 'Апай');
    }
    const list = roster(), ids = new Set(list.map((k) => k.id));
    [...live.keys()].forEach((id) => { if (!ids.has(id)) { const o = live.get(id); people.remove(o.p.g, o.tag, o.seat); W.unpick(o.p.g); live.delete(id); } });
    list.forEach((k, i) => {
      let o = live.get(k.id); const av = BQ.AV[k.av] || BQ.AV[0];
      if (o && o.av !== k.av) { people.remove(o.p.g, o.tag, o.seat); W.unpick(o.p.g); live.delete(k.id); o = null; }
      if (!o) {
        const p = PP.person({ g: av.g, top: av.top, legs: av.legs, hair: av.hair, pose: 'sit', height: 1.4 });
        const seat = cushion(av.top, 0.9); const tag = PP.tag(k.name, k.stars || 0, k.me ? '#e8a925' : '#0d7a78');
        people.add(p.g, seat, tag); o = { p, tag, seat, av: k.av, st: -1, nm: '' }; live.set(k.id, o);
        W.pick(p.g, () => { BQ.sfx('pop'); BQ.toast(`${BQ.esc(k.name)} — ${k.stars || 0} жұлдыз`, 'star'); }, k.name);
      }
      if (o.st !== (k.stars || 0) || o.nm !== k.name) { o.tag.userData.set(k.name + (k.demo ? '' : ''), k.stars || 0); o.st = k.stars || 0; o.nm = k.name; }
      const s = seatPos(i, list.length);
      o.seat.position.set(s.x, 0, s.z); o.p.g.position.set(s.x, o.p.gender === 'boy' && o.p.hipY ? 0.24 - (o.p.hipY - 0.06 * o.p.H) : 0.2, s.z); o.p.g.rotation.y = s.a + PI; o.tag.position.set(s.x, 1.85, s.z);
    });
    const n = list.length; $('#yuN') && ($('#yuN').textContent = n);
    panel(list);
  }
  function panel(list) {
    const el = $('#yuList'); if (!el) return;
    el.innerHTML = list.length ? list.map((k) => { const a = BQ.AV[k.av] || BQ.AV[0]; return `<div class="yu-kid ${k.me ? 'me' : ''}">${BQ.avSVG(a, 34)}<span>${BQ.esc(k.name)}${k.me ? ' (мен)' : ''}</span><b>${BQ.icon('star')}${k.stars || 0}</b></div>`; }).join('') : '<p class="yu-empty">Әзірге ешкім жоқ. Тіркеліп, бірінші бол!</p>';
  }
  Y.world = {
    scene,
    ground: () => 0,
    update(dt) {
      if (teacher) teacher.update(dt);
      live.forEach((o) => o.p.update(dt));
      const c = W.cam.position, r = Math.hypot(c.x, c.z);
      if (r > R - 0.6) { c.x *= (R - 0.6) / r; c.z *= (R - 0.6) / r; }
      const roofY = HW + ((R - Math.min(R, Math.hypot(c.x, c.z))) / (R - SH)) * (HT - HW) - 0.35; if (c.y > roofY) c.y = roofY;
    },
  };
  Y.enter = async function () {
    build(); W.alt = Y.world; entered = true; watch();
    const st = BQ.cloud ? BQ.cloud.status() : 'local';
    $('#yuCloud') && ($('#yuCloud').className = 'yu-cloud ' + st, $('#yuCloud').innerHTML = `${BQ.icon('cloud')}${st === 'on' ? 'Онлайн' : st === 'wait' ? 'Қосылуда…' : 'Оффлайн (тек осы құрылғы)'}`);
    $('#yuRoom') && ($('#yuRoom').textContent = BQ.room());
    $('#yuQR') && ($('#yuQR').innerHTML = BQ.qrSVG(BQ.joinURL(), 3));
    W.look(new V3(0, 3.1, 6.3), new V3(0, 1.0, -1.6));
    panel(roster());
    await ensureModels(); if (!entered) return;
    layout();
    if (!BQ.me.get() && !BQ.TEST) setTimeout(() => entered && BQ.openReg(() => layout()), 600);
    else BQ.guide.say('yurt_hi').catch(() => {});
  };
  Y.leave = function () { entered = false; if (W.alt === Y.world) W.alt = null; };
  BQ.on('me', () => entered && layout());
  BQ.on('cloud', (s) => { if (!entered) return; const el = $('#yuCloud'); if (el) { el.className = 'yu-cloud ' + s; el.innerHTML = `${BQ.icon('cloud')}${s === 'on' ? 'Онлайн' : 'Оффлайн (тек осы құрылғы)'}`; } });

  // ---------- ертегі әлеміндегі басқа балалар ----------
  const wp = new Map(); // id -> {p, tag, n}
  const others = () => { const me = BQ.me.get(), now = Date.now(); return kidsData.filter((k) => k && k.id && (!me || k.id !== me.id) && now - (k.seen || 0) < ONLINE_MS && /^w:\d$/.test(k.at || '')); };
  async function worldPresence() {
    const list = others();
    if (!list.length && !wp.size) return;
    await ensureModels(); if (!PP.ready()) return;
    const ids = new Set(list.map((k) => k.id));
    wp.forEach((o, id) => { if (!ids.has(id)) { W.scene.remove(o.p.g, o.tag); wp.delete(id); } });
    const per = {};
    list.forEach((k) => {
      const n = +k.at.slice(2), st = W.STOPS[n]; if (!st || !st.F) return;
      const j = (per[n] = (per[n] || 0) + 1) - 1; if (j > 5) return;
      let o = wp.get(k.id); const av = BQ.AV[k.av] || BQ.AV[0];
      if (o && o.av !== k.av) { W.scene.remove(o.p.g, o.tag); wp.delete(k.id); o = null; }
      if (!o) { const p = PP.person({ g: av.g, top: av.top, legs: av.legs, hair: av.hair, pose: 'wave', height: 1.0 }); const tag = PP.tag(k.name, k.stars || 0); tag.scale.multiplyScalar(0.8); W.scene.add(p.g, tag); o = { p, tag, av: k.av }; wp.set(k.id, o); }
      o.tag.userData.set(k.name, k.stars || 0);
      const v = st.F.L(-1.6 - (j % 3) * 1.05, 6.1 + Math.floor(j / 3) * 1.05); o.p.g.position.copy(v);
      const t = st.F.L(-12, 0); o.p.g.rotation.y = Math.atan2(t.x - v.x, t.z - v.z);
      o.tag.position.set(v.x, v.y + 1.45, v.z);
    });
  }
  BQ.onTick((dt) => { if (!W.alt) wp.forEach((o) => o.p.update(dt)); });
  setInterval(() => { if (wp.size || kidsData.length) worldPresence(); }, 30000);

  document.addEventListener('DOMContentLoaded', () => {
    $('#yuPrize') && ($('#yuPrize').onclick = () => BQ.openPrizes());
    $('#yuRate') && ($('#yuRate').onclick = () => BQ.openRate());
    $('#yuReg') && ($('#yuReg').onclick = () => BQ.openReg(() => layout()));
  });
})();
