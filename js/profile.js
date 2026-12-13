// Бала профилі: QR арқылы тіркелу, жұлдыздар мен жүлделер, бағалау, QR карточкалар.
// Сақталатын дерек ең аз: баланың аты, кейіпкері, жұлдыздары мен тапсырмалары (тегі, телефоны, т.б. жоқ).
(function () {
  const $ = BQ.$, $$ = BQ.$$, h = BQ.h;

  // ---------- шағын оқиғалар шинасы ----------
  const L = {};
  BQ.on = (e, f) => (L[e] = L[e] || []).push(f);
  BQ.emit = (e, ...a) => (L[e] || []).forEach((f) => { try { f(...a); } catch (x) { console.warn(x); } });
  const setOrig = BQ.store.set;
  BQ.store.set = (o) => { setOrig(o); BQ.emit('store', o); };

  // ---------- сайт мекенжайы, бөлме коды ----------
  const SITE = 'https://nygmetolla0404-oss.github.io/birertegi/';
  BQ.siteURL = () => (/^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.host) ? location.origin + location.pathname.replace(/index\.html$/, '') : SITE);
  const cleanRoom = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const qRoom = cleanRoom(BQ.Q.get('room'));
  try { if (qRoom) localStorage.setItem('bq_room', qRoom); } catch (e) {}
  BQ.room = () => { try { return localStorage.getItem('bq_room') || 'ERTEGI'; } catch (e) { return 'ERTEGI'; } };
  BQ.setRoom = (r) => { r = cleanRoom(r); if (r) try { localStorage.setItem('bq_room', r); } catch (e) {} BQ.emit('room', BQ.room()); return BQ.room(); };
  BQ.joinURL = (room) => BQ.siteURL() + '?join=1&room=' + encodeURIComponent(room || BQ.room());
  BQ.rateURL = () => BQ.siteURL() + '?rate=1';

  // ---------- QR (qrcode-generator, MIT) ----------
  BQ.qrSVG = (text, px = 4, dark = '#1d2a57') => {
    if (!window.qrcode) return '';
    const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text))); q.make();
    return q.createSvgTag({ cellSize: px, margin: 2, scalable: true }).replace(/fill="black"|fill="#000000"/g, `fill="${dark}"`);
  };

  // ---------- кейіпкерлер (3D адам моделінің түстері) ----------
  const AV = [
    { g: 'girl', top: '#c8344a', legs: '#f2d27a', hair: '#1b1410', n: 'Ару' },
    { g: 'girl', top: '#0d9488', legs: '#7a1630', hair: '#2a1a12', n: 'Айгөлек' },
    { g: 'girl', top: '#8a3fd6', legs: '#f2d27a', hair: '#1b1410', n: 'Томирис' },
    { g: 'boy', top: '#2f64c8', legs: '#1f2a44', hair: '#1b1410', n: 'Алтай' },
    { g: 'boy', top: '#0d7a78', legs: '#3a2a1a', hair: '#2a1a12', n: 'Ерлан' },
    { g: 'boy', top: '#e8902a', legs: '#1f2a44', hair: '#1b1410', n: 'Батыр' },
  ];
  BQ.AV = AV;
  const avSVG = (a, s = 64) => {
    const skin = '#f1c9a5', hair = a.hair;
    const hairPath = a.g === 'girl'
      ? `<path d="M14 30c0-14 8-22 18-22s18 8 18 22v6c-2-10-6-15-18-15S16 26 14 36z" fill="${hair}"/><path d="M14 30c-3 10-2 20 2 26l5-4c-3-6-4-14-3-20zM50 30c3 10 2 20-2 26l-5-4c3-6 4-14 3-20z" fill="${hair}"/><circle cx="32" cy="9" r="3" fill="#fff"/><path d="M32 6c2-4 6-5 8-4-3 1-5 3-6 6z" fill="#fff"/>`
      : `<path d="M14 28c0-12 8-19 18-19s18 7 18 19c-4-6-10-8-18-8s-14 2-18 8z" fill="${hair}"/><path d="M15 22c3-9 10-14 17-14s14 5 17 14c-6-3-11-4-17-4s-11 1-17 4z" fill="${a.top}"/><path d="M18 20h28" stroke="#f2d27a" stroke-width="2"/>`;
    return `<svg viewBox="0 0 64 64" width="${s}" height="${s}"><circle cx="32" cy="32" r="31" fill="#fff6e3"/><path d="M10 64c2-12 10-17 22-17s20 5 22 17z" fill="${a.top}"/><path d="M26 47l6 7 6-7" fill="none" stroke="#f2d27a" stroke-width="2.5"/><circle cx="32" cy="32" r="16" fill="${skin}"/>${hairPath}<circle cx="26" cy="33" r="2.2" fill="#2a1a12"/><circle cx="38" cy="33" r="2.2" fill="#2a1a12"/><circle cx="23" cy="38" r="2.6" fill="#ff9a9a" opacity=".55"/><circle cx="41" cy="38" r="2.6" fill="#ff9a9a" opacity=".55"/><path d="M27 40c3 3 7 3 10 0" stroke="#a8432f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  };
  BQ.avSVG = avSVG;

  // ---------- профиль ----------
  const KEY = 'bq_me';
  const ME = (BQ.me = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } },
    save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} BQ.emit('me', m); },
  });
  const uid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- жұлдыздар мен жүлделер (прогрестен есептеледі — қайталап саналмайды) ----------
  const PRIZES = [
    { k: 's1', t: 'Дыбыс шебері', c: '#e0473c', ic: 'ear' },
    { k: 's2', t: 'Санамақ шебері', c: '#e8902a', ic: 'apple' },
    { k: 's3', t: 'Шебер құрылысшы', c: '#2f8fd6', ic: 'bridge' },
    { k: 's4', t: 'Шапшаң спортшы', c: '#4caf50', ic: 'run' },
    { k: 's5', t: 'Мейірімді дос', c: '#e84a8a', ic: 'heart' },
    { k: 's6', t: 'Ертегі батыры', c: '#0d7a78', ic: 'yurt' },
    { k: 'ab21', t: 'Әріптанушы', c: '#c8344a', ic: 'book' },
    { k: 'ab42', t: 'Әліппе шебері', c: '#8a3fd6', ic: 'book' },
    { k: 'kzc', t: 'Жас саяхатшы', c: '#0d7a78', ic: 'pin' },
    { k: 'kzp', t: 'Табиғат зерттеушісі', c: '#2f6fe0', ic: 'sun' },
    { k: 'adal', t: 'Адал азамат', c: '#2fae4a', ic: 'heart' },
    { k: 'st50', t: 'Жұлдызды бала', c: '#d6a43a', ic: 'star' },
  ];
  BQ.PRIZES = PRIZES;
  function calc() {
    const s = BQ.store.get(), done = s.done || {}, ST = (BQ.W && BQ.W.STOPS) || [];
    let tasks = 0; const stops = [], tk = {};
    Object.keys(done).forEach((n) => { const k = Object.keys(done[n] || {}).length; tasks += k; tk[n] = k; const st = ST[n]; if (st && st.tasks && k >= st.tasks.length) stops.push(+n); });
    const cities = Object.keys(s.kzC || {}).length, ph = Object.keys(s.kzP || {}).length, adal = !!s.kzA;
    const letters = BQ.heardLetters ? BQ.heardLetters.size : 0;
    const stars = tasks + cities + ph + (adal ? 3 : 0) + Math.floor(letters / 6);
    const pz = [];
    for (let i = 1; i <= 6; i++) if (stops.includes(i)) pz.push('s' + i);
    if (letters >= 21) pz.push('ab21'); if (letters >= 42) pz.push('ab42');
    if (cities >= 8) pz.push('kzc'); if (ph >= 6) pz.push('kzp'); if (adal) pz.push('adal');
    if (stars >= 50) pz.push('st50');
    return { stars, prizes: pz, stops, tasks: tk, letters, kz: { c: cities, p: ph, a: adal ? 1 : 0 } };
  }
  BQ.progress = calc;
  let last = null;
  function refresh(quiet) {
    const p = calc();
    if (last && !quiet) {
      if (p.stars > last.stars) starFly(p.stars - last.stars);
      const nw = p.prizes.filter((k) => !last.prizes.includes(k));
      if (nw.length) setTimeout(() => prizePop(PRIZES.find((x) => x.k === nw[0])), 900);
    }
    last = p; hud(); BQ.emit('progress', p); sync();
  }

  // ---------- HUD: жоғарғы оң жақтағы «Мен» чипі ----------
  function hud() {
    const el = $('#me'); if (!el) return;
    const m = ME.get(), p = last || calc(), a = m ? AV[m.av] || AV[0] : null;
    el.innerHTML = `${a ? avSVG(a, 38) : `<span class="me-ic">${BQ.icon('user')}</span>`}<span class="me-nm">${m ? esc(m.name) : 'Тіркелу'}</span><span class="me-st">${BQ.icon('star')}<b>${p.stars}</b></span><span class="me-pz">${BQ.icon('medal')}<b>${p.prizes.length}</b></span>`;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  BQ.esc = esc;
  function starFly(n) {
    BQ.sfx('sparkle');
    const el = $('#me'); if (!el) return;
    el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
    const f = h(`<div class="star-fly">${BQ.icon('star')}<b>+${n}</b></div>`); document.body.append(f); setTimeout(() => f.remove(), 1600);
  }
  function medalSVG(p, s = 96) {
    return `<svg viewBox="0 0 120 130" width="${s}" height="${s * 1.08}"><defs><radialGradient id="mg${p.k}" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3b0"/><stop offset=".6" stop-color="#e8b445"/><stop offset="1" stop-color="#a8771f"/></radialGradient></defs><path d="M38 70 L28 118 L50 106 L60 122 L66 72Z M82 70 L92 118 L70 106 L60 122 L54 72Z" fill="${p.c}"/><circle cx="60" cy="54" r="42" fill="url(#mg${p.k})" stroke="#fff3c9" stroke-width="4"/><circle cx="60" cy="54" r="30" fill="${p.c}" opacity=".92"/><g transform="translate(42 36) scale(1.5)" fill="none" stroke="#fff8d6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BQ.iconPath ? BQ.iconPath(p.ic) : ''}</g></svg>`;
  }
  BQ.medalSVG = medalSVG;
  function prizePop(p) {
    if (!p) return;
    BQ.sfx('win'); BQ.confetti && BQ.confetti(50);
    const el = h(`<div class="prize-pop"><div class="pp-card">${medalSVG(p, 120)}<small>Жаңа жүлде!</small><h3>${p.t}</h3><button class="btn gold">Керемет!</button></div></div>`);
    document.body.append(el);
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    el.querySelector('button').onclick = close; setTimeout(close, 5200);
    if (!BQ.guide.busy) BQ.guide.say('prize').catch(() => {});
  }

  // ---------- модаль терезелер ----------
  function modal(id, html) {
    let m = $('#' + id); if (m) m.remove();
    m = h(`<div class="modal" id="${id}"><div class="m-card orn">${html}<button class="m-x" aria-label="Жабу">${BQ.icon('close')}</button></div></div>`);
    document.body.append(m); m.querySelector('.m-x').onclick = () => closeModal(m);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) closeModal(m); });
    BQ.icons && BQ.icons(m);
    return m;
  }
  function closeModal(m) { m.classList.add('out'); setTimeout(() => m.remove(), 250); }
  BQ.modal = modal; BQ.closeModal = closeModal;

  // ---------- тіркелу ----------
  BQ.openReg = function (after) {
    const cur = ME.get(); let av = cur ? cur.av : 0;
    const m = modal('reg', `
      <h2>${BQ.icon('user')} Ертегі әлеміне қош келдің!</h2>
      <p class="m-sub">Атыңды жаз, кейіпкеріңді таңда — жұлдыздар мен жүлделер жина!</p>
      <label class="m-lbl">Менің атым</label>
      <input id="regName" maxlength="20" autocomplete="off" placeholder="Мысалы: Айару" value="${cur ? esc(cur.name) : ''}">
      <label class="m-lbl">Менің кейіпкерім</label>
      <div class="av-grid">${AV.map((a, i) => `<button class="av ${i === av ? 'on' : ''}" data-i="${i}">${avSVG(a, 70)}</button>`).join('')}</div>
      <div class="m-room">Топ (бөлме) коды: <input id="regRoom" maxlength="12" value="${BQ.room()}"></div>
      <div class="m-foot"><button class="btn gold big" id="regGo">${BQ.icon('check')} Кірдім!</button></div>
      <p class="m-note">Тек атың мен жұлдыздарың сақталады. Тегің, мекенжайың сұралмайды.</p>`);
    m.querySelectorAll('.av').forEach((b) => (b.onclick = () => { av = +b.dataset.i; m.querySelectorAll('.av').forEach((x) => x.classList.toggle('on', x === b)); BQ.sfx('click'); }));
    const inp = m.querySelector('#regName'); setTimeout(() => inp.focus(), 200);
    m.querySelector('#regGo').onclick = () => {
      const name = inp.value.trim().replace(/\s+/g, ' ').slice(0, 20);
      if (!name) { inp.classList.add('err'); BQ.toast('Атыңды жаз', 'user'); inp.focus(); return; }
      BQ.setRoom(m.querySelector('#regRoom').value);
      const me = Object.assign(cur || { id: uid(), t: Date.now() }, { name, av });
      ME.save(me); BQ.sfx('win'); closeModal(m); hud(); sync(true);
      BQ.guide.say('reg_ok').catch(() => {});
      if (after) after();
    };
    BQ.guide.say('reg_hi').catch(() => {});
  };

  // ---------- менің жүлделерім ----------
  BQ.openPrizes = function () {
    const m0 = ME.get(), p = calc(), ST = BQ.W.STOPS;
    const a = m0 ? AV[m0.av] || AV[0] : null;
    const m = modal('przM', `
      <div class="pz-head">${a ? avSVG(a, 80) : ''}<div><h2>${m0 ? esc(m0.name) : 'Менің жүлделерім'}</h2><div class="pz-big">${BQ.icon('star')}<b>${p.stars}</b> жұлдыз · ${BQ.icon('medal')}<b>${p.prizes.length}</b>/${PRIZES.length} жүлде</div></div></div>
      <div class="pz-grid">${PRIZES.map((z) => `<div class="pz ${p.prizes.includes(z.k) ? '' : 'off'}">${medalSVG(z, 64)}<span>${z.t}</span></div>`).join('')}</div>
      <div class="pz-prog">
        ${ST.slice(1).map((s, i) => { const n = i + 1, k = p.tasks[n] || 0; return `<div class="pp-row"><span class="pp-n" style="background:${s.dir.c}">${n}</span><span class="pp-t">${s.name}</span><span class="pp-bar"><i style="width:${(100 * k) / s.tasks.length}%;background:${s.dir.c}"></i></span><b>${k}/${s.tasks.length}</b></div>`; }).join('')}
        <div class="pp-row"><span class="pp-n" style="background:#8a3fd6">Ә</span><span class="pp-t">Әліппе</span><span class="pp-bar"><i style="width:${(100 * p.letters) / 42}%;background:#8a3fd6"></i></span><b>${p.letters}/42</b></div>
        <div class="pp-row"><span class="pp-n" style="background:#0d7a78">ҚЗ</span><span class="pp-t">Қазақстан әлемі</span><span class="pp-bar"><i style="width:${(100 * (p.kz.c + p.kz.p + p.kz.a * 3)) / 17}%;background:#0d7a78"></i></span><b>${p.kz.c + p.kz.p + p.kz.a}/15</b></div>
      </div>
      <div class="m-foot">${m0 ? '' : `<button class="btn gold" id="pzReg">${BQ.icon('user')} Тіркелу</button>`}<button class="btn teal" data-go="yurt">${BQ.icon('yurt')} Онлайн киіз үй</button><button class="btn" id="pzRate">${BQ.icon('star')} Бағалау</button></div>`);
    const r = m.querySelector('#pzReg'); if (r) r.onclick = () => { closeModal(m); BQ.openReg(); };
    m.querySelector('#pzRate').onclick = () => { closeModal(m); BQ.openRate(); };
    m.querySelector('[data-go]').addEventListener('click', () => closeModal(m));
  };

  // ---------- бағалау (QR → ?rate=1) ----------
  BQ.openRate = function () {
    let stars = 0, role = 'Ата-ана';
    const ROLES = ['Ата-ана', 'Педагог', 'Сарапшы', 'Бала', 'Қонақ'];
    const m = modal('rateM', `
      <h2>${BQ.icon('star')} Ертегі әлемін бағалаңыз</h2>
      <p class="m-sub">«Бір ертегі — бес даму бағыты» · Оценка платформы</p>
      <div class="rt-stars">${[1, 2, 3, 4, 5].map((i) => `<button data-s="${i}" aria-label="${i}"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg></button>`).join('')}</div>
      <div class="rt-roles">${ROLES.map((r, i) => `<button class="chip ${i ? '' : 'on'}">${r}</button>`).join('')}</div>
      <textarea id="rtText" maxlength="600" rows="3" placeholder="Пікіріңіз / Ваш отзыв (міндетті емес)"></textarea>
      <div class="m-foot"><button class="btn gold big" id="rtGo">${BQ.icon('check')} Жіберу</button></div>
      <p class="m-note" id="rtNote">${BQ.cloud ? 'Баға педагогтің панеліне жіберіледі.' : 'Баға осы құрылғыда сақталады.'}</p>`);
    const sb = m.querySelectorAll('.rt-stars button');
    sb.forEach((b) => (b.onclick = () => { stars = +b.dataset.s; sb.forEach((x) => x.classList.toggle('on', +x.dataset.s <= stars)); BQ.sfx('pop'); }));
    m.querySelectorAll('.rt-roles .chip').forEach((b) => (b.onclick = () => { role = b.textContent; m.querySelectorAll('.rt-roles .chip').forEach((x) => x.classList.toggle('on', x === b)); }));
    m.querySelector('#rtGo').onclick = () => {
      if (!stars) { BQ.toast('Жұлдызды басыңыз', 'star'); return; }
      const r = { id: uid(), stars, role, text: m.querySelector('#rtText').value.trim().slice(0, 600), t: Date.now(), room: BQ.room() };
      try { const a = JSON.parse(localStorage.getItem('bq_ratings') || '[]'); a.push(r); localStorage.setItem('bq_ratings', JSON.stringify(a.slice(-200))); } catch (e) {}
      if (BQ.cloud) BQ.cloud.rate(r);
      BQ.sfx('win'); BQ.confetti && BQ.confetti(40);
      m.querySelector('.m-card').innerHTML = `<div class="rt-thx">${BQ.icon('heart')}<h2>Рақмет!</h2><p>Спасибо за оценку!</p><div class="rt-stars static">${'<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>'.repeat(stars)}</div><button class="btn gold" id="rtOk">Жабу</button></div>`;
      m.querySelector('#rtOk').onclick = () => closeModal(m);
      BQ.guide.say('rate_ok').catch(() => {});
    };
    BQ.guide.say('rate_hi').catch(() => {});
  };

  // ---------- QR карточкасы (басты бетте) ----------
  BQ.qrCard = function (el) {
    if (!el) return;
    el.innerHTML = `
      <div class="qr-one"><div class="qr-img">${BQ.qrSVG(BQ.joinURL(), 4)}</div><b>Балалар кіруі</b><small>Сканерле → атыңды жаз → ойна</small></div>
      <div class="qr-one"><div class="qr-img">${BQ.qrSVG(BQ.rateURL(), 4, '#7a1630')}</div><b>Бағалау</b><small>Оценить платформу</small></div>`;
    el.querySelectorAll('.qr-one')[0].onclick = () => BQ.openReg();
    el.querySelectorAll('.qr-one')[1].onclick = () => BQ.openRate();
  };

  // ---------- бұлтпен синхрондау (тек тіркелген бала) ----------
  let syncT = 0;
  BQ.where = () => { const m = (document.body.className.match(/mode-(\w+)/) || [])[1] || 'title'; return m === 'world' ? 'w:' + BQ.S.cur : m; };
  function sync(now) {
    const me = ME.get(); if (!me || !BQ.cloud) return;
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      const p = last || calc();
      BQ.cloud.pushKid({ id: me.id, name: me.name, av: me.av, stars: p.stars, prizes: p.prizes, stops: p.stops, tasks: p.tasks, letters: p.letters, kz: p.kz, at: BQ.where(), seen: Date.now() });
    }, now ? 50 : 2500);
  }
  BQ.sync = sync;

  // ---------- іске қосу ----------
  BQ.on('store', () => refresh());
  BQ.on('letter', () => refresh());
  BQ.on('mode', () => sync());
  BQ.on('stop', () => sync());
  BQ.on('cloud', (s) => s === 'on' && sync(true));
  setInterval(() => { if (!document.hidden) sync(true); }, 150000);
  document.addEventListener('visibilitychange', () => !document.hidden && sync(true));
  document.addEventListener('DOMContentLoaded', () => {
    refresh(true);
    $('#me') && ($('#me').onclick = () => (ME.get() ? BQ.openPrizes() : BQ.openReg()));
    BQ.qrCard($('#qrCard'));
    if (BQ.Q.has('join')) setTimeout(() => BQ.openReg(() => BQ.setMode('world')), 700);
    else if (BQ.Q.has('rate')) setTimeout(() => BQ.openRate(), 700);
  });
})();
