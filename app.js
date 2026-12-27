'use strict';
const $ = id => document.getElementById(id), KEY = 'organic-v1', rnd = n => Math.floor(Math.random() * n), any = a => a[rnd(a.length)], mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const TYPES = {name: 'التسمية النظامية', common: 'الاسم الشائع والنظامي', step: 'خطوة بخطوة', err: 'اكتشف الخطأ', build: 'ارسم من الاسم', eq: 'أكمل المعادلة'}, FAMS = {ane: 'ألكانات', ene: 'ألكينات', yne: 'ألكاينات'};
const S = {type: 'mix', fams: ['ane', 'ene', 'yne'], hal: 'mix', level: 1, len: 10, strict: false, stats: {}, mine: [], retry: [], n: 0, off: [], hist: [], exam: null, mins: 30};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
// كيس عشوائي: كل خيار يظهر بالتساوي قبل أن يتكرر
const bags = {}, draws = (k, list) => { const id = k + list.join(); if (!bags[id]?.length) bags[id] = mix(list); return bags[id].pop(); };

/* ---------- توليد المركبات ---------- */
function random(fam, hal, level) {
  for (;;) {
    const N = [3 + rnd(3), 4 + rnd(4), 5 + rnd(4)][level] - (hal && level < 2 ? rnd(2) : 0), m = blank(N);
    if (fam !== 'ane') { const i = rnd(N - 1); m.b[i] = fam === 'ene' ? 2 : 3; if (level === 2 && fam === 'ene' && !rnd(4)) { const k = rnd(N - 1); if (Math.abs(k - i) > 1) m.b[k] = 2; } }
    const pool = [['CH3'], ['CH3', 'CH3', 'C2H5'], ['CH3', 'CH3', 'C2H5', 'CH2CH2CH3', 'CH(CH3)2']][level], put = (t, inner) => { for (let k = 0; k < 30; k++) { const i = inner ? 1 + rnd(N - 2) : rnd(N); if (free(m, i) > 0) { m.s[i].push(t); return true; } } };
    const nx = hal ? [1, 1 + rnd(2), 2 + rnd(2)][level] : 0, nc = hal ? [rnd(2), 1, 1 + rnd(2)][level] : [1, 2, 2 + rnd(2)][level];
    for (let i = 0; i < nx; i++) put(any(['Br', 'Cl', 'I', 'F', 'Br', 'Cl']), false); if (N > 2) for (let i = 0; i < nc; i++) put(any(pool), true);
    const g = toGraph(m), d = analyse(g); if (hal && !halides(g).length || !hal && !d.subs.length || d.N > 10 || nameOf(g).includes('(')) continue;
    return rnd(2) ? m : reverse(m);
  }
}
const small = (un, X, vic) => { for (;;) { const N = 2 + rnd(4), m = blank(N); if (un) m.b[rnd(N - 1)] = un; if (N > 2 && !rnd(3)) { const i = 1 + rnd(N - 2); if (free(m, i) > 0) m.s[i].push('CH3'); } if (X) { const i = rnd(vic ? N - 1 : N); if (free(m, i) < 1 || vic && free(m, i + 1) < 1) continue; m.s[i].push(X); if (vic) m.s[i + 1].push(X); } return m; } };
const RXF = {ane: {h: ['sub', 'wurtz'], n: ['comb', 'fix', 'h2']}, ene: {h: ['x2', 'hx', 'hx', 'anti', 'koh', 'zn'], n: ['h2', 'hyd', 'fix']}, yne: {h: ['1hx', '1hx', '2hx', '1x2', '2x2', 'nh2'], n: ['2h2', 'lind', 'fix']}};
// مجموعات التفاعلات التي يختار منها الطالب ما درسه
const GROUPS = {add: ['h2', '2h2', 'lind', 'x2', '1x2', '2x2'], hx: ['hx', 'anti', '1hx', '2hx'], water: ['hyd'], elim: ['koh', 'zn', 'nh2'], alk: ['sub', 'wurtz'], comb: ['comb'], prep: []};
const groupOf = (id, i) => id === 'fix' ? FIX[i].g || 'prep' : Object.keys(GROUPS).find(k => GROUPS[k].includes(id)), allowed = q => !/^(eq|comb|fix)$/.test(q.k) || !S.off.includes(groupOf(q.k === 'eq' ? q.id : q.k, q.i));
const FIX = [
  {f: 'yne', g: 'water', l: 'CH≡CH + H2O', cat: 'HgSO4 / H2SO4', a: ['CH3CHO', 'acetaldehyde', 'ethanal'], why: 'يُضاف الماء للرابطة الثلاثية فيتكوّن كحول فينيلي غير ثابت، ويتحول إلى أسيتالدهيد.'},
  {f: 'yne', g: 'water', l: 'CH3-C≡CH + H2O', cat: 'HgSO4 / H2SO4', a: ['CH3COCH3', 'acetone', 'propanone', 'propan-2-one', '2-propanone'], why: 'حسب ماركوفنيكوف يذهب OH للكربون الأوسط، ثم يتحول الناتج إلى كيتون.'},
  {f: 'yne', l: 'CaC2 + 2H2O', by: 'Ca(OH)2', a: ['CH≡CH', 'HC≡CH', 'C2H2', 'acetylene', 'ethyne'], why: 'تحضير الأسيتيلين من كربيد الكالسيوم والماء.'},
  {f: 'ane', l: 'CH3COONa + NaOH', cat: 'CaO, heat', by: 'Na2CO3', a: ['CH4', 'methane'], why: 'نزع الكربوكسيل: ينتج ألكان أقل بكربون واحد من ملح الحمض.'},
  {f: 'ane', l: 'CH3MgBr + H2O', by: 'Mg(OH)Br', a: ['CH4', 'methane'], why: 'كاشف جرينيارد يأخذ H من الماء، فينتج الألكان.'},
  {f: 'ane', l: 'C2H5MgBr + H2O', by: 'Mg(OH)Br', a: ['C2H6', 'CH3CH3', 'ethane'], why: 'كاشف جرينيارد يأخذ H من الماء، فينتج الألكان.'},
  {f: 'ene', g: 'elim', l: 'CH3CH2OH', cat: 'H2SO4, 170°C', by: 'H2O', a: ['CH2=CH2', 'C2H4', 'ethylene', 'ethene'], why: 'نزع الماء من الكحول يعطي ألكين.'},
];
const FUEL = [['CH4', 1, 4], ['C2H6', 2, 6], ['C3H8', 3, 8], ['C4H10', 4, 10], ['C5H12', 5, 12], ['C2H4', 2, 4], ['C3H6', 3, 6], ['C2H2', 2, 2]];
function reaction(id) {
  const r = RX.find(x => x.id === id);
  for (let k = 0; k < 400; k++) { const X = any(r.X || ['Br', 'Cl', 'Br', 'I']), m = r.in === 'ene' ? small(2) : r.in === 'yne' ? small(3) : r.in === 'hal' ? small(0, X) : r.in === 'vic' ? small(0, X === 'I' ? 'Br' : X, true) : toModel(parseCond(any(['CH4', 'CH3CH3', 'CH3CH2CH3', 'CH3CH(CH3)CH3', 'CH3CH2CH2CH3', 'CH3C(CH3)2CH3'])));
    const g = toGraph(m), x = r.X ? X : g.el.find(e => HALO[e]), p = r.run(g, x); if (!p || analyse(p).N > 10 || nameOf(p).includes('(') || nameOf(g).includes('(')) continue;
    return {k: 'eq', id, X: x, m: rnd(2) ? m : reverse(m), form: any(['p', 'p', 'p', 'r', 'c'])}; }
}
// يختار تفاعلًا ضمن ما درسه الطالب، ويحافظ على نسبة الهالوجينات قدر الإمكان
function eqSpec(fam, hal) {
  const pool = (f, h) => RXF[f][h ? 'h' : 'n'].filter(id => id === 'fix' ? FIX.some((x, i) => x.f === f && !S.off.includes(groupOf('fix', i))) : !S.off.includes(groupOf(id))).map(id => f + ':' + id), all = (fs, hs) => fs.flatMap(f => hs.flatMap(h => pool(f, h)));
  const [f, id] = draws('rx', [all([fam], [hal]), all(S.fams, [hal]), all([fam], [!hal]), all(Object.keys(FAMS), [hal, !hal])].find(l => l.length)).split(':');
  return id === 'comb' ? {k: 'comb', i: rnd(FUEL.length)} : id === 'fix' ? {k: 'fix', i: any(FIX.flatMap((x, i) => x.f === f && !S.off.includes(groupOf('fix', i)) ? [i] : []))} : reaction(id);
}
const low = keys => keys.filter(k => S.stats[k] && S.stats[k][1] >= 5 && S.stats[k][0] / S.stats[k][1] < .6);
function fresh() {
  if (S.type === 'mine') return S.mine.length ? {k: 'name', m: S.mine[draws('mine', S.mine.map((_, i) => i))], mine: true} : null;
  // المراجعة سؤال من كل ثلاثة على الأكثر
  const i = ses.n % 3 !== 2 ? -1 : S.retry.findIndex(r => r.due <= S.n && allowed(r.q) && (S.type === 'mix' || S.type === r.q.k || S.type === 'eq' && /^(comb|fix)$/.test(r.q.k))); if (i >= 0) return {...S.retry[i].q, again: true};
  const lt = low(Object.keys(TYPES)), lf = low(S.fams), type = S.type === 'mix' ? lt.length && !rnd(3) ? any(lt) : draws('type', ['name', 'name', 'common', 'build', 'eq', 'eq', 'err', 'err', 'step']) : S.type, fam = lf.length && !rnd(3) ? any(lf) : draws('fam' + type, S.fams), hal = S.hal === 'mix' ? draws('hal' + type + fam, [true, false]) : S.hal === 'only';
  if (type === 'eq') return eqSpec(fam, hal);
  if (type === 'common') return commonSpec(fam, hal);
  if (type === 'err') return errSpec(fam, hal);
  return {k: type, m: random(fam, hal, S.level), ...(type === 'name' && draws('txt', [1, 0, 0]) ? {txt: true} : {})};
}
function commonSpec(fam, hal) { const fit = COMMONS.flatMap((c, i) => { const d = analyse(c.g), f = d.un.length ? d.un[0].o === 2 ? 'ene' : 'yne' : 'ane', h = halides(c.g).length > 0; return f === fam && h === hal ? [i] : []; }); return {k: 'common', i: draws('common', fit.length ? fit : COMMONS.flatMap((c, i) => (halides(c.g).length > 0) === hal ? [i] : []))};
}

/* ---------- من المواصفات إلى سؤال ---------- */
const nameLine = g => '<p class="ans">' + ltr(nameOf(g)) + '</p>' + (nameOf(g, true) !== nameOf(g) ? '<p class="mut">بالطريقة القديمة: ' + ltr(nameOf(g, true)) + '</p>' : '') + (byCanon.get(canon(g)) ? '<p class="mut">الاسم الشائع: ' + ltr(byCanon.get(canon(g)).names[0]) + '</p>' : '');
const steps = g => '<ol>' + explain(g).map(t => '<li>' + t + '</li>').join('') + '</ol>', arrow = (r, c) => '<span class="arrow"><i>' + (c ? sub(c) : '&nbsp;') + '</i><svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-label="يعطي"><path d="M0 6h98M91 1l7 5-7 5"/></svg></span>', plus = '<b class="op">+</b>', ask = '<b class="ask">؟</b>', chem = t => '<span class="ct">' + sub(t.replace(/(^|\+ )(\d)(?=[A-Z])/g, '$1$2 ')) + '</span>';
const tagsOf = (type, g) => { const d = analyse(g); return [type, d.un.length ? d.un[0].o === 2 ? 'ene' : 'yne' : 'ane', halides(g).length ? 'hal' : 'nohal']; };
function basic(q) {
  if (q.k === 'name') { const g = toGraph(q.m); return {tags: tagsOf('name', g), title: q.txt ? 'سمِّ المركب من صيغته، وارسمه على ورقة أولًا' : 'ما الاسم النظامي لهذا المركب؟', fig: q.txt ? '<span class="ct">' + sub(linear(g, q.m.b.concat(1).map((_, i) => i)).replace(/-/g, '')) + '</span>' : draw(q.m), fields: [{label: 'الاسم النظامي', grade: t => G(t, g)}], sol: () => nameLine(g) + '<div class="sheet">' + solved(g) + '</div>' + steps(g)}; }
  if (q.k === 'common') { const c = COMMONS[q.i], m = toModel(c.g); return {tags: tagsOf('common', c.g), title: 'أعطِ الاسم الشائع والاسم النظامي', fig: draw(m), fields: [{label: 'الاسم الشائع', grade: t => gradeCommon(t, c)}, {label: 'الاسم النظامي', grade: t => G(t, c.g)}], sol: () => '<p class="ans">' + ltr(c.names[0]) + '</p>' + (c.names[1] ? '<p class="mut">أو ' + ltr(c.names[1]) + '</p>' : '') + '<p class="ans">' + ltr(nameOf(c.g)) + '</p>' + steps(c.g)}; }
  if (q.k === 'build') { const g = toGraph(q.m), n = nameOf(g); return {tags: tagsOf('build', g), title: 'ارسم هذا المركب', fig: '<p class="given">' + ltr(n) + '</p>', board: true, grade: m => { const u = toGraph(m); if (same(u, g)) return {kind: 'ok'}; return {kind: 'wrong', msg: gradeName(nameOf(u), g).msg?.replace(/اسمك/g, 'رسمك') || 'راجع المواضع.', note: 'المركب الذي رسمته اسمه ' + ltr(nameOf(u)) + '.'}; }, sol: () => '<div class="sheet">' + solved(g) + '</div>'}; }
  if (q.k === 'comb') { const [f, C, H] = FUEL[q.i]; let a = 1, o = C + H / 4, c = C, h = H / 2; if (o % 1) { a = 2; o *= 2; c *= 2; h *= 2; } const F = (l, v) => ({label: l, num: true, grade: t => { const n = +tidy(t); return !t.trim() || isNaN(n) ? {kind: 'unread', msg: 'اكتب رقمًا في كل خانة.'} : n === v ? {kind: 'ok'} : {kind: 'wrong', msg: 'عدد ' + ltr(sub(l)) + ' غير صحيح. وازن C أولًا، ثم H، ثم O.'}; }});
    return {tags: ['eq', C > 1 && H === 2 * C ? 'ene' : H < 2 * C ? 'yne' : 'ane', 'nohal'], title: 'وازن معادلة الاحتراق الكامل', fig: '<div class="eq">' + chem((a > 1 ? a : '') + f) + plus + ask + chem('O2') + arrow('', 'heat') + ask + chem('CO2') + plus + ask + chem('H2O') + '</div>', fields: [F('O2', o), F('CO2', c), F('H2O', h)], sol: () => '<div class="eq">' + chem((a > 1 ? a : '') + f) + plus + chem(o + 'O2') + arrow('', 'heat') + chem(c + 'CO2') + plus + chem(h + 'H2O') + '</div><p>كل هيدروكربون يحترق احتراقًا كاملًا يعطي CO<sub>2</sub> وماء. وازن C أولًا، ثم H، ثم O.</p>'}; }
  if (q.k === 'fix') { const x = FIX[q.i], nrm = t => tidy(t).toLowerCase().replace(/[\s\-#=]/g, ''); return {tags: ['eq', x.f, 'nohal'], title: 'أكمل المعادلة: ما الناتج العضوي؟', fig: '<div class="eq">' + chem(x.l) + arrow('', x.cat) + ask + (x.by ? plus + chem(x.by) : '') + '</div>', fields: [{label: 'الناتج: صيغته أو اسمه', keys: true, grade: t => !t.trim() ? {kind: 'unread', msg: 'اكتب الناتج أولًا.'} : x.a.some(a => nrm(a) === nrm(t)) ? {kind: 'ok'} : {kind: 'wrong', msg: 'ليس هذا الناتج. انظر إلى العامل المساعد فوق السهم.'}}], sol: () => '<div class="eq">' + chem(x.l) + arrow('', x.cat) + chem(x.a[0]) + (x.by ? plus + chem(x.by) : '') + '</div><p>' + x.why + '</p>'}; }
  const r = RX.find(x => x.id === q.id), g = toGraph(q.m), p = r.run(g, q.X), by = r.by ? plus + chem(r.by(q.X)) : '', L = (r.two ? '<b class="op">2</b>' : '') + draw(q.m, {scale: .82}), P = draw(toModel(p), {scale: .82}), RE = chem(r.r(q.X)), cat = r.cat?.() || '', full = '<div class="eq">' + L + plus + RE + arrow('', cat) + P + by + '</div>';
  const base = {tags: ['eq', Object.keys(RXF).find(f => [...RXF[f].h, ...RXF[f].n].includes(q.id)), halides(p).length || halides(g).length ? 'hal' : 'nohal'], sol: () => full + '<p>الناتج: ' + ltr(nameOf(p)) + '</p><p>' + r.why + '</p>'};
  const wrap = f => t => { let u; try { if (!t.trim()) fail('اكتب الجواب أولًا.'); u = readAny(t); } catch (e) { if (e instanceof ChemError) return {kind: 'unread', msg: e.message}; throw e; } return f(u); };
  if (q.form === 'c') { const lab = x => x.r(q.X || 'Br') + (x.cat ? ' / ' + x.cat() : ''), ok = lab(r), others = mix(RX.filter(x => x.id !== q.id && !same(x.run(g, q.X && x.X?.includes(q.X) ? q.X : 'Br'), p)).map(lab).filter((v, i, a) => v !== ok && a.indexOf(v) === i)).slice(0, 3);
    return {...base, title: 'ما المادة والظروف التي تعطي هذا الناتج؟', fig: '<div class="eq">' + L + plus + ask + arrow('', '') + P + '</div>', choices: mix([ok, ...others]), grade: t => t === ok ? {kind: 'ok'} : {kind: 'wrong', msg: 'هذه المادة لا تعطي هذا الناتج. قارن المتفاعل بالناتج: ماذا زاد وماذا نقص؟'}}; }
  if (q.form === 'r') return {...base, title: 'أكمل المعادلة: ما المتفاعل العضوي؟', fig: '<div class="eq">' + (r.two ? '<b class="op">2</b>' : '') + ask + plus + RE + arrow('', cat) + P + by + '</div>', fields: [{label: 'المتفاعل: صيغته أو اسمه', keys: true, grade: wrap(u => { const y = r.run(u, q.X); if (y && same(y, p) && (!r.by || r.in === 'alk' || u.el.includes(q.X))) return {kind: 'ok'}; return y ? {kind: 'wrong', msg: 'هذا المتفاعل يعطي ناتجًا آخر، وهو:', other: y} : {kind: 'wrong', msg: 'هذا المركب لا يتفاعل بهذه الطريقة. ما نوع المركب الذي يتفاعل مع ' + ltr(sub(r.r(q.X))) + '؟'}; })}]};
  return {...base, title: 'أكمل المعادلة: ما الناتج العضوي' + (/^(hx|hyd|1hx|2hx|koh|sub)$/.test(q.id) ? ' الرئيسي' : '') + '؟', fig: '<div class="eq">' + L + plus + RE + arrow('', cat) + ask + by + '</div>', fields: [{label: 'الناتج: صيغته أو اسمه', keys: true, grade: wrap(u => { if (same(u, p)) return {kind: 'ok'}; if (same(u, g)) return {kind: 'wrong', msg: 'هذا هو المتفاعل نفسه، ولم يتغير شيء.'};
    const twin = {'1hx': '2hx', '2hx': '1hx', '1x2': '2x2', '2x2': '1x2', '2h2': 'lind', lind: '2h2'}[q.id]; if (twin && same(RX.find(x => x.id === twin).run(g, q.X), u)) return {kind: 'wrong', msg: q.id === 'lind' ? 'هذا ناتج الهدرجة الكاملة. عامل ليندلار يتوقف قبلها.' : q.id[0] === '2' ? 'هذا ناتج جزيء واحد فقط، والمعادلة فيها جزيئان.' : 'هذا ناتج جزيئين، والمعادلة فيها جزيء واحد فقط.'};
    if (/^(hx|hyd|anti)$/.test(q.id)) { const X = q.id === 'hyd' ? 'OH' : q.X, i = multi(g, 2), alt = [0, 1].map(k => { const n = withBond(g, i, 1); add(n, X, g.b[i][k]); return n; }); if (alt.some(a => same(a, u))) return {kind: 'wrong', msg: 'الإضافة صحيحة، لكن ' + X + ' على الكربون الخطأ. ' + (q.id === 'anti' ? 'انتبه: يوجد بيروكسيد فوق السهم.' : 'طبّق قاعدة ماركوفنيكوف.')}; }
    if (q.id === 'koh') { const e = multi(u, 2); if (e >= 0 && canon(withBond(u, e, 1)) === canon(withBond(p, multi(p, 2), 1))) return {kind: 'wrong', msg: 'نوع الناتج صحيح، لكن الرابطة المزدوجة في مكان آخر حسب قاعدة زايتسف.'}; }
    return {kind: 'wrong', msg: 'ليس هذا الناتج. انظر أولًا: هل الرابطة تنكسر ويُضاف إليها، أم يُنزع شيء؟ وهذا ما كتبته:', other: u}; })}]};
}

/* ---------- أنواع إضافية: خطوة بخطوة، واكتشف الخطأ ---------- */
const ERR = {num: 'اتجاه الترقيم', chain: 'ليست أطول سلسلة', abc: 'الترتيب الأبجدي', di: 'نقص di أو tri', none: 'لا يوجد خطأ، الاسم صحيح'};
function wrongName(g, kind) {
  const d = analyse(g), good = nameOf(g); let n = null;
  if (kind === 'none') return good;
  if (kind === 'num') { const r = describe(g, [...d.chain].reverse()); if (ast(r) !== ast(d)) n = nameOf(g, false, r); }
  if (kind === 'abc' && d.order.length > 1) n = nameOf(g, false, {...d, order: [...d.order].reverse()});
  if (kind === 'di' && d.order.some(x => x.l.length > 1)) n = nameOf(g, false, {...d, order: d.order.map(x => ({...x, t: ''}))});
  if (kind === 'chain') { const alt = g.el.flatMap((e, i) => e === 'C' && cdeg(g, i) < 2 ? paths(g, i) : []).map(c => describe(g, c)).filter(x => x.N < d.N && x.un.length === d.un.length).sort((x, y) => less(x.key, y.key))[0]; if (alt) n = nameOf(g, false, alt); }
  return n && n !== good && !n.includes('(') ? n : null;
}
function errSpec(fam, hal) { for (;;) { const kind = draws('err', ['num', 'num', 'abc', 'chain', 'di', 'none']); for (let i = 0; i < 80; i++) { const m = random(fam, hal, S.level); if (wrongName(toGraph(m), kind)) return {k: 'err', m, kind}; } } }
// الوضع الصارم يفحص الشرطات والفواصل والمسافات أيضًا
const neat = t => { const s = tidy(t).trim().toLowerCase().replace(/(sec|tert)-(?=butyl)/g, '$1'); return !/\s|\.|--|\d[a-z(]|[a-z)]\d|\d-\d|[a-z]-[a-z]|,(?!\d)/.test(s); };
const G = (t, g) => { const r = gradeName(t, g); return r.kind === 'ok' && S.strict && !neat(t) ? {kind: 'near', msg: 'الاسم صحيح، لكن راجع الكتابة: فاصلة بين رقمين، وشرطة بين رقم وحرف، وبلا مسافات.'} : r; };
const numField = (label, want, low, high) => ({label, num: true, grade: t => { const n = parseInt(tidy(t), 10); return isNaN(n) ? {kind: 'unread', msg: 'اكتب رقمًا.'} : n === want ? {kind: 'ok'} : {kind: 'wrong', msg: n < want ? low : high}; }});
function extra(q) {
  const g = toGraph(q.m), d = analyse(g);
  if (q.k === 'err') { const bad = wrongName(g, q.kind), ok = ERR[q.kind]; return {tags: tagsOf('err', g), title: 'هل هذا الاسم صحيح؟ إن كان فيه خطأ فصححه', fig: '<p class="given">' + ltr(bad) + '</p>', choices: Object.values(ERR), ctitle: 'ما الخطأ؟', grade: c => c === ok ? {kind: 'ok'} : {kind: 'wrong', msg: c === ERR.none ? 'في الاسم خطأ. ارسم المركب ثم سمّه بنفسك وقارن.' : 'ليس هذا نوع الخطأ. ارسم المركب ثم سمّه بنفسك وقارن.'}, skip: c => c === ERR.none, fields: [{label: 'الاسم الصحيح', grade: t => G(t, g)}],
    sol: () => '<p>' + (q.kind === 'none' ? 'الاسم المعطى صحيح.' : 'الخطأ: ' + ok + '.') + '</p>' + nameLine(g) + '<div class="sheet">' + solved(g) + '</div>' + steps(g)}; }
  const un = d.un.map(u => u.loc).join(), subs = d.subs.map(s => s.loc).sort((a, b) => a - b).join(), nums = t => (tidy(t).match(/\d+/g) || []).map(Number).sort((a, b) => a - b).join(), kind = d.un.length ? d.un[0].o === 2 ? 'المزدوجة' : 'الثلاثية' : '', F = [];
  F.push(numField('1. كم كربونًا في السلسلة الرئيسية؟', d.N, 'عدّ مرة أخرى: توجد سلسلة أطول، وقد تمر داخل التفرع.', kind ? 'السلسلة يجب أن تحتوي الرابطة ' + kind + '. عدّ مرة أخرى.' : 'عددت أكثر من اللازم. لا تعد التفرعات خارج السلسلة.'));
  const ask2 = (label, want, msg) => F.push({label: F.length + 1 + '. ' + label, grade: t => !nums(t) ? {kind: 'unread', msg: 'اكتب رقمًا، أو أرقامًا بينها فاصلة مثل ' + ltr('2,3') + '.'} : nums(t) === want ? {kind: 'ok'} : {kind: 'wrong', msg}});
  if (un) ask2('ما رقم الرابطة ' + kind + (d.un.length > 1 ? ' (أكثر من رقم)' : '') + '؟', un, 'ابدأ العد من الطرف الأقرب للرابطة، واكتب رقم أول كربون فيها.');
  if (subs) ask2('ما أرقام مواضع كل التفرعات؟', subs, un ? 'التزم بالاتجاه الذي حددته الرابطة، واكتب رقمًا لكل تفرع حتى لو تكرر.' : 'جرّب العد من الطرفين وخذ الأرقام الأصغر، واكتب رقمًا لكل تفرع حتى لو تكرر.');
  if (d.order.length > 1) F.push({label: F.length + 1 + '. أي تفرع يُكتب أولًا في الاسم؟', grade: t => { const a = tidy(t).toLowerCase().replace(/[^a-z]/g, '').replace(/^(di|tri|tetra)/, ''), w = d.order[0].n.replace(/[^a-z]/g, ''); return !a ? {kind: 'unread', msg: 'اكتب اسم التفرع، مثل ' + ltr('ethyl') + '.'} : a === w ? {kind: 'ok'} : {kind: 'wrong', msg: d.order.some(x => x.n.replace(/[^a-z]/g, '') === a) ? 'قارن الحرف الأول أبجديًا، ولا تحسب di وtri.' : 'هذا التفرع ليس في المركب، أو تهجئته غير صحيحة.'}; }});
  F.push({label: F.length + 1 + '. اكتب الاسم كاملًا', grade: t => G(t, g)});
  return {tags: tagsOf('step', g), title: 'سمِّ المركب خطوة بخطوة', fig: draw(q.m), seq: true, fields: F, sol: () => nameLine(g) + '<div class="sheet">' + solved(g) + '</div>' + steps(g)};
}
const KIND = {h2: 'إضافة هيدروجين', '2h2': 'إضافة هيدروجين كاملة', lind: 'إضافة هيدروجين جزئية', x2: 'إضافة هالوجين', hx: 'إضافة HX', anti: 'إضافة HBr بوجود بيروكسيد', hyd: 'إضافة ماء', '1hx': 'إضافة جزيء HX واحد', '2hx': 'إضافة جزيئين من HX', '1x2': 'إضافة جزيء هالوجين واحد', '2x2': 'إضافة جزيئين من الهالوجين', koh: 'حذف HX', zn: 'حذف ذرتي هالوجين', nh2: 'حذف جزيئين من HX', wurtz: 'ربط مجموعتي ألكيل', sub: 'استبدال'};
function hintsFor(q) {
  if (q.k === 'comb') { const [, C, H] = FUEL[q.i]; return ['كل ذرة كربون في الوقود تعطي جزيء CO<sub>2</sub>، وكل ذرتي هيدروجين تعطيان جزيء ماء.', 'في جزيء الوقود الواحد ' + C + ' كربون و' + H + ' هيدروجين. اضربهما في العدد الذي أمام الوقود.', 'عدد O<sub>2</sub> = نصف مجموع ذرات الأكسجين في النواتج.']; }
  if (q.k === 'fix') return [FIX[q.i].cat ? 'انظر إلى ما فوق السهم: ' + ltr(sub(FIX[q.i].cat)) + '. هل يضيف ماء أم ينزع شيئًا؟' : 'أي ذرة هيدروجين ستنتقل؟ وأين الناتج الثانوي في المعادلة؟', FIX[q.i].why];
  if (q.k === 'eq') { const r = RX.find(x => x.id === q.id), g = toGraph(q.m), p = r.run(g, q.X); return [q.form === 'p' ? 'نوع التفاعل: ' + KIND[q.id] + '.' : 'المتفاعل صيغته الجزيئية ' + ltr(sub(molecular(g))) + '، والناتج ' + ltr(sub(molecular(p))) + '. ماذا تغيّر؟', r.why]; }
  const g = q.k === 'common' ? COMMONS[q.i].g : toGraph(q.m), ex = explain(g);
  if (q.k === 'err') return ['هذا هو المركب الذي يقصده الاسم:<div class="sheet">' + draw(q.m) + '</div>', ...ex];
  if (q.k === 'build') { const d = analyse(g); return ['السلسلة الرئيسية ' + ltr(STEM[d.N]) + ' تعني ' + d.N + ' كربونات. ابدأ بضبط العدد.', ...(d.un.length ? ['النهاية ' + ltr(d.un[0].o === 2 ? '-ene' : '-yne') + ' تعني رابطة ' + (d.un[0].o === 2 ? 'مزدوجة' : 'ثلاثية') + ' تبدأ من الكربون ' + d.un.map(u => u.loc).join(' و') + '.'] : []), ex[ex.length - 1]]; }
  if (q.k === 'common') { const n = COMMONS[q.i].names[0]; return [/ide$/.test(n) ? 'الاسم الشائع هنا: اسم المجموعة، ثم مسافة، ثم اسم الهالوجين منتهيًا بـ ' + ltr('-ide') + '.' : 'هذا اسم قديم يُحفظ، وعدد حروفه ' + n.replace(/[^a-z]/g, '').length + '.', 'الاسم الشائع يبدأ بـ ' + ltr(n.slice(0, 3)) + '…', ...ex]; }
  return ex;
}
const make = q => { const o = /^(err|step)$/.test(q.k) ? extra(q) : basic(q); o.hints = hintsFor(q); return o; };

/* ---------- جلسة التدريب ---------- */
let spec = null, Q = null, done = false, missed = false, board = null, choice = null, hinted = 0, at = 0, ses = null;
const KEYS = ['CH3', 'CH2', 'CH', 'C', '-', '=', '≡', '(', ')', 'Br', 'Cl', 'I', 'F', 'OH', '⌫'];
function start(queue) { ses = {n: 0, log: [], queue: queue || null, len: queue ? queue.length : S.len}; $('sum').hidden = true; $('qwrap').hidden = false; next(); }
function next() {
  if (ses.len && ses.n >= ses.len) return summary();
  spec = ses.queue ? ses.queue[ses.n] : fresh(); done = missed = false; board = choice = null; hinted = at = 0; $('fb').innerHTML = $('hints').innerHTML = ''; $('fb').className = '';
  $('prog').textContent = ses.len ? 'السؤال ' + (ses.n + 1) + ' من ' + ses.len : 'السؤال ' + (ses.n + 1); $('pbar').style.width = ses.len ? ses.n / ses.len * 100 + '%' : '0';
  if (!spec) { Q = null; $('title').textContent = 'لا توجد أسئلة من صنعك بعد'; $('fig').innerHTML = '<p>افتح «اصنع مركبًا»، وابنِ مركبًا، ثم اضغط «احفظه كسؤال».</p>'; $('fields').innerHTML = ''; $('acts').hidden = true; return; }
  Q = make(spec); $('acts').hidden = false; $('again').hidden = !spec.again; $('title').textContent = Q.title; $('fig').innerHTML = Q.fig;
  const ch = Q.choices ? (Q.ctitle ? '<p class="ctitle">' + Q.ctitle + '</p>' : '') + '<div class="choices' + (Q.ctitle ? ' ar' : '') + '" role="radiogroup">' + Q.choices.map((c, i) => '<button type="button" role="radio" aria-checked="false" data-ch="' + i + '">' + (Q.ctitle ? c : '<bdi dir="ltr">' + sub(c) + '</bdi>') + '</button>').join('') + '</div>' : '';
  $('fields').innerHTML = Q.board ? '<div id="qb" class="board"></div>' : ch + (Q.fields || []).map((f, i) => '<label class="' + (f.num && !Q.seq ? 'num' : Q.seq ? 'full' : '') + '"' + (Q.seq && i ? ' hidden' : '') + '><span>' + sub(f.label) + '</span><input id="a' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr"' + (f.num ? ' inputmode="numeric"' : '') + '></label>' + (f.keys ? '<div class="keys" role="group" aria-label="رموز جاهزة">' + KEYS.map(k => '<button type="button" data-key="' + k + '"' + (k === '⌫' ? ' aria-label="امسح"' : '') + '>' + sub(k) + '</button>').join('') + '</div><div class="live" id="live"></div>' : '')).join('');
  if (Q.board) board = Board($('qb'), blank(4), () => {});
  $('check').hidden = $('reveal').hidden = $('hint').hidden = false; $('hint').textContent = 'تلميح'; $('next').textContent = 'تخطَّ'; $('next').className = ''; if (matchMedia('(pointer:fine)').matches) $('a0')?.focus({preventScroll: true});
}
// السؤال الخاطئ يعود بعد 3 أسئلة، ثم 8، ثم 20، ولا يخرج من القائمة إلا بعد 3 إجابات صحيحة بلا تلميح
const bare = q => { const {again, ...r} = q; return r; }, qkey = q => JSON.stringify(bare(q)), GAP = [3, 8, 20];
function record(q, tags, ok, helped) {
  S.n++; if (!ok || !helped) for (const t of tags) { const s = S.stats[t] ||= [0, 0]; s[1]++; if (ok) s[0]++; }
  const i = S.retry.findIndex(r => qkey(r.q) === qkey(q)), old = i >= 0 ? S.retry.splice(i, 1)[0] : null, box = ok ? (old?.box || 0) + (helped ? 0 : 1) : 0;
  if (!q.mine && (!ok || old && box < 3)) S.retry.push({q: bare(q), due: S.n + GAP[box], box}); S.retry = S.retry.slice(-40); save(); stats();
}
function count(ok) { if (missed) return; if (!ok) missed = true; record(spec, Q.tags, ok, hinted); }
function finish() {
  done = true; ses.n++; ses.log.push({q: spec, res: missed ? 'no' : hinted ? 'hint' : 'yes', tags: Q.tags}); if (ses.len) $('pbar').style.width = ses.n / ses.len * 100 + '%';
  $('check').hidden = $('reveal').hidden = $('hint').hidden = true; $('next').textContent = ses.len && ses.n >= ses.len ? 'شاهد نتيجتك' : 'السؤال التالي'; $('next').className = 'main'; $('fb').insertAdjacentHTML('beforeend', '<div class="sol"><h3>الحل</h3>' + Q.sol() + '</div>');
  for (const i of $('fields').querySelectorAll('input,.choices button,.keys button')) i.disabled = true; for (const l of $('fields').querySelectorAll('label[hidden]')) l.remove(); $('next').focus({preventScroll: true});
}
function verify() {
  if (!Q || done) return; const res = [];
  if (Q.board) res.push(Q.grade(board.get()));
  if (Q.choices) res.push({...(choice === null ? {kind: 'unread', msg: 'اختر جوابًا أولًا.'} : Q.grade(Q.choices[choice])), f: {label: 'نوع الخطأ'}});
  if (Q.fields && !(Q.skip && choice !== null && Q.skip(Q.choices[choice]))) Q.fields.forEach((f, i) => { if (Q.seq && i !== at) return; const r = f.grade($('a' + i).value); $('a' + i).className = r.kind; res.push({...r, f}); });
  const bad = res.filter(r => r.kind !== 'ok');
  if (!bad.length && Q.seq && at < Q.fields.length - 1) { $('a' + at).disabled = true; at++; const n = $('a' + at); n.closest('label').hidden = false; n.focus({preventScroll: true}); $('fb').className = 'ok'; $('fb').innerHTML = '<p class="big">صحيح. أكمل الخطوة التالية.</p>'; return; }
  if (!bad.length) { count(true); $('fb').className = 'ok'; $('fb').innerHTML = '<p class="big">' + (missed ? 'صحيح الآن.' : hinted ? 'صحيح، بمساعدة التلميح.' : 'صحيح.') + '</p>'; finish(); return; }
  const wrong = bad.some(r => r.kind === 'wrong'); if (wrong) count(false); $('fb').className = wrong ? 'wrong' : 'near';
  $('fb').innerHTML = '<p class="big">' + (wrong ? 'غير صحيح. حاول مرة أخرى.' : bad.every(r => r.kind === 'near') ? 'قريب جدًا، ولم تُحسب خطأ.' : 'أكمل الجواب، ولم تُحسب خطأ.') + '</p>' + bad.map(r => '<p>' + (res.length > 1 && !r.f?.num ? r.f.label + ': ' : '') + r.msg + '</p>' + (r.note ? '<p>' + r.note + '</p>' : '') + (r.other ? '<p class="mut">' + (/كتبته|آخر، وهو/.test(r.msg) ? '' : 'اسمك يصف هذا المركب:') + '</p><div class="sheet">' + draw(toModel(r.other)) + '</div>' : '')).join('');
}
function summary() {
  const L = ses.log, c = r => L.filter(x => x.res === r), yes = c('yes').length, hint = c('hint').length, no = c('no'), names = {...TYPES, ...FAMS, hal: 'المركبات مع هالوجينات', nohal: 'المركبات بدون هالوجينات'}, w = {};
  for (const x of L) for (const t of x.tags) { const s = w[t] ||= [0, 0]; s[1]++; if (x.res === 'no') s[0]++; } const weak = Object.entries(w).filter(([, v]) => v[1] > 1 && v[0] / v[1] >= .5).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).slice(0, 2).map(([k]) => names[k]);
  if (!ses.queue) { log('s', yes, L.length); stats(); }
  $('qwrap').hidden = true; $('sum').hidden = false;
  $('sum').innerHTML = '<h2>انتهت الجلسة</h2><p class="score">' + yes + ' من ' + L.length + '</p><p>' + (hint ? 'ومعها ' + hint + ' بمساعدة التلميح. ' : '') + (no.length ? 'أخطأت في ' + no.length + '.' : 'لم تخطئ في أي سؤال.') + (weak.length ? ' ركّز على: ' + weak.join('، ') + '.' : '') + '</p><div class="row"><button type="button" class="main" id="more">جلسة جديدة</button>' + (no.length ? '<button type="button" id="redo">أعد أخطائي (' + no.length + ')</button>' : '') + '</div>' + (no.length ? '<h3>راجع أخطاءك</h3>' + no.map(x => { const o = make(x.q); return '<details><summary>' + o.title + '</summary><div class="sheet">' + o.fig + '</div>' + o.sol() + '</details>'; }).join('') : '');
  $('more').onclick = () => start(); if (no.length) $('redo').onclick = () => start(no.map(x => x.q)); $('sum').scrollIntoView({block: 'nearest'});
}
const log = (t, got, of) => { S.hist.push({d: Date.now(), t, got, of}); S.hist = S.hist.slice(-100); save(); };
function trend(t) {
  const L = S.hist.filter(h => h.t === t).map(h => ({...h, p: Math.round(h.got / h.of * 100)})), avg = l => Math.round(l.reduce((a, h) => a + h.p, 0) / l.length), A = L.length > 3 ? [avg(L.slice(0, L.length >> 1)), avg(L.slice(L.length >> 1))] : null; if (!L.length) return '';
  return '<ol class="trend">' + L.slice(-10).map(h => { const d = new Date(h.d); return '<li><em>' + h.p + '%</em><i style="height:' + Math.max(3, h.p * .7) + 'px" class="' + (h.p < 60 ? 'low' : '') + '"></i><small>' + d.getDate() + '/' + (d.getMonth() + 1) + '</small></li>'; }).join('') + '</ol>' + (A ? '<p>' + (A[1] > A[0] + 2 ? 'تتحسّن: متوسطك ارتفع من ' + A[0] + '% إلى ' + A[1] + '%.' : A[1] < A[0] - 2 ? 'متوسطك نزل من ' + A[0] + '% إلى ' + A[1] + '%. راجع أخطاءك قبل المحاولة التالية.' : 'متوسطك ثابت تقريبًا عند ' + A[1] + '%.') + '</p>' : '');
}
function stats() {
  const L = {...TYPES, ...FAMS, hal: 'مع هالوجينات', nohal: 'بدون هالوجينات'}, all = Object.keys(TYPES).reduce((a, k) => { const s = S.stats[k] || [0, 0]; return [a[0] + s[0], a[1] + s[1]]; }, [0, 0]);
  $('score').textContent = all[1] ? all[0] + ' صحيحة من ' + all[1] : 'لم تُجب بعد'; $('bars').innerHTML = Object.keys(L).filter(k => S.stats[k]).map(k => { const [a, b] = S.stats[k], p = Math.round(a / b * 100); return '<li><span>' + L[k] + '</span><i><b style="width:' + p + '%" class="' + (p < 60 ? 'low' : '') + '"></b></i><em>' + a + '/' + b + '</em></li>'; }).join('') || '<li class="mut">تظهر هنا نقاط قوتك وضعفك بعد أول سؤال.</li>'; $('clear').hidden = !all[1];
  const R = S.retry.filter(r => allowed(r.q)).length, W = low([...Object.keys(TYPES), ...S.fams]).map(k => L[k]); $('review').hidden = !R; $('review').textContent = 'راجع أخطائي الآن (' + R + ')';
  $('due').textContent = W.length ? 'نقاط ضعفك التي ستتكرر أكثر: ' + W.join('، ') + '.' : ''; $('trend').innerHTML = trend('s'); $('trendh').hidden = !$('trend').innerHTML; $('clear').hidden = !all[1] && !S.hist.length;
}
$('qf').onsubmit = e => { e.preventDefault(); if (done) next(); else verify(); };
$('reveal').onclick = () => { count(false); $('fb').className = 'near'; $('fb').innerHTML = ''; finish(); };
$('next').onclick = () => { if (!done) { if (ses.queue) ses.n++; const r = spec && S.retry.find(r => qkey(r.q) === qkey(spec)); if (r) { r.due = S.n + 3; save(); } } next(); };
$('review').onclick = () => { start(S.retry.filter(r => allowed(r.q)).slice(0, 20).map(r => ({...r.q, again: true}))); $('train').scrollIntoView(); };
// زر لا ينفّذ إلا بضغطة ثانية
const twice = (b, sure, fn) => { const t = b.textContent; let on = 0; b.onclick = () => { if (on) { clearTimeout(on); on = 0; b.textContent = t; return fn(); } b.textContent = sure; on = setTimeout(() => { on = 0; b.textContent = t; }, 5000); }; };
const press = (i, k) => { const a = i.selectionStart ?? i.value.length, z = i.selectionEnd ?? a; if (k === '⌫') i.setRangeText('', a === z ? a - (i.value.slice(0, a).match(/(CH\d?|Br|Cl|OH|.)$/i)?.[0].length || 0) : a, z, 'end'); else i.setRangeText(k, a, z, 'end'); i.dispatchEvent(new Event('input', {bubbles: true})); };
$('hint').onclick = () => { if (!Q || done || hinted >= Q.hints.length) return; $('hints').insertAdjacentHTML('beforeend', '<li>' + Q.hints[hinted++] + '</li>'); $('hint').textContent = 'تلميح آخر'; if (hinted >= Q.hints.length) $('hint').hidden = true; };
$('fields').addEventListener('mousedown', e => { if (e.target.closest('[data-key]')) e.preventDefault(); });
$('fields').addEventListener('click', e => { const b = e.target.closest('[data-ch],[data-key]'); if (!b || done) return;
  if (b.dataset.key) return press($('a0'), b.dataset.key);
  choice = +b.dataset.ch; for (const x of $('fields').querySelectorAll('[data-ch]')) x.setAttribute('aria-checked', x === b); if (Q.skip) $('a0').closest('label').hidden = Q.skip(Q.choices[choice]); });
$('fields').addEventListener('input', e => { const l = $('live'); if (!l) return; const t = e.target.value; if (!t.trim() || !isFormula(t)) { l.innerHTML = ''; return; } try { l.innerHTML = draw(toModel(parseCond(t)), {scale: .7}); } catch (x) { l.innerHTML = ''; } });
addEventListener('keydown', e => { if (e.code !== 'KeyZ' || !(e.ctrlKey || e.metaKey || e.altKey) || e.target.matches('input')) return; const b = !$('make').hidden ? mk : !$('train').hidden && !done ? board : null; if (b) { e.preventDefault(); b.undo(); } });

/* ---------- الإعدادات ---------- */
function settings() {
  for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', k === 'fams' ? S.fams.includes(v) : k === 'off' ? !S.off.includes(v) : k === 'strict' ? S.strict : String(S[k]) === v); }
  $('typesel').replaceChildren(...Object.entries({mix: 'خليط من كل الأنواع', ...TYPES, mine: 'أسئلتي' + (S.mine.length ? ' (' + S.mine.length + ')' : '')}).map(([k, v]) => new Option(v, k, false, S.type === k)));
}
$('typesel').onchange = () => { S.type = $('typesel').value; save(); start(); };
$('cfg').onclick = () => { const h = $('opts').hidden = !$('opts').hidden; $('cfg').setAttribute('aria-expanded', !h); $('cfg').textContent = h ? 'الإعدادات' : 'إغلاق الإعدادات'; };
$('opts').onclick = e => { const b = e.target.closest('[data-set]'); if (!b) return; const [k, v] = b.dataset.set.split(':'); if (k === 'fams') { const s = S.fams.includes(v) ? S.fams.filter(x => x !== v) : [...S.fams, v]; if (!s.length) return; S.fams = s; } else if (k === 'off') { const s = S.off.includes(v) ? S.off.filter(x => x !== v) : [...S.off, v]; if (s.length === Object.keys(GROUPS).length) return; S.off = s; stats(); } else if (k === 'strict') { S.strict = !S.strict; save(); settings(); return; } else S[k] = /^(level|len)$/.test(k) ? +v : v; save(); settings(); start(); };
twice($('clear'), 'سيُمسح كل تقدّمك. اضغط مرة أخرى للتأكيد', () => { S.stats = {}; S.retry = []; S.hist = []; S.n = 0; save(); stats(); examHome(); });

/* ---------- اصنع مركبًا ---------- */
let mk = null;
function made(m) { const g = toGraph(m), d = analyse(g), n = nameOf(g), c = byCanon.get(canon(g)), inRow = d.chain.every(i => i < m.N) && d.N === m.N;
  $('mname').innerHTML = ltr(n); $('out').innerHTML = '<dl>' + (nameOf(g, true) !== n ? '<div><dt>بالطريقة القديمة</dt><dd>' + ltr(nameOf(g, true)) + '</dd></div>' : '') + (c ? '<div><dt>الاسم الشائع</dt><dd>' + ltr(c.names[0]) + '</dd></div>' : '') + '<div><dt>الصيغة الجزيئية</dt><dd>' + ltr(sub(molecular(g))) + '</dd></div><div><dt>الصيغة المكثفة</dt><dd>' + ltr(sub(linear(g))) + '</dd></div></dl><h3>لماذا هذا الاسم؟</h3>' + steps(g) + (m.N > 1 ? '<p class="mut">' + (inRow ? 'الترقيم الصحيح:' : 'أطول سلسلة تمر داخل التفرع. هذا نفس المركب مرسومًا عليها:') + '</p><div class="sheet">' + solved(g) + '</div>' : ''); }
$('keep').onclick = () => { const m = mk.get(), c = canon(toGraph(m)); if (S.mine.some(x => canon(toGraph(x)) === c)) $('kept').textContent = 'هذا السؤال محفوظ من قبل.'; else { S.mine.push(m); save(); settings(); $('kept').textContent = 'حُفظ. تجده في التدريب تحت «أسئلتي».'; } mine(); };
$('surprise').onclick = () => mk.set(random(any(['ane', 'ene', 'yne']), !!rnd(2), 1));
function mine() { $('mine').innerHTML = S.mine.map((m, i) => '<li><bdi dir="ltr">' + nameOf(toGraph(m)) + '</bdi><button type="button" data-load="' + i + '">افتح</button><button type="button" data-del="' + i + '">حذف</button></li>').join(''); $('mineh').hidden = !S.mine.length; }
$('mine').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.load) mk.set(S.mine[b.dataset.load]); else { S.mine.splice(+b.dataset.del, 1); save(); mine(); settings(); } };

/* ---------- نموذج الامتحان ---------- */
const EXAM = [
  {t: 'CH3MgBr + H2O', a: [['الناتج العضوي', ['CH4', 'methane']]], by: 'Mg(OH)Br', why: 'جرينيارد يأخذ H من الماء فيعطي ألكانًا.'},
  {t: 'CH≡CH + H2O', cat: 'HgSO4 / H2SO4', a: [['الناتج', ['CH3CHO', 'acetaldehyde', 'ethanal']]], why: 'يتكوّن كحول فينيلي غير ثابت، ثم يتحول إلى أسيتالدهيد.'},
  {t: 'C2H5-OH + HO-C2H5', cat: 'Al2O3, 250°C', a: [['الناتج العضوي', ['C2H5-O-C2H5', '(C2H5)2O', 'CH3CH2OCH2CH3', 'diethyl ether', 'ethoxyethane', 'ethyl ether']], ['الناتج الثاني', ['H2O', 'water']]], why: 'جزيئا كحول يفقدان جزيء ماء، فينتج إيثر.'},
  {t: 'CH3COOH + NaOH', a: [['الملح', ['CH3COONa', 'sodium acetate', 'sodium ethanoate']], ['الناتج الثاني', ['H2O', 'water']]], why: 'حمض مع قاعدة: ملح وماء.'},
  {t: 'Ar-N2⁺X⁻ + CuBr', a: [['الناتج العضوي', ['ArBr', 'Ar-Br', 'aryl bromide']], ['الغاز', ['N2', 'nitrogen']]], why: 'تفاعل ساندماير: يخرج N2 غازًا ويحل Br مكانه.'},
  {d: '         H\n         |\nCH3 - CH - N - C2H5\n      |\n      CH3', p: 'CH3-CH(CH3)-NH-C2H5', a: [['الشائع', ['ethyl isopropyl amine', 'isopropyl ethyl amine']], ['النظامي', ['N-ethylpropan-2-amine', 'N-ethyl-2-propanamine', 'N-ethyl-2-aminopropane']]], why: 'النيتروجين مرتبط بمجموعتين، فهو أمين ثانوي. الأطول propane، والمجموعة الأخرى تُكتب مع N.'},
  {d: '      Cl            O\n      |             ‖\nCH3 - CH - CH2 - CH2 - C - OH', p: 'CH3-CHCl-CH2-CH2-COOH', a: [['الشائع', ['gamma-chlorovaleric acid', 'γ-chlorovaleric acid', 'y-chlorovaleric acid']], ['النظامي', ['4-chloropentanoic acid']]], why: 'كربون COOH رقمه 1، فيقع Cl على الكربون 4. وفي الشائع نبدأ العد بألفا من الكربون التالي لـ COOH.'},
  {p: 'CH3-CH=CH-CO-CH2-CH3', a: [['الشائع', ['ethyl propenyl ketone', 'ethyl 1-propenyl ketone', 'propenyl ethyl ketone']], ['النظامي', ['hex-4-en-3-one', '4-hexen-3-one']]], why: 'الكيتون أهم من الرابطة المزدوجة، فنرقّم من الطرف الأقرب إلى C=O.'},
  {p: 'CH3-O-C(CH3)3', a: [['الشائع', ['methyl tert-butyl ether', 'tert-butyl methyl ether', 'methyl t-butyl ether', 'MTBE']], ['النظامي', ['2-methoxy-2-methylpropane']]], why: 'في النظامي يصبح الجزء الأصغر CH3O تفرعًا اسمه methoxy.'},
  {p: 'CH3-CH(C2H5)-C≡CH', a: [['الشائع', ['sec-butylacetylene', 's-butylacetylene']], ['النظامي', ['3-methylpent-1-yne', '3-methyl-1-pentyne']]], why: 'فخ مهم: أطول سلسلة تمر داخل C2H5، فهي 5 كربونات وليست 4.'},
];
const plain = t => tidy(t).toLowerCase().replace(/[\s\-#=()]/g, '').replace(/^y(?=chloro)/, 'γ').replace(/^gamma/, 'γ');
$('exam').innerHTML = EXAM.map((x, i) => (i === 0 ? '<li class="sec">أكمل المعادلات</li>' : i === 5 ? '<li class="sec">أعطِ الأسماء الشائعة والنظامية</li>' : '') + '<li value="' + (i + 1) + '"><form data-e="' + i + '"><div class="sheet">' + (x.t ? '<div class="eq">' + chem(x.t) + arrow('', x.cat) + ask + (x.by ? plus + chem(x.by) : x.a[1] ? plus + ask : '') + '</div>' : '<span class="ct">' + sub(x.p) + '</span>') + '</div><div class="fl">' + x.a.map(([l], k) => '<label><span>' + l + '</span><input id="e' + i + '-' + k + '" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"></label>').join('') + '</div><div class="row"><button class="main">صحّح</button><button type="button" data-show>أظهر الحل</button></div><div class="r" role="status"></div></form></li>').join('');
const key = x => '<p>' + x.a.map(([l, v]) => l + ': <b>' + ltr(sub(v[0])) + '</b>').join('، ') + '</p><p>' + x.why + '</p>';
$('exam').onsubmit = e => { e.preventDefault(); const f = e.target, x = EXAM[f.dataset.e]; let ok = 0; x.a.forEach(([, v], k) => { const i = f.querySelectorAll('input')[k], good = v.some(a => plain(a) === plain(i.value)); i.className = good ? 'ok' : 'wrong'; ok += good; }); f.querySelector('.r').innerHTML = ok === x.a.length ? '<p class="big">صحيح.</p>' + key(x) : '<p class="big">' + (ok ? 'جزء صحيح، والمحدد بالأحمر يحتاج مراجعة.' : 'غير صحيح. حاول مرة أخرى.') + '</p>'; };
$('exam').onclick = e => { if ('show' in e.target.dataset) { const f = e.target.closest('form'); f.querySelector('.r').innerHTML = key(EXAM[f.dataset.e]); } };
$('ctab').innerHTML = COMMONS.filter(c => !/^(propyl|butyl|allyl|vinyl|isobutyl|sec|tert)/.test(c.names[0]) || /bromide|acetylene/.test(c.names[0])).map(c => '<tr><td>' + c.names[0] + '</td><td>' + nameOf(c.g) + '</td><td>' + sub(linear(c.g)) + '</td></tr>').join('');

/* ---------- التنقل ---------- */
const TABS = ['train', 'make', 'paper', 'rules'];
function tab(t) { for (const x of TABS) $(x).hidden = x !== t; for (const a of $('nav').children) a.setAttribute('aria-current', a.hash === '#' + t ? 'page' : 'false'); if (t === 'make' && !mk) mk = Board($('mb'), {N: 5, b: [1, 1, 1, 1], s: [[], ['Br'], [], ['CH3'], []]}, m => { $('kept').textContent = ''; made(m); }); }
const route = () => tab(TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'train');
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
$('theme').onclick = () => { const r = document.documentElement, t = getComputedStyle(r).colorScheme === 'dark' ? 'light' : 'dark'; r.dataset.mode = t; try { localStorage.setItem('organic-theme', t); } catch (e) {} };
history.scrollRestoration = 'manual'; settings(); stats(); mine(); start(); route(); addEventListener('load', () => scrollTo(0, 0));
