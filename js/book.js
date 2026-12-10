// 3D ертегі кітабы: парақталатын беттер (сол жақта сурет, оң жақта мәтін + аудио).
(function () {
  const PAGES = [
    { img: 'cover', h: 'Бауырсақтың жаңа ертегісі', k: 'p1' },
    { img: 'sad_road', h: 'Бауырсақ жолға шықты', k: 'p2' },
    { img: 'syllables', h: 'Ескі ертегінің соңы', k: 'p3' },
    { img: 'kids', h: 'Балалардың сұрағы', k: 'p4' },
    { img: 'help', h: '«Бауырсаққа көмек керек!»', k: 'p5' },
    { img: 'route', h: 'Үйге қайту жолы', k: 'p6' },
    { img: 'step1_gate', h: 'Дыбыстар қақпасы мен күзгі бақ', k: 'p7' },
    { img: 'step3_bridge', h: 'Достық көпірі', k: 'p8' },
    { img: 'step4_move', h: 'Сергек қадам', k: 'p9' },
    { img: 'step5_words', h: 'Жылы сөз — жанға демеу', k: 'p10' },
    { img: 'home', h: 'Өз үйім — өлең төсегім!', k: 'p11' },
  ];
  // әр беттегі pop-up 3D фигуралар: [модель, x% (кітап енінен), биіктік% (кітап биіктігінен)]
  const POPS = [
    [['baur', 30, 62], ['tree', 14, 70]],
    [['tree', 16, 66], ['baur', 32, 52]],
    [['fox', 24, 62], ['baur', 40, 44]],
    [['girl', 20, 70], ['boy', 34, 72]],
    [['baur', 26, 60], ['girl', 74, 66], ['boy', 86, 68]],
    [['baur', 22, 56], ['yurt', 80, 58]],
    [['hare', 18, 60], ['tree', 34, 70], ['bear', 80, 66]],
    [['wolf', 24, 64], ['baur', 78, 52]],
    [['girl', 18, 66], ['baur', 32, 52], ['boy', 82, 68]],
    [['fox', 24, 62], ['baur', 76, 52]],
    [['ata', 14, 74], ['yurt', 30, 62], ['aje', 72, 70], ['baur', 86, 52]],
  ];
  let shots = null;
  function models() {
    if (shots) return shots;
    const T = THREE, C = BQ.C || {}, W = BQ.W; shots = {};
    const tree = () => {
      const g = new T.Group();
      BQ.add(g, BQ.G.cyl(0.22, 0.34, 2.6, 12), BQ.std(0x7a5233, { roughness: 0.9 }), 0, 1.3, 0);
      [[0, 3.5, 0, 1.45], [0.95, 3.0, 0.3, 1.1], [-0.95, 3.05, 0.2, 1.15], [0.2, 3.1, -0.8, 1.1], [0.1, 2.9, 0.8, 1.0]].forEach(([x, y, z, sc], k) => BQ.add(g, W.blobGeo(k, 1), BQ.std(0x5aa335, { roughness: 0.75 }), x, y, z, sc));
      for (let k = 0; k < 9; k++) { const a = k * 2.4, ap = BQ.P.apple(0.22); ap.position.set(Math.cos(a) * 1.35, 2.7 + (k % 3) * 0.45, Math.sin(a) * 0.9 + 0.7); g.add(ap); }
      return g;
    };
    const list = { baur: [C.baur, 0.35], fox: [C.fox, 0.6], hare: [C.hare, 0.5], bear: [C.bear, 0.5], wolf: [C.wolf, 0.5], girl: [C.girl, 0.3], boy: [C.boy, -0.3], ata: [C.ata, 0.35], aje: [C.aje, -0.35] };
    try {
      Object.entries(list).forEach(([k, [o, yaw]]) => { if (o) shots[k] = BQ.snap(o, { yaw, pitch: 0.1 }); });
      shots.tree = BQ.snap(tree(), { clone: false, pitch: 0.1, w: 460, h: 520 });
      shots.yurt = BQ.snap(BQ.P.yurt({ r: 2.2, band: '#c8344a', door: '#b8323a' }), { clone: false, yaw: 0.5, pitch: 0.2, w: 520, h: 440 });
      BQ.snapDone();
    } catch (e) { console.warn(e); }
    return shots;
  }
  let pops = [];
  let cur = 0, built = false, leaves = [];
  function build() {
    const b = BQ.$('#book3d'); b.innerHTML = '<div class="cov"></div><div class="spine"></div>';
    const left = BQ.h(`<div class="leaf flip" style="z-index:0;transition:none"><div class="fc"></div><div class="bk"><img class="pgimg" src="assets/img/${PAGES[0].img}.jpg" alt=""></div></div>`); b.append(left);
    leaves = PAGES.map((p, i) => {
      const next = PAGES[i + 1];
      const back = next ? `<img class="pgimg" src="assets/img/${next.img}.jpg" alt="">` : `<div class="pgtxt" style="align-items:center;text-align:center"><img src="assets/video/baursak-poster.png" style="width:46%;margin:0 auto"><h3>Соңы</h3><p>Ертегінің соңын өзгертуге болады. Ал баланың өзіне деген сенімін ешқашан жоғалтпауымыз керек!</p></div>`;
      const l = BQ.h(`<div class="leaf"><div class="fc"><div class="pgtxt"><div class="no">${i + 1}-БЕТ</div><h3>${p.h}</h3><p>${BQ.guide.t(p.k)}</p><button class="btn teal"><i data-i="sound"></i>Тыңдау</button><div class="orn-l"></div></div></div><div class="bk">${back}</div></div>`);
      l.querySelector('.btn').onclick = (e) => { e.stopPropagation(); BQ.guide.say(p.k); };
      l.onclick = () => (l.classList.contains('flip') ? go(-1) : go(1));
      b.append(l); return l;
    });
    const sh = models(), layer = BQ.h('<div class="pops"></div>');
    pops = POPS.map((list, i) => {
      const g = BQ.h('<div class="popg"></div>');
      list.forEach(([k, x, hh], j) => { if (!sh[k]) return; g.append(BQ.h(`<div class="psh" style="left:${x}%;width:${hh * 0.32}%;--d:${j * 0.14}s"></div>`)); g.append(BQ.h(`<div class="pop" style="left:${x}%;height:${hh}%;--d:${j * 0.14}s"><img src="${sh[k]}" alt=""></div>`)); });
      layer.append(g); return g;
    });
    b.append(layer);
    BQ.icons(b); built = true; layout();
  }
  function layout() {
    leaves.forEach((l, i) => { const f = i < cur; l.classList.toggle('flip', f); l.style.zIndex = f ? i + 1 : leaves.length * 2 - i; });
    pops.forEach((g, i) => g.classList.toggle('on', i === cur && !(leaves[cur] && leaves[cur].classList.contains('flip'))));
    BQ.$('#bkPage').textContent = `${cur + 1} / ${PAGES.length}`;
  }
  function go(d) {
    const n = BQ.clamp(cur + d, 0, PAGES.length - 1); if (n === cur && !(d > 0 && cur === PAGES.length - 1)) return;
    if (d > 0 && cur === PAGES.length - 1) { leaves[cur].classList.add('flip'); pops[cur] && pops[cur].classList.remove('on'); BQ.sfx('whoosh'); BQ.guide.stop(); return; }
    cur = n; BQ.sfx('whoosh'); layout(); BQ.guide.say(PAGES[cur].k);
  }
  BQ.book = {
    open() { if (!built) build(); layout(); setTimeout(() => BQ.guide.say(PAGES[cur].k), 500); },
  };
  document.addEventListener('DOMContentLoaded', () => {
    BQ.$('#bkPrev').onclick = () => go(-1); BQ.$('#bkNext').onclick = () => go(1);
    BQ.$$('#bookTabs button').forEach((b) => (b.onclick = () => {
      BQ.$$('#bookTabs button').forEach((x) => x.classList.toggle('on', x === b));
      const film = b.dataset.bt === 'film'; BQ.$('#bookWrap').hidden = film; BQ.$('#filmWrap').hidden = !film; BQ.guide.stop();
      if (!film) BQ.$$('#filmWrap video').forEach((v) => v.pause());
    }));
    addEventListener('keydown', (e) => { if (!document.body.classList.contains('mode-book')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  });
})();
