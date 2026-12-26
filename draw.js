'use strict';
/* الرسم بأسلوب ورقة الامتحان: السلسلة أفقية والتفرعات فوقها وتحتها.
   النموذج: {N, b:[رتبة كل رابطة], s:[[تفرعات كل كربون]]} مثل {N:3, b:[1,1], s:[[],['Br'],[]]} */
const piece = t => HALO[t] || t === 'OH' ? {el: [t], b: []} : parseFree(t);
const toGraph = m => { const g = {el: Array(m.N).fill('C'), b: m.b.map((o, i) => [i, i + 1, o])}; m.s.forEach((l, i) => l.forEach(t => graft(g, i, piece(t)))); return g; };
const toModel = (g, chain = analyse(g).chain) => ({N: chain.length, b: chain.slice(1).map((a, i) => nb(g, a).find(([j]) => j === chain[i])[1]),
  s: chain.map((a, i) => nb(g, a).filter(([j]) => j !== chain[i - 1] && j !== chain[i + 1]).map(([j]) => cond(g, j, a)))});
const reverse = m => ({N: m.N, b: [...m.b].reverse(), s: [...m.s].reverse()});
const free = (m, i) => 4 - (m.b[i - 1] || 0) - (m.b[i] || 0) - m.s[i].length;

const chW = c => /\d/.test(c) ? 8 : /[il()=\-r]/.test(c) ? 7.5 : /[≡]/.test(c) ? 13 : 15.5, tw = t => [...t].reduce((n, c) => n + chW(c), 0);
const spans = t => t.replace(/(\d+)|([^\d]+)/g, (_, d, x) => d ? '<tspan dy="6" font-size="15">' + d + '</tspan>' : x).replace(/<\/tspan>([^<]+)/g, '</tspan><tspan dy="-6">$1</tspan>');
const sub = t => t.replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>');

function draw(m, o = {}) {
  if (m.N === 1 && !o.edit) m = {...m, s: [[...m.s[0], ...Array(free(m, 0)).fill('H')]]}; // كربون واحد: نرسم روابطه الأربع كلها
  const wide = m.s.some((l, i) => l.some(t => tw(t) > 62) && m.N > 1), sp = wide ? 122 : 88, H = 62, up = [], dn = [];
  const slots = m.s.map((l, i) => l.map((t, k) => ({t, k}))), side = {L: null, R: null}; let eu = -99, ed = -99;
  const left = m.N === 1 ? m.s[0].length > 2 : m.s[0].length > 2, right = m.N === 1 ? m.s[0].length > 3 : m.s[m.N - 1].length > 2;
  const X0 = 34 + (left ? sp : 0), x = i => X0 + i * sp;
  slots.forEach((l, i) => l.forEach((q, n) => { const L = x(i) - 8, W = tw(q.t) + 10;
    if (n > 1) { side[i === 0 && (m.N > 1 || n === 2) ? 'L' : 'R'] = {...q, i}; return; }
    const both = l.length > 1, useUp = both ? n === 0 : L >= eu || L < ed; (useUp ? up : dn).push({...q, i}); if (useUp) eu = L + W; else ed = L + W; }));
  const ends = [...up, ...dn].map(q => x(q.i) - 8 + tw(q.t)), W = Math.max(x(m.N - 1) + (o.nums ? 56 : 40) + (right ? sp : 0), ...ends.map(e => e + 14)), top = up.length || o.edit ? H + 26 : 34, bot = dn.length || o.edit ? H + 26 : 26, Y = top, Ht = top + bot;
  let s = '';
  const line = (a, b, c, d) => '<line x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d + '"/>', lab = m.s.map((l, i) => { const h = free(m, i); return 'C' + hText(h); });
  const text = (t, X, y, c, at = 'start') => '<text x="' + X + '" y="' + (y + 8) + '" text-anchor="' + at + '" class="' + c + '">' + spans(t) + '</text>';
  for (let i = 0; i < m.N - 1; i++) { const a = x(i) - 8 + tw(lab[i]) + 4, b = x(i + 1) - 13, l = ({1: [0], 2: [-4, 4], 3: [-7, 0, 7]})[m.b[i]].map(d => line(a, Y + d, b, Y + d)).join('');
    s += o.edit ? '<g data-bond="' + i + '" tabindex="0" role="button" aria-label="غيّر الرابطة ' + (i + 1) + '"><rect class="hot" x="' + (a - 1) + '" y="' + (Y - 22) + '" width="' + (b - a + 2) + '" height="44"/>' + l + '</g>' : l; }
  for (let i = 0; i < m.N; i++) { const t = text(lab[i], x(i) - 8, Y, 'c'), w = Math.max(40, tw(lab[i]) + 8);
    s += o.edit ? '<g data-c="' + i + '" tabindex="0" role="button" aria-label="أضف إلى الكربون ' + (i + 1) + '"><rect class="hot' + (free(m, i) ? '' : ' full') + '" x="' + (x(i) - 14) + '" y="' + (Y - 20) + '" width="' + w + '" height="40" rx="7"/>' + t + '</g>' : t;
    if (o.nums) s += '<text class="num" x="' + (x(i) + tw(lab[i]) - 5) + '" y="' + (Y - 14) + '">' + o.nums[i] + '</text>'; }
  const grp = (q, inner) => o.edit ? '<g data-g="' + q.i + ',' + q.k + '" tabindex="0" role="button" aria-label="احذف ' + q.t + '">' + inner + '</g>' : inner, hot = (X, y, w) => o.edit ? '<rect class="hot" x="' + X + '" y="' + (y - 18) + '" width="' + w + '" height="36" rx="7"/>' : '', cls = t => HALO[t] ? 'x ' + t : t === 'OH' ? 'x OH' : 'r';
  for (const [l, d] of [[up, -1], [dn, 1]]) for (const q of l) s += line(x(q.i), Y + d * 15, x(q.i), Y + d * (H - 15)) + grp(q, hot(x(q.i) - 14, Y + d * H, tw(q.t) + 12) + text(q.t, x(q.i) - 8, Y + d * H, cls(q.t)));
  for (const k of ['L', 'R']) if (side[k]) { const q = side[k], X = k === 'L' ? x(q.i) - sp : x(q.i) + sp, w = tw(q.t); s += k === 'L' ? line(X + w / 2 + 4, Y, x(q.i) - 13, Y) : line(x(q.i) - 8 + tw(lab[q.i]) + 4, Y, X - w / 2 - 5, Y); s += grp(q, hot(X - w / 2 - 6, Y, w + 12) + text(q.t, X - w / 2, Y, cls(q.t))); }
  return '<svg class="mol" viewBox="0 0 ' + Math.ceil(W) + ' ' + Ht + '" style="width:' + Math.ceil(W * (o.scale || 1)) + 'px;min-width:' + Math.ceil(W * (o.scale || 1) * .62) + 'px" role="' + (o.edit ? 'group' : 'img') + '" aria-label="رسم المركب">' + s + '</svg>';
}
// رسم مرقّم على السلسلة الصحيحة
const solved = g => { const m = toModel(g); return draw(m, {nums: Array.from({length: m.N}, (_, i) => i + 1)}); };

/* ---------- لوحة بناء المركب ---------- */
const TOOLS = [['CH3', 'methyl'], ['C2H5', 'ethyl'], ['CH2CH2CH3', 'propyl'], ['CH(CH3)2', 'isopropyl'], ['F', 'fluoro'], ['Cl', 'chloro'], ['Br', 'bromo'], ['I', 'iodo']];
const blank = N => ({N, b: Array(N - 1).fill(1), s: Array.from({length: N}, () => [])});
function Board(el, model, changed) {
  let m = model, tool = 'CH3', tip = ''; const past = [];
  el.innerHTML = '<div class="tools"><div class="step"><button type="button" data-n="-1" aria-label="أنقص كربونًا">−</button><b></b><button type="button" data-n="1" aria-label="زد كربونًا">+</button></div><div class="pal" role="group" aria-label="اختر التفرع">' + TOOLS.map(([t, n]) => '<button type="button" data-t="' + t + '" class="' + (HALO[t] ? 'h ' + t : '') + '" title="' + n + '"><bdi dir="ltr">' + sub(t) + '</bdi></button>').join('') + '</div><button type="button" data-u>تراجع</button><button type="button" data-x>مسح</button></div><div class="sheet"></div><p class="tip"></p>';
  const q = s => el.querySelector(s);
  const show = () => { q('.step b').textContent = m.N + (m.N === 1 ? ' كربون' : m.N === 2 ? ' كربونان' : ' كربونات'); q('[data-u]').disabled = !past.length; q('[data-n="-1"]').disabled = m.N < 2; q('[data-n="1"]').disabled = m.N > 9; for (const b of el.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', b.dataset.t === tool);
    q('.sheet').innerHTML = draw(m, {edit: true}); q('.tip').innerHTML = tip || 'اختر تفرعًا ثم اضغط على الكربون لإضافته. اضغط على الرابطة لتغييرها، وعلى التفرع لحذفه.'; tip = ''; changed(m); };
  const undo = () => { if (past.length) { m = past.pop(); show(); } };
  const act = e => { if (e.target.closest('[data-u]')) return undo(); const was = m, t = e.target.closest('[data-n],[data-t],[data-x],[data-c],[data-g],[data-bond]'); if (!t) return; const d = t.dataset;
    if (d.n) { if (+d.n > 0) { m = {N: m.N + 1, b: [...m.b, 1], s: [...m.s, []]}; const i = m.N - 2; if (free(m, i) < 0) { m.s[i] = m.s[i].slice(0, free(m, i)); } }
      else { m = {N: m.N - 1, b: m.b.slice(0, -1), s: m.s.slice(0, -1)}; const i = m.N - 1; if (i) m.s[i] = m.s[i].filter(x => HALO[x]); else m.s[i] = m.s[i].filter(x => HALO[x]); } }
    else if (d.t) tool = d.t;
    else if (d.x !== undefined) m = blank(m.N);
    else if (d.c) { const i = +d.c; if (!HALO[tool] && (i === 0 || i === m.N - 1)) tip = 'إضافة كربون على الطرف تطوّل السلسلة ولا تصنع تفرعًا. استعمل زر + لزيادة الكربونات.'; else if (free(m, i) < 1) tip = 'هذا الكربون له 4 روابط، فلا يقبل المزيد.'; else m = {...m, s: m.s.map((l, k) => k === i ? [...l, tool] : l)}; }
    else if (d.g) { const [i, k] = d.g.split(',').map(Number); m = {...m, s: m.s.map((l, j) => j === i ? l.filter((_, n) => n !== k) : l)}; }
    else { const i = +d.bond, room = Math.min(free(m, i), free(m, i + 1)), o = m.b[i] < 3 && room > 0 ? m.b[i] + 1 : 1; if (o === m.b[i]) tip = 'لا مكان لرابطة إضافية هنا: أحد الكربونين له 4 روابط.'; m = o === m.b[i] ? m : {...m, b: m.b.map((x, k) => k === i ? o : x)}; }
    if (m !== was) past.push(was); show(); };
  el.onclick = act; el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('g')) { e.preventDefault(); act(e); } };
  show(); return {get: () => m, set: x => { past.push(m); m = x; show(); }, undo};
}
