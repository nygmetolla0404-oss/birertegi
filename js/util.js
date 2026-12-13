// Ортақ құралдар: BQ аттар кеңістігі, белгішелер, анимация, дыбыс эффектілері, әуен.
(function () {
  THREE.ColorManagement.legacyMode = false; // hex түстер sRGB ретінде оқылады (бозғылт көрінбеуі үшін)
  const BQ = (window.BQ = { tasks: [], ticks: [] });
  const Q = new URLSearchParams(location.search);
  BQ.Q = Q;
  BQ.TEST = Q.has('test');
  if (BQ.TEST) { window.__err = []; addEventListener('error', (e) => window.__err.push(String(e.message) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', (e) => window.__err.push('rej: ' + (e.reason && (e.reason.stack || e.reason.message || e.reason)))); setInterval(() => { let r = ''; try { if (Q.get('eval')) r = JSON.stringify(eval(Q.get('eval'))); } catch (e) { r = 'evalerr ' + e.message; } document.title = 'ERR:' + window.__err.join(' | ') + ' EVAL:' + r; }, 200); }
  if (BQ.TEST) document.documentElement.classList.add('test'), document.addEventListener('DOMContentLoaded', () => document.body.classList.add('test'));
  BQ.$ = (s, r = document) => r.querySelector(s);
  BQ.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  BQ.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  BQ.rnd = (a, b) => a + Math.random() * (b - a);
  BQ.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  BQ.lerp = (a, b, t) => a + (b - a) * t;
  BQ.ease = { io: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), out: (t) => 1 - Math.pow(1 - t, 3), back: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), lin: (t) => t };
  BQ.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // кадр сайынғы анимациялар
  BQ.anim = (dur, fn, ease = BQ.ease.io) => new Promise((res) => {
    if (BQ.TEST) { fn(1, 1); return res(); }
    const t0 = performance.now();
    BQ.tasks.push((now) => { const k = Math.min(1, (now - t0) / (dur * 1000)); fn(ease(k), k); if (k >= 1) { res(); return true; } });
  });
  BQ.onTick = (fn) => BQ.ticks.push(fn);
  BQ.sleep = (ms) => new Promise((r) => setTimeout(r, BQ.TEST ? 0 : ms));

  // ---------- Белгішелер (сызықтық SVG) ----------
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    book: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.7 1 2.5h6c0-.8.2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    replay: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6M19 6c3 3 3 9 0 12"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    min: '<path d="M5 12h14"/>', chev: '<path d="M6 15l6-6 6 6"/>',
    next: '<path d="M9 5l7 7-7 7"/>', prev: '<path d="M15 5l-7 7 7 7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    cam: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-3v8l-5-3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    check: '<path d="M4 12l5 5L20 6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    ear: '<path d="M7 9a5 5 0 1 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 10a2 2 0 1 1 4 0"/>',
    apple: '<path d="M12 7c-3-2-8-1-8 5 0 5 4 9 6 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 6-4 6-9 0-6-5-7-8-5z"/><path d="M12 7c0-2 1-4 3-4"/>',
    bridge: '<path d="M2 17h20M4 17v-4M20 17v-4"/><path d="M2 13c4-5 16-5 20 0"/><path d="M8 17v-6M12 17v-7M16 17v-6"/>',
    run: '<circle cx="14" cy="4.5" r="2"/><path d="M6 21l4-6 3 2 1 4M9 11l3-4 3 3 3 1M12 7l-4 1-2 3"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a4.5 4.5 0 0 1 9-3 4.5 4.5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', yurt: '<path d="M3 13l9-7 9 7"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    hand: '<path d="M7 13V6a1.5 1.5 0 0 1 3 0v5M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V12M16 12V8.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L7 13"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    shapes: '<circle cx="7" cy="7" r="4"/><path d="M17 3l4 7h-8z"/><rect x="4" y="14" width="7" height="7"/><ellipse cx="17" cy="17.5" rx="4" ry="3"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    school: '<path d="M3 10l9-5 9 5-9 5z"/><path d="M7 12v5c3 2 7 2 10 0v-5"/>',
    pin: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-3 5 3-1.5-7"/>',
    group: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-4 3-6 6-6s5.5 2 6 6M15 14.5c3 0 5 2 5.5 5"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    ai: '<rect x="5" y="7" width="14" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
    puzzle: '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4v-4a2 2 0 1 0 0-4z"/>',
  };
  BQ.ICONS = P;
  P.qr = '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>';
  P.lock = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';
  P.medal = '<circle cx="12" cy="15" r="6"/><path d="M8.5 10.2L6 3h4l2 5 2-5h4l-2.5 7.2"/><path d="M12 12.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>';
  P.download = '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>';
  P.trash = '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>';
  P.cloud = '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>';
  BQ.iconPath = (n) => P[n] || P.star;
  BQ.icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.star}</svg>`;
  BQ.icons = (root = document) => BQ.$$('i[data-i]', root).forEach((e) => { if (!e.firstChild) e.innerHTML = BQ.icon(e.dataset.i); });

  // Эмоция беттері (SVG)
  BQ.face = (kind, col = '#ffcf5a') => {
    const m = { joy: 'M8 14c2 3 6 3 8 0', calm: 'M8.5 15h7', sad: 'M8 16.5c2-2.5 6-2.5 8 0', fear: 'M9 16c1-1.5 2 1 3 0s2 1.5 3 0', angry: 'M8.5 16c2-1.6 5-1.6 7 0', tired: 'M9 15.5h6' }[kind];
    const brow = { fear: '<path d="M7 7.5l3 1.2M17 7.5l-3 1.2" />', angry: '<path d="M7 7l3 2M17 7l-3 2"/>', sad: '<path d="M7 9l3-1.2M17 9l-3-1.2"/>' }[kind] || '';
    const eyes = kind === 'tired' ? '<path d="M8 11h2.5M13.5 11H16"/>' : '<circle cx="9.2" cy="11" r="1.3" fill="#3a2a1a" stroke="none"/><circle cx="14.8" cy="11" r="1.3" fill="#3a2a1a" stroke="none"/>';
    return `<svg class="face" viewBox="0 0 24 24" fill="none" stroke="#3a2a1a" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="12" r="10" fill="${col}" stroke="#d99a2b"/>${brow}${eyes}<path d="${m}"/>${kind === 'joy' ? '<circle cx="6.5" cy="14" r="1.5" fill="#ff9c8a" stroke="none" opacity=".7"/><circle cx="17.5" cy="14" r="1.5" fill="#ff9c8a" stroke="none" opacity=".7"/>' : ''}${kind === 'fear' ? '<path d="M19 6c.8 1 .8 2 0 2.6" stroke="#5bb8ea"/>' : ''}</svg>`;
  };

  // ---------- Сақтау ----------
  const KEY = 'bauyrsaq.v1';
  BQ.store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(BQ.store.get(), o))); } catch (e) {} } };

  // ---------- Toast & конфетти ----------
  let tt;
  BQ.toast = (txt, ic = 'star') => { const t = BQ.$('#toast'); t.innerHTML = `<i data-i="${ic}"></i>${txt}`; BQ.icons(t); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
  BQ.confetti = (n = 80) => {
    const fx = BQ.$('#fx'), cols = ['#ffd35a', '#e0473c', '#0d7a78', '#5bb8ea', '#ff9ec4', '#7bd35a'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'); c.className = 'conf';
      c.style.cssText = `left:${Math.random() * 100}vw;top:-20px;background:${cols[i % cols.length]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * 0.6}s;transform:rotate(${Math.random() * 360}deg)`;
      fx.append(c); setTimeout(() => c.remove(), 4800);
    }
  };

  // ---------- Дыбыс эффектілері (WebAudio синтез) ----------
  let AC = null, master = null;
  const ac = () => { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; };
  BQ.ac = ac;
  function tone(f, d, type = 'sine', v = 0.3, t0 = 0, slide = 0) {
    const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05);
  }
  function noise(d, v = 0.2, f = 1200, t0 = 0) {
    const a = ac(), b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(fl); fl.connect(g); g.connect(master); s.start(a.currentTime + t0);
  }
  BQ.sfx = (n) => {
    if (BQ.muted) return;
    try {
      ({
        pop: () => tone(520, 0.12, 'triangle', 0.25, 0, 380),
        ok: () => { tone(660, 0.16, 'triangle', 0.25); tone(880, 0.22, 'triangle', 0.25, 0.1); tone(1320, 0.3, 'sine', 0.15, 0.2); },
        no: () => { tone(300, 0.18, 'sawtooth', 0.08, 0, -80); tone(240, 0.22, 'sawtooth', 0.07, 0.12, -60); },
        drum: () => { tone(110, 0.35, 'sine', 0.6, 0, -60); noise(0.08, 0.25, 900); },
        whoosh: () => noise(0.5, 0.25, 700),
        step: () => noise(0.05, 0.08, 2400),
        drop: () => tone(900, 0.18, 'sine', 0.2, 0, -500),
        sparkle: () => { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.25, 'sine', 0.08, i * 0.06)); },
        win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.2, i * 0.12)); },
        click: () => tone(1200, 0.05, 'square', 0.05),
        thunder: () => { noise(1.8, 0.9, 120); noise(1.2, 0.5, 300, 0.15); tone(55, 1.4, 'sine', 0.5, 0, -20); },
        rocket: () => { noise(2.6, 0.5, 260); tone(90, 2.4, 'sawtooth', 0.06, 0, 200); },
        rain: () => { for (let i = 0; i < 4; i++) noise(0.9, 0.12, 3200, i * 0.6); },
        wind: () => { noise(2.2, 0.35, 500); noise(2.0, 0.2, 900, 0.5); },
        bin: () => { tone(420, 0.12, 'triangle', 0.25, 0, -120); noise(0.1, 0.2, 1500, 0.05); },
      })[n]();
    } catch (e) {}
  };

  // ---------- Әуен: домбыра тәрізді жұмсақ шертпе (пентатоника) ----------
  let musicOn = false, mt = null, mg = null;
  const scale = [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3];
  const pattern = [0, 2, 4, 2, 3, 2, 1, 0, 2, 4, 5, 4, 3, 1, 2, -1];
  function pluck(f, t, v) {
    const a = ac(), o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), fl = a.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.003;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(2600, t); fl.frequency.exponentialRampToValueAtTime(500, t + 0.5);
    const g2 = a.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
    o.connect(fl); o2.connect(g2); g2.connect(fl); fl.connect(g); g.connect(mg); o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
  }
  BQ.music = (on) => {
    musicOn = on; clearInterval(mt);
    if (!on) return;
    const a = ac(); if (!mg) { mg = a.createGain(); mg.connect(master); }
    mg.gain.value = 0.22;
    let i = 0, next = a.currentTime + 0.1;
    mt = setInterval(() => {
      while (next < a.currentTime + 0.4) {
        const p = pattern[i % pattern.length];
        if (p >= 0) pluck(scale[p], next, BQ.speaking ? 0.05 : 0.12);
        if (i % 4 === 0) pluck(scale[0] / 2, next, BQ.speaking ? 0.04 : 0.09);
        next += 0.27; i++;
      }
    }, 120);
  };
  BQ.musicOn = () => musicOn;

  // ---------- Canvas текстуралар ----------
  BQ.canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  BQ.tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  // қошқар мүйіз өрнегі (ою)
  BQ.ornament = (g, x, y, s, col, lw = 3) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = lw / s; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 18); g.lineTo(0, -2);
    g.bezierCurveTo(0, -14, -16, -16, -18, -6); g.bezierCurveTo(-19, 2, -10, 4, -8, -2);
    g.moveTo(0, -2); g.bezierCurveTo(0, -14, 16, -16, 18, -6); g.bezierCurveTo(19, 2, 10, 4, 8, -2);
    g.moveTo(-6, 12); g.bezierCurveTo(-12, 12, -14, 6, -10, 4); g.moveTo(6, 12); g.bezierCurveTo(12, 12, 14, 6, 10, 4);
    g.stroke(); g.restore();
  };
  BQ.ornBand = (w, h, bg, fg, opts = {}) => BQ.canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const n = opts.n || 8, step = w / n;
    g.fillStyle = fg;
    if (opts.lines !== false) { g.fillRect(0, h * 0.06, w, h * 0.05); g.fillRect(0, h * 0.89, w, h * 0.05); }
    for (let i = 0; i < n; i++) BQ.ornament(g, step * (i + 0.5), h * 0.52, h / 52, fg, opts.lw || 4);
  });
})();
