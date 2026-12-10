// 3D нысандардың мөлдір фондағы «суреті» (кітаптағы pop-up фигуралар үшін).
(function () {
  const T = THREE;
  let R = null, scene = null, cam = null;
  function init() {
    if (R) return;
    const cv = document.createElement('canvas');
    R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
    R.setClearColor(0x000000, 0);
    scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, 0.1, 200);
    const pm = new T.PMREMGenerator(R), es = new T.Scene();
    const g = new T.SphereGeometry(50, 32, 16), cols = [], top = new T.Color('#9fd0f5'), hz = new T.Color('#fff6e0'), gr = new T.Color('#8aa860');
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 50; const c = y > 0 ? hz.clone().lerp(top, Math.pow(y, 0.6)) : hz.clone().lerp(gr, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const s = new T.Mesh(new T.SphereGeometry(6, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.0, 1.7) })); s.position.set(-20, 30, 25); es.add(s);
    scene.environment = pm.fromScene(es, 0.03).texture;
    scene.add(new T.HemisphereLight(0xe6f2ff, 0x8a7a50, 0.6));
    const key = new T.DirectionalLight(0xfff0d8, 1.6); key.position.set(-3, 6, 8); scene.add(key);
    const rim = new T.DirectionalLight(0xffe0a0, 0.8); rim.position.set(4, 3, -6); scene.add(rim);
  }
  // userData-да циклдік сілтемелер бар (rig) → клондау алдында уақытша алып тастаймыз
  BQ.cloneObj = function (o) {
    const saved = []; o.traverse((x) => { saved.push([x, x.userData]); x.userData = {}; });
    const c = o.clone(true); saved.forEach(([x, u]) => (x.userData = u)); return c;
  };
  BQ.snap = function (obj, o = {}) {
    init();
    const w = o.w || 420, h = o.h || 520; R.setSize(w, h, false); cam.aspect = w / h;
    const holder = new T.Group(); const c = o.clone === false ? obj : BQ.cloneObj(obj);
    c.position.set(0, 0, 0); c.rotation.set(0, o.yaw || 0, 0); holder.add(c); scene.add(holder);
    holder.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(c), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
    const pitch = o.pitch === undefined ? 0.12 : o.pitch;
    const fit = Math.max(size.y / (2 * Math.tan((cam.fov * Math.PI) / 360)), size.x / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect)) * 1.12 + size.z * 0.5;
    cam.position.set(ctr.x, ctr.y + Math.sin(pitch) * fit, ctr.z + Math.cos(pitch) * fit); cam.lookAt(ctr); cam.updateProjectionMatrix();
    R.render(scene, cam);
    const url = R.domElement.toDataURL('image/png');
    scene.remove(holder);
    return url;
  };
  BQ.snapDone = function () { if (R) { R.dispose(); R.forceContextLoss(); R = null; } };
})();
