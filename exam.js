'use strict';
/* ---------- امتحان مولَّد: 5 معادلات و5 أسماء، من 20 ---------- */
const FULL = 2, esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), half = n => Math.round(n * 2) / 2;
function examSpecs() {
  const eqHal = mix([true, false, true, false, !!rnd(2)]), want = i => S.hal === 'mix' ? i < 5 ? eqHal[i] : !eqHal[i - 5] : S.hal === 'only', order = mix(S.fams), used = new Set(), out = [];
  for (let i = 0; i < 10; i++) { const fam = order[i % order.length]; let q, id;
    // نتجنب تكرار نوع التفاعل، وإن ضاق الاختيار نكتفي بعدم تكرار السؤال نفسه
    for (let k = 0; k < 120; k++) { if (i < 5) { q = eqSpec(fam, want(i)); if (q.form) q.form = 'p'; } else q = i < 7 ? commonSpec(fam, want(i)) : {k: 'name', m: random(fam, want(i), S.level)};
      const same = i < 5 ? qkey({...q, m: q.m && canon(toGraph(q.m))}) : canon(q.k === 'common' ? COMMONS[q.i].g : toGraph(q.m)); id = i < 5 && k < 60 ? q.id || (q.k === 'comb' ? 'comb' : 'fix' + q.i) : same; if (!used.has(id) && !used.has(same)) { used.add(same); break; } }
    used.add(id); out.push(q); }
  return out;
}
const SECS = ['السؤال الأول: أكمل المعادلات الآتية', 'السؤال الثاني: أعطِ أسماء المركبات الآتية'];
const sheet = (qs, body) => [0, 5].map((a, s) => '<h3 class="sec">' + SECS[s] + ' <small>(10 درجات)</small></h3><ol class="qs" style="counter-reset:q ' + a + '">' + qs.slice(a, a + 5).map((q, i) => '<li>' + body(q, make(q), a + i) + '</li>').join('') + '</ol>').join('');
const lead = (q, o) => (q.k === 'comb' ? '<p>' + o.title + '</p>' : '') + '<div class="sheet">' + o.fig + '</div>';

let tick = 0, last = null;
function examHome() { clearInterval(tick); $('exhome').hidden = $('oldexam').hidden = false; $('exrun').hidden = true; $('exrun').innerHTML = ''; $('mins').value = S.mins; $('extrend').innerHTML = trend('e'); $('exh').hidden = !$('extrend').innerHTML; }
function examRun() {
  const E = S.exam; clearInterval(tick); $('exhome').hidden = $('oldexam').hidden = true; $('exrun').hidden = false;
  $('exrun').innerHTML = '<div class="clock"><b id="clock"></b><span id="left"></span></div>' + sheet(E.qs, (q, o, i) => lead(q, o) + '<div class="fl">' + o.fields.map((f, k) => '<label class="' + (f.num ? 'num' : '') + '"><span>' + sub(f.label) + '</span><input data-a="' + i + ':' + k + '" value="' + esc(E.ans[i][k] || '') + '" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"' + (f.num ? ' inputmode="numeric"' : '') + '></label>').join('') + '</div>' + (o.fields[0].keys ? '<div class="keys" role="group" aria-label="رموز جاهزة">' + KEYS.map(k => '<button type="button" data-key="' + k + '"' + (k === '⌫' ? ' aria-label="امسح"' : '') + '>' + sub(k) + '</button>').join('') + '</div>' : '')) +
    '<div class="row"><button type="button" class="main" id="hand">سلّم الورقة</button><button type="button" id="quit" class="quiet">ألغِ الامتحان</button></div>';
  twice($('quit'), 'ستضيع إجاباتك. اضغط مرة أخرى للإلغاء', () => { S.exam = null; save(); examHome(); });
  $('hand').onclick = () => { const n = blanks(); if (n && !$('hand').dataset.sure) { $('hand').dataset.sure = 1; $('hand').textContent = 'بقيت ' + n + ' خانات فارغة. سلّم رغم ذلك'; } else hand(); };
  blanks(); clock(); if (E.end) tick = setInterval(clock, 1000);
}
function blanks() { const n = [...$('exrun').querySelectorAll('[data-a]')].filter(i => !i.value.trim()).length; $('left').textContent = n ? 'خانات فارغة: ' + n : 'أجبت عن كل الخانات'; return n; }
function clock() {
  const E = S.exam; if (!E) return clearInterval(tick); if (!E.end) { $('clock').textContent = 'بلا وقت'; return; }
  const s = Math.max(0, Math.ceil((E.end - Date.now()) / 1000)); $('clock').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('clock').className = s < 300 ? 'soon' : ''; if (!s) hand(true);
}
function mark(q, ans) { const o = make(q), res = o.fields.map((f, k) => { const t = ans[k] || ''; return !t.trim() ? {kind: 'unread', msg: 'لم تُجب.', t: ''} : {...f.grade(t), t}; }), pts = res.reduce((n, r) => n + (r.kind === 'ok' ? 1 : r.kind === 'near' ? .5 : 0), 0) / res.length; return {q, o, res, got: half(pts * FULL), ok: pts === 1}; }
function hand(late) {
  const E = S.exam; clearInterval(tick); S.exam = null; const M = E.qs.map((q, i) => mark(q, E.ans[i])), got = M.reduce((n, x) => n + x.got, 0), bad = M.filter(x => !x.ok); last = E.qs;
  for (const x of M) record(x.q, x.o.tags, x.ok, 0); log('e', got, 20);
  const part = a => M.slice(a, a + 5).reduce((n, x) => n + x.got, 0);
  $('exrun').innerHTML = '<div id="exres"><h2>' + (late === true ? 'انتهى الوقت' : 'نتيجتك') + '</h2><p class="score">' + got + ' من 20</p><p>المعادلات: ' + part(0) + ' من 10. التسمية: ' + part(5) + ' من 10.</p><div class="row"><button type="button" class="main" id="exback">امتحان جديد</button>' + (bad.length ? '<button type="button" id="exredo">تدرّب على أخطائي (' + bad.length + ')</button>' : '') + '<button type="button" id="exagain">اطبع هذه الورقة</button></div></div>' +
    sheet(E.qs, (q, o, i) => { const x = M[i]; return '<p class="pts ' + (x.ok ? 'ok' : x.got ? 'near' : 'wrong') + '">' + x.got + ' من ' + FULL + '</p>' + lead(q, o) + x.res.map((r, k) => '<p class="you"><span>' + (x.res.length > 1 ? sub(o.fields[k].label) + ': ' : 'جوابك: ') + '</span>' + (r.t ? '<b class="' + r.kind + '">' + ltr(esc(r.t)) + '</b> ' : '') + (r.kind === 'ok' ? 'صحيح' : r.msg) + '</p>' + (r.other ? '<div class="sheet">' + draw(toModel(r.other), {scale: .82}) + '</div>' : '')).join('') + '<details' + (x.ok ? '' : ' open') + '><summary>الحل والشرح</summary>' + o.sol() + '</details>'; });
  $('exback').onclick = () => { examHome(); scrollTo(0, 0); }; $('exagain').onclick = () => paper(last);
  if (bad.length) $('exredo').onclick = () => { examHome(); start(bad.map(x => ({...x.q, again: true}))); location.hash = 'train'; };
  scrollTo(0, 0);
}
$('exgo').onclick = () => { S.mins = +$('mins').value; S.exam = {qs: examSpecs(), ans: Array.from({length: 10}, () => []), end: S.mins ? Date.now() + S.mins * 60000 : 0}; save(); examRun(); scrollTo(0, 0); };
$('exrun').addEventListener('input', e => { const [i, k] = (e.target.dataset.a || '').split(':'); if (!k || !S.exam) return; S.exam.ans[i][k] = e.target.value; save(); blanks(); const h = $('hand'); if (h.dataset.sure) { delete h.dataset.sure; h.textContent = 'سلّم الورقة'; } });
$('exrun').addEventListener('focusin', e => { if (e.target.dataset.a) e.target.closest('li').querySelector('.keys')?.classList.add('open'); });
$('exrun').addEventListener('mousedown', e => { if (e.target.closest('[data-key]')) e.preventDefault(); });
$('exrun').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) press(b.closest('li').querySelector('input'), b.dataset.key); });
$('exrun').addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.dataset.a) return; e.preventDefault(); const l = [...$('exrun').querySelectorAll('[data-a]')]; (l[l.indexOf(e.target) + 1] || $('hand')).focus(); });

/* ---------- الطباعة: ورقة أسئلة، ثم ورقة إجابات ---------- */
function paper(qs) {
  const line = '<i class="dots"></i>';
  $('print').innerHTML = '<section><h2>امتحان تدريبي في الكيمياء العضوية</h2><p class="who"><span>الاسم: ' + line + '</span><span>التاريخ: ' + line + '</span><span>الدرجة: ........ من 20</span></p>' + sheet(qs, (q, o) => lead(q, o) + (q.k === 'comb' ? '' : o.fields.map(f => '<p class="w"><span>' + (q.k === 'fix' || q.k === 'eq' ? 'الناتج' : f.label) + ':</span>' + line + '</p>').join(''))) + '</section><section class="key"><h2>الإجابات</h2>' + sheet(qs, (q, o) => { const x = q.k === 'common' ? COMMONS[q.i] : null; return x ? '<p>' + ltr(x.names[0]) + ' / ' + ltr(nameOf(x.g)) + '</p>' : q.k === 'name' ? '<p>' + ltr(nameOf(toGraph(q.m))) + '</p>' : o.sol(); }) + '</section>';
  print();
}
$('exprint').onclick = () => paper(examSpecs());

/* ---------- نقل التقدّم بملف ---------- */
// الملف يأتي من خارج الموقع، فنعيد بناء كل قيمة ولا نقبل إلا الأشكال المعروفة
const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b, own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), list = a => Array.isArray(a) ? a : [];
function cleanModel(m) { if (!m || !int(m.N, 1, 12) || list(m.b).length !== m.N - 1 || !m.b.every(x => int(x, 1, 3)) || list(m.s).length !== m.N || !m.s.every(l => Array.isArray(l) && l.every(t => typeof t === 'string' && /^[A-Za-z0-9()=≡-]{1,30}$/.test(t)))) return null; const c = {N: m.N, b: [...m.b], s: m.s.map(l => [...l])}; try { if (c.s.some((_, i) => free(c, i) < 0)) return null; nameOf(toGraph(c)); return c; } catch (e) { return null; } }
function cleanQ(q) {
  if (!q) return null; let o = null; const m = cleanModel(q.m);
  if (/^(name|step|build)$/.test(q.k) && m) o = {k: q.k, m, ...(q.txt === true ? {txt: true} : {})};
  if (q.k === 'err' && m && own(ERR, q.kind)) o = {k: 'err', m, kind: q.kind};
  if (q.k === 'eq' && m && RX.some(r => r.id === q.id) && (q.X === undefined || own(HALO, q.X)) && /^[prc]$/.test(q.form)) o = {k: 'eq', id: q.id, ...(q.X ? {X: q.X} : {}), m, form: q.form};
  const n = {common: COMMONS, comb: FUEL, fix: FIX}; if (own(n, q.k) && int(q.i, 0, n[q.k].length - 1)) o = {k: q.k, i: q.i};
  try { return o && make(o) && make(o).sol() && o; } catch (e) { return null; }
}
function cleanAll(d) {
  if (!d || d.app !== 'organic-trainer') return null; const pick = (v, l, z) => l.includes(v) ? v : z, fams = Object.keys(FAMS).filter(f => list(d.fams).includes(f)), off = Object.keys(GROUPS).filter(f => list(d.off).includes(f)), stats = {};
  for (const k of [...Object.keys(TYPES), ...Object.keys(FAMS), 'hal', 'nohal']) { const v = d.stats?.[k]; if (Array.isArray(v) && int(v[1], 1, 1e6) && int(v[0], 0, v[1])) stats[k] = [v[0], v[1]]; }
  const n = int(d.n, 0, 1e7) ? d.n : 0;
  return {type: pick(d.type, ['mix', 'mine', ...Object.keys(TYPES)], 'mix'), fams: fams.length ? fams : Object.keys(FAMS), hal: pick(d.hal, ['mix', 'only', 'none'], 'mix'), level: pick(d.level, [0, 1, 2], 1), len: pick(d.len, [0, 5, 10, 20], 10), strict: d.strict === true, mins: pick(d.mins, [0, 30, 60], 30), off: off.length < Object.keys(GROUPS).length ? off : [], stats, n,
    mine: list(d.mine).slice(0, 200).map(cleanModel).filter(Boolean), retry: list(d.retry).slice(-40).map(r => { const q = cleanQ(r?.q); return q && {q, due: int(r.due, 0, n + 20) ? r.due : n, box: int(r.box, 0, 2) ? r.box : 0}; }).filter(Boolean),
    hist: list(d.hist).slice(-100).filter(h => h && /^[se]$/.test(h.t) && int(h.d, 0, 9e12) && h.of > 0 && h.of <= 1000 && h.got >= 0 && h.got <= h.of).map(h => ({d: h.d, t: h.t, got: +h.got, of: +h.of}))};
}
const redraw = () => { save(); settings(); stats(); mine(); start(); if (!S.exam) examHome(); };
$('save').onclick = () => { const {exam, ...d} = S, a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify({app: 'organic-trainer', ...d})], {type: 'application/json'})); a.href = u; a.download = 'organic-progress-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); $('moved').textContent = 'نُزّل الملف. أرسله إلى جهازك الثاني، ثم اضغط هناك «استورد تقدّمي».'; };
$('load').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return; let d = null; try { if (f.size < 5e6) d = cleanAll(JSON.parse(await f.text())); } catch (e) {}
  if (!d) { $('moved').textContent = 'هذا ليس ملف تقدّم من هذا الموقع. لم يتغير شيء.'; return; }
  const old = JSON.stringify(S); Object.assign(S, d); redraw(); $('moved').innerHTML = 'تم الاستيراد، وحلّ محل التقدّم السابق في هذا الجهاز. <button type="button" id="back">تراجع</button>';
  $('back').onclick = () => { const e = S.exam; Object.assign(S, JSON.parse(old), {exam: e}); redraw(); $('moved').textContent = 'رجع تقدّمك السابق.'; };
};
examHome(); if (S.exam) try { examRun(); } catch (e) { S.exam = null; save(); examHome(); }
