// ------------------------------------------------------------ charts
const xDay = l => l.map(([d, v]) => [(d - 1) / 30, v]), xMon = l => l.map((v, i) => [i / (l.length - 1), v]);
const DEC = ['1', '11', '21', '31'], MON = ['Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
const kgrid = m => [0, m / 2, m].map(x => [x, x ? klab(x) : '0']);
const nice = v => { let k = 1; for (;;) { for (const s of [1, 2, 5]) if (s * k >= v) return s * k; k *= 10; } };
const fit = (m, v) => { while (v > m) m *= 2; return m; };
const k1 = v => Math.round(v / 100) / 10;

// smooth line that never overshoots the data
function smooth(p) {
  const n = p.length, d = [], m = [], f = x => x.toFixed(2);
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  let s = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; s += ` C${f(p[i][0] + h)} ${f(p[i][1] + m[i] * h)} ${f(p[i + 1][0] - h)} ${f(p[i + 1][1] - m[i + 1] * h)} ${f(p[i + 1][0])} ${f(p[i + 1][1])}`; }
  return s;
}
// o: c colour, area colour, pts [[x 0..1, value]], fore, max, min, grid, x labels, goal [value, label]: a straight line to stay above, note [x, value, label], unit
const charts = [];
function chart(o, h, w) {
  charts.push(o);
  const lo = o.min || 0, Y = v => 10 + (1 - (v - lo) / (o.max - lo)) * (h - 11);
  return `<div class="chart small t2" ${w ? `style="flex:0 1 ${w}px"` : ''}><div class="plotrow"><div class="plot" data-chart="${charts.length - 1}" data-h="${h}" style="height:${h}px"></div><div class="yax" style="height:${h}px">${o.grid.map(([v, l]) => `<span style="top:${Math.round(Y(v) - 9)}px">${l}</span>`).join('')}</div></div><div class="xax">${o.x.map(l => `<span>${tr(l)}</span>`).join('')}</div></div>`;
}
function draw(el) {
  const o = charts[el.dataset.chart], h = +el.dataset.h, w = el.clientWidth; if (!o || !w) return;
  const lo = o.min || 0, X = x => x * w, Y = v => 10 + (1 - (v - lo) / (o.max - lo)) * (h - 11), at = l => l.map(([x, v]) => [X(x), Y(v)]);
  const p = at(o.pts), end = p[p.length - 1], base = Y(lo), line = smooth(p), c = `var(--${o.c})`, bg = 'var(--inset)';
  el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">`
    + `<path d="${line} L${end[0]} ${base} L${p[0][0]} ${base} Z" fill="var(--${o.area})"/>`
    + o.grid.map(([v]) => `<path d="M0 ${Y(v)}H${w}" stroke="var(--${v === lo ? 'decor' : 'border'})" ${v === lo ? '' : 'stroke-dasharray="3 4"'}/>`).join('')
    + `<path d="M${end[0]} 0V${base}" stroke="var(--decor)"/>`
    + (o.fore ? `<path d="${smooth([end].concat(at(o.fore)))}" stroke="${c}" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round" opacity=".7"/>` : '')
    + (o.goal ? `<path d="M0 ${Y(o.goal[0])}H${w}" stroke="${c}" stroke-dasharray="3 4" opacity=".6"/>` : '')
    + `<path d="${line}" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    + (o.note ? `<circle cx="${X(o.note[0])}" cy="${Y(o.note[1])}" r="3.5" fill="${bg}" stroke="${c}" stroke-width="2"/>` : '')
    + `<circle cx="${end[0]}" cy="${end[1]}" r="8.5" fill="${bg}" stroke="${c}" stroke-opacity=".6"/><circle cx="${end[0]}" cy="${end[1]}" r="4" fill="#fff"/></svg>`
    + (o.note ? `<span class="txt t1" style="right:${w - X(o.note[0]) + 12}px;top:${Y(o.note[1]) - 16}px">${o.note[2]}</span>` : '')
    + (o.goal ? `<span class="txt" style="left:4px;top:${Y(o.goal[0]) + 3}px">${o.goal[1]}</span>` : '')
    + `<i class="cross"></i><span class="bubble small"></span>`;
  const all = o.pts.concat(o.fore || []), cross = el.querySelector('.cross'), bub = el.querySelector('.bubble');
  el.onmousemove = e => {
    const x = (e.clientX - el.getBoundingClientRect().left) / w; let b = 0; all.forEach((q, i) => { if (Math.abs(q[0] - x) < Math.abs(all[b][0] - x)) b = i; });
    const [px, v] = all[b], lab = o.months ? tr(MON[Math.round(px * 5)]) : tr('{0} грудня', Math.round(px * 30 + 1));
    cross.style.cssText = `display:block;left:${X(px)}px`; bub.style.display = 'block'; bub.style.top = Y(v) - 14 + 'px';
    bub.textContent = `${lab}${b >= o.pts.length ? tr(', прогноз') : ''} · ${o.unit === '%' ? v + '%' : uah(v * 1000)}`;
    const half = bub.offsetWidth / 2; bub.style.left = Math.max(half - 16, Math.min(w + 42 - half, X(px))) + 'px';
  };
  el.onmouseleave = () => { cross.style.display = bub.style.display = 'none'; };
}
const seen = new ResizeObserver(l => l.forEach(e => draw(e.target)));

// parts: [[share, colour], …]
function ring(size, parts, thick, track, inner) {
  const r = (size - thick) / 2, len = 2 * Math.PI * r, gap = parts.length > 1 ? 2.5 / (size / 2) * r : 0; let a = 0;
  const arc = (s, c, o) => `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--${c})" stroke-width="${thick}" stroke-dasharray="${Math.max(0, s * len - gap)} ${len}" stroke-dashoffset="${-(o * len + gap / 2)}"/>`;
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" fill="none" style="transform:rotate(-90deg)" aria-hidden="true">${track ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--${track})" stroke-width="${thick}"/>` : ''}${parts.map(([s, c]) => { const x = arc(s, c, a); a += s; return x; }).join('')}</svg><div class="mid">${inner}</div></div>`;
}

// ------------------------------------------------------------ key figures: sample history, live last point
const BASE = {
  queue: { i: 'wallet', l: 'Черга виплат', c: 'warn', area: 'amberT', max: 40, was: 25.8, d: [14500, 'warn', 1], pts: [[1, 0], [16, 0], [18, 4.8], [19, 11.3], [21, 25.8]] },
  paid: { i: 'seal-check', l: 'Виплачено', c: 'ok', area: 'greenT', max: 50, was: 17.5, d: [12000, 'ok', 1], pts: [[1, 0], [8, 0], [10, 5.5], [13, 17.5]] },
  review: { i: 'eye', l: 'На перевірці', c: 'info', area: 'blueT', max: 20, was: 9, d: [5500, 't2', -1], pts: [[1, 12], [6, 5], [10, 2], [14, 6.5], [18, 14.5], [21, 9]] },
  progress: { i: 'hourglass-medium', l: 'В роботі', c: 't1', area: 'border', max: 30, was: 9, d: [8000, 't2', -1], pts: [[1, 26.3], [8, 22], [15, 17], [21, 9]] },
  myqueue: { i: 'wallet', l: 'Чекає на виплату', c: 'warn', area: 'amberT', max: 30, was: 14.5, d: [14500, 'warn', 1], pts: [[1, 0], [18, 0], [21, 14.5]] },
  myreview: { i: 'eye', l: 'На перевірці', c: 'info', area: 'blueT', max: 20, was: 9, d: [9000, 't2', 1], pts: [[1, 0], [18, 0], [21, 9]] },
  myprogress: { i: 'hourglass-medium', l: 'В роботі', c: 't1', area: 'border', max: 30, was: 7.8, d: [9000, 't2', -1], pts: [[1, 16.8], [18, 16.8], [21, 7.8]] }
};
// now: hryvnias, fore: forecast for the 31st
function series(b, now, fore) {
  const v = k1(now), same = Math.abs(v - b.was) < .05, pts = same ? b.pts.concat([[27, v]]) : b.pts.concat([[25, b.was], [27, v]]), f = k1(fore), max = fit(b.max, v);
  const diff = now - b.was * 1000, d = same ? b.d : [Math.abs(diff), diff > 0 ? (b.c === 't1' || b.c === 'info' ? 't2' : b.c) : b.c === 'warn' ? 'ok' : 't2', diff > 0 ? 1 : -1];
  return { ...b, max, grid: kgrid(max), x: DEC, pts: xDay(pts), fore: xDay([[31, Math.min(max, f)]]), now, d, same };
}
const FORE = { progress: 5000, myprogress: 3000 };
const quiet = b => ({ ...b, was: 0, d: [0], pts: [[1, 0], [20, 0]] });
function metric(k) {
  const q = sum(queue()), r = sum(by('In review')), pd = sum(by('Paid')), pr = sum(by('In progress'));
  return series(S.blank ? quiet(BASE[k]) : BASE[k], { queue: q, paid: pd, review: r, progress: pr }[k], { queue: q + r, paid: pd + q, review: 0, progress: Math.min(FORE.progress, pr) }[k]);
}
// the same figures for one person
function myMetric(k, u) {
  const l = S.tasks.filter(t => t.u === u), q = sum(l.filter(t => t.s === 'Pending')), r = sum(l.filter(t => t.s === 'In review')), pr = sum(l.filter(t => t.s === 'In progress')), pd = sum(l.filter(t => t.s === 'Paid'));
  const now = { myqueue: q, myreview: r, myprogress: pr, mypaid: pd }[k], flat = v => ({ was: v, d: [v * 1000, 't2', 1], pts: [[1, 0], [17, 0], [20, v]] });
  const start = { alina: { myqueue: 6.5, myreview: 0, myprogress: 0, mypaid: 17.5 }, sofia: { myqueue: 4.8, myreview: 0, myprogress: 1.2, mypaid: 0 }, dmytro: { mypaid: 0 } }[u] || {};
  let b = k === 'mypaid' ? { ...BASE.paid, l: tr('Виплачено вам') } : BASE[k];
  if (!(u === 'dmytro' && k !== 'mypaid') && !(u === 'alina' && k === 'mypaid')) b = { ...b, ...flat(start[k] || 0) };
  return series(S.blank ? quiet(b) : b, now, { myqueue: q + r, myreview: 0, myprogress: Math.min(FORE.myprogress, pr), mypaid: pd + q }[k]);
}
function burn(p) {
  const f = fin(p), v = k1(f.left), low = f.margin < 35, b = p.base || { left: p.b / 1000, pts: [[1, p.b / 1000]] }, same = Math.abs(v - b.left) < .05, max = nice(Math.max(p.b / 1000, 1));
  return { c: low ? 'warn' : 't1', area: low ? 'amberT' : 'border', max, grid: kgrid(max), x: DEC, pts: xDay(same ? b.pts.concat([[27, v]]) : b.pts.concat([[25, b.left], [27, v]])), fore: xDay([[31, Math.max(0, k1(f.left - f.plan))]]) };
}
