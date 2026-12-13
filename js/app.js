// Іске қосу және бөлімдер арасында ауысу.
(function () {
  const W = BQ.W, S = BQ.S;
  let mode = 'title', worldStarted = false;
  function setMode(m) {
    if (m === mode && m !== 'world') return;
    const prev = mode; mode = m;
    document.body.className = document.body.className.replace(/mode-\w+/, 'mode-' + m);
    BQ.$$('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === m));
    W.paused = m === 'book' || m === 'idea' || m === 'author' || m === 'admin';
    W.setShift(m === 'world' || m === 'kz' ? 200 : m === 'title' ? 150 : 0);
    if (prev === 'kz' && m !== 'kz') BQ.kz.leave();
    if (prev === 'yurt' && m !== 'yurt') BQ.yurt.leave();
    if (prev === 'admin' && m !== 'admin') BQ.admin.leave();
    if (m !== 'world' && BQ.walk && BQ.walk.on) BQ.setWalk(false);
    BQ.$$('video').forEach((v) => v.id !== 'bvid' && v.pause());
    if (prev !== m) BQ.guide.stop();
    if (m === 'title') { BQ.titleScene(); W.camCtl.user = false; setTimeout(() => mode === 'title' && BQ.guide.say(['intro1', 'intro2', 'intro3']), 400); }
    else W.camCtl.auto = 0;
    if (m === 'world') {
      W.camCtl.user = true;
      if (!worldStarted) { worldStarted = true; BQ.route(); BQ.goStop(S.cur || 0, true); }
      else BQ.goStop(S.cur, true);
    }
    if (m === 'kz') { W.camCtl.user = true; BQ.kz.enter(); }
    if (m === 'book') BQ.book.open();
    if (m === 'yurt') { W.camCtl.user = true; BQ.yurt.enter(); }
    if (m === 'admin') BQ.admin.enter();
    BQ.emit && BQ.emit('mode', m);
  }
  BQ.setMode = setMode;

  document.addEventListener('DOMContentLoaded', () => {
    BQ.icons();
    W.finishTrees();
    document.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) { BQ.sfx('click'); setMode(g.dataset.go); } });
    BQ.$('#btnEnter').onclick = () => { BQ.sfx('win'); setMode('world'); };
    BQ.$('#tkFold').onclick = () => BQ.$('#task').classList.toggle('fold');
    if (BQ.store.get().music) { BQ.$('#gMusic').classList.remove('off'); const on = () => { BQ.music(true); removeEventListener('pointerdown', on); }; addEventListener('pointerdown', on); }
    else BQ.$('#gMusic').classList.add('off');

    // тест: ?test=title | world:N:task | book | idea | author
    const t = BQ.Q.get('test');
    if (t) {
      const [m, n, k] = t.split(':');
      if (m === 'world') { document.body.className = 'mode-world test'; mode = 'world'; worldStarted = true; BQ.route(); BQ.goStop(+n || 0, true).then(() => k && BQ.startTask(+n, +k)); setTimeout(() => +k && BQ.startTask(+n, +k), 50); }
      else if (m === 'kz') { document.body.className = 'mode-kz test'; mode = 'kz'; W.setShift(200); BQ.kz.enter(); if (n) setTimeout(() => (n === 'v' ? BQ.kz.visit(+k || 0) : n === 'p' ? BQ.kz.tab(1) : BQ.kz.tab(+n)), 50); if (n === 'p' && k) setTimeout(() => BQ.kz.showPh(k), 150); }
      else if (m === 'title') { BQ.titleScene(); W.setShift(150); BQ.guide.say(['intro1']); }
      else setMode(m);
      if (BQ.Q.get('min')) BQ.$('#guide').classList.add('min');
      if (m === 'world') W.setShift(200);
      if (BQ.Q.get('cam')) { const v = BQ.Q.get('cam').split(',').map(Number); setTimeout(() => { W.look(new THREE.Vector3(v[0], v[1], v[2]), new THREE.Vector3(v[3], v[4], v[5])); }, 300); }
      if (BQ.Q.get('hide')) document.body.classList.add('nohud');
    } else {
      BQ.titleScene(); W.camCtl.user = false; W.setShift(150);
      BQ.$$('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === 'title'));
      BQ.guide.say(['intro1', 'intro2', 'intro3']);
    }
    W.start();
    if (BQ.TEST) { const loop = () => { W.frame(0.016); requestAnimationFrame(loop); }; loop(); }
    setTimeout(() => document.body.classList.add('ready'), BQ.TEST ? 0 : 600);
  });
})();
