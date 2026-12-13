// Шынайы 3D адамдар (Quaternius, CC0 GLB): онлайн киіз үйдегі балалар мен апай.
// Модельдер 3.7 МБ — тек керек кезде ғана жүктеледі (assets/models/people.js + lib/GLTFLoader.js).
(function () {
  const T = THREE, PI = Math.PI;
  const PP = (BQ.people = {});
  let loadP = null; const base = {};
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  function parseB64(b64) { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); return new Promise((res, rej) => new T.GLTFLoader().parse(bin.buffer, '', res, rej)); }
  PP.load = function () {
    if (!loadP) loadP = (async () => {
      if (!T.GLTFLoader) await script('lib/GLTFLoader.js');
      if (!window.BQ_MODELS) await script('assets/models/people.js');
      const [g, b] = await Promise.all([parseB64(window.BQ_MODELS.girl), parseB64(window.BQ_MODELS.boy)]);
      base.girl = g; base.boy = b; return true;
    })();
    return loadP;
  };
  PP.ready = () => !!base.girl;

  function skClone(src) { // SkeletonUtils.clone
    const srcMap = new Map(), cloneMap = new Map(); const clone = src.clone();
    (function par(a, b, f) { f(a, b); for (let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i], f); })(src, clone, (s, c) => { srcMap.set(c, s); cloneMap.set(s, c); });
    clone.traverse((n) => { if (!n.isSkinnedMesh) return; const sm = srcMap.get(n); const bones = sm.skeleton.bones; n.skeleton = sm.skeleton.clone(); n.bindMatrix.copy(sm.bindMatrix); n.skeleton.bones = bones.map((b) => cloneMap.get(b)); n.bind(n.skeleton, n.bindMatrix); });
    return clone;
  }
  const texCache = {};
  function girlTex(srcTex, top, legs, hair) {
    const key = top + legs + hair; if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(srcTex.image, 0, 0, 32, 32);
    const row = (y0, y1, col) => { x.fillStyle = col; x.fillRect(0, y0, 32, y1 - y0 + 1); };
    row(17, 22, top); row(23, 27, legs); row(6, 16, hair); row(28, 31, '#2a1a12');
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.flipY = false; t.magFilter = T.NearestFilter; texCache[key] = t; return t;
  }
  // Ұлттық бас киім: қыздарға — үкілі тақия, ұлдарға — тақия, апайға — орамал/сәукеле емес, жеңіл тақия
  function cap(o, R) {
    const g = new T.Group(), gold = new T.MeshStandardMaterial({ color: 0xe4b34c, metalness: 0.8, roughness: 0.3 });
    const col = new T.MeshPhysicalMaterial({ color: new T.Color(o.cap || o.top), roughness: 0.55, sheen: 0.8, sheenColor: new T.Color('#ffffff') });
    const body = new T.Mesh(new T.CylinderGeometry(R * 0.86, R, R * 0.62, 28, 1, false), col); body.position.y = R * 0.31; g.add(body);
    const top = new T.Mesh(new T.SphereGeometry(R * 0.86, 28, 10, 0, PI * 2, 0, PI / 2), col); top.scale.y = 0.35; top.position.y = R * 0.62; g.add(top);
    const band = new T.Mesh(new T.CylinderGeometry(R * 1.02, R * 1.02, R * 0.14, 28, 1, true), gold); band.position.y = R * 0.1; g.add(band);
    if (o.g === 'girl') { // үкі
      const fm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
      for (let i = 0; i < 5; i++) { const f = new T.Mesh(new T.SphereGeometry(R * 0.16, 10, 8), fm); f.scale.set(0.6, 2.6, 0.6); f.position.set((i - 2) * R * 0.07, R * 1.05 + R * 0.2, 0); f.rotation.z = (i - 2) * 0.22; g.add(f); }
      const b = new T.Mesh(new T.SphereGeometry(R * 0.1, 10, 8), gold); b.position.y = R * 0.82; g.add(b);
    } else { const b = new T.Mesh(new T.SphereGeometry(R * 0.08, 10, 8), gold); b.position.y = R * 0.83; g.add(b); }
    g.traverse((m) => m.isMesh && (m.castShadow = true));
    return g;
  }
  // PP.person({g:'girl'|'boy', top, legs, hair, pose:'sit'|'stand'|'wave', height, capOn}) -> {g, update(dt), bones}
  PP.person = function (o = {}) {
    const gender = o.g || 'girl', src = base[gender], inner = skClone(src.scene);
    inner.traverse((m) => {
      if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const nm = mats.map((om) => {
        let col = om.color.clone(), map = null;
        if (gender === 'girl' && om.map) map = girlTex(om.map, o.top || '#c8344a', o.legs || '#f2d27a', o.hair || '#1b1410');
        if (gender === 'boy') {
          if (om.name === 'Purple') col = new T.Color(o.top || '#2f64c8');
          if (om.name === 'LightBlue') col = new T.Color(o.legs || '#1f2a44');
          if (om.name === 'White') col = new T.Color(o.inner || '#f4ecd8');
          if (om.name === 'Hair') col = new T.Color(o.hair || '#1b1410');
          if (om.name === 'Skin') col = new T.Color(o.skin || '#e8b892');
        }
        const p = new T.MeshPhysicalMaterial({ color: map ? 0xffffff : col, map, roughness: om.name === 'Skin' ? 0.55 : 0.6, clearcoat: om.name === 'Eye' ? 1 : 0.15, clearcoatRoughness: 0.4, sheen: om.name === 'Purple' || gender === 'girl' ? 0.5 : 0, sheenColor: new T.Color('#ffffff') });
        p.name = om.name; return p;
      });
      m.material = Array.isArray(m.material) ? nm : nm[0];
      if (m.geometry && !m.geometry.__c) { m.geometry = m.geometry.clone(); m.geometry.__c = 1; }
    });
    inner.updateMatrixWorld(true); const v = new T.Vector3(); let lo = Infinity, hi = -Infinity;
    inner.traverse((n) => { if (n.isBone) { n.getWorldPosition(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } });
    const H = o.height || 1.2; inner.scale.multiplyScalar(H / ((hi - lo) * 1.04 || 1)); inner.updateMatrixWorld(true);
    lo = Infinity; inner.traverse((n) => { if (n.isBone) { n.getWorldPosition(v); lo = Math.min(lo, v.y); } }); inner.position.y -= lo - 0.02; inner.updateMatrixWorld(true);
    const g = new T.Group(); g.add(inner);
    const bones = {}; inner.traverse((n) => { if (n.isBone) bones[n.name] = n; });
    // бас киім басқа «жабысады»
    if (o.capOn !== false && bones.Head) {
      const box = new T.Box3().setFromObject(inner), hp = new T.Vector3(); bones.Head.getWorldPosition(hp);
      const R = H * 0.085, c = cap(o, R), ws = new T.Vector3(); bones.Head.getWorldScale(ws);
      const at = new T.Vector3(hp.x, box.max.y - R * 0.38, hp.z + H * 0.0);
      bones.Head.worldToLocal(at); c.position.copy(at); c.scale.setScalar(1 / ws.x); c.rotation.x = -0.12; bones.Head.add(c);
    }
    const mixer = new T.AnimationMixer(inner);
    const clip = (name) => src.animations.find((a) => a.name.split('|').pop() === name);
    const pose = o.pose || 'stand';
    const want = gender === 'girl' ? { sit: 'SitIdle', stand: 'Idle', wave: 'Idle', walk: 'Walking' } : { sit: 'Idle_Neutral', stand: 'Idle', wave: 'Wave', walk: 'Walk' };
    const c = clip(want[pose]) || clip('Idle'); if (c) { const a = mixer.clipAction(c); a.play(); a.time = Math.random() * c.duration; }
    const boySit = gender === 'boy' && pose === 'sit';
    const qa = new T.Quaternion(), wv = new T.Vector3(), axv = new T.Vector3(0, 0, 1);
    const rest = {}; ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'].forEach((n) => { if (bones[n]) rest[n] = bones[n].quaternion.clone(); });
    const rot = (n, ang) => { const b = bones[n]; if (b) b.quaternion.copy(rest[n]).multiply(qa.setFromAxisAngle(axv, ang)); };
    const P = { g, bones, gender, pose };
    P.update = (dt) => {
      mixer.update(dt);
      if (boySit) {
        rot('UpperLegL', 1.5); rot('UpperLegR', 1.5); rot('LowerLegL', -1.5); rot('LowerLegR', -1.5);
        inner.updateMatrixWorld(true);
        ['L', 'R'].forEach((sd) => { const e = inner.getObjectByName('LowerLeg' + sd + '_end'), f = bones['Foot' + sd]; if (!e || !f) return; e.getWorldPosition(wv); f.parent.worldToLocal(wv); f.position.copy(wv); });
      }
    };
    if (bones.Hips) { const w = new T.Vector3(); inner.updateMatrixWorld(true); bones.Hips.getWorldPosition(w); P.hipY = w.y; }
    P.H = H;
    P.update(0);
    return P;
  };

  // Аты мен жұлдызы жазылған тақтайша (спрайт)
  PP.tag = function (name, stars, col = '#0d7a78') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150;
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    const spr = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(1.5, 0.44, 1); spr.renderOrder = 5;
    spr.userData.set = (nm, st) => {
      const g = cv.getContext('2d'); g.clearRect(0, 0, 512, 150);
      g.font = '900 58px Nunito, sans-serif'; const tw = Math.min(470, g.measureText(nm).width + (st === '' || st == null ? 70 : 150));
      const x0 = 256 - tw / 2; g.fillStyle = 'rgba(255,250,238,.95)'; g.strokeStyle = col; g.lineWidth = 8;
      g.beginPath(); g.roundRect ? g.roundRect(x0, 14, tw, 92, 46) : g.rect(x0, 14, tw, 92); g.fill(); g.stroke();
      g.fillStyle = '#1d2a57'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(nm, x0 + 30, 62, tw - 150);
      g.fillStyle = '#e8a925'; g.font = '900 50px Nunito, sans-serif'; g.textAlign = 'right';
      if (st !== '' && st != null) g.fillText('★' + st, x0 + tw - 24, 62);
      tex.needsUpdate = true;
    };
    spr.userData.set(name, stars);
    return spr;
  };
})();
