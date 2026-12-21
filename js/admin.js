// Педагог панелі (PIN): топ коды мен QR, балалардың жұлдыздары мен тапсырмалары, бағалаулар, CSV.
(function () {
  const $ = BQ.$, esc = (s) => BQ.esc(s == null ? '' : s);
  const A = (BQ.admin = {});
  const PIN_KEY = 'bq_pin', DEF_PIN = '2026';
  let kids = [], ratings = [], unK = null, unR = null, open = false;
  const pin = () => { try { return localStorage.getItem(PIN_KEY) || DEF_PIN; } catch (e) { return DEF_PIN; } };
  const ago = (t) => { if (!t) return '—'; const s = (Date.now() - t) / 1000; return s < 90 ? 'қазір' : s < 3600 ? Math.round(s / 60) + ' мин бұрын' : s < 86400 ? Math.round(s / 3600) + ' сағ бұрын' : new Date(t).toLocaleDateString('kk-KZ'); };
  const where = (a) => { if (!a) return '—'; if (a.startsWith('w:')) { const st = BQ.W.STOPS[+a.slice(2)]; return st ? (+a.slice(2) ? a.slice(2) + '-аялдама' : 'Бастау') : a; } return { kz: 'Қазақстан әлемі', yurt: 'Онлайн киіз үй', book: 'Кітап', title: 'Басты бет', idea: 'Пед. идея', author: 'Автор', admin: 'Панель' }[a] || a; };

  function localKids() { const me = BQ.me.get(); if (!me) return []; const p = BQ.progress(); return [{ id: me.id, name: me.name, av: me.av, stars: p.stars, prizes: p.prizes, stops: p.stops, tasks: p.tasks, letters: p.letters, kz: p.kz, at: BQ.where(), seen: Date.now(), local: 1 }]; }
  function localRatings() { try { return JSON.parse(localStorage.getItem('bq_ratings') || '[]'); } catch (e) { return []; } }

  function gate(then) {
    if (sessionStorage.getItem('bq_admin') === '1' || (BQ.TEST && BQ.Q.has('pin'))) return then();
    const m = BQ.modal('pinM', `<h2>${BQ.icon('lock')} Педагог панелі</h2><p class="m-sub">PIN-кодты енгізіңіз (бастапқысы: 2026)</p><form autocomplete="off" onsubmit="return false" style="display:flex;gap:8px;align-items:center"><input id="pinIn" name="bq-pin-${Date.now()}" type="text" inputmode="numeric" autocomplete="one-time-code" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="12" readonly style="text-align:center;font-size:28px;letter-spacing:8px;-webkit-text-security:disc;flex:1"><button type="button" class="btn" id="pinEye" title="Көрсету">Көрсету</button></form><p class="m-note" id="pinErr" style="color:#d9442f;min-height:18px"></p><div class="m-foot"><button class="btn gold big" id="pinGo">${BQ.icon('check')} Кіру</button></div>`);
    const inp = m.querySelector('#pinIn'); inp.value = ''; setTimeout(() => { inp.removeAttribute('readonly'); inp.value = ''; inp.focus(); }, 250);
    let shown = false; m.querySelector('#pinEye').onclick = () => { shown = !shown; inp.style.webkitTextSecurity = shown ? 'none' : 'disc'; m.querySelector('#pinEye').textContent = shown ? 'Жасыру' : 'Көрсету'; inp.focus(); };
    const norm = (v) => String(v || '').replace(/\s+/g, '').replace(/[٠-٩۰-۹]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d) >= 0 ? '٠١٢٣٤٥٦٧٨٩'.indexOf(d) : '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    const go = () => { const v = norm(inp.value), want = norm(pin()); if (v === want || (v.length > want.length && v.endsWith(want))) { sessionStorage.setItem('bq_admin', '1'); BQ.closeModal(m); then(); } else { inp.classList.add('err'); BQ.sfx('no'); m.querySelector('#pinErr').textContent = v ? 'PIN қате (' + v.length + ' таңба енгізілді). «Көрсету» батырмасымен тексеріңіз.' : 'PIN-кодты жазыңыз'; inp.value = ''; inp.focus(); } };
    m.querySelector('#pinGo').onclick = go; inp.onkeydown = (e) => e.key === 'Enter' && go();
  }

  function render() {
    if (!open) return;
    const demo = BQ.Q.has('demo') && !(BQ.cloud && BQ.cloud.ready);
    const list = (BQ.cloud && BQ.cloud.ready ? kids : demo ? BQ.yurt.roster().map((k, i) => Object.assign({ tasks: { 1: 5 - (i % 3), 2: 5, 3: 2 + (i % 2), 4: i % 4 }, letters: 6 + i * 4, kz: { c: i % 9, p: i % 4, a: i % 2 }, prizes: ['s2', 's1'].slice(0, 1 + (i % 2)), at: i % 3 ? 'yurt' : 'w:' + (1 + (i % 5)) }, k)) : localKids()).slice().sort((a, b) => (b.stars || 0) - (a.stars || 0));
    const rts = (BQ.cloud && BQ.cloud.ready ? ratings : demo ? [[5, 'Ата-ана', 'Балам үйге келіп, Бауырсақ туралы әңгімеледі!'], [5, 'Педагог', 'Әліппе қабырғасы өте ыңғайлы.'], [4, 'Сарапшы', 'Ұлттық құндылықтар жақсы берілген.']].map(([st, role, text], i) => ({ stars: st, role, text, t: Date.now() - i * 3600e3 })) : localRatings()).slice().sort((a, b) => (b.t || 0) - (a.t || 0));
    const ST = BQ.W.STOPS, now = Date.now();
    const online = list.filter((k) => now - (k.seen || 0) < 6 * 60 * 1000).length;
    const avg = rts.length ? rts.reduce((s, r) => s + (r.stars || 0), 0) / rts.length : 0;
    const dist = [5, 4, 3, 2, 1].map((s) => rts.filter((r) => r.stars === s).length);
    const st = BQ.cloud ? BQ.cloud.status() : 'local';
    $('#adBody').innerHTML = `
      <div class="ad-grid">
        <section class="ad-card ad-room">
          <h3>${BQ.icon('qr')} Топ коды және QR</h3>
          <div class="ad-roomrow"><input id="adRoom" maxlength="12" value="${esc(BQ.room())}"><button class="btn teal" id="adRoomSave">Сақтау</button></div>
          <div class="ad-qrs">
            <div class="ad-qr"><div class="qr-img">${BQ.qrSVG(BQ.joinURL(), 5)}</div><b>Балалар кіруі</b><small>${esc(BQ.joinURL())}</small></div>
            <div class="ad-qr"><div class="qr-img">${BQ.qrSVG(BQ.rateURL(), 5, '#7a1630')}</div><b>Бағалау</b><small>${esc(BQ.rateURL())}</small></div>
          </div>
          <button class="btn" id="adPrint">${BQ.icon('print')} QR-ды басып шығару</button>
          <p class="ad-st ${st}">${BQ.icon('cloud')} ${st === 'on' ? 'Firebase қосулы — деректер барлық құрылғыдан келеді' : st === 'wait' ? 'Firebase-ке қосылуда…' : 'Оффлайн: тек осы құрылғының деректері' + (BQ.cloud && BQ.cloud.err ? ' (' + esc(BQ.cloud.err) + ')' : '')}</p>
        </section>
        <section class="ad-card ad-sum">
          <h3>${BQ.icon('group')} Қорытынды</h3>
          <div class="ad-nums"><div><b>${list.length}</b><span>бала тіркелді</span></div><div><b>${online}</b><span>қазір онлайн</span></div><div><b>${list.reduce((s, k) => s + (k.stars || 0), 0)}</b><span>жұлдыз барлығы</span></div><div><b>${avg ? avg.toFixed(1) : '—'}</b><span>орташа баға (${rts.length})</span></div></div>
          <div class="ad-dist">${dist.map((n, i) => `<div><span>${5 - i}★</span><i><b style="width:${rts.length ? (100 * n) / rts.length : 0}%"></b></i><em>${n}</em></div>`).join('')}</div>
        </section>
      </div>
      <section class="ad-card">
        <div class="ad-h"><h3>${BQ.icon('award')} Балалардың нәтижесі</h3><div><button class="btn" id="adCsvK">${BQ.icon('download')} CSV</button><button class="btn red" id="adWipe">${BQ.icon('trash')} Топты тазалау</button></div></div>
        <div class="ad-tw"><table class="ad-t"><thead><tr><th>#</th><th>Бала</th><th>★</th>${ST.slice(1).map((s, i) => `<th title="${esc(s.name)}" style="color:${s.dir.c}">${i + 1}</th>`).join('')}<th>Әріп</th><th>ҚЗ</th><th>Жүлде</th><th>Қайда</th><th>Соңғы рет</th><th></th></tr></thead><tbody>
        ${list.length ? list.map((k, i) => { const a = BQ.AV[k.av] || BQ.AV[0], on = now - (k.seen || 0) < 6 * 60 * 1000; return `<tr><td>${i + 1}</td><td class="ad-kid">${BQ.avSVG(a, 30)}<span>${esc(k.name)}</span>${on ? '<i class="dot on"></i>' : ''}</td><td><b>${k.stars || 0}</b></td>${ST.slice(1).map((s, j) => { const n = (k.tasks || {})[j + 1] || 0; return `<td class="${n >= s.tasks.length ? 'full' : n ? 'part' : ''}">${n}/${s.tasks.length}</td>`; }).join('')}<td>${k.letters || 0}/42</td><td>${k.kz ? `${k.kz.c}/8 · ${k.kz.p}/6${k.kz.a ? ' · А' : ''}` : '—'}</td><td>${(k.prizes || []).length}</td><td>${where(k.at)}</td><td>${ago(k.seen)}</td><td>${k.local ? '' : `<button class="ad-del" data-id="${esc(k.id)}" title="Өшіру">${BQ.icon('close')}</button>`}</td></tr>`; }).join('') : `<tr><td colspan="${ST.length + 9}" class="ad-empty">Әзірге тіркелген бала жоқ. Балаларға «Балалар кіруі» QR-ын көрсетіңіз.</td></tr>`}
        </tbody></table></div>
        <p class="ad-note">1–6 — аялдамалардағы орындалған тапсырмалар; ҚЗ — қалалар · табиғат құбылыстары · «Адал азамат».</p>
      </section>
      <section class="ad-card">
        <div class="ad-h"><h3>${BQ.icon('star')} Бағалаулар мен пікірлер</h3><button class="btn" id="adCsvR">${BQ.icon('download')} CSV</button></div>
        <div class="ad-rts">${rts.length ? rts.slice(0, 60).map((r) => `<div class="ad-rt"><b class="ad-rs">${'★'.repeat(r.stars || 0)}<i>${'★'.repeat(5 - (r.stars || 0))}</i></b><span class="ad-role">${esc(r.role || '')}</span><p>${esc(r.text || '') || '<em>пікір жазылмаған</em>'}</p><small>${new Date(r.t || 0).toLocaleString('kk-KZ')}</small></div>`).join('') : '<p class="ad-empty">Әзірге баға жоқ. «Бағалау» QR-ын көрсетіңіз.</p>'}</div>
      </section>
      <section class="ad-card ad-set"><h3>${BQ.icon('lock')} PIN-кодты өзгерту</h3><div class="ad-roomrow"><input id="adPin" type="password" maxlength="8" placeholder="жаңа PIN"><button class="btn" id="adPinSave">Сақтау</button></div></section>`;
    BQ.icons($('#adBody'));
    $('#adRoomSave').onclick = () => { const r = BQ.setRoom($('#adRoom').value); BQ.toast('Топ коды: ' + r, 'check'); rewatch(); render(); };
    $('#adPrint').onclick = () => printQR();
    $('#adCsvK').onclick = () => csv('balalar_' + BQ.room() + '.csv', [['Аты', 'Жұлдыз', ...ST.slice(1).map((s, i) => i + 1 + '-аялдама'), 'Әріптер', 'Қалалар', 'Құбылыстар', 'Адал азамат', 'Жүлделер', 'Қайда', 'Соңғы рет']].concat(list.map((k) => [k.name, k.stars || 0, ...ST.slice(1).map((s, j) => ((k.tasks || {})[j + 1] || 0) + '/' + s.tasks.length), k.letters || 0, k.kz ? k.kz.c : 0, k.kz ? k.kz.p : 0, k.kz && k.kz.a ? 'иә' : '', (k.prizes || []).map((z) => (BQ.PRIZES.find((p) => p.k === z) || {}).t || z).join('; '), where(k.at), k.seen ? new Date(k.seen).toLocaleString('kk-KZ') : ''])));
    $('#adCsvR').onclick = () => csv('bagalau.csv', [['Жұлдыз', 'Рөлі', 'Пікір', 'Уақыты', 'Топ']].concat(rts.map((r) => [r.stars, r.role || '', r.text || '', new Date(r.t || 0).toLocaleString('kk-KZ'), r.room || ''])));
    $('#adWipe').onclick = async () => { if (!confirm(`«${BQ.room()}» тобындағы барлық балалардың деректері өшірілсін бе?`)) return; if (BQ.cloud) await BQ.cloud.wipeRoom(); BQ.toast('Топ тазартылды', 'check'); };
    $('#adPinSave').onclick = () => { const v = $('#adPin').value.trim(); if (v.length < 4) { BQ.toast('PIN кемінде 4 таңба', 'lock'); return; } localStorage.setItem(PIN_KEY, v); BQ.toast('PIN сақталды', 'check'); $('#adPin').value = ''; };
    $('#adBody').querySelectorAll('.ad-del').forEach((b) => (b.onclick = () => { if (confirm('Бұл баланың деректерін өшіру керек пе?')) BQ.cloud && BQ.cloud.delKid(b.dataset.id); }));
  }
  function csv(name, rows) {
    const s = '﻿' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function printQR() {
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>QR — Бір ертегі</title><style>body{font-family:Arial,sans-serif;text-align:center;color:#1d2a57}h1{font-size:26px}.row{display:flex;gap:40px;justify-content:center;margin-top:30px}.q{border:3px solid #d6a43a;border-radius:18px;padding:18px}.q svg{width:260px;height:260px}b{display:block;font-size:22px;margin-top:8px}small{font-size:12px;word-break:break-all;display:block;max-width:260px}</style></head><body><h1>«Бір ертегі — бес даму бағыты» · Бауырсақтың 3D әлемі</h1><p>Топ коды: <b style="display:inline">${esc(BQ.room())}</b></p><div class="row"><div class="q">${BQ.qrSVG(BQ.joinURL(), 6)}<b>Балалар кіруі</b><small>${esc(BQ.joinURL())}</small></div><div class="q">${BQ.qrSVG(BQ.rateURL(), 6, '#7a1630')}<b>Бағалау · Оценка</b><small>${esc(BQ.rateURL())}</small></div></div><script>setTimeout(()=>print(),300)<\/script></body></html>`);
    w.document.close();
  }
  function rewatch() {
    unK && unK(); unR && unR(); unK = unR = null;
    if (!BQ.cloud) return;
    unK = BQ.cloud.watchRoom((l) => { kids = l; render(); });
    unR = BQ.cloud.watchRatings((l) => { ratings = l; render(); });
  }
  A.enter = () => gate(() => { open = true; rewatch(); render(); });
  A.leave = () => { open = false; unK && unK(); unR && unR(); unK = unR = null; };
  BQ.on('cloud', () => { if (open) { rewatch(); render(); } });
  setInterval(() => open && render(), 60000);
})();
