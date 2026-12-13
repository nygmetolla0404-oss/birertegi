// Firebase (міндетті емес): балалардың онлайн киіз үйі, педагог панелі, бағалау.
//   rooms/{ROOM}/kids/{id} — бала: аты, кейіпкері, жұлдыз, жүлде, тапсырмалар, қай жерде, соңғы рет
//   ratings/{id}           — бағалау: 1–5 жұлдыз, рөлі, пікір
// Интернет/Firebase болмаса — бәрі құрылғыда жергілікті жұмыс істей береді.
(function () {
  const cfg = window.BQ_FIREBASE;
  BQ.cloud = null;
  if (!cfg || !cfg.apiKey || (BQ.TEST && !BQ.Q.has('cloud'))) return;
  const V = '10.12.2';
  const C = (BQ.cloud = { ready: false, failed: false });
  let db = null; const pend = [];
  const clean = (o) => JSON.parse(JSON.stringify(o));
  const room = () => BQ.room();
  C.do = (fn) => { if (db) { try { fn(db); } catch (e) { console.warn(e); } } else if (!C.failed) pend.push(fn); };
  C.whenReady = (ms = 8000) => new Promise((ok) => { if (db || C.failed) return ok(!!db); const t0 = Date.now(); const iv = setInterval(() => { if (db || C.failed || Date.now() - t0 > ms) { clearInterval(iv); ok(!!db); } }, 120); });
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const kids = (d, r) => d.collection('rooms').doc(r || room()).collection('kids');

  C.pushKid = (k) => C.do((d) => kids(d).doc(k.id).set(clean(k), { merge: true }).catch((e) => console.warn('kid', e)));
  C.delKid = (id, r) => C.do((d) => kids(d, r).doc(id).delete());
  // бөлмедегі балаларды тыңдау; қайтарады: тоқтату функциясы
  C.watchRoom = (cb, r) => {
    let un = null, stop = false;
    C.do((d) => { if (stop) return; un = kids(d, r).onSnapshot((q) => cb(q.docs.map((x) => x.data())), (e) => console.warn('room', e)); });
    return () => { stop = true; un && un(); };
  };
  C.rate = (r) => C.do((d) => d.collection('ratings').doc(r.id).set(clean(r)).catch((e) => console.warn('rate', e)));
  C.watchRatings = (cb) => {
    let un = null, stop = false;
    C.do((d) => { if (stop) return; un = d.collection('ratings').orderBy('t', 'desc').limit(500).onSnapshot((q) => cb(q.docs.map((x) => x.data())), (e) => console.warn('ratings', e)); });
    return () => { stop = true; un && un(); };
  };
  C.wipeRoom = async (r) => { if (!(await C.whenReady())) return false; const q = await kids(db, r).get(); await Promise.all(q.docs.map((x) => x.ref.delete())); return true; };
  C.delRating = (id) => C.do((d) => d.collection('ratings').doc(id).delete());
  C.status = () => (db ? 'on' : C.failed ? 'off' : 'wait');

  (async () => {
    try {
      if (!window.firebase) for (const m of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}-compat.js`);
      firebase.initializeApp(cfg);
      await firebase.auth().signInAnonymously();
      db = firebase.firestore(); C.ready = true;
      pend.splice(0).forEach((fn) => { try { fn(db); } catch (e) { console.warn(e); } });
      BQ.emit && BQ.emit('cloud', 'on');
    } catch (e) {
      console.warn('Firebase қосылмады:', e && (e.code || e.message)); C.failed = true; C.err = e && (e.code || e.message);
      BQ.emit && BQ.emit('cloud', 'off');
    }
  })();
})();
