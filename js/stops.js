// Аялдамалар: көрініс, кейіпкерлер, тапсырмалар (тыңда → ойла → жаса → сезін).
(function () {
  const T = THREE, PI = Math.PI, W = BQ.W, P = BQ.P, V3 = T.Vector3, $ = BQ.$;
  const RL = W.roadLen;
  const CANCEL = { cancel: true };
  const S = (BQ.S = { cur: 0, task: 0, done: BQ.store.get().done || {}, bridge: false, friendFox: false });

  // ---------- кадр (аялдама маңындағы координаттар) ----------
  function frame(st, du = 0) {
    const u = BQ.clamp(st.u + du / RL, 0, 1), p = W.roadAt(u), t = W.roadTan(u);
    const f = new V3(t.x, 0, t.z).normalize(), s = new V3(-f.z, 0, f.x);
    return { u, p, f, s, L(a, b, y = 0) { const x = p.x + f.x * a + s.x * b, z = p.z + f.z * a + s.z * b; return new V3(x, W.h(x, z) + y, z); } };
  }
  function viewOf(cp, tg) { const d = cp.clone().sub(tg), dist = d.length(); return { target: tg, theta: Math.atan2(d.x, d.z), phi: Math.acos(BQ.clamp(d.y / dist, -1, 1)), dist }; }
  const face = (o, to) => { const d = to.clone().sub(o.position); o.rotation.y = Math.atan2(d.x, d.z); };
  const put = (o, v, y = 0) => { o.position.set(v.x, v.y + y, v.z); return o; };
  const rig = (c) => c.userData.rig;

  // ---------- кейіпкерлер ----------
  const C = (BQ.C = {});
  C.baur = W.addChar(BQ.makeBaursak());
  C.girl = W.addChar(BQ.makeHuman({ kind: 'girl', voices: ['kid'], h: 0.92 }));
  C.boy = W.addChar(BQ.makeHuman({ kind: 'boy', cloth: 0x0f857c, voices: ['boy'], h: 0.95 }));
  C.hare = W.addChar(BQ.makeAnimal('hare'));
  C.bear = W.addChar(BQ.makeAnimal('bear'));
  C.wolf = W.addChar(BQ.makeAnimal('wolf'));
  C.fox = W.addChar(BQ.makeAnimal('fox'));
  C.ata = W.addChar(BQ.makeHuman({ kind: 'ata', cloth: 0x1f4d3b, trim: '#e8c25a', voices: ['ata'], h: 0.95 }));
  C.aje = W.addChar(BQ.makeHuman({ kind: 'aje', cloth: 0x7a1630, trim: '#e8c25a', voices: ['aje'], h: 0.9 }));
  W.pick(C.baur, () => { if (S.onBaur) S.onBaur(); else { rig(C.baur).act = 'happy'; BQ.sfx('pop'); setTimeout(() => (rig(C.baur).act = 'idle'), 1200); } });

  // ---------- аялдамалар сипаттамасы ----------
  const DIR = [
    { n: 'Ұйымдастыру сәті', c: '#d6a43a', ic: 'sun' },
    { n: 'Коммуникативтік дағдылар', c: '#e0473c', ic: 'ear' },
    { n: 'Танымдық және зияткерлік дағдылар', c: '#e8902a', ic: 'apple' },
    { n: 'Шығармашылық және зерттеу дағдылары', c: '#2f8fd6', ic: 'bridge' },
    { n: 'Физикалық қасиеттер', c: '#4caf50', ic: 'run' },
    { n: 'Әлеуметтік-эмоционалдық дағдылар', c: '#e84a8a', ic: 'heart' },
    { n: 'Нәтиже · Рефлексия', c: '#0d7a78', ic: 'yurt' },
  ];
  BQ.DIR = DIR;
  const ST = W.STOPS;
  ST.forEach((s, i) => { s.dir = DIR[i]; s.F = frame(s, i === 3 ? -10 : 0); s.root = new T.Group(); W.scene.add(s.root); });

  // =============================================================
  //                         ПАНЕЛЬ
  // =============================================================
  const UI = (BQ.UI = {
    head(st) {
      $('#tkNum').innerHTML = st.n === 0 ? BQ.icon('sun') : st.n === 6 ? BQ.icon('yurt') : st.n; $('#tkNum').style.background = st.dir.c;
      $('#tkDir').textContent = st.dir.n; $('#tkTitle').textContent = st.name;
      $('#tkTeacher div').innerHTML = st.teacher || '';
      $('#tkTabs').innerHTML = ''; st.tasks.forEach((t, i) => { const b = BQ.h(`<button>${i + 1}. ${t.t}</button>`); b.onclick = () => startTask(st.n, i); $('#tkTabs').append(b); });
      $('#task').classList.remove('hide', 'fold');
    },
    tabs(i) { BQ.$$('#tkTabs button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', !!(S.done[S.cur] || {})[k]); }); },
    body(html) { $('#tkBody').innerHTML = html; BQ.icons($('#tkBody')); return $('#tkBody'); },
    foot(btns = []) { const f = $('#tkFoot'); f.innerHTML = ''; btns.forEach((b) => { const e = BQ.h(`<button class="btn ${b.cls || 'ghost'}">${b.ic ? `<i data-i="${b.ic}"></i>` : ''}${b.t}</button>`); e.onclick = b.fn; f.append(e); }); BQ.icons(f); },
  });

  // ---------- тапсырма орындаушы (тоқтатуға болады) ----------
  let run = 0, ctx = null;
  function mkCtx(st) {
    const my = ++run, owned = [], picked = [];
    const c = {
      my, st, alive: () => my === run,
      chk() { if (my !== run) throw CANCEL; },
      async say(k) { c.chk(); await BQ.guide.say(k); c.chk(); },
      async wait(ms) { await BQ.sleep(ms); c.chk(); },
      gate() { let r; const p = new Promise((res) => (r = res)); return { p: p.then((v) => { c.chk(); return v; }), done: (v) => r(v) }; },
      pick(o, fn, tip) { picked.push(o); return W.pick(o, (...a) => { if (c.alive()) fn(...a); }, tip); },
      own(o, parent) { (parent || st.root).add(o); owned.push(o); return o; },
      dispose() { picked.forEach((o) => W.unpick(o)); owned.forEach((o) => { W.unpick(o); o.parent && o.parent.remove(o); }); },
    };
    return c;
  }
  async function startTask(n, i) {
    const st = ST[n];
    if (ctx) ctx.dispose();
    BQ.guide.stop(); S.onBaur = null;
    S.cur = n; S.task = i; ctx = mkCtx(st); const my = ctx;
    UI.tabs(i); UI.foot([]);
    resetActs();
    try {
      if (st.view) W.flyTo(st.view(i), 1.4);
      await st.tasks[i].fn(my);
      if (!my.alive()) return;
      (S.done[n] = S.done[n] || {})[i] = 1; BQ.store.set({ done: S.done }); UI.tabs(i); route();
      BQ.toast('Жарайсың! Тапсырма орындалды', 'star');
      if (i + 1 < st.tasks.length) { await my.wait(900); startTask(n, i + 1); }
      else { if (st.end) await st.end(my); if (my.alive()) finishStop(st, my); }
    } catch (e) { if (e !== CANCEL) console.error(e); }
  }
  BQ.startTask = startTask;
  function finishStop(st) {
    BQ.sfx('win'); BQ.confetti(60);
    if (st.n < 6) UI.foot([{ t: `Келесі аялдама: ${ST[st.n + 1].name}`, ic: 'next', cls: 'gold', fn: () => BQ.goStop(st.n + 1) }, { t: 'Қайта', ic: 'replay', fn: () => startTask(st.n, 0) }]);
    else UI.foot([{ t: 'Саяхатты қайта бастау', ic: 'replay', cls: 'gold', fn: () => { S.done = {}; BQ.store.set({ done: {} }); BQ.goStop(0, true); } }]);
  }
  function resetActs() { Object.values(C).forEach((c) => { rig(c).act = 'idle'; rig(c).mood = 'happy'; }); }

  // ---------- маршрут жолағы ----------
  function route() {
    const r = $('#route'); r.innerHTML = '';
    ST.forEach((s, i) => {
      if (i) r.append(BQ.h('<span class="rt-sep"></span>'));
      const done = S.done[i] && Object.keys(S.done[i]).length >= s.tasks.length;
      const b = BQ.h(`<button class="rt ${i === S.cur ? 'on' : ''} ${done ? 'done' : ''}" title="${s.name}"><span class="b" style="background:${s.dir.c}">${i === 0 ? BQ.icon('flag') : i === 6 ? BQ.icon('yurt') : i}</span><span class="lbl">${s.name}</span></button>`);
      b.onclick = () => BQ.goStop(i); r.append(b);
    });
  }
  BQ.route = route;

  // =============================================================
  //                         ЖОЛМЕН ЖҮРУ
  // =============================================================
  const party = (BQ.party = { u: ST[0].u, moving: false });
  const deckY = (a) => W.WATER + 0.95 + 0.85 * Math.sin((PI * BQ.clamp(a + 6.5, 0, 13)) / 13);
  function walkPos(u, side) {
    const p = W.roadAt(u), t = W.roadTan(u), x = p.x - t.z * side, z = p.z + t.x * side;
    let y = W.h(x, z); const a = (u - ST[3].u) * RL; if (Math.abs(a) < 7.5) y = Math.max(y, deckY(a) + 0.12);
    return new V3(x, y, z);
  }
  function placeParty(u, dir = 1) {
    const t = W.roadTan(u), yaw = Math.atan2(t.x * dir, t.z * dir);
    const back = (2.6 / RL) * dir, mem = [[C.baur, 0, 0], [C.girl, -back, -1.3], [C.boy, -back, 1.3]];
    if (S.friendFox) mem.push([C.fox, -back * 2, 0]);
    mem.forEach(([c, du, sd]) => { put(c, walkPos(BQ.clamp(u + du, 0, 1), sd)); c.rotation.y = yaw; });
  }
  let travelTok = 0;
  BQ.goStop = async function (n, instant) {
    if (ctx) ctx.dispose(); ctx = null; run++; BQ.guide.stop(); S.onBaur = null;
    const st = ST[n], my = ++travelTok;
    setTimeout(() => BQ.emit && BQ.emit('stop', n), 0);
    if (n > 3 && !S.bridge) buildBridgeInstant();
    if (S.cur === 1 && n !== 1) openGate(true);
    S.cur = n; route(); UI.head(st); UI.tabs(-1);
    UI.body(`<p class="say">${BQ.icon('map').replace('<svg', '<svg style="width:20px;height:20px;vertical-align:-4px"')} Бауырсақ «${st.name}» аялдамасына бара жатыр…</p>`); UI.foot([{ t: 'Жылдам жету', ic: 'next', fn: () => (party.skip = true) }]);
    const u0 = party.u, u1 = st.F.u, dir = u1 >= u0 ? 1 : -1, len = Math.abs(u1 - u0) * RL;
    party.skip = false;
    if (!instant && !BQ.TEST && len > 1) {
      [C.baur, C.girl, C.boy, C.fox].forEach((c) => (rig(c).act = 'walk'));
      party.moving = true;
      const dur = BQ.clamp(len / 7.5, 2.5, 9), t0 = performance.now();
      await new Promise((res) => {
        const step = () => {
          if (my !== travelTok) return res();
          const k = party.skip ? 1 : Math.min(1, (performance.now() - t0) / (dur * 1000)), e = BQ.ease.io(k);
          party.u = BQ.lerp(u0, u1, e); placeParty(party.u, dir);
          const p = C.baur.position, t = W.roadTan(party.u);
          W.camCtl.target.lerp(new V3(p.x, p.y + 1.4, p.z), 0.12);
          if (performance.now() - W.lastDrag > 2500) { const th = Math.atan2(-t.x * dir, -t.z * dir) + 0.55; let d = th - W.camCtl.theta; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
          W.camCtl.theta += d * 0.05; W.camCtl.phi += (1.13 - W.camCtl.phi) * 0.05; W.camCtl.dist += (15 - W.camCtl.dist) * 0.05; }
          if (k >= 1) return res(); requestAnimationFrame(step);
        };
        W.stopFly(); step();
      });
      party.moving = false;
    }
    if (my !== travelTok) return;
    party.u = u1; placeParty(u1, dir);
    resetActs();
    if (st.place) st.place();
    startTask(n, 0);
  };

  // =============================================================
  //                         Ортақ тапсырма бөлшектері
  // =============================================================
  const praise = () => ['ok1', 'ok2', 'ok3'][(Math.random() * 3) | 0];
  function opts(list, fn, cls = '') {
    const box = BQ.h('<div class="opts"></div>');
    list.forEach((o) => { const b = BQ.h(`<button class="opt ${cls}">${o.html || ''}${o.t ? `<span>${o.t}</span>` : ''}</button>`); b.onclick = () => fn(o, b); box.append(b); });
    return box;
  }
  async function recordVoice(c, secs = 6) {
    const body = $('#tkBody'); let meter = body.querySelector('.meter i'); if (!meter) { body.append(BQ.h('<div class="meter"><i></i></div>')); meter = body.querySelector('.meter i'); }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const a = BQ.ac(), src = a.createMediaStreamSource(stream), an = a.createAnalyser(); an.fftSize = 512; src.connect(an);
      const buf = new Uint8Array(an.fftSize), rec = new MediaRecorder(stream), chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data); rec.start();
      BQ.toast('Сөйле! Мен тыңдап тұрмын…', 'mic');
      const t0 = performance.now();
      await new Promise((res) => { const f = () => { if (!c.alive() || performance.now() - t0 > secs * 1000) return res(); an.getByteTimeDomainData(buf); let m = 0; buf.forEach((v) => (m = Math.max(m, Math.abs(v - 128)))); meter.style.width = Math.min(100, m * 1.6) + '%'; requestAnimationFrame(f); }; f(); });
      rec.stop(); stream.getTracks().forEach((t) => t.stop()); meter.style.width = '0';
      await new Promise((r) => (rec.onstop = r));
      const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      const au = BQ.h(`<audio controls src="${url}" style="width:100%;margin-top:6px"></audio>`); body.append(au); au.play().catch(() => {});
      return true;
    } catch (e) { BQ.toast('Микрофон қосылмады — дауыстап айта бер!', 'mic'); return false; }
  }

  // =============================================================
  //                         0. БАСТАУ — ұйымдастыру сәті
  // =============================================================
  (function () {
    const st = ST[0], F = st.F;
    // «Ертегі жолы» доғасы
    const arch = new T.Group(); const wood = BQ.std(0x9a6a3a, { roughness: 0.8 });
    [-1, 1].forEach((s) => { const v = F.L(2, s * 3.4); BQ.add(arch, BQ.G.cyl(0.22, 0.26, 4.6, 12), wood, v.x, v.y + 2.3, v.z); for (let k = 0; k < 10; k++) BQ.add(arch, W.blobGeo(k, 1), BQ.std([0xf7b9cc, 0xffe27a, 0xffffff, 0xff8aa8][k % 4], { roughness: 0.7 }), v.x + BQ.rnd(-0.3, 0.3), v.y + 0.4 + k * 0.42, v.z + BQ.rnd(-0.3, 0.3), 0.35); });
    const top = P.label('ЕРТЕГІ ЖОЛЫ', { w: 1024, h: 200, sw: 7.4, font: '900 110px Lora, serif', bg: '#0d7a78', fg: '#ffe7a6', border: '#f6d77c' }); put(top, F.L(2, 0, 4.9)); top.rotation.y = Math.atan2(F.f.x, F.f.z) + PI; arch.add(top);
    st.root.add(arch);
    const sg = P.sign('★', 'Бастау', '#d6a43a'); put(sg, F.L(4.5, 6.5)); face(sg, F.L(-14, 0)); st.root.add(sg);
    st.place = () => { put(C.baur, F.L(0, 0)); put(C.girl, F.L(-1.2, -2)); put(C.boy, F.L(-1.2, 2)); const cp = F.L(-9, 2, 3); [C.baur, C.girl, C.boy].forEach((c) => face(c, cp)); };
    st.view = () => viewOf(F.L(-9.5, 2.5, 3.6), F.L(0, 0, 1.2));
    st.teacher = '<ul><li><b>Мақсаты:</b> топты біріктіру, жағымды көңіл-күй орнату, ертегіге қызығушылық ояту.</li><li>Балалар шеңбер болып тұрып, сәлемдесу өлеңін бірге айтады.</li><li>Көңіл-күй карталары: әр бала өз сезімін атайды — эмоцияны тануға дайындық.</li><li>Мәселелік жағдаят: «Бауырсаққа көмек керек!» — оқу мотивациясы.</li></ul>';
    st.tasks = [
      { t: 'Көмекшілермен танысу', async fn(c) {
        UI.body(`<div class="kids-intro"><div><b>Ару</b><span>Бауырсақтың досы</span></div><div><b>Алтай</b><span>Бауырсақтың досы</span></div></div><p class="say">Ару мен Алтай — Бауырсақтың көмекшілері. Олар бізбен бірге Бауырсақты үйіне шығарып салады. Сендер де көмектесесіңдер ме?</p>`);
        UI.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say(['org_kids', 'kid_aru', 'kid_altai']) }]);
        W.flyTo(viewOf(F.L(-6.5, 0, 2.2), F.L(-0.6, 0, 1.0)), 1.4);
        rig(C.baur).act = 'wave'; await c.say('org_kids'); rig(C.baur).act = 'idle';
        rig(C.girl).act = 'wave'; await c.say('kid_aru'); rig(C.girl).act = 'idle';
        rig(C.boy).act = 'jump'; await c.say('kid_altai'); rig(C.boy).act = 'idle';
        const g = c.gate(); UI.foot([{ t: 'Иә, көмектесеміз!', ic: 'heart', cls: 'gold', fn: () => { BQ.sfx('win'); BQ.confetti && BQ.confetti(); [C.baur, C.girl, C.boy].forEach((x) => (rig(x).act = 'happy')); g.done(); } }]);
        if (BQ.TEST) g.done(); await g.p; await c.wait(900); resetActs();
      } },
      { t: 'Шаттық шеңбері', async fn(c) {
        UI.body(`<p>Шеңбер болып тұрайық! Қол ұстасып, бірге айтайық:</p><div class="quote" style="font-size:19px">Қайырлы таң, алтын күн!<br>Қайырлы таң, көк аспан!<br>Қайырлы таң, достарым!<br>Біз бәріміз доспыз!</div>`);
        UI.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say('org1') }]);
        [C.girl, C.boy].forEach((x) => (rig(x).act = 'clap')); rig(C.baur).act = 'wave';
        await c.say('org1'); resetActs();
        const g = c.gate(); UI.foot([{ t: 'Айттық!', ic: 'check', cls: 'gold', fn: () => g.done() }]); await g.p;
      } },
      { t: 'Көңіл-күй', async fn(c) {
        UI.body('<p>Бүгін көңіл-күйің қандай? Өзіңе ұқсайтын бетті таңда.</p>');
        const L = [{ k: 'joy', t: 'Қуаныштымын', a: 'mood_joy' }, { k: 'calm', t: 'Тынышпын', a: 'mood_calm' }, { k: 'sad', t: 'Мұңдымын', a: 'mood_sad' }, { k: 'tired', t: 'Шаршадым', a: 'mood_tired' }];
        const g = c.gate();
        $('#tkBody').append(opts(L.map((o) => Object.assign(o, { html: BQ.face(o.k, o.k === 'sad' ? '#9fd0f5' : o.k === 'tired' ? '#d8cfe8' : '#ffcf5a') })), async (o, b) => {
          BQ.$$('.opt').forEach((x) => x.classList.remove('ok')); b.classList.add('ok'); BQ.sfx('pop');
          rig(C.baur).act = o.k === 'joy' ? 'happy' : o.k === 'sad' ? 'hug' : o.k === 'tired' ? 'rise' : 'wave';
          await BQ.guide.say(o.a); rig(C.baur).act = 'idle'; g.done();
        }));
        c.say('org2').catch(() => {});
        await g.p;
      } },
      { t: 'Бауырсаққа көмек керек!', async fn(c) {
        UI.body(`<img class="pic" src="assets/img/help.jpg" alt=""><p class="say">«Атам мен әжемді сағындым. Үйге қайтар жолды бірге табайықшы!»</p>`);
        rig(C.baur).mood = 'sad';
        await c.say('org3');
        const g = c.gate(); UI.foot([{ t: 'Иә, көмектесеміз!', ic: 'heart', cls: 'gold', fn: () => g.done() }]); await g.p;
        UI.foot([]); rig(C.baur).mood = 'happy'; rig(C.baur).act = 'happy'; [C.girl, C.boy].forEach((x) => (rig(x).act = 'happy')); BQ.sfx('win');
        await c.say('org4'); resetActs();
      } },
    ];
  })();

  // =============================================================
  //                         1. ДЫБЫСТАР ҚАҚПАСЫ
  // =============================================================
  let openGate = () => {};
  (function () {
    const st = ST[1], F = st.F, yaw = Math.atan2(F.f.x, F.f.z);
    // қақпа
    const gate = new T.Group(); put(gate, F.L(5, 0)); gate.rotation.y = yaw; st.root.add(gate);
    const pillarM = BQ.std(0xb5833f, { roughness: 0.5 }), goldM = BQ.std(0xe4b34c, { metalness: 1, roughness: 0.3 });
    const pb = BQ.bandMats('#0d7a78', '#f2d27a', 3);
    [-1, 1].forEach((s) => { BQ.add(gate, new T.BoxGeometry(0.8, 5, 0.8), BQ.std(0xffffff, { map: pb.map, metalnessMap: pb.mm, metalness: 0.7, roughness: 0.45 }), s * 3.1, 2.5, 0); BQ.add(gate, BQ.G.sph(0.5, 24, 16), goldM, s * 3.1, 5.3, 0); });
    const beam = BQ.add(gate, new T.BoxGeometry(7.2, 0.7, 0.9), pillarM, 0, 4.9, 0);
    const gl = P.label('ДЫБЫСТАР ҚАҚПАСЫ', { w: 1024, h: 160, sw: 6.2, font: '900 86px Lora, serif', bg: '#0d7a78', fg: '#ffe7a6', border: '#f6d77c' }); gl.position.set(0, 4.9, -0.5); gl.rotation.y = PI; gate.add(gl);
    const doorTex = BQ.tex(BQ.canvas(256, 512, (g, w, h) => { g.fillStyle = '#b27a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d27a'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); for (let k = 0; k < 3; k++) BQ.ornament(g, w / 2, 100 + k * 150, 2.8, '#f2d27a', 7); }));
    const doors = [-1, 1].map((s) => { const piv = new T.Group(); piv.position.set(s * 2.7, 0, 0); gate.add(piv); BQ.add(piv, new T.BoxGeometry(2.6, 3.9, 0.18), BQ.std(0xffffff, { map: doorTex, roughness: 0.5 }), -s * 1.3, 2.0, 0); return piv; });
    let gateOpen = false;
    openGate = (instant) => { if (gateOpen) return; gateOpen = true; BQ.sfx('whoosh'); const f = (k) => doors.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * k * 1.9)); instant ? f(1) : BQ.anim(1.6, f); };
    const closeGate = () => { gateOpen = false; doors.forEach((d) => (d.rotation.y = 0)); };
    // екі үй
    const yR = P.yurt({ r: 2.3, felt: '#fbefe6', band: '#c8344a', door: '#c8344a' }), yB = P.yurt({ r: 2.3, felt: '#eef4fb', band: '#2f64c8', door: '#2f64c8' });
    put(yR, F.L(6, -7.5)); put(yB, F.L(6, 7.5)); [yR, yB].forEach((y) => { face(y, F.L(-4, 0)); st.root.add(y); });
    const lr = P.label('ДАУЫСТЫ', { bg: '#c8344a', fg: '#fff', border: '#ffd27a', sw: 3.2, font: '900 74px Nunito' }), lbB = P.label('ДАУЫССЫЗ', { bg: '#2f64c8', fg: '#fff', border: '#ffd27a', sw: 3.2, font: '900 70px Nunito' });
    lr.position.set(0, 3.9, 0.6); yR.add(lr); lbB.position.set(0, 3.9, 0.6); yB.add(lbB);
    C.hare.position.copy(F.L(3.2, 3.2)); st.root.add(C.hare);
    const sg = P.sign(1, 'Дыбыстар қақпасы', DIR[1].c); put(sg, F.L(-5, 6.8)); face(sg, F.L(-14, 0)); st.root.add(sg);
    st.place = () => { put(C.baur, F.L(-3.4, -4.4)); put(C.girl, F.L(-1.6, -6.6)); put(C.boy, F.L(-1.8, -2.6)); closeGate(); const cp = F.L(-11, 0, 4); [C.baur, C.girl, C.boy, C.hare].forEach((c) => face(c, cp)); };
    st.view = (i) => i === 0 ? viewOf(F.L(-11, 1, 6.2), F.L(2.6, -1, 1.7)) : i === 1 ? viewOf(F.L(-7.4, 0, 3.0), F.L(1.6, 0, 2.7)) : viewOf(F.L(-8, -3, 3.6), F.L(0.4, -1.2, 1.3));
    st.teacher = '<ul><li><b>Бағыт:</b> коммуникативтік дағдылар — тыңдау, ажырату, сөйлеу.</li><li>«Әліппе қабырғасы»: қазақ әліпбиінің 42 әрпі — әр әріпті басқанда дыбысы мен сөз-мысалы айтылады (қызыл — дауысты, көк — дауыссыз, жасыл — белгілер).</li><li>Дауысты/дауыссыз дыбыстарды есту арқылы ажырату (әр жолы әліпбиден 8 жаңа әріп); сөзді буынға бөлу (ал-ма, ба-нан, ал-мұрт).</li><li>Сурет бойынша әңгімелеу: «Кімдер? Не істеп жатыр? Құстар қайда ұшып барады?»</li><li>Инклюзив: жауапты ауызша, қимылмен (алақан соғу) немесе көрсету арқылы беруге болады.</li></ul>';
    // қазақ әліпбиінің 42 әрпі: v — дауысты, c — дауыссыз, s — белгі
    const ABC = 'А:v,Ә:v,Б:c,В:c,Г:c,Ғ:c,Д:c,Е:v,Ё:v,Ж:c,З:c,И:v,Й:c,К:c,Қ:c,Л:c,М:c,Н:c,Ң:c,О:v,Ө:v,П:c,Р:c,С:c,Т:c,У:v,Ұ:v,Ү:v,Ф:c,Х:c,Һ:c,Ц:c,Ч:c,Ш:c,Щ:c,Ъ:s,Ы:v,І:v,Ь:s,Э:v,Ю:v,Я:v'.split(',').map((x, i) => { const [ch, t] = x.split(':'); return { ch, t, v: t === 'v' ? 1 : 0, k: 'AB' + String(i).padStart(2, '0'), i }; });
    const ABCOL = { v: '#c8344a', c: '#2f64c8', s: '#2fae4a' };
    let HEARD; try { HEARD = new Set(JSON.parse(localStorage.getItem('bq_ab') || '[]')); } catch (e) { HEARD = new Set(); }
    BQ.ABC = ABC; BQ.heardLetters = HEARD;
    BQ.markLetter = (i) => { if (HEARD.has(i)) return; HEARD.add(i); try { localStorage.setItem('bq_ab', JSON.stringify([...HEARD])); } catch (e) {} BQ.emit && BQ.emit('letter', HEARD.size); };
    const drawLetters = () => { const V = BQ.shuffle(ABC.filter((L) => L.t === 'v')).slice(0, 4), Cn = BQ.shuffle(ABC.filter((L) => L.t === 'c')).slice(0, 4); return BQ.shuffle([...V, ...Cn]); };
    st.tasks = [
      { t: 'Дыбыстар үйі', async fn(c) {
        closeGate();
        UI.body(`<p>Әріп тасын бас — дыбысты тыңда. Сосын үйін таңда:</p><div class="opts" style="grid-template-columns:1fr 1fr"><div class="opt sm" style="border-color:#c8344a">Қызыл үй<br><b style="color:#c8344a">ДАУЫСТЫ</b></div><div class="opt sm" style="border-color:#2f64c8">Көк үй<br><b style="color:#2f64c8">ДАУЫССЫЗ</b></div></div><div class="dots" id="d1"></div>`);
        UI.foot([{ t: 'Ереже', ic: 'bulb', fn: () => BQ.guide.say('s1_rule') }, { t: 'Қайта тыңдау', ic: 'replay', fn: () => BQ.guide.say('s1_t1') }]);
        const blocks = drawLetters().map((L, i) => { const b = P.letterBlock(L.ch, L.v ? '#c8344a' : '#2f64c8'); b.scale.setScalar(0.85); const v = F.L(2.2, -3.6 + i * 1.03, 0.6); put(b, v); b.rotation.y = yaw + PI + PI; face(b, F.L(-12, 0)); b.userData.L = L; b.userData.home = v.clone(); c.own(b); return b; });
        let sel = null, left = blocks.length; const g = c.gate();
        blocks.forEach((b) => c.pick(b, () => {
          if (b.userData.doneB) return;
          if (sel && sel !== b) sel.position.y = sel.userData.home.y;
          sel = b; BQ.sfx('pop'); b.position.y = b.userData.home.y + 0.7; BQ.guide.say(b.userData.L.k); BQ.markLetter(b.userData.L.i);
        }, 'Әріпті бас — тыңда'));
        const toYurt = (vow) => async () => {
          if (!sel) { BQ.toast('Алдымен әріп тасын таңда', 'hand'); return; }
          const b = sel; sel = null;
          if (b.userData.L.v === vow) {
            b.userData.doneB = true; BQ.sfx('ok'); const from = b.position.clone(), to = (vow ? yR : yB).position.clone().add(new V3(0, 1, 0)).lerp(F.L(0, 0, 1), 0.25);
            P.sparkles(from); BQ.anim(0.9, (k) => { b.position.lerpVectors(from, to, k); b.position.y += Math.sin(k * PI) * 2; b.scale.setScalar(1 - k * 0.6); });
            $('#d1').append(BQ.h('<span></span>')); left--;
            BQ.guide.say(praise()); if (!left) g.done();
          } else { BQ.sfx('no'); b.position.y = b.userData.home.y; BQ.guide.say('no2'); }
        };
        c.pick(yR, toYurt(1), 'Дауысты дыбыстар үйі'); c.pick(yB, toYurt(0), 'Дауыссыз дыбыстар үйі');
        c.say(['s1_in', 's1_hare', 's1_t1']).catch(() => {});
        await g.p; await c.wait(600);
        openGate(); P.sparkles(F.L(5, 0, 3), 0xffe27a, 30); rig(C.hare).act = 'happy';
        await c.say('s1_done1');
      } },
      { t: 'Әліппе қабырғасы', async fn(c) {
        // 42 әріптің 3D қабырғасы: 7 баған × 6 қатар
        const wall = new T.Group(); put(wall, F.L(1.6, 0)); face(wall, F.L(-12, 0)); c.own(wall);
        const boardM = BQ.std(0x8a5a2b, { roughness: 0.6 });
        BQ.add(wall, new T.BoxGeometry(6.0, 5.0, 0.25), boardM, 0, 2.75, -0.35);
        [-1, 1].forEach((sd) => BQ.add(wall, BQ.G.cyl(0.14, 0.18, 5.4, 10), BQ.std(0xe4b34c, { metalness: 0.9, roughness: 0.3 }), sd * 3.1, 2.7, -0.35));
        const ttl = P.label('ӘЛІППЕ — 42 ӘРІП', { w: 1024, h: 150, sw: 4.6, font: '900 84px Lora, serif', bg: '#0d7a78', fg: '#ffe7a6', border: '#f6d77c' }); ttl.position.set(0, 5.6, -0.3); wall.add(ttl);
        const heard = HEARD;
        const ring = new T.MeshBasicMaterial({ color: 0xffd24a });
        const cubes = ABC.map((L, i) => {
          const b = P.letterBlock(L.ch, ABCOL[L.t]); b.scale.setScalar(0.62);
          const col = i % 7, row = Math.floor(i / 7);
          b.position.set((col - 3) * 0.8, 4.65 - row * 0.8, 0); b.userData.y = b.position.y; wall.add(b);
          const star = new T.Mesh(BQ.G.sph(0.09, 12, 8), ring); star.position.set(0.3, 0.3, 0.36); star.visible = heard.has(i); b.add(star); b.userData.star = star;
          return b;
        });
        const cnt = () => { $('#abn') && ($('#abn').textContent = heard.size + ' / 42'); };
        UI.body(`<p>Әріпті бас — тыңда, сөз үйрен! <b style="color:#c8344a">Қызыл</b> — дауысты, <b style="color:#2f64c8">көк</b> — дауыссыз, <b style="color:#2fae4a">жасыл</b> — белгі.</p><div style="text-align:center;font:900 30px Lora,serif;color:#1d2a57" id="abL">?</div><div style="text-align:center;font:800 15px Nunito;color:#6b6676">Тыңдалған әріптер: <b id="abn"></b></div>`);
        cnt();
        const g = c.gate(); let saidHalf = heard.size >= 21, saidAll = heard.size >= 42;
        UI.foot([{ t: 'Әліппе әні', ic: 'sound', fn: () => BQ.guide.say('ab_in') }, { t: 'Келесі', ic: 'check', cls: 'gold', fn: () => g.done() }]);
        cubes.forEach((b, i) => c.pick(b, async () => {
          BQ.sfx('pop'); BQ.anim(0.5, (k) => { b.position.z = Math.sin(k * PI) * 0.5; b.rotation.y = Math.sin(k * PI) * 0.4; });
          $('#abL').textContent = ABC[i].ch + ' ' + ABC[i].ch.toLowerCase();
          BQ.markLetter(i); b.userData.star.visible = true; cnt();
          await BQ.guide.say(ABC[i].k);
          if (!saidAll && heard.size >= 42) { saidAll = true; BQ.confetti(60); BQ.sfx('win'); BQ.guide.say('ab_all'); }
          else if (!saidHalf && heard.size >= 21) { saidHalf = true; BQ.guide.say('ab_half'); }
        }, 'Әріпті бас — тыңда'));
        c.say('ab_in').catch(() => {});
        if (BQ.TEST && !BQ.Q.get('stay')) g.done();
        await g.p;
      } },
      { t: 'Буындау', async fn(c) {
        const drum = P.drum(); put(drum, F.L(0.6, 1.7)); c.own(drum);
        const stump = P.stump(0.55, 0.9); put(stump, F.L(0.6, -1.4)); c.own(stump);
        const WORDS = [{ k: 'W_alma', t: 'Ал-ма', n: 2, m: () => P.apple(0.45) }, { k: 'W_bal', t: 'Бал', n: 1, m: () => P.honey() }, { k: 'W_banan', t: 'Ба-нан', n: 2, m: () => P.banana() }, { k: 'W_baursaq', t: 'Бау-ыр-сақ', n: 3, m: null }, { k: 'W_almurt', t: 'Ал-мұрт', n: 2, m: () => P.pear() }];
        let count = 0, last = 0, cur = null, word = null;
        const body = UI.body(`<p>Сөзді тыңда. Әр буынға барабанды бір рет соқ!</p><div style="text-align:center;font:900 34px Lora,serif;color:#1d2a57;min-height:44px" id="wd">?</div><div class="dots" id="d2"></div>`);
        const hitDrum = () => { if (!cur) return; count++; last = performance.now(); BQ.sfx('drum'); $('#d2').append(BQ.h('<span></span>')); BQ.anim(0.15, (k) => drum.userData.skin.scale.set(1, 1 - Math.sin(k * PI) * 0.6, 1)); };
        c.pick(drum, hitDrum, 'Барабанды соқ!');
        UI.foot([{ t: 'Соқ!', ic: 'hand', cls: 'gold', fn: hitDrum }, { t: 'Сөзді тыңда', ic: 'sound', fn: () => cur && BQ.guide.say(cur.k) }, { t: 'Қайта санау', ic: 'replay', fn: () => { count = 0; $('#d2').innerHTML = ''; } }]);
        await c.say('s1_t2');
        for (const w of WORDS) {
          cur = null; count = 0; $('#d2').innerHTML = ''; $('#wd').textContent = '?';
          if (word) { st.root.remove(word); word = null; }
          if (w.m) { word = w.m(); put(word, F.L(0.6, -1.4, 1.35)); face(word, F.L(-10, 0)); st.root.add(word); } else { rig(C.baur).act = 'happy'; }
          await c.say(w.k); rig(C.baur).act = 'idle';
          cur = w; last = 0;
          // санақты күту
          while (true) {
            await c.wait(150);
            if (count && performance.now() - last > (BQ.TEST ? 0 : 1500)) {
              if (count === w.n) { BQ.sfx('ok'); $('#wd').textContent = w.t; P.sparkles(F.L(0.6, -1.4, 1.6)); await c.say('syl' + w.n); break; }
              BQ.sfx('no'); await c.say('syl_no'); count = 0; $('#d2').innerHTML = ''; await c.say(w.k); last = 0;
            }
            if (BQ.TEST) { count = w.n; last = 1; }
          }
          await c.wait(400);
        }
        if (word) st.root.remove(word);
        cur = null;
      } },
      { t: 'Сұрақтар', async fn(c) {
        rig(C.fox).act = 'idle';
        UI.body(`<img class="pic" src="assets/img/syllables.jpg" alt=""><p>Түлкі сөзі қандай дыбыстан басталады?</p>`);
        let g = c.gate();
        $('#tkBody').append(opts([{ t: 'Т', ok: 1 }, { t: 'А' }, { t: 'О' }], async (o, b) => { if (o.ok) { b.classList.add('ok'); BQ.sfx('ok'); await BQ.guide.say('s1_q1ok'); g.done(); } else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('no1'); setTimeout(() => b.classList.remove('no'), 600); } }, 'letter'));
        c.say('s1_q1').catch(() => {}); await g.p;
        UI.body(`<p style="font-size:20px">Т — дауысты ма, дауыссыз ба?</p>`); g = c.gate();
        $('#tkBody').append(opts([{ t: 'Дауысты', html: '<b style="font:900 40px Lora;color:#c8344a">А</b>' }, { t: 'Дауыссыз', ok: 1, html: '<b style="font:900 40px Lora;color:#2f64c8">Т</b>' }], async (o, b) => { if (o.ok) { b.classList.add('ok'); BQ.sfx('ok'); await BQ.guide.say('s1_q2ok'); g.done(); } else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('no2'); setTimeout(() => b.classList.remove('no'), 600); } }));
        c.say('s1_q2').catch(() => {}); await g.p;
      } },
      { t: 'Сөйлейік', async fn(c) {
        UI.body(`<img class="pic" src="assets/img/autumn.jpg" alt=""><p class="say">Кімдер? Не істеп жатыр? Құстар қайда ұшып барады?</p>`);
        const g = c.gate();
        UI.foot([{ t: 'Микрофон', ic: 'mic', cls: 'teal', fn: () => recordVoice(c) }, { t: 'Көмек', ic: 'bulb', fn: () => BQ.guide.say('s1_hint') }, { t: 'Айттым!', ic: 'check', cls: 'gold', fn: () => g.done() }]);
        c.say('s1_t3').catch(() => {});
        await g.p; UI.foot([]); rig(C.baur).act = 'happy'; await c.say('s1_said'); rig(C.baur).act = 'idle';
      } },
    ];
    st.end = async (c) => { rig(C.hare).act = 'wave'; await c.say('s1_bye'); rig(C.hare).act = 'idle'; };
  })();

  // =============================================================
  //                         2. КҮЗГІ БАҚ
  // =============================================================
  (function () {
    const st = ST[2], F = st.F, yaw = Math.atan2(F.f.x, F.f.z);
    // күзгі алма ағаштары (жеке, басуға болатын алмалар)
    const autumn = [0xe39a2a, 0xd9682a, 0xf0c03a, 0xc9502a, 0x8fb43a];
    const treeApples = [];
    [[4, -5.5], [7.5, -1], [4.5, 4.8]].forEach(([a, b], ti) => {
      const v = F.L(a, b), g = new T.Group(); put(g, v); st.root.add(g);
      BQ.add(g, BQ.G.cyl(0.32, 0.45, 3, 10), BQ.std(0x6e4a2c, { roughness: 0.9 }), 0, 1.5, 0);
      for (let k = 0; k < 7; k++) { const a2 = (k / 7) * PI * 2; BQ.add(g, W.blobGeo(k + ti, 2), BQ.std(autumn[(k + ti) % 5], { roughness: 0.8 }), Math.cos(a2) * (k ? 1.3 : 0), k ? BQ.rnd(3, 3.8) : 4.3, Math.sin(a2) * (k ? 1.3 : 0), BQ.rnd(1.2, 1.6)); }
      // алмалар жапырақтың сыртында, камераға қараған жақта — бәрі көрінеді
      const cam = F.L(-10, 0), base = Math.atan2(cam.z - v.z, cam.x - v.x);
      for (let k = 0; k < 7; k++) { const ap = P.apple(0.32); const a2 = base + (k / 6 - 0.5) * 2.4, lo = k % 2 === 0, r = lo ? 2.55 : 3.15; ap.position.set(Math.cos(a2) * r, lo ? BQ.rnd(1.9, 2.3) : BQ.rnd(3.0, 3.5), Math.sin(a2) * r); g.add(ap); ap.userData.home = ap.position.clone(); ap.userData.tree = g; ap.userData.ph = k + ti * 3; treeApples.push(ap); }
    });
    BQ.onTick((dt, t) => { if (!st.root.visible) return; treeApples.forEach((ap) => { if (ap.parent === ap.userData.tree) { ap.rotation.z = Math.sin(t * 2.2 + ap.userData.ph) * 0.18; ap.scale.setScalar(1 + Math.sin(t * 3 + ap.userData.ph) * 0.06); } else ap.scale.setScalar(1); }); });
    // жапырақтар
    const lv = []; for (let i = 0; i < 160; i++) { const v = F.L(BQ.rnd(-2, 10), BQ.rnd(-8, 8)); lv.push({ x: v.x, y: v.y + 0.03, z: v.z, s: BQ.rnd(0.12, 0.22), sy: 0.02, ry: Math.random() * PI, c: [0xe39a2a, 0xd9682a, 0xf0c03a, 0xb5442a][i % 4] }); }
    st.root.add(W.inst(new T.CircleGeometry(1, 6).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: T.DoubleSide }), lv, false));
    // дастарқан, себеттер
    const rug = new T.Mesh(new T.PlaneGeometry(4.6, 6.6), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(256, 384, (g, w, h) => { g.fillStyle = '#b8323a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d27a'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); for (let k = 0; k < 3; k++) BQ.ornament(g, w / 2, 80 + k * 115, 2.2, '#f2d27a', 6); })) }));
    rug.rotation.x = -PI / 2; rug.rotation.z = yaw; put(rug, F.L(1.6, 0, 0.04)); rug.receiveShadow = true; st.root.add(rug);
    const bA = P.basket(0.9), bB = P.basket(0.9); put(bA, F.L(1.6, -1.6, 0.05)); put(bB, F.L(1.6, 1.6, 0.05)); st.root.add(bA, bB);
    const slotsOf = (b) => { const arr = []; for (let i = 0; i < 8; i++) { const a = (i / 6) * PI * 2, r = i < 6 ? 0.45 : 0.15; arr.push(new V3(Math.cos(a) * r, 0.35 + (i >= 6 ? 0.25 : 0), Math.sin(a) * r)); } return arr; };
    C.bear.position.copy(F.L(5, 2.4)); st.root.add(C.bear);
    const sg = P.sign(2, 'Күзгі бақ', DIR[2].c); put(sg, F.L(-5, 6.8)); face(sg, F.L(-14, 0)); st.root.add(sg);
    st.place = () => { put(C.baur, F.L(0.2, -3.5)); put(C.girl, F.L(-0.6, -5.2)); put(C.boy, F.L(-0.4, 3.9)); const cp = F.L(-10, 0, 4); [C.baur, C.girl, C.boy, C.bear].forEach((c) => face(c, cp)); };
    st.view = (i) => i === 0 || i === 2 ? viewOf(F.L(-10, 0, 6.5), F.L(3, 0, 2)) : viewOf(F.L(-8.5, 0, 4.4), F.L(1.6, 0, 1.0));
    st.teacher = '<ul><li><b>Бағыт:</b> танымдық және зияткерлік дағдылар — санау, салыстыру, теңестіру.</li><li>Бірінші себетте 4, екіншісінде 6 алма: «Қай себетте көп? Қайсысында аз?» → <b>4 &lt; 6</b>.</li><li>Ұғымдар: көп — аз — тең, үлкен — кіші; пішіндер (дөңгелек, үшбұрыш, шаршы, тіктөртбұрыш, сопақша).</li><li>Баланың жауапты жаттап айтуы емес, өзі ойлап табуы маңызды.</li></ul>';
    let inA = [], inB = [];
    const toBasket = (ap, b, list) => {
      const w = ap.getWorldPosition(new V3()); ap.parent.remove(ap); st.root.add(ap); ap.position.copy(w);
      const slot = slotsOf(b)[list.length], to = b.position.clone().add(slot); list.push(ap);
      return BQ.anim(0.7, (k) => { ap.position.lerpVectors(w, to, k); ap.position.y += Math.sin(k * PI) * 1.5; ap.rotation.z = k * 4; });
    };
    const resetApples = () => { [...inA, ...inB].forEach((ap) => { st.root.remove(ap); ap.userData.tree.add(ap); ap.position.copy(ap.userData.home); ap.rotation.set(0, 0, 0); }); inA = []; inB = []; };
    let numSpr = null; const showNum = (txt, col) => { if (numSpr) st.root.remove(numSpr); numSpr = P.sprite(txt, { w: 768, h: 220, sw: 3.0, font: '900 150px Lora, serif', fg: col || '#1d2a57' }); put(numSpr, F.L(2.4, 0, 3.0)); st.root.add(numSpr); };
    const fillTo = async (c, b, list, n, from = 0) => {
      const g = c.gate(); let busy = false;
      treeApples.forEach((ap) => c.pick(ap, async () => {
        if (busy || ap.parent !== ap.userData.tree || list.length >= n) return; busy = true; BQ.sfx('pop');
        await toBasket(ap, b, list); BQ.guide.say('n' + list.length); $('#dd') && $('#dd').append(BQ.h('<span></span>')); busy = false;
        if (list.length >= n) g.done();
      }, 'Алманы бас'));
      if (BQ.TEST) { while (list.length < n) { const ap = treeApples.find((a) => a.parent === a.userData.tree); await toBasket(ap, b, list); } g.done(); }
      await g.p; await c.wait(900);
    };
    st.tasks = [
      { t: 'Алма теру', async fn(c) {
        resetApples(); if (numSpr) st.root.remove(numSpr);
        UI.body(`<p>Ағаштағы алманы бас — ол себетке түседі. Бірге санайық!</p><div class="dots" id="dd"></div>`);
        await c.say(['s2_in', 's2_bear', 's2_t1']);
        await fillTo(c, bA, inA, 4); showNum('4', '#e8902a');
        $('#dd').innerHTML = ''; await c.say('s2_t1b');
        await fillTo(c, bB, inB, 6); showNum('4     6');
      } },
      { t: 'Салыстыру', async fn(c) {
        if (inA.length !== 4 || inB.length !== 6) { resetApples(); for (let i = 0; i < 4; i++) await toBasket(treeApples.filter((a) => a.parent === a.userData.tree)[0], bA, inA); for (let i = 0; i < 6; i++) await toBasket(treeApples.filter((a) => a.parent === a.userData.tree)[0], bB, inB); }
        showNum('4  ?  6');
        UI.body(`<img class="pic" src="assets/img/step2_compare.jpg" alt=""><p>Қай себетте алма көп? Сол себетті бас!</p>`);
        const g = c.gate();
        c.pick(bB, async () => { BQ.sfx('ok'); P.sparkles(bB.position.clone().add(new V3(0, 1, 0))); showNum('4 < 6', '#0d7a78'); await BQ.guide.say('s2_more'); g.done(); }, 'Бұл себетте нешеу?');
        c.pick(bA, async () => { BQ.sfx('no'); await BQ.guide.say('s2_less_no'); }, 'Бұл себетте нешеу?');
        c.say('s2_t2').catch(() => {}); await g.p;
        UI.body(`<img class="pic" src="assets/img/step2_answer.jpg" alt=""><p class="say" style="font-size:20px;text-align:center"><b>4 &lt; 6</b> — Төрт алтыдан кем</p>`);
        await c.wait(1200);
      } },
      { t: 'Теңестіру', async fn(c) {
        while (inA.length > 4) { const ap = inA.pop(); st.root.remove(ap); ap.userData.tree.add(ap); ap.position.copy(ap.userData.home); }
        showNum('4 < 6');
        UI.body(`<p>Бірінші себетке тағы алма қос — екі себетте бірдей болсын!</p><div class="dots" id="dd">${'<span></span>'.repeat(4)}</div>`);
        await c.say('s2_t3');
        await fillTo(c, bA, inA, 6);
        showNum('6 = 6', '#0d7a78'); BQ.sfx('win'); await c.say('s2_eq');
      } },
      { t: 'Үлкен — кіші', async fn(c) {
        if (numSpr) st.root.remove(numSpr);
        const big = P.apple(0.6), small = P.apple(0.22, 0x3faa3a), side = Math.random() < 0.5 ? 1 : -1;
        const s1 = P.stump(0.7, 0.7), s2 = P.stump(0.7, 0.7); put(s1, F.L(0, side * 1.9)); put(s2, F.L(0, -side * 1.9)); c.own(s1); c.own(s2);
        put(big, F.L(0, side * 1.9, 1.3)); put(small, F.L(0, -side * 1.9, 0.95)); c.own(big); c.own(small);
        UI.body('<p>Қай алма үлкен? Қайсысы кіші?</p><div class="opts" style="grid-template-columns:1fr 1fr"><div class="opt">ҮЛКЕН<br><span style="font-size:44px;color:#d8232a">●</span></div><div class="opt">кіші<br><span style="font-size:20px;color:#3faa3a">●</span></div></div>');
        let stage = 0; const g = c.gate();
        c.pick(big, async () => { if (stage !== 0) return; stage = 1; BQ.sfx('ok'); P.sparkles(big.position); await BQ.guide.say('s2_bigok'); await BQ.guide.say('s2_t4b'); stage = 2; }, 'Алманы бас');
        c.pick(small, async () => { if (stage === 0) { BQ.sfx('no'); BQ.guide.say('no1'); return; } if (stage !== 2) return; stage = 3; BQ.sfx('ok'); P.sparkles(small.position); await BQ.guide.say('s2_smallok'); g.done(); }, 'Алманы бас');
        c.say('s2_t4').catch(() => {}); await g.p;
      } },
      { t: 'Пішіндер әлемі', async fn(c) {
        const K = ['circle', 'tri', 'sq', 'rect', 'oval'], NM = { circle: 'Дөңгелек', tri: 'Үшбұрыш', sq: 'Шаршы', rect: 'Тіктөртбұрыш', oval: 'Сопақша' };
        const shapes = BQ.shuffle(K).map((k, i) => { const s = P.shape(k); put(s, F.L(1.2, -4 + i * 2, 1.2)); face(s, F.L(-10, 0, 1.2)); s.userData.k = k; s.userData.y = s.position.y; c.own(s); return s; });
        UI.body(`<img class="pic" src="assets/img/shapes.jpg" alt=""><p>Тыңда. Таны. Дұрыс пішінді тап!</p><div class="dots" id="dd"></div>`);
        let want = null, g = null;
        shapes.forEach((s) => c.pick(s, async () => {
          if (!want) return;
          if (s.userData.k === want) { BQ.sfx('ok'); P.sparkles(s.position); BQ.anim(0.6, (k) => (s.position.y = s.userData.y + Math.sin(k * PI) * 1.2)); $('#dd').append(BQ.h('<span></span>')); want = null; BQ.toast(NM[s.userData.k], 'shapes'); g.done(); }
          else { BQ.sfx('no'); BQ.anim(0.4, (k) => (s.rotation.z = Math.sin(k * PI * 4) * 0.3)); }
        }, 'Пішінді бас'));
        UI.foot([{ t: 'Қайта тыңдау', ic: 'replay', fn: () => want && BQ.guide.say('sh_' + want) }]);
        await c.say('s2_t5');
        for (const k of BQ.shuffle(K)) { g = c.gate(); want = k; await c.say('sh_' + k); if (BQ.TEST) g.done(); await g.p; await c.wait(500); }
      } },
    ];
    st.end = async (c) => { rig(C.bear).act = 'happy'; await c.say('s2_bye'); rig(C.bear).act = 'idle'; };
  })();

  // =============================================================
  //                         3. ДОСТЫҚ КӨПІРІ
  // =============================================================
  let buildBridgeInstant = () => {};
  (function () {
    const st = ST[3], F = st.F, F0 = frame(st, 0), yaw = Math.atan2(F.f.x, F.f.z);
    const bridge = new T.Group(); st.root.add(bridge);
    const slots = []; const NS = 8;
    for (let k = 0; k < NS; k++) { const a = -5.25 + k * 1.5, p = F0.L(a, 0); const y = deckY(a); slots.push({ pos: new V3(p.x, y, p.z), a }); }
    // тіректер
    const stone = BQ.std(0x9c968a, { roughness: 0.9 });
    [-6.8, 6.8].forEach((a) => [-1, 1].forEach((s) => { const v = F0.L(a, s * 2.3); BQ.add(bridge, BQ.G.cyl(0.35, 0.45, 2.6, 10), stone, v.x, W.WATER + 0.9, v.z); }));
    const planks = [];
    const rails = new T.Group(); bridge.add(rails); rails.visible = false;
    (function () { const wood = BQ.std(0x8a5a2b, { roughness: 0.7 }); [-1, 1].forEach((s) => { const pts = slots.map((sl) => { const v = F0.L(sl.a, s * 2.05); return new V3(v.x, sl.pos.y + 1.1, v.z); }); const cur = new T.CatmullRomCurve3(pts); BQ.add(rails, new T.TubeGeometry(cur, 40, 0.09, 8), BQ.std(0xe4b34c, { metalness: 1, roughness: 0.3 })); pts.forEach((p) => BQ.add(rails, BQ.G.cyl(0.08, 0.08, 1.1, 8), wood, p.x, p.y - 0.55, p.z)); }); })();
    const PAL = ['#e0473c', '#f6c62a', '#2fae4a', '#2f6fe0', '#8a3fd6', '#ff8a2a'];
    function placePlank(i, col, orn) {
      const pl = P.plank(col, orn), sl = slots[i]; put(pl, sl.pos); pl.rotation.y = yaw; bridge.add(pl); planks[i] = pl;
      const dx = Math.cos(PI * (sl.a + 6.5) / 13) * 0.85 * PI / 13; pl.rotateX(-Math.atan(dx) * 1);
      return pl;
    }
    buildBridgeInstant = () => { for (let i = 0; i < NS; i++) if (!planks[i]) placePlank(i, PAL[i % PAL.length], i % 2); rails.visible = true; S.bridge = true; };
    // киіз үй алаңы
    const site = F.L(-3, -8.5), siteG = new T.Group(); put(siteG, site); face(siteG, F.L(4, 0)); st.root.add(siteG);
    const rug = new T.Mesh(new T.CircleGeometry(3.4, 48), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(256, 256, (g) => { g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#b8323a'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 118, 0, PI * 2); g.stroke(); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; BQ.ornament(g, 128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80, 1.3, '#b8323a', 5); } })) }));
    rug.rotation.x = -PI / 2; rug.position.y = 0.05; rug.receiveShadow = true; siteG.add(rug);
    C.wolf.position.copy(F.L(1.5, 3.6)); st.root.add(C.wolf);
    const sg = P.sign(3, 'Достық көпірі', DIR[3].c); put(sg, F.L(-11, 2.2)); face(sg, F.L(-4, -12)); st.root.add(sg);
    st.place = () => { put(C.baur, F.L(0, 0)); put(C.girl, F.L(-1.6, -1.8)); put(C.boy, F.L(-1.6, 1.8)); const cp = F.L(-8, -9, 4); [C.baur, C.girl, C.boy, C.wolf].forEach((c) => face(c, cp)); };
    st.view = (i) => i === 0 ? viewOf(F0.L(-6, -15, 8), F0.L(-2, 0, 0.6)) : viewOf(F.L(3, -2.5, 6), F.L(-3, -8.5, 1.4));
    st.teacher = '<ul><li><b>Бағыт:</b> шығармашылық және зерттеу дағдылары.</li><li>«Достық көпірі: 4 топ — 4 шешім»: 1-топ жапсырады, 2-топ сурет салады, 3-топ ермексаздан мүсіндейді, 4-топ құрылыс бөлшектерінен құрастырады. «Көпірімізден Бауырсақ өте ала ма?»</li><li>Ұлттық құндылық: киіз үйді ретімен тұрғызу — 1) кереге, 2) есік, 3) уықтар, 4) шаңырақ, 5) киіз. Реттілік пен құрылым.</li><li>Сұрақ: «Шаңырақ неге ең соңында көтеріледі?» — уықтар оны ұстап тұрады.</li></ul>';
    st.tasks = [
      { t: 'Көпір құрастыру', async fn(c) {
        let col = PAL[0], orn = false;
        UI.body(`<img class="pic" src="assets/img/step3_bridge.jpg" alt=""><p>Түсті таңда да, жарқыраған орынды бас:</p><div class="pal" id="pal"></div><label style="font:800 14px Nunito;display:flex;gap:8px;align-items:center"><input type="checkbox" id="orn"> Ою-өрнекпен</label><div class="dots" id="dd"></div>`);
        PAL.forEach((p, i) => { const b = BQ.h(`<button style="background:${p}" class="${i ? '' : 'on'}"></button>`); b.onclick = () => { col = p; BQ.$$('#pal button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); BQ.sfx('click'); }; $('#pal').append(b); });
        $('#orn').onchange = (e) => (orn = e.target.checked);
        if (!S.bridge) { planks.forEach((p) => p && bridge.remove(p)); planks.length = 0; rails.visible = false; }
        const ghostM = new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35 });
        let left = 0; const g = c.gate();
        slots.forEach((sl, i) => {
          if (planks[i]) return; left++;
          const gh = new T.Mesh(new T.BoxGeometry(1.2, 0.36, 4.3), ghostM); put(gh, sl.pos); gh.rotation.y = yaw; c.own(gh, bridge);
          c.pick(gh, () => {
            W.unpick(gh); bridge.remove(gh); const pl = placePlank(i, col, orn); const y0 = pl.position.y;
            BQ.sfx('drop'); BQ.anim(0.5, (k) => (pl.position.y = y0 + (1 - k) * 3), BQ.ease.out); $('#dd').append(BQ.h('<span></span>'));
            if (--left === 0) g.done();
          }, 'Бөлшекті осында қой');
        });
        BQ.onTick && (ghostM.opacity = 0.35);
        if (!left) g.done();
        c.say(['s3_in', 's3_wolf', 's3_t1']).catch(() => {});
        if (BQ.TEST) buildBridgeInstant(), g.done();
        await g.p;
        rails.visible = true; S.bridge = true; BQ.sfx('win'); P.sparkles(F0.L(0, 0, 2), 0xffe27a, 30);
        await c.say('s3_cross');
        // Бауырсақ көпірден өтіп, қайтып келеді
        rig(C.baur).act = 'walk'; const u0 = F.u, u1 = F0.u + 9 / RL;
        await BQ.anim(3, (k) => { const u = BQ.lerp(u0, u1, k); put(C.baur, walkPos(u, 0)); const t = W.roadTan(u); C.baur.rotation.y = Math.atan2(t.x, t.z); W.camCtl.target.lerp(C.baur.position.clone().add(new V3(0, 1, 0)), 0.08); }, BQ.ease.lin);
        rig(C.baur).act = 'happy'; await c.say('s3_crossed');
        rig(C.baur).act = 'walk';
        await BQ.anim(3, (k) => { const u = BQ.lerp(u1, u0, k); put(C.baur, walkPos(u, 0)); const t = W.roadTan(u); C.baur.rotation.y = Math.atan2(-t.x, -t.z); }, BQ.ease.lin);
        rig(C.baur).act = 'idle'; st.place();
      } },
      { t: 'Киіз үй құрастыру', async fn(c) {
        siteG.children.slice(1).forEach((o) => siteG.remove(o));
        const R0 = 2.6, H0 = 1.6;
        const parts = {};
        // кереге
        const latt = BQ.tex(BQ.canvas(512, 128, (g) => { g.clearRect(0, 0, 512, 128); g.strokeStyle = '#c08a4a'; g.lineWidth = 6; for (let x = -128; x < 640; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 128, 128); g.stroke(); g.beginPath(); g.moveTo(x + 128, 0); g.lineTo(x, 128); g.stroke(); } }), [4, 1]);
        parts.kerege = new T.Mesh(new T.CylinderGeometry(R0, R0, H0, 64, 1, true, 0.35, PI * 2 - 0.7), new T.MeshStandardMaterial({ map: latt, transparent: true, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.7 })); parts.kerege.position.y = H0 / 2;
        parts.esik = new T.Group(); BQ.add(parts.esik, new T.BoxGeometry(1.3, H0 * 0.95, 0.12), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(128, 192, (g) => { g.fillStyle = '#c0392b'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#f2d27a'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 180); BQ.ornament(g, 64, 60, 1.6, '#f2d27a', 4); BQ.ornament(g, 64, 140, 1.6, '#f2d27a', 4); })) }), 0, H0 * 0.48, R0);
        parts.shanyraq = new T.Group(); const shR = 0.7, shM = BQ.std(0xe4b34c, { metalness: 0.6, roughness: 0.35 }); BQ.add(parts.shanyraq, new T.TorusGeometry(shR, 0.14, 14, 48), shM, 0, 0, 0).rotation.x = PI / 2; for (let i = 0; i < 3; i++) BQ.add(parts.shanyraq, BQ.G.cyl(0.07, 0.07, shR * 2, 10), shM, 0, 0.08, 0).rotation.set(0, (i * PI) / 3, PI / 2); for (let i = 0; i < 2; i++) BQ.add(parts.shanyraq, BQ.G.cyl(0.06, 0.06, shR * 2, 10), BQ.std(0xb5442a), 0, 0.14, 0).rotation.set(0, PI / 2 * i + PI / 4, PI / 2); parts.shanyraq.position.y = H0 + 1.2;
        parts.uyq = new T.Group(); for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2, p1 = new V3(Math.cos(a) * R0, H0, Math.sin(a) * R0), p2 = new V3(Math.cos(a) * shR, H0 + 1.2, Math.sin(a) * shR); const m = BQ.add(parts.uyq, BQ.G.cyl(0.035, 0.035, p1.distanceTo(p2), 6), BQ.std(0xd04a3a, { roughness: 0.6 })); m.position.copy(p1).add(p2).multiplyScalar(0.5); m.lookAt(p2); m.rotateX(PI / 2); }
        const feltM = new T.MeshPhysicalMaterial({ color: 0xf7f1e3, roughness: 0.95, sheen: 0.7, sheenColor: new T.Color('#fff') });
        parts.kiiz = new T.Group(); BQ.add(parts.kiiz, new T.CylinderGeometry(R0 + 0.05, R0 + 0.05, H0, 64, 1, true, 0.35, PI * 2 - 0.7), feltM, 0, H0 / 2, 0); BQ.add(parts.kiiz, new T.CylinderGeometry(shR + 0.05, R0 + 0.1, 1.25, 64, 1, true), feltM, 0, H0 + 0.6, 0);
        const bandM = BQ.std(0xffffff, { roughness: 0.5 }); const band = BQ.add(parts.kiiz, new T.CylinderGeometry(R0 + 0.08, R0 + 0.08, 0.35, 64, 1, true, 0.35, PI * 2 - 0.7), bandM, 0, H0 * 0.82, 0);
        const setBand = (col) => { const b = BQ.bandMats(col, '#f2d27a', 14); bandM.map = b.map; bandM.needsUpdate = true; }; setBand('#c8344a');
        const ORDER = ['kerege', 'esik', 'uyq', 'shanyraq', 'kiiz'], NM = { kerege: 'Кереге', esik: 'Есік', shanyraq: 'Шаңырақ', uyq: 'Уықтар', kiiz: 'Киіз' };
        let step = 0; const g = c.gate();
        UI.body(`<p>Киіз үйді ретімен құрастыр! Келесі бөлікті таңда:</p><div class="opts" id="yp"></div><div class="dots" id="dd"></div>`);
        BQ.shuffle(ORDER).forEach((k) => { const b = BQ.h(`<button class="opt sm">${NM[k]}</button>`); b.onclick = async () => {
          if (b.disabled) return;
          if (k !== ORDER[step]) { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('y_wrong'); setTimeout(() => b.classList.remove('no'), 600); return; }
          b.disabled = true; b.classList.add('ok'); step++; BQ.sfx('ok');
          const o = parts[k]; siteG.add(o); o.traverse((m) => m.isMesh && (m.castShadow = true)); const y0 = o.position.y; BQ.anim(0.9, (q) => { o.position.y = y0 + (1 - q) * 4; o.scale.setScalar(0.6 + q * 0.4); }, BQ.ease.back);
          P.sparkles(siteG.position.clone().add(new V3(0, 2, 0))); $('#dd').append(BQ.h('<span></span>'));
          BQ.guide.say('y_' + k).then(() => { if (step === ORDER.length) g.done(); });
        }; $('#yp').append(b); });
        c.say('s3_t2').catch(() => {});
        if (BQ.TEST) { ORDER.forEach((k) => siteG.add(parts[k])); g.done(); }
        await g.p;
        UI.body(`<p>Киіз үй дайын! Енді ою-өрнегінің түсін өзің таңда:</p><div class="pal" id="pal2"></div><p style="font-size:14px;color:#6b6676">Шығармашылық тапсырма: дұрыс-бұрыс жоқ — өз талғамың!</p>`);
        ['#c8344a', '#0d7a78', '#2f64c8', '#8a3fd6', '#e8902a', '#2fae4a'].forEach((p) => { const b = BQ.h(`<button style="background:${p}"></button>`); b.onclick = () => { setBand(p); BQ.sfx('sparkle'); BQ.$$('#pal2 button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; $('#pal2').append(b); });
        const g2 = c.gate(); UI.foot([{ t: 'Дайын!', ic: 'check', cls: 'gold', fn: () => g2.done() }]); await g2.p; UI.foot([]);
        BQ.confetti(40);
      } },
    ];
    st.end = async (c) => { rig(C.wolf).act = 'happy'; await c.say('s3_bye'); rig(C.wolf).act = 'idle'; };
  })();

  // =============================================================
  //                         4. СЕРГЕК ҚАДАМ
  // =============================================================
  (function () {
    const st = ST[4], F = st.F, yaw = Math.atan2(F.f.x, F.f.z);
    // кілем-алаң
    const mat = new T.Mesh(new T.CircleGeometry(5.2, 64), BQ.std(0xffffff, { map: BQ.tex(BQ.canvas(512, 512, (g) => { g.fillStyle = '#2f9a7a'; g.beginPath(); g.arc(256, 256, 256, 0, PI * 2); g.fill(); g.strokeStyle = '#f2d27a'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 236, 0, PI * 2); g.stroke(); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; BQ.ornament(g, 256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180, 2.4, '#f2d27a', 7); } BQ.ornament(g, 256, 256, 4, '#ffe7a6', 9); })) }));
    mat.rotation.x = -PI / 2; put(mat, F.L(0, 4.5, 0.05)); mat.receiveShadow = true; st.root.add(mat);
    const sg = P.sign(4, 'Сергек қадам', DIR[4].c); put(sg, F.L(-5, -3.2)); face(sg, F.L(-14, 0)); st.root.add(sg);
    const crew = () => [C.girl, C.baur, C.boy];
    st.place = () => { put(C.girl, F.L(-2.4, 4.5)); put(C.baur, F.L(0, 4.5)); put(C.boy, F.L(2.4, 4.5)); const cp = F.L(0, -7, 3); crew().forEach((c) => face(c, cp)); };
    st.view = () => viewOf(F.L(0, -7.5, 3.4), F.L(0, 4.5, 1.3));
    st.teacher = '<ul><li><b>Бағыт:</b> физикалық қасиеттер — жүру, жүгіру, көтерілу, тепе-теңдік, қол қимылдары.</li><li>«Өз орнында, өз қарқынымен орында»: әр бала мүмкіндігіне қарай қатысады (инклюзив).</li><li>Сергіту сәті — сабақтың жай үзілісі емес, оқу үдерісінің маңызды бөлігі.</li><li>Камера режимі — қалауынша: бейне компьютерден шықпайды, тек қозғалыс мөлшері есептеледі.</li></ul>';
    const MOVES = [{ k: 'march', t: 'Адымда', a: 'm_march' }, { k: 'rise', t: 'Көтеріл', a: 'm_rise' }, { k: 'balance', t: 'Тепе-теңдік сақта', a: 'm_balance' }, { k: 'wave', t: 'Қол бұлға', a: 'm_wave' }, { k: 'jump', t: 'Секір', a: 'm_jump' }, { k: 'turn', t: 'Айнал', a: 'm_turn' }];
    async function doMove(c, m) {
      BQ.$$('#mv .opt').forEach((b) => b.classList.toggle('ok', b.dataset.k === m.k));
      crew().forEach((x) => (rig(x).act = m.k));
      await c.say(m.a);
      for (let i = 0; i < 4; i++) { BQ.sfx('drum'); await c.wait(650); }
      crew().forEach((x) => (rig(x).act = 'idle'));
    }
    st.tasks = [
      { t: 'Бауырсақпен бірге қозғал', async fn(c) {
        UI.body(`<img class="pic" src="assets/img/step4_move.jpg" alt=""><p>Қимылды таңда немесе бәрін қатар орында:</p><div class="opts" id="mv"></div>`);
        MOVES.forEach((m) => { const b = BQ.h(`<button class="opt sm" data-k="${m.k}">${m.t}</button>`); b.onclick = () => { if (c.alive()) { BQ.guide.stop(); doMove(c, m).catch(() => {}); } }; $('#mv').append(b); });
        await c.say('s4_in');
        const g = c.gate();
        UI.foot([{ t: 'Бәрін орындау', ic: 'play', cls: 'gold', fn: async () => { for (const m of MOVES) await doMove(c, m); g.done(); } }, { t: 'Келесі', ic: 'next', fn: () => g.done() }]);
        if (BQ.TEST) g.done();
        await g.p;
      } },
      { t: 'Саусақ жаттығуы', async fn(c) {
        const F5 = ['Бас бармақ — бабам', 'Балан үйрек — әжем', 'Ортан терек — әкем', 'Шылдыр шүмек — шешем', 'Кішкентай бөбек — мен'];
        UI.body(`<div class="hand"><svg viewBox="0 0 300 260"><path class="f" id="f0" d="M70 170 C40 150 30 120 45 110 C60 100 75 120 90 140 Z"/><rect class="f" id="f1" x="92" y="40" width="34" height="120" rx="17"/><rect class="f" id="f2" x="132" y="22" width="34" height="138" rx="17"/><rect class="f" id="f3" x="172" y="36" width="34" height="124" rx="17"/><rect class="f" id="f4" x="212" y="70" width="30" height="96" rx="15"/><path class="f" d="M80 150 Q78 240 160 245 Q245 240 245 150 Z"/></svg></div><p class="say" id="fl" style="text-align:center;font-size:19px">Қолыңды көтер!</p>`);
        crew().forEach((x) => (rig(x).act = 'wave'));
        const d = BQ.guide.dur('m_finger'), marks = [0.16, 0.33, 0.5, 0.67, 0.84];
        const tm = marks.map((m, i) => setTimeout(() => { if (!c.alive()) return; BQ.$$('.hand .f').forEach((f) => f.classList.remove('on')); const f = $('#f' + i); f && f.classList.add('on'); $('#fl').textContent = F5[i]; BQ.sfx('pop'); }, m * d * 1000));
        try { await c.say('m_finger'); } finally { tm.forEach(clearTimeout); }
        crew().forEach((x) => (rig(x).act = 'idle'));
        const g = c.gate(); UI.foot([{ t: 'Тағы бір рет', ic: 'replay', fn: () => startTask(4, 1) }, { t: 'Келесі', ic: 'next', cls: 'gold', fn: () => g.done() }]); if (BQ.TEST) g.done(); await g.p;
      } },
      { t: 'Камерамен ойын', async fn(c) {
        UI.body(`<p>Камераны қос та, Бауырсақпен бірге секір, қол бұлға! Шкала толса — жеңіс!</p><video class="cam" id="cv" playsinline muted></video><div class="meter"><i id="mm"></i></div><p style="font-size:13px;color:#6b6676">Бейне ешқайда жіберілмейді: тек осы компьютерде қозғалыс мөлшері есептеледі.</p>`);
        const g = c.gate(); let stream = null;
        UI.foot([{ t: 'Камераны қосу', ic: 'cam', cls: 'teal', fn: async () => {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } }); const v = $('#cv'); v.srcObject = stream; await v.play();
            const cv = document.createElement('canvas'); cv.width = 80; cv.height = 60; const x = cv.getContext('2d', { willReadFrequently: true }); let prev = null, energy = 0;
            crew().forEach((q) => (rig(q).act = 'jump'));
            const loop = () => {
              if (!c.alive() || energy >= 100) { stream.getTracks().forEach((t) => t.stop()); if (c.alive() && energy >= 100) g.done(); return; }
              x.drawImage(v, 0, 0, 80, 60); const d = x.getImageData(0, 0, 80, 60).data; let m = 0;
              if (prev) { for (let i = 0; i < d.length; i += 16) m += Math.abs(d[i] - prev[i]); m /= d.length / 16; }
              prev = d.slice(); energy = Math.min(100, energy + Math.max(0, m - 4) * 0.18); $('#mm').style.width = energy + '%'; requestAnimationFrame(loop);
            }; loop();
          } catch (e) { BQ.toast('Камера қосылмады — жай ғана қозғала бер!', 'cam'); }
        } }, { t: 'Біз жасадық!', ic: 'check', cls: 'gold', fn: () => g.done() }]);
        await c.say('s4_cam'); if (BQ.TEST) g.done(); await g.p;
        if (stream) stream.getTracks().forEach((t) => t.stop());
        crew().forEach((q) => (rig(q).act = 'happy')); await c.say('s4_good'); crew().forEach((q) => (rig(q).act = 'idle'));
      } },
      { t: 'Демалу', async fn(c) {
        UI.body(`<div class="breath">дем ал</div><p class="say" style="text-align:center">Шар үлкейгенде — дем ал, кішірейгенде — дем шығар.</p>`);
        crew().forEach((q) => (rig(q).act = 'rise'));
        await c.say('m_breath'); await c.wait(1500);
        crew().forEach((q) => (rig(q).act = 'idle'));
      } },
    ];
    st.end = async (c) => { await c.say('s4_bye'); };
  })();

  // =============================================================
  //                         5. ЖЫЛЫ СӨЗ
  // =============================================================
  (function () {
    const st = ST[5], F = st.F, yaw = Math.atan2(F.f.x, F.f.z);
    // үлкен гүлді ағаш
    const tg = new T.Group(); put(tg, F.L(4, -5)); st.root.add(tg);
    BQ.add(tg, BQ.G.cyl(0.5, 0.8, 4.5, 12), BQ.std(0x6e4a2c, { roughness: 0.9 }), 0, 2.2, 0);
    for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2; BQ.add(tg, W.blobGeo(k, 2), BQ.std([0xf7b9cc, 0xfbd3df, 0xf49ab5, 0xffffff][k % 4], { roughness: 0.7 }), Math.cos(a) * (k ? 2.3 : 0), k ? BQ.rnd(4.3, 5.6) : 6.2, Math.sin(a) * (k ? 2.3 : 0), BQ.rnd(1.6, 2.2)); }
    const sg = P.sign(5, 'Жылы сөз', DIR[5].c); put(sg, F.L(-5, 5)); face(sg, F.L(-14, 0)); st.root.add(sg);
    // батылдық шкаласы (3D жүректер)
    const hearts = []; for (let i = 0; i < 3; i++) { const h = P.heart(0xdddddd); h.scale.setScalar(0.5); st.root.add(h); hearts.push(h); }
    const foxPos = F.L(3.4, 2.6);
    st.place = () => {
      put(C.baur, F.L(0, 0)); put(C.girl, F.L(-1.8, -2)); put(C.boy, F.L(-1.8, 2));
      if (!S.friendFox) { put(C.fox, foxPos); }
      const cp = F.L(-8, -3, 3.5); [C.girl, C.boy].forEach((c) => face(c, cp)); face(C.baur, cp); face(C.fox, C.baur.position);
      hearts.forEach((h, i) => { put(h, F.L(0, -1 + i, 3.1)); h.material.color.set(0xdddddd); h.material.emissive.set(0x000000); });
    };
    st.view = () => viewOf(F.L(-8, -3.5, 3.6), F.L(0.8, 0.6, 1.3));
    st.teacher = '<ul><li><b>Бағыт:</b> әлеуметтік-эмоционалдық дағдылар — жанашырлық, қолдау, өз сезімін білдіру.</li><li>Сұрақтар: «Ол не сезінді? Қай сөз көмектесті? Сен не айтар едің?»</li><li>Жылы сөздер мен ренжітетін сөздерді ажырату; бір-бірін қолдау.</li><li>Ертегінің жаңа, үмітке толы соңы: Түлкі де дос болады.</li></ul>';
    st.tasks = [
      { t: 'Ол не сезінді?', async fn(c) {
        rig(C.baur).act = 'scared'; rig(C.fox).act = 'idle';
        UI.body(`<img class="pic" src="assets/img/step5_words.jpg" alt=""><p>Бауырсақтың бетіне қара. Ол не сезінді?</p>`);
        await c.say(['s5_in', 's5_fox']); rig(C.baur).act = 'scared';
        const g = c.gate();
        $('#tkBody').append(opts([{ k: 'fear', t: 'Қорқыныш', ok: 1 }, { k: 'joy', t: 'Қуаныш' }, { k: 'angry', t: 'Ашу' }, { k: 'sad', t: 'Мұң' }].map((o) => Object.assign(o, { html: BQ.face(o.k, o.k === 'fear' ? '#bfe3ff' : o.k === 'angry' ? '#ff9a7a' : o.k === 'sad' ? '#9fd0f5' : '#ffcf5a') })), async (o, b) => {
          if (o.ok) { b.classList.add('ok'); BQ.sfx('ok'); await BQ.guide.say('emo_ok'); g.done(); } else { b.classList.add('no'); BQ.sfx('no'); BQ.guide.say('emo_no'); setTimeout(() => b.classList.remove('no'), 600); }
        }));
        c.say('s5_t1').catch(() => {}); if (BQ.TEST) g.done(); await g.p;
      } },
      { t: 'Жылы сөз таңда', async fn(c) {
        rig(C.baur).act = 'scared';
        const W6 = BQ.shuffle([{ k: 'k1', ok: 1 }, { k: 'k2', ok: 1 }, { k: 'k3', ok: 1 }, { k: 'k4', ok: 1 }, { k: 'k5' }, { k: 'k6' }]);
        UI.body(`<p>Қай сөз Бауырсаққа көмектеседі? Батылдық жүрегін толтыр!</p>`);
        let n = 0; const g = c.gate();
        $('#tkBody').append(opts(W6.map((o) => Object.assign(o, { t: '«' + BQ.guide.t(o.k) + '»' })), async (o, b) => {
          if (b.disabled) return; b.disabled = true;
          rig(C.girl).act = 'wave'; await BQ.guide.say(o.k); rig(C.girl).act = 'idle';
          if (o.ok) {
            b.classList.add('ok'); BQ.sfx('sparkle'); P.burst(C.girl.position.clone().add(new V3(0, 1.8, 0)), 5);
            const h = hearts[Math.min(2, n)]; h.material.color.set(0xff4a6a); h.material.emissive.set(0xff4a6a); n++;
            if (n >= 3) { rig(C.baur).act = 'happy'; rig(C.baur).mood = 'happy'; }
            await BQ.guide.say('warm_ok'); if (n >= 3) g.done();
          } else { b.classList.add('no'); BQ.sfx('no'); await BQ.guide.say('warm_no'); }
        }, 'sm'));
        c.say('s5_t2').catch(() => {}); if (BQ.TEST) g.done(); await g.p;
        rig(C.baur).act = 'idle';
      } },
      { t: 'Сен не айтар едің?', async fn(c) {
        UI.body(`<p>Микрофонды басып, Бауырсаққа өз жылы сөзіңді айт! Немесе жай ғана дауыстап айта бер.</p>`);
        const g = c.gate();
        UI.foot([{ t: 'Микрофон', ic: 'mic', cls: 'teal', fn: async () => { await recordVoice(c, 5); } }, { t: 'Айттым!', ic: 'check', cls: 'gold', fn: () => g.done() }]);
        c.say('s5_t3').catch(() => {}); if (BQ.TEST) g.done(); await g.p; UI.foot([]);
        rig(C.baur).act = 'happy'; await c.say('s5_heard'); rig(C.baur).act = 'idle';
      } },
      { t: 'Құшақтау', async fn(c) {
        UI.body(`<p>Бауырсақты құшақта! Бауырсақты (немесе батырманы) басып, ұстап тұр.</p><div class="meter"><i id="hm"></i></div>`);
        const g = c.gate(); let hold = 0, down = false;
        const tick = () => { if (!c.alive()) return; if (down) { hold = Math.min(100, hold + 2.4); rig(C.baur).act = 'hug'; } else if (hold < 100) { hold = Math.max(0, hold - 1); rig(C.baur).act = 'idle'; } $('#hm').style.width = hold + '%'; if (hold >= 100) return g.done(); requestAnimationFrame(tick); };
        S.onBaur = () => {};
        const gl = document.getElementById('gl');
        const dn = (e) => { if (e.target === gl ? W.hitTest(e) === C.baur : true) down = true; }, up = () => (down = false);
        gl.addEventListener('pointerdown', dn); addEventListener('pointerup', up);
        UI.foot([{ t: 'Құшақтау (басып тұр)', ic: 'heart', cls: 'red', fn: () => {} }]);
        const hb = $('#tkFoot button'); hb.onpointerdown = () => (down = true);
        c.say('s5_hug').catch(() => {}); tick(); if (BQ.TEST) g.done();
        try { await g.p; } finally { gl.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); S.onBaur = null; }
        UI.foot([]);
        [C.girl, C.boy].forEach((k) => (rig(k).act = 'hug')); rig(C.baur).act = 'happy';
        P.burst(C.baur.position.clone().add(new V3(0, 1.4, 0)), 14); BQ.sfx('win');
        await c.say('s5_hugged');
        rig(C.fox).act = 'shy'; face(C.fox, C.baur.position); await c.say('s5_foxend'); rig(C.fox).act = 'happy';
        S.friendFox = true; resetActs();
      } },
    ];
    st.end = async (c) => { rig(C.baur).act = 'happy'; await c.say('s5_bye'); rig(C.baur).act = 'idle'; };
  })();

  // =============================================================
  //                         6. ҮЙ
  // =============================================================
  (function () {
    const st = ST[6], F = st.F, yaw = Math.atan2(F.f.x, F.f.z);
    const home = P.yurt({ r: 4.2, band: '#c8344a', door: '#b8323a' }); put(home, F.L(7, 0)); face(home, F.L(0, 0)); st.root.add(home);
    // қоршау, дастарқан, бауырсақтар
    const a = F.L(1, -7), b = F.L(13, -7), c2 = F.L(13, 7), d = F.L(1, 7);
    st.root.add(P.fence(a, b), P.fence(b, c2), P.fence(c2, F.L(8, 7)));
    const dast = new T.Group(); put(dast, F.L(2.2, -3.6)); st.root.add(dast);
    BQ.add(dast, BQ.G.cyl(1.1, 1.1, 0.35, 40), BQ.std(0x8a5a2b, { roughness: 0.6 }), 0, 0.18, 0);
    const plate = BQ.add(dast, BQ.G.cyl(0.55, 0.42, 0.12, 32), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 }), 0, 0.42, 0);
    const doughM = new T.MeshPhysicalMaterial({ color: 0xe8a040, roughness: 0.55, sheen: 0.6, sheenColor: new T.Color('#ffb15a') });
    for (let i = 0; i < 12; i++) { const a2 = (i / 7) * PI * 2, r = i < 7 ? 0.3 : 0.12; BQ.add(dast, W.blobGeo(i, 2), doughM, Math.cos(a2) * r, 0.55 + (i >= 7 ? 0.12 : 0), Math.sin(a2) * r, 0.13); }
    const sg = P.sign('★', 'Үй', DIR[6].c); put(sg, F.L(-2, 7.5)); face(sg, F.L(-14, 0)); st.root.add(sg);
    put(C.ata, F.L(1.9, 1.4)); put(C.aje, F.L(1.9, -0.9)); st.root.add(C.ata, C.aje);
    st.place = () => {
      put(C.baur, F.L(-0.4, 0.2)); put(C.girl, F.L(-2, -2.3)); put(C.boy, F.L(-2, 2.7)); if (S.friendFox) put(C.fox, F.L(-3.2, 0.5));
      const cp = F.L(-8, 0, 3); [C.girl, C.boy, C.fox].forEach((c) => face(c, cp)); face(C.baur, C.aje.position); face(C.ata, F.L(-6, 0)); face(C.aje, F.L(-6, 0));
    };
    st.view = (i) => viewOf(F.L(-11.5, -2.5, 4.6), F.L(2.2, 0.2, 1.9));
    st.teacher = '<ul><li><b>Нәтиже:</b> бала тыңдады, санады, салыстырды, зерттеді, құрастырды, қозғалды, досына қолдау білдірді.</li><li>Ең үлкен нәтиже — барлық баланың бірдей жауап беруі емес, әр баланың өз мүмкіндігіне қарай әрекетке қосылуы.</li><li>Рефлексия: «Саған қай аялдама ұнады?» — бала ауызша, сурет арқылы немесе қимылмен жауап береді.</li></ul>';
    st.tasks = [
      { t: 'Кездесу', async fn(c) {
        UI.body(`<img class="pic" src="assets/img/home.jpg" alt=""><p class="say" style="text-align:center;font-size:19px">«Өз үйім — өлең төсегім!»</p>`);
        rig(C.baur).act = 'happy'; await c.say('home_in');
        rig(C.aje).act = 'wave'; await c.say('home_aje'); rig(C.aje).act = 'hug'; rig(C.baur).act = 'hug';
        rig(C.ata).act = 'wave'; await c.say('home_ata'); resetActs(); rig(C.ata).act = 'clap'; rig(C.aje).act = 'clap';
        await c.wait(800); resetActs();
      } },
      { t: 'Мейірімді көмекші', async fn(c) {
        const B = [{ ic: 'ear', t: 'Мұқият тыңдадың', s: 1 }, { ic: 'apple', t: 'Салыстырып ойландың', s: 2 }, { ic: 'puzzle', t: 'Бірге құрастырдың', s: 3 }, { ic: 'run', t: 'Сергек қозғалдың', s: 4 }, { ic: 'heart', t: 'Досыңа қолдау білдірдің', s: 5 }];
        UI.body(`<div style="text-align:center"><svg viewBox="0 0 120 120" style="width:120px"><defs><radialGradient id="mg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3b0"/><stop offset=".6" stop-color="#e8b445"/><stop offset="1" stop-color="#a8771f"/></radialGradient></defs><path d="M38 70 L28 115 L50 104 L60 118 L66 72Z M82 70 L92 115 L70 104 L60 118 L54 72Z" fill="#0d7a78"/><circle cx="60" cy="52" r="40" fill="url(#mg)" stroke="#fff3c9" stroke-width="4"/><path d="M60 26l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#fff8d6"/></svg><h3 style="font:700 24px Lora,serif;color:#1d2a57;margin:4px 0">Мейірімді көмекші</h3></div><div class="badge-row">${B.map((b) => `<div class="badge ${S.done[b.s] ? '' : 'off'}"><i data-i="${b.ic}"></i>${b.t}</div>`).join('')}</div>`);
        BQ.confetti(90); BQ.sfx('win'); [C.baur, C.girl, C.boy].forEach((x) => (rig(x).act = 'happy'));
        await c.say('home_sum'); resetActs();
        const g = c.gate();
        UI.foot([{ t: 'Сертификат', ic: 'award', cls: 'teal', fn: () => BQ.cert() }, { t: 'Келесі', ic: 'next', cls: 'gold', fn: () => g.done() }]); if (BQ.TEST) g.done(); await g.p;
      } },
      { t: 'Рефлексия', async fn(c) {
        UI.body(`<p>Саған қай аялдама көбірек ұнады?</p>`);
        const g = c.gate();
        $('#tkBody').append(opts(ST.slice(1, 6).map((s) => ({ t: s.name, html: `<span class="tk-num" style="background:${s.dir.c};width:44px;height:44px;font-size:20px">${s.n}</span>` })), async (o, b) => { b.classList.add('ok'); BQ.sfx('ok'); BQ.confetti(50); [C.baur, C.girl, C.boy, C.ata, C.aje].forEach((x) => (rig(x).act = 'wave')); await BQ.guide.say('home_end'); g.done(); }, 'sm'));
        c.say('home_refl').catch(() => {}); if (BQ.TEST) g.done(); await g.p; resetActs();
      } },
    ];
  })();

  // ---------- сертификат ----------
  BQ.cert = function () {
    let el = document.getElementById('printCert');
    if (!el) { el = BQ.h('<div id="printCert" style="position:fixed;inset:0;z-index:90;background:rgba(20,15,5,.7);display:grid;place-items:center"></div>'); document.body.append(el); }
    el.innerHTML = `<div class="orn" style="width:min(720px,92vw);padding:40px;text-align:center;background:#fffaf0"><img src="assets/video/baursak-poster.png" style="width:120px"><div class="chip">Бір ертегі — бес даму бағыты</div><h2 style="font:700 40px Lora,serif;color:#1d2a57;margin:12px 0">СЕРТИФИКАТ</h2><p style="font:700 17px Nunito">Бауырсақты үйіне аман-есен жеткізген</p><div class="cert"><input placeholder="Баланың аты-жөні" id="cn"></div><p style="font:800 22px Lora,serif;color:#0d7a78;margin:16px 0 4px">«Мейірімді көмекші»</p><p style="font:600 14px Nunito;color:#6b6676">Педагог: Тлеулина Жадыра Женисовна · №85 ЖББОМ, Ақтөбе</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px" class="noprint"><button class="btn gold" id="cp"><i data-i="print"></i>Басып шығару</button><button class="btn ghost" id="cx"><i data-i="close"></i>Жабу</button></div></div>`;
    BQ.icons(el); el.style.display = 'grid';
    el.querySelector('#cx').onclick = () => (el.style.display = 'none');
    el.querySelector('#cp').onclick = () => print();
  };

  // ---------- титул көрінісі ----------
  let titleBase = null;
  BQ.titleScene = function () {
    const F = ST[0].F;
    party.u = ST[0].F.u; ST[0].place();
    rig(C.baur).act = 'wave'; rig(C.girl).act = 'wave'; rig(C.boy).act = 'idle';
    const cp = F.L(-11.5, 0.3, 2.4), tg = F.L(0.5, 0.1, 1.75);
    [C.baur, C.girl, C.boy].forEach((c) => face(c, cp));
    W.look(cp, tg); titleBase = W.camCtl.theta; W.camCtl.auto = 0;
  };
  BQ.onTick((dt, t) => { if (titleBase !== null && document.body.classList.contains('mode-title')) W.camCtl.theta = titleBase + Math.sin(t * 0.18) * 0.22; });

  // =============================================================
  //               ӨЗІМ ЖҮРЕМІН: джойстик + пернетақта
  // =============================================================
  (function () {
    const WK = (BQ.walk = { on: false, jx: 0, jy: 0, keys: {}, lastMove: 0 });
    const bc = W.roadAt(ST[3].u); // көпір ортасы
    // келесі аялдаманы көрсететін жарық бағана
    const beacon = new T.Group(); beacon.visible = false; W.scene.add(beacon);
    const beamMat = new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const beam = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, 26, 24, 1, true), beamMat); beam.position.y = 13; beacon.add(beam);
    const ring = new T.Mesh(new T.TorusGeometry(2.6, 0.16, 10, 48), new T.MeshBasicMaterial({ color: 0xffd34d })); ring.rotation.x = PI / 2; ring.position.y = 0.2; beacon.add(ring);
    const star = new T.Mesh(new T.OctahedronGeometry(0.9, 0), BQ.std(0xffd34d, { emissive: 0xb07a10, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.3 })); star.position.y = 5.5; beacon.add(star);
    function placeBeacon() { const i = Math.min(S.cur + 1, ST.length - 1); beacon.position.copy(ST[i].F.L(0, 0)); beacon.visible = WK.on && i !== S.cur; }

    function ground(x, z) {
      if (Math.abs(x) > 112 || Math.abs(z) > 112) return null;
      const h = W.h(x, z);
      const db = Math.hypot(x - bc.x, z - bc.z);
      if (S.bridge && db < 7.4 && W.dRoad(x, z) < 2.4) return Math.max(h, deckY(db) + 0.12);
      if (h < W.WATER + 0.25) return null;
      if (h > 7) return null;
      return h;
    }
    BQ.walkGround = ground;
    const mates = () => [[C.girl, -1.4], [C.boy, 1.4]].concat(S.friendFox ? [[C.fox, 0]] : []);
    function follow(dt) {
      const b = C.baur.position, yaw = C.baur.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
      mates().forEach(([m, sd]) => {
        const back = sd === 0 ? 3.4 : 1.9;
        const tx = b.x - fx * back + fz * sd, tz = b.z - fz * back - fx * sd;
        const dx = tx - m.position.x, dz = tz - m.position.z, d = Math.hypot(dx, dz);
        if (d > 0.3) {
          const sp = Math.min(d, (d > 4 ? 9 : 5.5) * dt), nx = m.position.x + (dx / d) * sp, nz = m.position.z + (dz / d) * sp;
          const gy = ground(nx, nz);
          if (gy !== null) m.position.set(nx, gy, nz);
          else if (d > 8) { const g2 = ground(b.x - fx, b.z - fz); if (g2 !== null) m.position.set(b.x - fx, g2, b.z - fz); }
          m.rotation.y = Math.atan2(dx, dz); rig(m).act = 'walk';
        } else if (rig(m).act === 'walk') { rig(m).act = 'idle'; m.rotation.y = yaw; }
      });
    }
    let arriving = false;
    BQ.onTick((dt) => {
      if (!WK.on || !document.body.classList.contains('mode-world') || W.paused || party.moving || arriving) return;
      if (beacon.userData.cur !== S.cur) { beacon.userData.cur = S.cur; placeBeacon(); }
      let jx = WK.jx, jy = WK.jy; const K = WK.keys;
      if (K.ArrowLeft || K.KeyA) jx -= 1; if (K.ArrowRight || K.KeyD) jx += 1; if (K.ArrowUp || K.KeyW) jy -= 1; if (K.ArrowDown || K.KeyS) jy += 1;
      const m = Math.hypot(jx, jy), cam = W.camCtl;
      if (m > 0.12) {
        const k = Math.min(1, m), th = cam.theta;
        const fX = -Math.sin(th), fZ = -Math.cos(th), rX = Math.cos(th), rZ = -Math.sin(th);
        const mx = (fX * -jy + rX * jx) / m, mz = (fZ * -jy + rZ * jx) / m;
        const sp = 6.5 * k * dt, b = C.baur.position;
        let nx = b.x + mx * sp, nz = b.z + mz * sp, gy = ground(nx, nz);
        if (gy === null) { nx = b.x + mx * sp; nz = b.z; gy = ground(nx, nz); }
        if (gy === null) { nx = b.x; nz = b.z + mz * sp; gy = ground(nx, nz); }
        if (gy !== null) { b.set(nx, gy, nz); WK.lastMove = performance.now(); }
        let dy = Math.atan2(mx, mz) - C.baur.rotation.y; while (dy > PI) dy -= 2 * PI; while (dy < -PI) dy += 2 * PI;
        C.baur.rotation.y += dy * Math.min(1, dt * 10);
        rig(C.baur).act = 'walk';
        W.stopFly();
        cam.target.lerp(new V3(b.x, b.y + 1.4, b.z), 0.12);
        cam.dist += (14 - cam.dist) * 0.03; cam.phi += (1.12 - cam.phi) * 0.03;
        if (performance.now() - W.lastDrag > 3000 && Math.abs(jx) < 0.5 && -jy > 0.3) { let d = Math.atan2(-mx, -mz) - cam.theta; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; cam.theta += d * 0.015; }
        for (let i = 0; i < ST.length; i++) {
          if (i === S.cur) continue;
          const p = ST[i].F.L(0, 0); if (Math.hypot(b.x - p.x, b.z - p.z) < 4.2) { arrive(i); break; }
        }
      } else if (rig(C.baur).act === 'walk') rig(C.baur).act = 'idle';
      follow(dt);
      beamMat.opacity = 0.22 + Math.sin(performance.now() / 300) * 0.1; star.rotation.y += dt * 1.5;
    });
    async function arrive(i) {
      arriving = true;
      BQ.sfx('win'); BQ.toast('«' + ST[i].name + '» аялдамасына келдік!', 'flag');
      party.u = ST[i].F.u; resetActs();
      await BQ.goStop(i, true); placeBeacon(); $('#task').classList.remove('fold');
      arriving = false;
    }
    function setMode(on) {
      WK.on = on; WK.jx = WK.jy = 0;
      BQ.$$('#walkMode button').forEach((b) => b.classList.toggle('on', (b.dataset.wm === 'free') === on));
      $('#joy').hidden = !on; placeBeacon();
      if (on) {
        if (ctx) ctx.dispose(); ctx = null; run++;
        $('#task').classList.add('fold');
        UI.body(`<p class="say">Джойстикпен Бауырсақты жүргіз. Жарқыраған жұлдыз — келесі аялдама.</p>`); UI.foot([]); UI.tabs(-1);
        const b = C.baur.position; W.flyTo({ target: new V3(b.x, b.y + 1.4, b.z), dist: 14, phi: 1.12 }, 1.0);
        BQ.guide.say('walk_hint');
      } else { resetActs(); BQ.goStop(S.cur, true); }
    }
    BQ.setWalk = setMode;
    document.addEventListener('DOMContentLoaded', () => {
      BQ.$$('#walkMode button').forEach((b) => (b.onclick = () => { BQ.sfx('click'); const on = b.dataset.wm === 'free'; if (on !== WK.on) setMode(on); }));
      const joy = $('#joy'), knob = joy.querySelector('.joy-knob'); let pid = null;
      const upd = (e) => { const r = joy.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const d = Math.hypot(dx, dy), lim = R - 26; if (d > lim) { dx *= lim / d; dy *= lim / d; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; WK.jx = dx / lim; WK.jy = dy / lim; };
      joy.addEventListener('pointerdown', (e) => { pid = e.pointerId; joy.setPointerCapture(pid); joy.classList.add('act'); upd(e); e.preventDefault(); });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === pid) upd(e); });
      const end = () => { pid = null; joy.classList.remove('act'); knob.style.transform = ''; WK.jx = WK.jy = 0; };
      joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
      addEventListener('keydown', (e) => { if (!WK.on || !document.body.classList.contains('mode-world') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (/^(Arrow|Key[WASD]$)/.test(e.code)) { WK.keys[e.code] = true; e.preventDefault(); } });
      addEventListener('keyup', (e) => { WK.keys[e.code] = false; });
      addEventListener('blur', () => (WK.keys = {}));
    });
  })();
  BQ.stopsReady = true;
})();
