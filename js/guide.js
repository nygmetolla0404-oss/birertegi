// Аудиогид: Бауырсақтың мөлдір фондағы бейнесі + ер дауысы, субтитр, ерін қозғалысы (3D кейіпкерлер үшін).
(function () {
  const $ = BQ.$, NARR = window.NARR || {};
  const WHO = { b: 'Бауырсақ', hare: 'Қоян', bear: 'Аю', wolf: 'Қасқыр', fox: 'Түлкі', ata: 'Ата', aje: 'Әже', kid: 'Бала', boy: 'Алтай', nar: 'Бауырсақ · ертегіші' };
  const isSafari = /Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);
  const audio = new Audio(); audio.preload = 'auto';
  let token = 0, last = [], paused = false, cur = null, blocked = null;
  BQ.lip = 0; BQ.speaker = null; BQ.speaking = false;

  function el() { return { g: $('#guide'), sub: $('#gSub'), who: $('#gWho'), vid: $('#bvid'), play: $('#gPlay') }; }

  function setTalk(on, v) {
    const E = el();
    BQ.speaking = on; BQ.speaker = on ? v : null;
    E.g.classList.toggle('talking', on);
    const baur = on && (v === 'b' || v === 'nar');
    if (baur) { E.vid.play().catch(() => {}); } else E.vid.pause();
  }

  function playOne(key, my) {
    return new Promise((res) => {
      const n = NARR[key]; const E = el();
      if (!n) return res();
      cur = n;
      E.sub.textContent = n.t; E.who.textContent = ({ kid_aru: 'Ару' })[key] || WHO[n.v] || 'Бауырсақ';
      audio.src = `assets/audio/${key}.mp3`; audio.muted = !!BQ.muted;
      audio.onended = () => { audio._res = null; res(); };
      audio.onerror = () => { // файл жоқ → мәтін ұзақтығы бойынша күту
        setTalk(true, n.v); setTimeout(res, BQ.TEST ? 0 : Math.max(1500, n.t.length * 70));
      };
      audio._res = res;
      if (BQ.TEST) { setTalk(true, n.v); return setTimeout(res, 0); }
      audio.play().then(() => setTalk(true, n.v)).catch((e) => {
        if (e && e.name === 'NotAllowedError') {
          // браузер дыбысқа рұқсат күтеді: кез келген басуды күтеміз
          E.sub.innerHTML = `${n.t}<br><small style="color:#0d7a78">▶ Тыңдау үшін экранның кез келген жерін басыңыз</small>`;
          blocked = () => { audio.play().then(() => setTalk(true, n.v)).catch(() => res()); };
        } else res();
      });
    });
  }

  async function run(list, my) {
    for (let i = 0; i < list.length; i++) {
      if (my !== token) return false;
      await playOne(list[i], my);
      if (my !== token) return false;
      setTalk(false);
      await BQ.sleep(220);
    }
    if (my === token) { setTalk(false); cur = null; }
    return my === token;
  }

  const G = (BQ.guide = {
    say(keys) {
      keys = Array.isArray(keys) ? keys : [keys];
      this.stop(true); last = keys; paused = false; ui();
      return run(keys, ++token);
    },
    stop(silent) { token++; audio.pause(); if (audio._res) { const r = audio._res; audio._res = null; r(); } setTalk(false); cur = null; blocked = null; },
    replay() { if (last.length) return G.say(last); },
    get busy() { return BQ.speaking; },
    text(t, who = 'b') { const E = el(); E.sub.textContent = t; E.who.textContent = WHO[who]; },
    dur(k) { return (NARR[k] && NARR[k].d) || 2; },
    t(k) { return (NARR[k] && NARR[k].t) || ''; },
  });

  function ui() { const E = el(); E.play.innerHTML = BQ.icon(paused ? 'play' : 'pause'); }

  // ерін қозғалысы
  BQ.onTick(() => {
    let v = 0;
    if (BQ.speaking && cur && !audio.paused && cur.e) {
      const i = Math.floor(audio.currentTime * 20);
      v = (+cur.e[i] || 0) / 9;
    } else if (BQ.speaking && BQ.TEST) v = 0.6;
    BQ.lip += (v - BQ.lip) * 0.45;
  });

  document.addEventListener('DOMContentLoaded', () => {
    const E = el();
    E.vid.innerHTML = isSafari ? `<source src="assets/video/baursak-hevc.mov" type='video/mp4; codecs="hvc1"'>` : `<source src="assets/video/baursak.webm" type="video/webm">`;
    E.vid.load();
    E.play.onclick = () => {
      if (!last.length) return;
      if (paused) { paused = false; audio.play().then(() => cur && setTalk(true, cur.v)).catch(() => {}); }
      else if (BQ.speaking) { paused = true; audio.pause(); setTalk(false); }
      else G.replay();
      ui();
    };
    $('#gRe').onclick = () => G.replay();
    $('#gMute').onclick = (e) => { BQ.muted = !BQ.muted; audio.muted = BQ.muted; e.currentTarget.innerHTML = BQ.icon(BQ.muted ? 'mute' : 'sound'); };
    $('#gMusic').onclick = (e) => { const on = !BQ.musicOn(); BQ.music(on); e.currentTarget.classList.toggle('off', !on); BQ.store.set({ music: on }); };
    $('#gMin').onclick = () => E.g.classList.toggle('min');
    $('#gTxt').onclick = () => { E.g.classList.toggle('open'); $('#gTxt').classList.toggle('on', E.g.classList.contains('open')); };
    $('#gVid').onclick = () => { if (E.g.classList.contains('min')) E.g.classList.remove('min'); else G.replay(); };
    document.addEventListener('pointerdown', () => { BQ.ac && BQ.ac(); if (blocked) { const f = blocked; blocked = null; f(); } }, true);
    ui();
  });
})();
