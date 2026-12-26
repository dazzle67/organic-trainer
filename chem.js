'use strict';
/* محرك الكيمياء: يمثل المركب المفتوح السلسلة كذرات وروابط، ويسمّيه، ويقرأ الأسماء والصيغ، ويطبّق التفاعلات.
   المركب: {el:['C','C','Br'], b:[[0,1,1],[1,2,1]]}، والهيدروجين محسوب لا مخزّن. */
const STEM = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec'];
const MULT = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa'];
const HALO = {F: 'fluoro', Cl: 'chloro', Br: 'bromo', I: 'iodo'};
class ChemError extends Error {}
const fail = m => { throw new ChemError(m); };

/* ---------- أساسيات ---------- */
const clone = g => ({el: [...g.el], b: g.b.map(x => [...x])});
const nb = (g, i) => g.b.flatMap(([a, b, o]) => a === i ? [[b, o]] : b === i ? [[a, o]] : []);
const used = (g, i) => nb(g, i).reduce((n, x) => n + x[1], 0);
const hs = (g, i) => 4 - used(g, i);
const cdeg = (g, i) => nb(g, i).filter(([j]) => g.el[j] === 'C').length;
const add = (g, el, to, o = 1) => { g.el.push(el); g.b.push([to, g.el.length - 1, o]); return g.el.length - 1; };
const rm = (g, i) => ({el: g.el.filter((_, k) => k !== i), b: g.b.filter(([a, b]) => a !== i && b !== i).map(([a, b, o]) => [a - (a > i), b - (b > i), o])});
const graft = (g, at, sub, o = 1) => { const n = g.el.length; g.el.push(...sub.el); g.b.push(...sub.b.map(([a, b, x]) => [a + n, b + n, x])); g.b.push([at, n, o]); };
const rooted = (g, a, p) => g.el[a] + '(' + nb(g, a).filter(([j]) => j !== p).map(([j, o]) => o + rooted(g, j, a)).sort().join('') + ')';
const canon = g => g.el.map((_, i) => rooted(g, i, -1)).sort()[0];
const same = (a, b) => !!a && !!b && canon(a) === canon(b);
const check = g => { g.el.forEach((e, i) => { if (e === 'C' && used(g, i) > 4) fail('هذا يعطي ذرة كربون لها ' + used(g, i) + ' روابط، والكربون له 4 فقط.'); }); return g; };
const molecular = g => { const n = {C: 0, H: 0}; g.el.forEach((e, i) => { if (e === 'C') { n.C++; n.H += hs(g, i); } else if (e === 'OH') { n.O = (n.O || 0) + 1; n.H++; } else n[e] = (n[e] || 0) + 1; });
  return ['C', 'H', 'Br', 'Cl', 'F', 'I', 'O'].filter(k => n[k]).map(k => k + (n[k] > 1 ? n[k] : '')).join(''); };

/* ---------- الصيغة البنائية المكثفة: قراءة وكتابة ---------- */
const tidy = s => s.replace(/[₀-₉]/g, c => c.charCodeAt(0) - 0x2080).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/[–—−‐‑]/g, '-').replace(/[≡]/g, '#').replace(/،/g, ',').replace(/[\u200e\u200f\u2066-\u2069]/g, '');
function parseCond(str) {
  const s = tidy(str).toLowerCase().replace(/\s/g, '').replace(/c2h5/g, 'ch2ch3').replace(/c3h7/g, 'ch2ch2ch3'), g = {el: [], b: []}, H = [];
  if (/c\d/.test(s)) fail('اكتب الصيغة البنائية مثل CH3-CH2-CH3، وليس الصيغة الجزيئية.');
  function run(t, prev) {
    let i = 0, o = 1, lead = [], leadH = 0, first = -1, last = '';
    const num = () => { let d = ''; while (/\d/.test(t[i] || '')) d += t[i++]; return d ? +d : 1; };
    const hang = (what, n, ord) => { for (; n--;) if (prev < 0) lead.push([what, ord]); else if (/^(Cl|Br|F|I|OH)$/.test(what)) add(g, what, prev), H.push(0); else run((ord === 2 ? '=' : ord === 3 ? '#' : '') + what, prev); };
    while (i < t.length) { const c = t[i], two = t.slice(i, i + 2);
      if (c === '-') { i++; o = 1; last = c; }
      else if (c === '=') { i++; o = 2; last = c; }
      else if (c === '#') { i++; o = 3; last = c; }
      else if (two === 'cl' || two === 'br') { i += 2; hang(two === 'cl' ? 'Cl' : 'Br', num(), 1); o = 1; last = 'x'; }
      else if (two === 'oh') { i += 2; hang('OH', num(), 1); o = 1; last = 'x'; }
      else if (two === 'ho') { i += 2; hang('OH', 1, 1); o = 1; last = 'x'; }
      else if (c === 'f' || c === 'i') { i++; hang(c.toUpperCase(), num(), 1); o = 1; last = 'x'; }
      else if (c === '(') { let d = 1, k = i + 1; for (; k < t.length && d; k++) d += (t[k] === '(') - (t[k] === ')'); if (d) fail('القوس غير مغلق.');
        const body = t.slice(i + 1, k - 1); i = k; const n = num(), m = body.match(/^(cl|br|f|i|oh)$/); hang(m ? {cl: 'Cl', br: 'Br', f: 'F', i: 'I', oh: 'OH'}[m[1]] : body, n, 1); last = ')'; }
      else if (c === 'c') { i++; const id = g.el.push('C') - 1; H.push(leadH); leadH = 0; if (prev >= 0) g.b.push([prev, id, o]); else if (first < 0) first = id; o = 1; prev = id; last = 'c';
        if (t[i] === 'h' && t[i + 1] !== 'o') { i++; H[id] += num(); }
        const l = lead; lead = []; for (const [w, r] of l) hang(w, 1, r); }
      else if (c === 'h') { i++; const n = num(); if (prev < 0) leadH += n; else H[prev] += n; o = 1; last = 'h'; }
      else fail('لم أفهم الحرف «' + str.trim()[i] + '» في الصيغة.'); }
    if (lead.length || first < 0 && !g.el.length) fail('الصيغة ناقصة.');
  }
  run(s, -1); check(g); let k = 0;
  g.el.forEach((e, i) => { if (e !== 'C') return; k++; const t = used(g, i) + H[i]; if (t !== 4) fail('ذرة الكربون رقم ' + k + ' في كتابتك لها ' + t + ' روابط بدل 4. راجع عدد H أو الرابطة = أو ≡.'); });
  return g;
}
const hText = n => n > 0 ? 'H' + (n > 1 ? n : '') : '';
const group = xs => { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) || 0) + 1); return [...m]; };
const size = (g, a, p) => 1 + Math.max(0, ...nb(g, a).filter(([j]) => j !== p && g.el[j] === 'C').map(([j]) => size(g, j, a)));
// نص التفرع بدءًا من ذرة اتصاله: CH3 أو CH(CH3)2 أو Br
function cond(g, a, p) {
  if (g.el[a] !== 'C') return g.el[a];
  const ch = nb(g, a).filter(([j]) => j !== p), x = ch.filter(([j]) => g.el[j] !== 'C').map(([j]) => g.el[j]), c = ch.filter(([j]) => g.el[j] === 'C').sort((m, n) => size(g, n[0], a) - size(g, m[0], a));
  let t = 'C' + hText(hs(g, a)) + group(x).map(([e, n]) => e + (n > 1 ? n : '')).join('');
  const same3 = c.length > 1 && c.every(([j, o]) => o === 1 && cond(g, j, a) === cond(g, c[0][0], a)), tail = same3 ? null : c.shift();
  t += group(c.map(([j, o]) => ['', '', '=', '≡'][o] + cond(g, j, a))).map(([e, n]) => '(' + e + ')' + (n > 1 ? n : '')).join('');
  if (tail) t += ['', '', '=', '≡'][tail[1]] + cond(g, tail[0], a);
  return t === 'CH2CH3' ? 'C2H5' : t;
}
const linear = (g, chain = analyse(g).chain) => chain.map((a, i) => { const side = nb(g, a).filter(([j]) => j !== chain[i - 1] && j !== chain[i + 1]).map(([j]) => cond(g, j, a)), x = side.filter(t => HALO[t]), c = side.filter(t => !HALO[t]);
  const o = i < chain.length - 1 ? nb(g, a).find(([j]) => j === chain[i + 1])[1] : 0;
  return 'C' + hText(hs(g, a)) + group(x).map(([e, n]) => e + (n > 1 ? n : '')).join('') + group(c).map(([e, n]) => e === 'OH' && i && i === chain.length - 1 ? 'OH' : '(' + e + ')' + (n > 1 ? n : '')).join('') + ['', '-', '=', '≡'][o]; }).join('');

/* ---------- التسمية ---------- */
const COMMON_SUB = {'1-methylethyl': 'isopropyl', '2-methylpropyl': 'isobutyl', '1-methylpropyl': 'sec-butyl', '1,1-dimethylethyl': 'tert-butyl'};
const less = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? -1, y = b[i] ?? -1; if (x !== y) return x < y ? -1 : 1; } return 0; };
const alpha = n => n.replace(/^(sec|tert)-/, '').replace(/^\(?[\d,-]*/, '');
function cite(subs) { // [{loc,name}] إلى نص مرتب أبجديًا
  const by = {}; for (const s of subs) (by[s.name] ||= []).push(s.loc);
  return Object.entries(by).sort((a, b) => alpha(a[0]) < alpha(b[0]) ? -1 : 1).map(([n, l]) => ({n, l: l.sort((a, b) => a - b), t: n[0] === '(' ? ['', '', 'bis', 'tris'][l.length] ?? '' : MULT[l.length]}));
}
const paths = (g, from, p = -1, trail = []) => { const t = [...trail, from], next = nb(g, from).filter(([j]) => j !== p && g.el[j] === 'C'); return next.length ? next.flatMap(([j]) => paths(g, j, from, t)) : [t]; };
function describe(g, chain, parent = -1) {
  const un = [], subs = [], ohs = [];
  chain.forEach((a, i) => { for (const [j, o] of nb(g, a)) { if (j === parent && !i) continue; if (j === chain[i + 1]) { if (o > 1) un.push({loc: i + 1, o}); } else if (j !== chain[i - 1]) { if (g.el[j] === 'OH') ohs.push(i + 1); else subs.push({loc: i + 1, name: subName(g, j, a), txt: rooted(g, j, a)}); } } });
  const order = cite(subs);
  return {N: chain.length, chain, un, subs, ohs, order, key: [-ohs.length, -un.length, -chain.length, -un.filter(u => u.o === 2).length, ...ohs, ...un.map(u => u.loc), ...un.filter(u => u.o === 2).map(u => u.loc), -subs.length, ...subs.map(s => s.loc), ...order.flatMap(x => x.l)]};
}
const prefix = (d, bare) => d.order.map(x => (bare ? '' : x.l.join(',') + '-') + x.t + x.n).join('-');
function subName(g, a, p) {
  if (HALO[g.el[a]]) return HALO[g.el[a]];
  const all = paths(g, a, p).map(c => describe(g, c, p)), d = all.sort((x, y) => less(x.key, y.key))[0], base = STEM[d.N];
  if (!d.subs.length && !d.un.length) return base + 'yl';
  const n = prefix(d, d.N === 1) + (d.un.length ? (d.N === 2 ? 'eth' : base + '-' + d.un.map(u => u.loc).join(',') + '-') + (d.un[0].o === 2 ? 'enyl' : 'ynyl') : base + 'yl');
  return COMMON_SUB[n] || (d.subs.length || d.N > 2 ? '(' + n + ')' : n);
}
function analyse(g) {
  const C = g.el.flatMap((e, i) => e === 'C' ? [i] : []); if (!C.length) fail('لا يوجد كربون.');
  const ends = C.filter(i => cdeg(g, i) < 2), all = ends.flatMap(e => paths(g, e)).map(c => describe(g, c)); all.sort((x, y) => less(x.key, y.key)); return all[0];
}
function nameOf(g, old = false, d = analyse(g)) {
  const {N, un, subs, ohs} = d, bare = N === 1 || N === 2 && subs.length + ohs.length === 1 && !(ohs.length && subs.length), pre = subs.length ? prefix(d, bare) : '', st = STEM[N];
  if (ohs.length) return pre + (N < 3 ? st + 'anol' : old ? (pre ? '-' : '') + ohs[0] + '-' + st + 'anol' : st + 'an-' + ohs.join(',') + '-ol');
  if (!un.length) return pre + st + 'ane';
  const two = un.filter(u => u.o === 2), three = un.filter(u => u.o === 3), L = u => u.map(x => x.loc).join(','), need = N > 3 || N === 3 && subs.length;
  if (two.length && three.length) return pre + st + (two.length > 1 ? 'a' : '') + '-' + L(two) + '-' + MULT[two.length] + 'en-' + L(three) + '-' + MULT[three.length] + 'yne';
  const u = un, suf = MULT[u.length] + (u[0].o === 2 ? 'ene' : 'yne'), s = st + (u.length > 1 ? 'a' : '');
  if (!need && u.length === 1) return pre + s + suf;
  return old ? pre + (pre ? '-' : '') + L(u) + '-' + s + suf : pre + s + '-' + L(u) + '-' + suf;
}
// خطوات الحل بالعربية
const ltr = t => '<bdi dir="ltr">' + t + '</bdi>';
function explain(g) {
  const d = analyse(g), r = describe(g, [...d.chain].reverse()), out = [], bond = d.un.length ? d.un.every(u => u.o === 2) ? 'المزدوجة' : d.un.every(u => u.o === 3) ? 'الثلاثية' : 'المتعددة' : '';
  out.push('أطول سلسلة' + (bond ? ' فيها الرابطة ' + bond : '') + ': ' + d.N + (d.N === 1 ? ' كربون' : ' كربونات') + '، فالأصل ' + ltr(STEM[d.N]) + '.');
  const loc = x => x.subs.map(s => s.loc).join(','), ul = x => x.un.map(u => u.loc).join(',');
  if (d.N > 1) {
    if (ul(d) !== ul(r)) out.push('نرقّم من الطرف الأقرب للرابطة ' + bond + ': تأخذ ' + ltr(ul(d)) + ' بدل ' + ltr(ul(r)) + '. الرابطة تُقدَّم على الهالوجين والألكيل.');
    else if (d.subs.length && loc(d) !== loc(r)) out.push('نرقّم من الطرف الذي يعطي أصغر أرقام: ' + ltr(loc(d)) + ' بدل ' + ltr(loc(r)) + '. الهالوجين والألكيل متساويان في الأولوية.');
    else if (d.subs.length > 1 && less(d.key, r.key)) out.push('الأرقام متساوية من الطرفين ' + ltr(loc(d)) + '، فالرقم الأصغر لمن يسبق أبجديًا: ' + ltr(d.order[0].n) + '.');
    else if (d.subs.length || d.un.length) out.push('الترقيم يعطي نفس النتيجة من الطرفين.');
  }
  if (d.subs.length) out.push('التفرعات: ' + d.order.map(x => ltr(x.l.join(',') + '-' + x.t + x.n)).join('، ') + (d.order.length > 1 ? '. نرتبها أبجديًا، ولا نحسب di وtri.' : '.'));
  return out;
}

/* ---------- قراءة الاسم ---------- */
const SUBS = {methyl: 'CH3', ethyl: 'C2H5', propyl: 'CH2CH2CH3', butyl: 'CH2CH2CH2CH3', pentyl: 'CH2CH2CH2CH2CH3', isopropyl: 'CH(CH3)2', 'propan-2-yl': 'CH(CH3)2', '1-methylethyl': 'CH(CH3)2', isobutyl: 'CH2CH(CH3)CH3', '2-methylpropyl': 'CH2CH(CH3)CH3',
  'sec-butyl': 'CH(CH3)CH2CH3', secbutyl: 'CH(CH3)CH2CH3', '1-methylpropyl': 'CH(CH3)CH2CH3', 'tert-butyl': 'C(CH3)3', tertbutyl: 'C(CH3)3', 't-butyl': 'C(CH3)3', '1,1-dimethylethyl': 'C(CH3)3', vinyl: 'CH=CH2', ethenyl: 'CH=CH2', fluoro: 'F', chloro: 'Cl', bromo: 'Br', iodo: 'I'};
const SUBKEYS = Object.keys(SUBS).sort((a, b) => b.length - a.length), rx = s => s.replace(/[-()]/g, '\\$&');
const subRe = new RegExp('^(?:(\\d+(?:,\\d+)*)-?)?(di|tri|tetra|penta|hexa|bis|tris)?-?(\\([^()]+\\)|' + SUBKEYS.map(rx).join('|') + ')-?');
const stems = '(' + [...STEM].slice(1).sort((a, b) => b.length - a.length).join('|') + ')';
const parRe = new RegExp('^(?:(\\d+(?:,\\d+)*)-?)?' + stems + '(?:(ane)|an-?(\\d+)?-?(ol)|a?-?(\\d+(?:,\\d+)*)?-?(di|tri)?(ene|yne)|-?(\\d+)?-?en-?(\\d+)-?yne)$');
const subGraph = t => HALO[t] ? {el: [t], b: []} : parseFree(t);
// صيغة تفرع: ذرة الاتصال ينقصها رابطة واحدة
const freeCache = {}; const parseFree = t => freeCache[t] ||= (() => { const g = parseCond('F' + t); return rm(g, g.el.indexOf('F')); })();
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
function parseName(str) {
  let t = tidy(str).toLowerCase().trim().replace(/\((e|z|r|s)\)-?/g, '').replace(/^(cis|trans|n)-\s*/, '').replace(/(\d)\s*[.,]\s*(?=\d)/g, '$1,').replace(/(\d)\s*-?\s+(?=[a-z])/g, '$1-').replace(/\s+/g, '').replace(/(\d)-(?=\d)/g, '$1,').replace(/--+/g, '-');
  if (!t) fail('اكتب الاسم أولًا.'); if (/[\u0600-\u06ff]/.test(t)) fail('اكتب الاسم بالإنجليزية.');
  const parts = []; let p;
  while (!(p = t.match(parRe))) { const m = t.match(subRe);
    if (!m) { const w = (t.match(/[a-z]+/) || [''])[0], best = [...Object.values(HALO), 'methyl', 'ethyl', 'propyl', 'isopropyl', ...STEM.slice(1).flatMap(s => [s + 'ane', s + 'ene', s + 'yne'])].map(x => { const b = w.replace(/^(di|tri|tetra)/, ''); return [Math.min(lev(b, x), lev(b.slice(0, x.length), x) + (x.length < 5 ? 2 : 0)), x]; }).sort((a, b) => a[0] - b[0])[0];
      fail(best && best[0] <= 2 && best[0] > 0 ? 'لم أفهم «' + ltr(w) + '». هل تقصد ' + ltr(best[1]) + '؟ راجع التهجئة.' : 'لم أفهم الاسم عند «' + ltr(t.replace(/[<>&]/g, '')) + '». اكتبه مثل ' + ltr('2-bromo-3-methylbutane') + '.'); }
    const nm = m[3].replace(/^\(|\)$/g, ''); if (!SUBS[nm]) fail('لم أفهم التفرع ' + ltr(nm.replace(/[<>&]/g, '')) + '.');
    parts.push({locs: m[1] ? m[1].split(',').map(Number) : null, n: m[2] ? {bis: 2, tris: 3}[m[2]] || MULT.indexOf(m[2]) : 1, nm, mult: m[2]}); t = t.slice(m[0].length); if (!t) fail('الاسم ناقص: أين اسم السلسلة، مثل ' + ltr('butane') + '؟'); }
  const N = STEM.indexOf(p[2]), g = {el: Array(N).fill('C'), b: []}; for (let i = 1; i < N; i++) g.b.push([i - 1, i, 1]);
  const un = [], put = (l, o) => { if (!l) { if (N > 3) fail('حدد رقم الرابطة ' + (o === 2 ? 'المزدوجة' : 'الثلاثية') + '.'); l = 1; } if (l < 1 || l >= N) fail('لا يمكن أن تبدأ الرابطة من الكربون ' + l + ' في سلسلة طولها ' + N + '.'); if (g.b[l - 1][2] > 1) fail('كررت رقم الرابطة.'); g.b[l - 1][2] = o; un.push({loc: +l, o}); };
  let ohs = [];
  if (p[3]) { if (p[1]) fail('الرقم ' + p[1] + ' قبل اسم السلسلة ليس له تفرع.'); }
  else if (p[5]) { const l = +(p[4] || p[1] || (N < 3 ? 1 : 0)); if (!l) fail('حدد رقم OH.'); if (l > N) fail('رقم OH أكبر من طول السلسلة.'); ohs = [l]; add(g, 'OH', l - 1); }
  else if (p[8]) { if (p[1] && p[6]) fail('كتبت رقم الرابطة مرتين.'); const l = (p[6] || p[1] || '').split(',').filter(Boolean).map(Number), n = p[7] ? MULT.indexOf(p[7]) : 1; if (l.length > 1 && n === 1) fail('عندك أكثر من رابطة، فاكتب di قبل النهاية.'); if (n > 1 && l.length !== n) fail('عدد أرقام الروابط لا يطابق ' + p[7] + '.'); (l.length ? l : [0]).forEach(x => put(x, p[8] === 'ene' ? 2 : 3)); }
  else { put(+(p[9] || p[1] || 0), 2); put(+p[10], 3); }
  const subs = []; let total = parts.reduce((n, x) => n + x.n, 0);
  for (const x of parts) { let l = x.locs; const hal = !!HALO[SUBS[x.nm]];
    if (!l) { if (N === 1) l = Array(x.n).fill(1); else if (N === 2 && total === 1) l = [1]; else if (N === 3 && !hal && x.n <= 2) l = Array(x.n).fill(2); else fail('ينقص رقم موضع ' + ltr(x.nm) + '.'); }
    if (l.length !== x.n) fail(l.length > x.n && x.n === 1 ? 'عندك ' + l.length + ' من ' + ltr(x.nm) + '، فاكتب ' + ltr(MULT[l.length] + x.nm) + '.' : 'عدد الأرقام لا يطابق ' + ltr((x.mult || '') + x.nm) + '. كل مجموعة تحتاج رقمًا.');
    for (const k of l) { if (k < 1 || k > N) fail('لا يوجد كربون رقم ' + k + ' في سلسلة طولها ' + N + '.'); graft(g, k - 1, subGraph(SUBS[x.nm])); subs.push({loc: k, txt: rooted(subGraph(SUBS[x.nm]), 0, -1)}); } }
  check(g); const names = parts.map(x => x.nm);
  return {g, N, un, subs, ohs, sorted: names.every((n, i) => !i || alpha(names[i - 1]) <= alpha(n)), dup: new Set(names).size < names.length};
}
const ast = d => [d.N, d.un.map(u => u.loc + ':' + u.o).sort(), d.subs.map(s => s.loc + s.txt).sort(), d.ohs].join('|');

/* تصحيح الاسم. kind: ok صحيح، near الصيغة فقط، wrong خطأ، unread لم يُفهم */
function gradeName(text, g) {
  let a; try { a = parseName(text); } catch (e) { if (e instanceof ChemError) return {kind: 'unread', msg: e.message}; throw e; }
  const d = analyse(g), r = describe(g, [...d.chain].reverse());
  if (same(a.g, g)) {
    if (ast(a) === ast(d)) return a.dup ? {kind: 'near', msg: 'المركب صحيح، لكن اجمع التفرعات المتشابهة باستعمال di أو tri.'} : a.sorted ? {kind: 'ok'} : {kind: 'near', msg: 'الأرقام صحيحة، لكن رتّب التفرعات أبجديًا: ' + d.order.map(x => ltr(x.n)).join(' ثم ') + '.'};
    if (a.N !== d.N || a.un.length !== d.un.length) return {kind: 'wrong', msg: a.N < d.N ? 'السلسلة التي اخترتها ليست الأطول. ابحث عن سلسلة تمر داخل التفرع، فيها ' + d.N + ' كربونات.' : 'السلسلة الرئيسية يجب أن تحتوي الرابطة المتعددة.'};
    if (a.un.map(u => u.loc).join() !== d.un.map(u => u.loc).join()) return {kind: 'wrong', msg: 'المركب نفسه، لكن الترقيم من الطرف الخطأ: ابدأ من الطرف الأقرب للرابطة المتعددة.'};
    const s = x => x.subs.map(y => y.loc).sort((m, n) => m - n).join();
    return {kind: 'wrong', msg: s(a) === s(d) ? 'الأرقام متساوية من الطرفين، فأعطِ الرقم الأصغر لمن يسبق أبجديًا.' : 'المركب نفسه، لكن الترقيم من الطرف الخطأ. جرّب العد من الطرف الآخر وقارن الأرقام.'};
  }
  const count = (x, e) => x.el.filter(y => y === e).length, miss = Object.keys(HALO).find(e => count(a.g, e) !== count(g, e)); let msg;
  if (miss) msg = count(a.g, miss) < count(g, miss) ? 'نسيت ' + (count(g, miss) > 1 ? 'واحدًا من ' : '') + miss + '، واسمه في التسمية ' + ltr(HALO[miss]) + '.' : 'في اسمك ' + ltr(HALO[miss]) + ' أكثر مما في المركب.';
  else if (count(a.g, 'C') !== count(g, 'C')) msg = 'اسمك فيه ' + count(a.g, 'C') + ' كربونات، والمركب فيه ' + count(g, 'C') + '. عدّ السلسلة والتفرعات مرة أخرى.';
  else if (a.un.map(u => u.o).sort().join() !== d.un.map(u => u.o).sort().join()) msg = 'راجع النهاية: ' + ltr('-ane') + ' للمفردة، ' + ltr('-ene') + ' للمزدوجة، ' + ltr('-yne') + ' للثلاثية.';
  else if (a.N !== d.N) msg = 'راجع طول السلسلة الرئيسية.';
  else msg = 'الأجزاء صحيحة، لكن راجع أرقام المواضع.';
  return {kind: 'wrong', msg, other: a.g};
}
// صيغة أو اسم
const isFormula = t => !/[adegjkm-pq-z]/i.test(tidy(t).replace(/br|oh|ho/gi, '')) && /c/i.test(t);
const readAny = t => isFormula(t) ? parseCond(t) : parseName(t).g;

/* ---------- التفاعلات ---------- */
const one = list => { const l = list.filter(Boolean), k = new Set(l.map(canon)); return k.size === 1 ? l[0] : null; };
const multi = (g, o) => { const u = g.b.map((x, i) => [x, i]).filter(([x]) => x[2] > 1); return u.length === 1 && u[0][0][2] === o ? u[0][1] : -1; };
const halides = g => g.el.flatMap((e, i) => HALO[e] ? [i] : []);
const withBond = (g, i, o) => { const c = clone(g); c.b[i][2] = o; return c; };
const markov = (g, X, anti) => { const i = multi(g, 2); if (i < 0) return null; const [a, b] = g.b[i], ha = hs(g, a), hb = hs(g, b), on = ha === hb ? [a, b] : [(ha < hb) !== !!anti ? a : b];
  if (!anti && on.some(c => nb(g, c).some(([j]) => j !== a && j !== b && g.el[j] === 'C' && cdeg(g, j) > cdeg(g, c)))) return null; // إعادة ترتيب محتملة
  return one(on.map(c => { const n = withBond(g, i, 1); add(n, X, c); return n; })); };
const vicinal = g => { const h = halides(g); if (h.length !== 2 || g.b.some(x => x[2] > 1)) return null; const [c, d] = h.map(i => nb(g, i)[0][0]), i = g.b.findIndex(([a, b]) => a === c && b === d || a === d && b === c); return i < 0 || c === d ? null : {h, c, d, i}; };
const strip = (g, list) => [...list].sort((a, b) => b - a).reduce(rm, g);
const RX = [
  {id: 'h2', in: 'ene', r: () => 'H2', cat: () => 'Ni', run: g => { const i = multi(g, 2); return i < 0 ? null : withBond(g, i, 1); }, why: 'الهدرجة: يُضاف H إلى كل كربون في الرابطة المزدوجة، فتصبح مفردة وينتج ألكان.'},
  {id: '2h2', in: 'yne', r: () => '2H2', cat: () => 'Ni', run: g => { const i = multi(g, 3); return i < 0 ? null : withBond(g, i, 1); }, why: 'الهدرجة الكاملة: جزيئان من H2 يحوّلان الرابطة الثلاثية إلى مفردة، فينتج ألكان.'},
  {id: 'lind', in: 'yne', r: () => 'H2', cat: () => 'Lindlar', run: g => { const i = multi(g, 3); return i < 0 ? null : withBond(g, i, 2); }, why: 'عامل ليندلار مُضعَف، فيوقف الهدرجة عند الألكين، وشكله cis إذا كانت الرابطة داخلية.'},
  {id: 'x2', in: 'ene', X: ['Br', 'Cl'], r: X => X + '2', cat: () => 'CCl4', run: (g, X) => { const i = multi(g, 2); if (i < 0) return null; const [a, b] = g.b[i], n = withBond(g, i, 1); add(n, X, a); add(n, X, b); return n; }, why: 'إضافة الهالوجين: ذرة على كل كربون من كربوني الرابطة المزدوجة.'},
  {id: 'hx', in: 'ene', X: ['Br', 'Cl', 'I'], r: X => 'H' + X, run: (g, X) => markov(g, X), why: 'قاعدة ماركوفنيكوف: H يذهب للكربون الذي عليه هيدروجين أكثر، والهالوجين للكربون الآخر.'},
  {id: 'anti', in: 'ene', r: () => 'HBr', cat: () => 'H2O2', X: ['Br'], run: g => markov(g, 'Br', true), why: 'مع البيروكسيد وHBr تنعكس القاعدة: Br يذهب للكربون الذي عليه هيدروجين أكثر.'},
  {id: 'hyd', in: 'ene', r: () => 'H2O', cat: () => 'H2SO4', run: g => markov(g, 'OH'), why: 'إضافة الماء حسب ماركوفنيكوف: OH على الكربون الذي عليه هيدروجين أقل، فينتج كحول.'},
  {id: '1hx', in: 'yne', X: ['Br', 'Cl', 'I'], r: X => 'H' + X + ' (1 mol)', run: (g, X) => { const i = multi(g, 3); if (i < 0) return null; const [a, b] = g.b[i], ha = hs(g, a), hb = hs(g, b); return one((ha === hb ? [a, b] : [ha < hb ? a : b]).map(c => { const n = withBond(g, i, 2); add(n, X, c); return n; })); }, why: 'جزيء واحد من HX يحوّل الرابطة الثلاثية إلى مزدوجة فقط، والهالوجين على الكربون الأقل هيدروجينًا.'},
  {id: '1x2', in: 'yne', X: ['Br', 'Cl'], r: X => X + '2 (1 mol)', cat: () => 'CCl4', run: (g, X) => { const i = multi(g, 3); if (i < 0) return null; const [a, b] = g.b[i], n = withBond(g, i, 2); add(n, X, a); add(n, X, b); return n; }, why: 'جزيء واحد من الهالوجين: ذرة على كل كربون، وتبقى رابطة مزدوجة.'},
  {id: '2hx', in: 'yne', X: ['Br', 'Cl'], r: X => '2H' + X, run: (g, X) => { const i = multi(g, 3); if (i < 0) return null; const [a, b] = g.b[i], ha = hs(g, a), hb = hs(g, b); return one((ha === hb ? [a, b] : [ha < hb ? a : b]).map(c => { const n = withBond(g, i, 1); add(n, X, c); add(n, X, c); return n; })); }, why: 'جزيئان من HX حسب ماركوفنيكوف: ذرتا الهالوجين على نفس الكربون.'},
  {id: '2x2', in: 'yne', X: ['Br', 'Cl'], r: X => '2' + X + '2', cat: () => 'CCl4', run: (g, X) => { const i = multi(g, 3); if (i < 0) return null; const [a, b] = g.b[i], n = withBond(g, i, 1); for (const c of [a, a, b, b]) add(n, X, c); return n; }, why: 'جزيئان من الهالوجين: ذرتان على كل كربون من كربوني الرابطة الثلاثية.'},
  {id: 'koh', in: 'hal', r: () => 'KOH', cat: () => 'alcohol, heat', by: X => 'K' + X + ' + H2O', run: g => { const h = halides(g); if (h.length !== 1 || g.b.some(x => x[2] > 1)) return null; const c = nb(g, h[0])[0][0], be = nb(g, c).filter(([j]) => g.el[j] === 'C' && hs(g, j) > 0).map(([j]) => j); if (!be.length) return null; const m = Math.min(...be.map(j => hs(g, j)));
    return one(be.filter(j => hs(g, j) === m).map(j => rm(withBond(g, g.b.findIndex(([a, b]) => a === c && b === j || a === j && b === c), 2), h[0]))); }, why: 'نزع HX بالقاعدة الكحولية: قاعدة زايتسف تقول إن H يُنزع من الكربون المجاور الأقل هيدروجينًا، فينتج الألكين الأكثر تفرعًا.'},
  {id: 'zn', in: 'vic', r: () => 'Zn', cat: () => 'heat', by: X => 'Zn' + X + '2', run: g => { const v = vicinal(g); return v ? strip(withBond(g, v.i, 2), v.h) : null; }, why: 'الخارصين ينزع ذرتي الهالوجين من كربونين متجاورين، فتتكون رابطة مزدوجة.'},
  {id: 'nh2', in: 'vic', r: () => '2NaNH2', cat: () => 'heat', by: X => '2Na' + X + ' + 2NH3', run: g => { const v = vicinal(g); return v && hs(g, v.c) > 0 && hs(g, v.d) > 0 ? strip(withBond(g, v.i, 3), v.h) : null; }, why: 'نزع جزيئين من HX من كربونين متجاورين يعطي رابطة ثلاثية، أي ألكاين.'},
  {id: 'wurtz', in: 'hal', two: true, r: () => '2Na', cat: () => 'dry ether', by: X => '2Na' + X, run: g => { const h = halides(g); if (h.length !== 1 || g.b.some(x => x[2] > 1)) return null; const c = nb(g, h[0])[0][0]; if (cdeg(g, c) > 1) return null; const n = rm(g, h[0]), k = c - (c > h[0]), m = clone(n); graft2(m, k, n, k); return m; }, why: 'تفاعل فورتز: ترتبط مجموعتا الألكيل معًا، فيتضاعف عدد الكربونات.'},
  {id: 'sub', in: 'alk', X: ['Br', 'Cl'], r: X => X + '2', cat: () => 'light', by: X => 'H' + X, run: (g, X) => { if (g.b.some(x => x[2] > 1) || halides(g).length) return null; const c = g.el.flatMap((e, i) => hs(g, i) > 0 ? [i] : []), m = Math.max(...c.map(i => cdeg(g, i))), all = X === 'Br' ? c.filter(i => cdeg(g, i) === m) : c; return one(all.map(i => { const n = clone(g); add(n, X, i); return n; })); }, why: 'الهلجنة بالضوء استبدال: هالوجين مكان ذرة H واحدة. والبروم يفضّل الكربون الثالثي ثم الثانوي ثم الأولي.'},
];
function graft2(g, at, sub, root) { const n = g.el.length; g.el.push(...sub.el); g.b.push(...sub.b.map(([a, b, o]) => [a + n, b + n, o])); g.b.push([at, root + n, 1]); }

/* ---------- الأسماء الشائعة ---------- */
const COMMON = [
  [['ethylene'], 'CH2=CH2'], [['acetylene'], 'CH≡CH'], [['propylene'], 'CH3CH=CH2'], [['isobutylene'], 'CH2=C(CH3)CH3'], [['isobutane'], 'CH3CH(CH3)CH3'], [['isopentane'], 'CH3CH(CH3)CH2CH3'], [['neopentane'], 'CH3C(CH3)2CH3'], [['isohexane'], 'CH3CH(CH3)CH2CH2CH3'], [['neohexane'], 'CH3C(CH3)2CH2CH3'],
  [['methylacetylene'], 'CH3C≡CH'], [['ethylacetylene'], 'CH3CH2C≡CH'], [['dimethylacetylene'], 'CH3C≡CCH3'], [['isopropylacetylene'], 'CH3CH(CH3)C≡CH'], [['tert-butylacetylene'], 'CH3C(CH3)2C≡CH'], [['sec-butylacetylene'], 'CH3CH2CH(CH3)C≡CH'],
  [['methylene chloride', 'methylene dichloride'], 'CH2Cl2'], [['methylene bromide', 'methylene dibromide'], 'CH2Br2'], [['chloroform'], 'CHCl3'], [['bromoform'], 'CHBr3'], [['iodoform'], 'CHI3'], [['carbon tetrachloride'], 'CCl4'], [['carbon tetrabromide'], 'CBr4'], [['ethylene dichloride', 'ethylene chloride'], 'CH2ClCH2Cl'], [['ethylene dibromide', 'ethylene bromide'], 'CH2BrCH2Br'],
];
for (const [r, f] of [['methyl', 'CH3@'], ['ethyl', 'CH3CH2@'], ['propyl', 'CH3CH2CH2@'], ['isopropyl', 'CH3CH@CH3'], ['butyl', 'CH3CH2CH2CH2@'], ['isobutyl', 'CH3CH(CH3)CH2@'], ['sec-butyl', 'CH3CH@CH2CH3'], ['tert-butyl', 'CH3C(CH3)@CH3'], ['vinyl', 'CH2=CH@'], ['allyl', 'CH2=CHCH2@']])
  for (const [x, n] of [['Cl', 'chloride'], ['Br', 'bromide'], ['I', 'iodide'], ['F', 'fluoride']]) COMMON.push([[r + ' ' + n], f.replace('@', x)]);
const COMMONS = COMMON.map(([names, f]) => ({names, g: parseCond(f)})), byCanon = new Map(COMMONS.map(c => [canon(c.g), c]));
const flat = t => tidy(t).toLowerCase().replace(/tertiary/g, 'tert').replace(/secondary/g, 'sec').replace(/[^a-z]/g, '').replace(/^t(?=butyl)/, 'tert').replace(/^s(?=butyl)/, 'sec').replace(/^n(?=(propyl|butyl))/, '');
const gradeCommon = (text, c) => { const a = flat(text); if (!a) return {kind: 'unread', msg: 'اكتب الاسم الشائع أولًا.'}; if (c.names.some(n => flat(n) === a)) return {kind: 'ok'};
  const o = COMMONS.find(x => x.names.some(n => flat(n) === a)); if (o) return {kind: 'wrong', msg: 'هذا اسم شائع صحيح لكن لمركب آخر.', other: o.g};
  if (Object.values(HALO).some(h => a.includes(h) && !a.includes('form'))) return {kind: 'wrong', msg: 'هذا أسلوب الاسم النظامي. في الشائع نكتب اسم الألكيل ثم الهاليد، مثل ' + ltr('ethyl bromide') + '.'};
  const near = c.names.find(n => lev(flat(n), a) <= 2); return near ? {kind: 'near', msg: 'قريب جدًا، راجع التهجئة.'} : {kind: 'wrong', msg: 'ليس هذا الاسم الشائع لهذا المركب.'}; };
