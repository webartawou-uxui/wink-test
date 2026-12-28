// ------------------------------------------------------------ router
const $ = s => document.querySelector(s);
const route = () => (location.hash.slice(1) || 'dashboard');
const go = h => { if (route() === h) render(); else location.hash = h; };
// inside a claude.ai page the site sits in a frame, so copied links use the page's own address
const PAGE = 'https://claude.ai/artifact/HB4D1Td7UWAheNUjECLbyo';
const siteUrl = () => self === top ? location.href.split('#')[0] : PAGE;
const taskUrl = id => siteUrl() + '#task-' + id;
let last = null;
// dashed frames are drawn on whole screen pixels: at 110% or 125% zoom the browser's own ones blur on some sides
function outlines() {
  const d = devicePixelRatio || 1, w = Math.max(1, Math.round(d));
  document.querySelectorAll('.dash, .add').forEach(e => {
    const r = e.getBoundingClientRect(), at = v => Math.round(v * d), W = at(r.right + scrollX) - at(r.left + scrollX) - w, H = at(r.bottom + scrollY) - at(r.top + scrollY) - w, big = e.matches('.dash'), n = (big ? 6 : 4) * d;
    let s = e.querySelector(':scope > .outline'); if (!s) { e.insertAdjacentHTML('beforeend', '<svg class="outline" fill="none" aria-hidden="true"><rect/></svg>'); s = e.lastChild; }
    s.setAttribute('width', r.width); s.setAttribute('height', r.height); const q = s.firstChild, set = (k, v) => q.setAttribute(k, v);
    set('transform', `scale(${1 / d})`); set('x', w / 2 + at(r.left + scrollX) - (r.left + scrollX) * d); set('y', w / 2 + at(r.top + scrollY) - (r.top + scrollY) * d); set('width', Math.max(0, W)); set('height', Math.max(0, H)); set('rx', (big ? 16 : 8) * d - w / 2); set('stroke-width', w); set('stroke-dasharray', `${n} ${n}`);
  });
}
addEventListener('resize', outlines);
// Phosphor drawings have different air inside the same box: pull each one out so the drawing itself starts and ends on the card's line
function edges() {
  document.querySelectorAll('.head > svg:first-child, .kh .ib svg, .head > svg.caret:last-child, .foot > svg:last-child').forEach(e => {
    const b = e.getBBox(), k = e.clientWidth / 256; if (!b.width) return;
    if (e.matches(':first-child')) e.style.marginLeft = -b.x * k + 'px'; else e.style.marginRight = (b.x + b.width - 256) * k + 'px';
  });
}
const SLUGS = { progress: ['In progress'], review: ['In review'], paid: ['Paid'], queue: ['Pending'] };
// #tasks-review and #tasks-of-dmytro open the list already filtered, then the address is plain #tasks again
function taskLink(r) {
  const k = r.slice(6); ui.q = ''; ui.tasks = 'List'; ui.f = noFilter();
  if (k === 'late') ui.f.d = ['late']; else if (k.startsWith('of-')) ui.f.u = U(k.slice(3)) ? [k.slice(3)] : []; else ui.f.s = SLUGS[k] || [];
  try { history.replaceState(null, '', '#tasks'); } catch (e) { /* the frame keeps the long address, the page is the same */ }
  return 'tasks';
}
let shown = '';
function render() {
  // without an account only the door is shown; the address waits, so a shared link opens right after it
  if (!AUTH.on) { charts.length = 0; seen.disconnect(); last = null; const a = document.activeElement, id = a && a.id; doorPage(route()); if (id && id.startsWith('d-') && $('#' + id)) $('#' + id).focus({ preventScroll: true }); return; }
  if (DOORS[route()]) try { history.replaceState(null, '', '#dashboard'); } catch (e) { location.hash = 'dashboard'; }
  let r = route(); if (r.startsWith('tasks-')) r = r === shown ? 'tasks' : taskLink(shown = r); else shown = '';
  const [name, id] = [r.split('-')[0], r.split('-').slice(1).join('-')];
  const view = { dashboard: ['Dashboard', dashboard], projects: ['Projects', projects], project: ['Projects', () => project(id)], tasks: ['Tasks', tasks], task: [boss() ? 'Tasks' : 'Dashboard', () => task(id)], payment: ['Payment', payment], team: ['Team', team], activity: ['Activity', activity], finance: ['Finance', () => finance(id)], invoice: ['Payment', () => invoice(id)], person: ['Team', () => person(id)], settings: ['Settings', settings] }[name] || ['Dashboard', dashboard];
  charts.length = 0; seen.disconnect();
  document.body.classList.toggle('fold', S.fold); document.documentElement.lang = S.lang;
  const a = document.activeElement, keep = a && a.id && [a.id, a.selectionStart];
  const y = scrollY; $('#app').innerHTML = sidebar(view[0]) + `<main>${view[1]()}</main>`;
  document.querySelectorAll('.plot').forEach(e => { draw(e); seen.observe(e); });
  edges(); thumbs(); outlines();
  if (keep) { const n = document.getElementById(keep[0]); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(keep[1], keep[1]); } catch (e) { /* not a text field */ } } }
  const h = $('main h1'); document.title = r === 'dashboard' || !h ? tr(S.org.n) : h.textContent;
  scrollTo(0, last === r ? y : 0); last = r;
}
const commit = () => { save(); render(); };
// a link with #demo opens the demo at once, past the login page
function straight() {
  if (route() !== 'demo') return false;
  closeMenu(); while (ui.modal) closeModal(); history.replaceState(null, '', '#dashboard'); openDemo(); return true;
}
addEventListener('hashchange', () => {
  if (straight()) return;
  if (!AUTH.on) { door.err = {}; door.v.pass = door.v.fresh = ''; door.see = false; render(); const i = $('.doorform input'); if (i) i.focus({ preventScroll: true }); return; }
  const r = route(), was = last || '';
  if (r.startsWith('task-')) ui.from = was.startsWith('project-') ? was.slice(8) : was.startsWith('task-') ? ui.from : null;
  closeMenu(); while (ui.modal) closeModal(); render();
});

const calm = matchMedia('(prefers-reduced-motion: reduce)');
// ------------------------------------------------------------ messages: small windows at the bottom right, the newest one is the lowest
const TOAST = { ok: 'seal-check!', info: 'info!', err: 'warning-circle!' };
// undo: puts everything back while the message is on the screen
function toast(title, msg, type = 'ok', undo, back) {
  const box = $('#toast'), e = document.createElement('div'); e.className = 'toast';
  e.innerHTML = `${icon(TOAST[type], 24, type)}<div class="f"><div class="strong cut">${esc(title)}</div><div class="small t2 cut2">${esc(msg)}</div></div>${undo ? `<button type="button" class="btn secondary">${back || tr('Відновити')}</button>` : ''}<button type="button" class="iconbtn" aria-label="${tr('Закрити')}" data-act="closetoast">${icon('x')}</button>`;
  // the same message again takes the place of the old one, and there are never more than three
  const same = [...box.children].find(x => x.textContent === e.textContent); if (same) same.remove();
  while (box.children.length > 2) box.lastChild.remove();
  box.prepend(e); if (undo) e.querySelector('.btn').onclick = () => { e.remove(); undo(); };
  // it waits while the mouse is over it
  let timer; const wait = ms => { clearTimeout(timer); timer = setTimeout(() => e.remove(), ms); };
  e.onmouseenter = () => clearTimeout(timer); e.onmouseleave = () => wait(2000); wait(undo || type === 'err' ? 8000 : 5000);
}
const closeToast = (id, el) => { const e = el && el.closest('.toast'); if (e) e.remove(); else $('#toast').replaceChildren(); };

// ------------------------------------------------------------ the page scrollbar
let held = null; const BAR = 40;
function scrollbar() {
  const b = $('#bar'), t = b.firstChild, d = document.documentElement, H = innerHeight, max = d.scrollHeight - H;
  b.hidden = max < 2;
  const h = BAR, y = max < 2 ? (H - h) / 2 : 8 + (H - 16 - h) * Math.min(1, Math.max(0, scrollY / max));
  t.style.height = h + 'px'; t.style.top = y + 'px';
}
function dragBar(y) { const t = BAR, d = document.documentElement; scrollTo(0, (y - held - 8) / (innerHeight - 16 - t) * (d.scrollHeight - innerHeight)); }
$('#bar').addEventListener('pointerdown', e => {
  if (e.button) return; e.preventDefault(); const r = $('#bar i').getBoundingClientRect(); held = e.clientY >= r.top && e.clientY <= r.bottom ? e.clientY - r.top : r.height / 2;
  e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add('held'); dragBar(e.clientY);
});
$('#bar').addEventListener('pointermove', e => { if (held !== null) dragBar(e.clientY); });
$('#bar').addEventListener('lostpointercapture', e => { held = null; e.currentTarget.classList.remove('held'); });
addEventListener('scroll', scrollbar, { passive: true }); addEventListener('resize', scrollbar);
new ResizeObserver(scrollbar).observe($('#app'));
async function copy(text, title, msg) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { /* blocked */ } t.remove();
  }
  if (ok) toast(title, msg, 'info'); else toast(tr('Не вдалося скопіювати'), text, 'err');
}

// ------------------------------------------------------------ the money path: every change of a task goes through here
const clock = () => TODAY + ', ' + new Date().toTimeString().slice(0, 5);
const mark = (x, on) => { x.on = on; if (on) { x.by = S.me; x.at = clock(); } else { delete x.by; delete x.at; } };
const note = (t, i) => t.log.push([i, S.me, clock()]);
const tell = o => S.feed.unshift({ id: 'f' + Date.now() + Math.random().toString(36).slice(2, 6), u: S.me, when: TODAY, at: Date.now(), unread: true, ...o });
function step(t, s) {
  t.s = s;
  if (s === 'In review') { t.todo.forEach(x => { if (!x.on) mark(x, true); }); note(t, 'arrow-right'); tell({ k: 'review', task: t.id }); }
  if (s === 'Pending') { note(t, 'check-circle'); tell({ k: 'done', task: t.id, to: t.u }); }
  if (s === 'Paid') { t.paidOn = TODAY; note(t, 'seal-check'); tell({ k: 'paid', task: t.id, to: t.u }); }
}
// the result and the comment come from the person who did the work; the owner or the PM only moves the task on
function toReview(t) {
  const was = S, old = JSON.stringify([t.s, t.todo, t.log]), feed = S.feed; S.feed = feed.slice();
  step(t, 'In review'); const news = S.feed[0]; commit();
  toast(tr('Задача на перевірці'), tr(t.t), 'ok', () => {
    if (S !== was || TK(t.id) !== t || t.s !== 'In review') return;
    [t.s, t.todo, t.log] = JSON.parse(old); S.feed = S.feed.filter(f => f !== news); commit();
  }, tr('Відмінити'));
}
function advance(t) {
  if (t.deal) toast(tr('Спершу потрібна згода'), tr('Робота почнеться, коли погоджено ціну й термін'), 'err');
  else if (t.s === 'In progress' && boss()) toReview(t);
  else if (t.s === 'In progress') openModal('submit', { id: t.id });
  else if (!boss()) toast(tr('Це робить менеджер'), tr('Рішення щодо роботи приймає власник або PM'), 'err');
  else if (t.s === 'In review') openModal('accept', { id: t.id });
  else if (t.s === 'Pending') openModal('paid', { u: t.u, ids: [t.id] });
}

// ------------------------------------------------------------ modals
const digits = v => +String(v || '').replace(/[^\d]/g, '');
const money = v => { const n = digits(v); return n ? group(n, S.lang === 'en' ? ',' : ' ') : ''; };
const input = (n, l, ph, o = {}) => { const m = ui.modal, e = m.err[n]; return `<div class="field f${e ? ' bad' : ''}"><label class="label" for="m-${n}">${l}</label><span class="control body"><input id="m-${n}" name="${n}" type="${o.type || 'text'}" value="${esc(m.v[n])}" placeholder="${esc(ph)}" autocomplete="${o.auto || 'off'}" maxlength="${o.max || 80}" ${o.num ? 'inputmode="numeric"' : ''} ${e ? 'aria-invalid="true"' : ''}>${o.cal ? `<button type="button" class="iconbtn" aria-label="${tr('Відкрити календар')}" ${act('cal', n)}>${icon('calendar-blank', 16)}</button>` : ''}</span>${e ? `<span class="small msg">${tr(e)}</span>` : ''}</div>`; };
const select = (n, l, opts) => { const m = ui.modal, o = opts.find(x => x[0] === m.v[n]), e = m.err[n]; return `<div class="field f${e ? ' bad' : ''}"><span class="label">${l}</span><button type="button" class="control body" aria-haspopup="listbox" aria-label="${l}" ${act('select', n)}><span class="f cut ${o ? '' : 'ph'}">${esc(o ? o[1] : tr('Вибери'))}</span>${icon('caret-down', 16, 't2')}</button>${e ? `<span class="small msg">${tr(e)}</span>` : ''}</div>`; };
const area = (n, l, ph) => `<div class="field"><label class="label" for="m-${n}">${l}</label><span class="control body tall"><textarea id="m-${n}" name="${n}" rows="3" placeholder="${esc(ph)}" maxlength="400">${esc(ui.modal.v[n])}</textarea></span></div>`;
// a few short options stand side by side: one click instead of two
const pick = (n, l, opts) => { const m = ui.modal, e = m.err[n]; return `<div class="field f${e ? ' bad' : ''}"><span class="label" id="l-${n}">${l}</span><div class="seg small" role="radiogroup" aria-labelledby="l-${n}">${opts.map(([v, t]) => `<button type="button" role="radio" aria-checked="${m.v[n] === v}" class="${m.v[n] === v ? 'on' : ''}" ${act('pick', n + ':' + v)}>${n === 'pr' && m.v[n] === v ? icon(LEVEL[v][1], 14, LEVEL[v][0]) : ''}${esc(t)}</button>`).join('')}</div>${e ? `<span class="small msg">${tr(e)}</span>` : ''}</div>`; };
const two = (a, b) => `<div class="grid2">${a}${b}</div>`;
const facts = l => `<div class="box">${l.map(([k, v]) => `<div class="row g12"><span class="small t2 f">${k}</span><span class="strong cut">${esc(v)}</span></div>`).join('')}</div>`;
const impact = (left, b) => `<div class="box"><div class="row g8">${icon('chart-donut', 16, 't2')}<span class="small f">${tr('Бюджет після задачі')}</span><span class="strong ${left < 0 ? 'err' : ''}">${tr('{0}', uah(left))}</span></div>${meter(Math.round((b - left) / b * 100))}</div>`;
// a list of people says who does what; hours: how much time each one still has this week
const people = (f, free) => crewIds().filter(f || (() => true)).map(u => [u, U(u).n, { pre: small(u), sub: U(u).role, end: free ? loadOf(u).cap ? spare(loadOf(u)) : `<span class="t2">${tr('Не бере задач')}</span>` : '' }]);
const PAYS = ['Payoneer', 'Wise', 'ФОП, IBAN'].map(x => [x, x]);
const OPTS = {
  p: () => active().map(p => [p.id, p.n]), u: () => people(null, true), pm: () => people(u => U(u).access !== 'Member'),
  pr: () => ['High', 'Medium', 'Low'].map(x => [x, PN[x]]), state: () => [['Active', tr('Активний')], ['Completed', tr('Завершений')]], role: () => [['Member', tr('Учасник')], ['PM', 'PM']], access: () => Object.entries(ACCESS), k: () => KINDS, from: START, per: () => [['год', tr('За годину')], ['міс', tr('За місяць')]],
  first: () => [['', tr('Поки без проєкту')], ...active().map(p => [p.id, p.n])], pay: () => PAYS
};
const KINDS = [['Store', 'Магазин'], ['SaaS', 'Продукт'], ['Ads', 'Реклама'], ['Design', 'Дизайн']];
const need = (m, l) => { m.err = {}; for (const [n, ok, msg] of l) if (!ok) m.err[n] = msg; return !Object.keys(m.err).length; };
const DATE = 'Напиши як 28.12', LATE = 'Цей день уже минув';
const same = (x, old) => x === tr(old) ? old : x; // sample words keep their translation unless they are changed
const later = d => !read(d) || dueN(read(d)) >= dueN(TODAY);
const taskImpact = m => { const p = P(m.v.p); if (!p) return ''; const t = m.v.id && TK(m.v.id), left = fin(p).left + (t && ORDER.indexOf(t.s) > 1 ? t.a : 0) - digits(m.v.a); return impact(left, p.b); };
const firstPm = () => (crewIds().find(u => U(u).access === 'PM') || crewIds().find(u => U(u).access === 'Owner'));

// what the author sees next to the form: the person, a price by their rate and the budget after the task
function taskSide(m) {
  const v = m.v, w = U(v.u), h = digits(v.hr), byRate = w.rate && w.per === 'год' && h ? h * w.rate : 0, p = P(v.p), left = p ? fin(p).left - fin(p).plan - digits(v.a) : 0, x = loadOf(v.u, h ? [{ t: (v.t || '').trim() || 'Нова задача', hr: h, d: read(v.d) || TODAY, fresh: true }] : []);
  return `<div class="box"><div class="row g12">${small(v.u)}${titled(w.n, w.role, 'strong')}</div><div class="row g12"><span class="small t2 f">${h ? tr('Робота на 7 днів із цією задачею') : tr('Робота на 7 днів')}</span><span class="strong none">${tr('{0} з {1}', x.used, hours(x.cap))}</span></div>${loadBar(x)}<div class="row small">${spare(x)}</div><div class="row g12"><span class="small t2 f">${tr('Ставка')}</span><span class="strong">${rate(w)}</span></div>${byRate ? `<div class="row g12"><span class="small t2 f">${tr('{0} за ставкою', hours(h))}</span><span class="strong">${uah(byRate)}</span></div>${byRate === digits(v.a) ? '' : `<button type="button" class="btn secondary fill" ${act('byrate', byRate)}>${tr('Поставити цю ціну')}</button>`}` : ''}</div>
  ${p ? `${taskImpact(m)}${fin(p).plan ? `<div class="row g8 small t2">${icon('info')}<span class="f">${tr('Разом із запланованим лишиться {0}', uah(left))}</span></div>` : ''}` : ''}
  <div class="box">${[[1, v.u === S.me ? tr('Задача одразу в роботі') : tr('{0} отримує сповіщення', first(v.u))], [2, v.u === S.me ? tr('Здаєш роботу на перевірку') : tr('Погоджує умови або пропонує свої')], [3, tr('Після прийняття ціна списується з бюджету')]].map(([n, l]) => `<div class="row g12 top"><span class="num label">${n}</span><span class="small f">${l}</span></div>`).join('')}</div>`;
}

const MODALS = {
  ...MODALS_AUTH, ...MODALS_TPL,
  newproject: {
    t: 'Новий проєкт', s: 'Бюджет обмежує всі задачі всередині', ok: 'Створити проєкт', init: x => { const v = { pm: firstPm(), k: 'Design', from: x.from || '', rows: [] }; if (x.from) applyTpl({ v }); return v; }, on: (m, n) => { if (n === 'from') applyTpl(m); },
    body: m => (S.tpls.length ? select('from', tr('Почати з'), START()) : '') + input('n', tr('Назва проєкту'), tr('Застосунок лояльності')) + two(input('c', tr('Клієнт'), 'Krono Store'), input('end', tr('Дедлайн'), '31.01', { cal: 1 })) + two(input('b', tr('Бюджет, ₴'), '40 000', { num: 1, max: 12 }), select('pm', tr('Веде проєкт'), OPTS.pm())) + select('k', tr('Тип'), KINDS) + tplRows(m) + `<div id="impact">${tplSide(m)}</div>`,
    save(m) {
      const v = m.v; if (!need(m, [['n', (v.n || '').trim(), tr('Дай проєкту назву')], ['c', (v.c || '').trim(), tr('Для кого проєкт?')], ['end', read(v.end), tr('Напиши як 31.01')], ['b', digits(v.b) > 0, tr('Вкажи бюджет')]])) return false;
      const p = { id: 'p' + S.next++, n: v.n.trim(), c: v.c.trim(), b: digits(v.b), k: v.k, pm: v.pm, end: read(v.end), state: 'Active' }, l = v.rows.filter(x => x.on), ask = l.filter(x => x.u !== S.me).length; S.projects.push(p); startTasks(p, l); save(); go('project-' + p.id);
      toast(tr('Проєкт створено'), ask ? count(ask, 'задача чекає згоди виконавця', 'задачі чекають згоди виконавців', 'задач чекають згоди виконавців') : l.length ? nTasks(l.length) : `${tr(p.n)}, ${tr('бюджет {0}', uah(p.b))}`);
    }
  },
  editproject: {
    t: 'Змінити проєкт', s: 'Прийнята робота лишається врахованою', ok: 'Зберегти', init: x => { const p = P(x.id); return { id: p.id, n: tr(p.n), c: tr(p.c), k: p.k, pm: p.pm, b: money(p.b), end: show(p.end), state: p.state }; },
    body: () => input('n', tr('Назва проєкту'), tr('Застосунок лояльності')) + two(input('c', tr('Клієнт'), 'Krono Store'), select('k', tr('Тип'), KINDS)) + two(input('b', tr('Бюджет, ₴'), '40 000', { num: 1, max: 12 }), input('end', tr('Дедлайн'), '31.01', { cal: 1 })) + two(select('pm', tr('Веде проєкт'), OPTS.pm()), pick('state', tr('Стан проєкту'), OPTS.state())),
    save(m) {
      const v = m.v, p = P(v.id), f = fin(p), spent = f.paid + f.q; if (!need(m, [['n', (v.n || '').trim(), tr('Дай проєкту назву')], ['c', (v.c || '').trim(), tr('Для кого проєкт?')], ['b', digits(v.b) > 0 && digits(v.b) >= spent, spent ? tr('Щонайменше {0}, стільки вже прийнято', uah(spent)) : tr('Вкажи бюджет')], ['end', read(v.end), tr('Напиши як 31.01')], ['state', v.state !== 'Completed' || !f.l.some(t => t.s !== 'Paid'), tr('Є ще не оплачені задачі')]])) return false;
      Object.assign(p, { n: same(v.n.trim(), p.n), c: same(v.c.trim(), p.c), k: v.k, pm: v.pm }); p.b = digits(v.b); p.end = read(v.end); p.state = v.state; commit(); toast(p.state === 'Completed' ? tr('Проєкт завершено') : tr('Проєкт збережено'), `${tr(p.n)}, ${tr('бюджет {0}', uah(p.b))}`);
    }
  },
  newtask: {
    t: 'Нова задача', s: 'Виконавець побачить ціну й термін і дасть згоду до початку роботи', ok: m => m.v.u === S.me ? tr('Створити задачу') : tr('Поставити задачу'), wide: 1,
    init(x) {
      const d = !x.id && !x.u && S.draft, us = crewIds(), v = { p: (active()[0] || {}).id, u: us.filter(u => U(u).access === 'Member' && loadOf(u).left > 0).sort((a, b) => loadOf(b).left - loadOf(a).left)[0] || us.find(u => u !== S.me) || S.me, pr: 'Medium', todo: [], files: [], ...(d || {}) };
      if (d) v.draft = true; if (x.id && P(x.id)) v.p = x.id; if (x.u) v.u = x.u;
      if (!P(v.p) || P(v.p).state !== 'Active') v.p = (active()[0] || {}).id; if (!U(v.u) || U(v.u).gone) v.u = S.me;
      return v;
    },
    body(m) {
      const v = m.v;
      return `${v.draft ? `<div class="row g8 small t2">${icon('file-text')}<span class="f">${tr('Це твоя незавершена чернетка')}</span><button type="button" class="linkbtn" data-act="cleardraft">${tr('Почати з чистої')}</button></div>` : ''}<div class="formsplit"><div class="fields">${input('t', tr('Назва задачі'), tr('Мобільне оформлення'))}${area('de', tr('Опис'), tr('Опиши результат'))}
      <div class="field"><span class="label">${tr('Що має бути готово')}</span><div class="box">${v.todo.map((x, i) => `<div class="row g12"><span class="check"></span><span class="body f cut">${esc(x)}</span><button type="button" class="iconbtn" aria-label="${tr('Прибрати')}: ${esc(x)}" ${act('dropitem', 'todo:' + i)}>${icon('x')}</button></div>`).join('')}<div class="todo">${icon('plus', 20, 't2')}<input id="m-item" name="item" class="body" value="${esc(v.item)}" placeholder="${tr('Новий пункт')}" aria-label="${tr('Новий пункт')}" autocomplete="off" maxlength="120"><button type="button" class="linkbtn small" data-act="additem">${tr('Додати')}</button></div></div></div>
      ${two(select('p', tr('Проєкт'), OPTS.p()), select('u', tr('Виконує'), OPTS.u()))}${two(input('hr', tr('Оцінка, годин'), '12', { num: 1, max: 5 }), input('a', tr('Ціна, ₴'), '9 000', { num: 1, max: 12 }))}${two(input('d', tr('Термін'), '28.12', { cal: 1 }), pick('pr', tr('Пріоритет'), OPTS.pr()))}
      ${fileBox(v)}</div>
      <div class="col g16" id="impact">${taskSide(m)}</div></div>`;
    },
    save(m) {
      const v = m.v; if ((v.item || '').trim()) { v.todo.push(v.item.trim()); v.item = ''; } if ((v.link || '').trim()) { const l = v.link.trim(); v.files.push(isUrl(l) ? linked(l) : [l, 'Файл']); v.link = ''; }
      if (!need(m, [['t', (v.t || '').trim(), tr('Дай задачі назву')], ['p', v.p, tr('Спершу створи проєкт')], ['a', digits(v.a) > 0, tr('Вкажи ціну')], ['d', read(v.d) && later(v.d), read(v.d) ? tr(LATE) : DATE]])) return false;
      const w = U(v.u), hr = digits(v.hr) || (w.rate && w.per === 'год' ? Math.max(1, Math.round(digits(v.a) / w.rate)) : 8);
      const t = { id: String(S.next++), t: v.t.trim(), p: v.p, u: v.u, a: digits(v.a), s: 'In progress', d: read(v.d), pr: v.pr, hr, w: [], de: (v.de || '').trim(), todo: v.todo.map(x => ({ x, on: false })), files: v.files, own: true, paidOn: null, log: [], deal: v.u === S.me ? null : 'new' };
      m.done = true; S.draft = null; note(t, 'plus-circle'); S.tasks.push(t); if (t.deal) tell({ k: 'new', task: t.id, to: t.u }); save(); go('task-' + t.id); toast(t.deal ? tr('Задачу поставлено') : tr('Задачу створено'), t.deal ? tr('{0} отримає сповіщення і погодить умови', first(t.u)) : `${t.t}, ${uah(t.a)}`);
    }
  },
  submit: {
    t: 'Здати на перевірку', s: 'Менеджер побачить результат і прийме роботу або поверне', ok: 'Здати роботу', init: x => ({ id: x.id, files: [] }),
    body(m) { const t = TK(m.v.id), n = t.todo.filter(x => x.on).length; return facts([[tr('Задача'), t.t], [tr('Пунктів готово'), t.todo.length ? `${n} ${tr('з')} ${t.todo.length}` : tr('Немає списку')], [tr('Ціна'), uah(t.a)]]) + fileBox(m.v) + area('why', tr('Коментар для перевірки'), tr('На що звернути увагу')); },
    save(m) {
      const v = m.v, t = TK(v.id), l = (v.link || '').trim(); if (l) v.files.push(isUrl(l) ? linked(l, 'Результат') : [l, 'Файл']);
      t.files.push(...v.files); step(t, 'In review'); if ((v.why || '').trim()) tell({ k: 'note', note: v.why.trim(), on: t.id }); commit(); toast(tr('Надіслано на перевірку'), `${tr(t.t)}, ${uah(t.a)}`);
    }
  },
  offer: {
    t: 'Запропонувати інші умови', s: 'Менеджер погодить їх або лишить свої', ok: 'Надіслати', init: x => { const t = TK(x.id); return { id: t.id, a: money(t.a), d: show(t.d) }; },
    body: () => two(input('a', tr('Твоя ціна, ₴'), '9 000', { num: 1, max: 12 }), input('d', tr('Твій термін'), '31.12', { cal: 1 })) + area('why', tr('Чому'), tr('Потрібно більше часу на тестування')),
    save(m) {
      const v = m.v, t = TK(v.id); if (!need(m, [['a', digits(v.a) > 0, tr('Вкажи ціну')], ['d', read(v.d) && later(v.d), read(v.d) ? tr(LATE) : DATE]])) return false;
      t.deal = 'ask'; t.offer = { a: digits(v.a), d: read(v.d), why: (v.why || '').trim() || tr('Без коментаря') }; note(t, 'chat-teardrop-text'); tell({ k: 'ask', task: t.id }); commit(); toast(tr('Пропозицію надіслано'), tr('{0} до {1}', uah(t.offer.a), show(t.offer.d)));
    }
  },
  answer: {
    t: m => tr('{0} пропонує інші умови', first(TK(m.v.id).u)), s: m => TK(m.v.id).offer.why, ok: 'Погодити', alt: ['Лишити свої умови', 'keep'], init: x => ({ id: x.id }),
    body(m) { const t = TK(m.v.id), p = P(t.p); return facts([[tr('Задача'), t.t], [tr('Ціна'), `${uah(t.a)} → ${uah(t.offer.a)}`], [tr('Термін'), `${show(t.d)} → ${show(t.offer.d)}`]]) + impact(fin(p).left - t.offer.a, p.b); },
    save(m) { DO.agree(m.v.id); }
  },
  editperson: {
    t: m => m.v.id === S.me ? tr('Мій профіль') : tr('Змінити людину'), s: 'Роль визначає, що людина бачить', ok: 'Зберегти', init: x => { const m = U(x.u); return { id: x.u, n: tr(m.n), role: tr(m.role), access: m.access, tg: m.tg, rate: m.rate ? money(m.rate) : '', per: m.per || 'год', tags: m.tags.map(t => tr(t)).join(', '), cap: String(m.cap) }; },
    body: m => two(input('n', tr('Ім’я'), tr('Максим Бондар')), input('role', tr('Чим займається'), tr('Розробник'))) + two(input('tg', 'Telegram', '@name'), input('cap', tr('Годин на тиждень'), '40', { num: 1, max: 3 })) + input('tags', tr('Навички через кому'), 'Figma, React', { max: 120 }) + (owner() ? two(input('rate', tr('Ставка, ₴'), '1 400', { num: 1, max: 9 }), pick('per', tr('Період'), OPTS.per())) + pick('access', tr('Доступ'), OPTS.access()) + (m.v.id !== S.me ? `<button type="button" class="linkbtn err" ${act('fire', m.v.id)}>${tr('Закрити доступ')}</button>` : '') : ''),
    save(m) {
      const v = m.v, x = U(v.id), n = (v.n || '').trim(), last = x.access === 'Owner' && crewIds().filter(u => U(u).access === 'Owner').length < 2;
      if (!need(m, [['n', n, tr('Напиши ім’я')], ['access', v.access === 'Owner' || !last, tr('Має лишитися хоча б один власник')]])) return false;
      if (n !== tr(x.n)) Object.assign(x, nameParts(n));
      const old = x.tags; Object.assign(x, { role: same((v.role || '').trim(), x.role), tg: (v.tg || '').trim(), cap: Math.min(80, digits(v.cap)), tags: (v.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 6).map(t => old.find(o => tr(o) === t) || t) });
      if (owner()) Object.assign(x, { rate: digits(v.rate), per: v.per, access: v.access }); commit(); toast(tr('Профіль збережено'), tr(x.n));
    }
  },
  space: {
    t: 'Робочий простір', s: 'Назву видно в меню й на рахунках', ok: 'Зберегти', init: () => ({ n: tr(S.org.n), goal: String(S.org.goal) }),
    body: () => input('n', tr('Назва агенції'), tr('Моя агенція'), { max: 40 }) + input('goal', tr('Ціль маржі, %'), '60', { num: 1, max: 2 }),
    save(m) { const v = m.v; if (!need(m, [['n', (v.n || '').trim(), tr('Напиши назву')], ['goal', digits(v.goal) > 0, tr('Число від 1 до 99')]])) return false; S.org = { n: same(v.n.trim(), S.org.n), goal: digits(v.goal) }; commit(); toast(tr('Простір збережено'), `${tr(S.org.n)}, ${tr('ціль {0}%', S.org.goal)}`); }
  },
  sure: { t: m => m.v.t, s: m => m.v.s, ok: m => m.v.ok, init: x => x, body: m => facts(m.v.l), save(m) { m.v.do(); } },
  edittask: {
    t: 'Змінити задачу', s: 'Ціну можна міняти, доки роботу не прийнято', ok: 'Зберегти', init: x => { const t = TK(x.id); return { id: t.id, t: tr(t.t), de: tr(t.de), p: t.p, u: t.u, a: money(t.a), d: show(t.d), pr: t.pr, hr: hours(t.hr) }; },
    body: m => input('t', tr('Назва задачі'), tr('Мобільне оформлення')) + area('de', tr('Що має бути готово'), tr('Опиши результат')) + two(select('p', tr('Проєкт'), OPTS.p()), select('u', tr('Виконує'), OPTS.u())) + two(input('a', tr('Ціна, ₴'), '9 000', { num: 1, max: 12 }), input('d', tr('Термін'), '28.12', { cal: 1 })) + two(input('hr', tr('Оцінка'), tr('12 год'), { max: 8 }), pick('pr', tr('Пріоритет'), OPTS.pr())) + `<div id="impact">${taskImpact(m)}</div>`,
    save(m) {
      const v = m.v, t = TK(v.id); if (!need(m, [['t', (v.t || '').trim(), tr('Дай задачі назву')], ['a', digits(v.a) > 0, tr('Вкажи ціну')], ['d', read(v.d), DATE], ['hr', parseInt(v.hr, 10) > 0, tr('Напиши як 12 год')]])) return false;
      const again = t.s === 'In progress' && v.u !== S.me && (v.u !== t.u || digits(v.a) !== t.a); // new price or person: ask for consent again
      if (again) { t.deal = 'new'; t.offer = null; tell({ k: 'new', task: t.id, to: v.u }); } else if (v.u === S.me) t.deal = null;
      Object.assign(t, { t: same(v.t.trim(), t.t), de: same((v.de || '').trim(), t.de), p: v.p, u: v.u, a: digits(v.a), d: read(v.d), hr: parseInt(v.hr, 10), pr: v.pr }); note(t, 'pencil-simple'); commit(); toast(tr('Задачу збережено'), again ? tr('{0} має погодити нові умови', first(t.u)) : `${tr(t.t)}, ${uah(t.a)}`);
    }
  },
  return: {
    t: 'Повернути в роботу', s: 'Ціна і бюджет не змінюються', ok: 'Повернути', init: x => ({ id: x.id, d: show(TK(x.id).d) }),
    body: () => input('why', tr('Що змінити'), tr('Додай порожній стан для нового клієнта'), { max: 200 }) + input('d', tr('Новий термін'), '31.12', { cal: 1 }),
    save(m) {
      const v = m.v, t = TK(v.id); if (!need(m, [['why', (v.why || '').trim(), tr('Напиши, що змінити')], ['d', read(v.d), DATE]])) return false;
      t.s = 'In progress'; t.d = read(v.d); t.todo.push({ x: v.why.trim(), on: false }); note(t, 'arrow-u-up-left'); tell({ k: 'note', note: v.why.trim(), on: t.id, to: t.u }); commit(); toast(tr('Повернуто в роботу'), tr('У задачі з’явився новий пункт'), 'info');
    }
  },
  accept: {
    t: 'Прийняти роботу?', s: 'Ціна спишеться з бюджету й одразу стане в чергу на виплату', ok: 'Прийняти', init: x => ({ id: x.id }),
    body: m => { const t = TK(m.v.id), p = P(t.p), f = fin(p), left = f.left - t.a; return facts([[tr('Задача'), t.t], [tr('Виконує'), U(t.u).n], [tr('Ціна'), uah(t.a)], [tr('Маржа'), `${f.margin}% → ${Math.round(left / p.b * 100)}%`]]) + impact(left, p.b); },
    save(m) { const t = TK(m.v.id); step(t, 'Pending'); commit(); toast(tr('Роботу прийнято'), tr('{0} уже в черзі на виплату', uah(t.a))); }
  },
  paid: {
    t: 'Записати оплату?', s: 'Wink записує оплату, але не переказує гроші', ok: 'Записати', init: x => ({ u: x.u, ids: x.ids, d: show(TODAY) }),
    body: m => { const l = m.v.ids.map(TK); return facts([[tr('Кому'), U(m.v.u).n], [tr('Рахунок для виплат'), detail(m.v.u)], [l.length === 1 ? tr('Задача') : tr('Задачі'), l.length === 1 ? l[0].t : nTasks(l.length)], [tr('Сума'), uah(sum(l))]]) + two(input('d', tr('Дата оплати'), '27.12', { cal: 1 }), input('r', tr('Квитанція'), tr('Назва файлу або посилання'))) + `<div class="row g12">${m.v.rf ? thumb(m.v.rf) : icon('paperclip', 20, 't2')}<span class="small t2 f cut">${m.v.rf ? esc(m.v.rf[0]) : tr('Фото або PDF квитанції')}</span><button type="button" class="linkbtn small" data-act="pickfile" data-id="receipt">${tr('Вибрати файл')}</button></div>`; },
    save(m) {
      const v = m.v; if (!need(m, [['d', / Dec$/.test(read(v.d)), tr('День у грудні, як-от 27.12')]])) return false;
      const r = (v.r || '').trim(), rec = v.rf && r === v.rf[0] ? [r, 'Квитанція', '', v.rf[3]] : r ? isUrl(r) ? linked(r, 'Квитанція') : [r, 'Квитанція'] : null;
      const l = v.ids.map(TK), a = sum(l); l.forEach(t => { step(t, 'Paid'); t.paidOn = read(v.d); if (rec) t.files.push(rec); });
      const b = { id: nextBill(), u: v.u, ids: v.ids, d: read(v.d), r: rec ? rec[0] : '', rec, by: S.me }; S.bills.push(b);
      const n = S.news = S.news || {}; n[v.u] = { a: a + (n[v.u] ? n[v.u].a : 0), n: l.length + (n[v.u] ? n[v.u].n : 0) }; if (route() === 'invoice-' + v.u) { save(); go('invoice-' + b.id); } else commit(); toast(tr('Оплату записано'), `${tr(U(v.u).n)}, ${uah(a)}`);
    }
  },
  invite: {
    t: 'Запросити в команду', s: 'Навички і реквізити людина заповнить сама', ok: 'Створити запрошення', init: () => ({ role: 'Member', first: (active()[0] || {}).id || '' }),
    body: m => input('mail', tr('Пошта'), 'maksym@studio.com') + two(pick('role', tr('Роль'), OPTS.role()), select('first', tr('Перший проєкт'), OPTS.first())) + facts(m.v.role === 'PM' ? [[tr('Бачить'), tr('Усі проєкти і бюджети')], [tr('Не бачить'), tr('Налаштування простору')]] : [[tr('Бачить'), tr('Свої задачі і виплати')], [tr('Не бачить'), tr('Бюджети і чужі ставки')]]),
    save(m) {
      const v = m.v, mail = (v.mail || '').trim(); if (!need(m, [['mail', /^\S+@\S+\.\S+$/.test(mail), tr('Перевір адресу пошти')]])) return false;
      const raw = mail.split('@')[0].split(/[._-]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)), n = raw.join(' ') || mail, i = (raw.length > 1 ? raw[0][0] + raw[1][0] : n.slice(0, 2)).toUpperCase();
      S.team['u' + S.next++] = { n, i, s: raw.length > 1 ? `${raw[0]} ${raw[1][0]}.` : n, role: v.role === 'PM' ? tr('Менеджмент проєктів') : tr('Нова людина в команді'), access: v.role, cap: 40, tags: [], tg: '', rate: 0, pay: '', acc: '', pending: true };
      commit(); copy(siteUrl() + '#team', tr('Запрошення створено'), tr('Посилання скопійовано, надішли його: {0}', n));
    }
  },
  paydetails: {
    t: 'Реквізити для виплат', s: 'Їх бачиш ти, власник і PM', ok: 'Зберегти', init: () => ({ pay: me().pay, acc: me().acc }),
    body: m => select('pay', tr('Спосіб'), PAYS) + input('acc', tr('Рахунок для виплат'), 'name@wise.com'),
    save(m) { if (!need(m, [['acc', (m.v.acc || '').trim(), tr('Куди надсилати гроші?')]])) return false; Object.assign(me(), { pay: m.v.pay, acc: m.v.acc.trim() }); commit(); toast(tr('Реквізити збережено'), detail(S.me)); }
  }
};
const GATE = { newproject: 'projects', tpl: 'projects', editproject: 'projects', paid: 'pay', invite: 'invite', offer: 'offer' };
function openModal(k, x = {}) { closeToast();
  closeMenu(); if (GATE[k] && !can(GATE[k])) return toast(tr('Немає дозволу'), tr('Дозволи змінює власник у налаштуваннях'), 'err');
  ui.back = document.activeElement; ui.modal = { k, v: MODALS[k].init(x), err: {} }; drawModal(true);
}
function drawModal(fresh) {
  const m = ui.modal, d = MODALS[m.k], words = x => typeof x === 'function' ? esc(x(m)) : tr(x), at = fresh ? 0 : ($('#layer .scrim') || {}).scrollTop;
  $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><form class="modal${d.wide ? ' wide' : ''}" data-form="modal" role="dialog" aria-modal="true" aria-labelledby="mt" novalidate><div class="row g12"><div class="f"><h2 class="h2" id="mt">${words(d.t)}</h2><p class="small t2">${words(d.s)}</p></div><button type="button" class="iconbtn" aria-label="${tr('Закрити')}" data-act="close">${icon('x', 24)}</button></div><div class="fields">${d.body(m)}</div><div class="row g8 right modalfoot">${d.alt ? btn(tr(d.alt[0]), null, 'secondary', d.alt[1], m.v.id) : btn(tr('Скасувати'), null, 'secondary', 'close')}<button type="submit" class="btn accent">${icon('check-circle', 20)}${words(d.ok)}</button></div></form></div>`;
  $('#app').inert = true; document.body.style.overflow = 'hidden'; if (at) $('#layer .scrim').scrollTop = at;
  thumbs();
  if (fresh) ($('#layer input:not([type=file])') || $('#layer [type=submit]')).focus({ preventScroll: true });
}
function closeModal() {
  if (ui.modal && ui.modal.under) { ui.modal = ui.modal.under; return drawModal(true); }
  const m = ui.modal, v = m && m.v; ui.modal = null;
  if (m && m.k === 'newtask' && !m.done && ['t', 'de', 'a'].some(k => (v[k] || '').trim())) { S.draft = v; save(); toast(tr('Чернетку збережено'), tr('Відкрий «Нова задача», щоб продовжити'), 'info'); }
  $('#layer').innerHTML = ''; $('#app').inert = false; document.body.style.overflow = ''; if (ui.back && ui.back.isConnected) ui.back.focus({ preventScroll: true }); }

// ------------------------------------------------------------ search over everything
function palette() {
  closeMenu(); ui.back = document.activeElement; ui.modal = { k: 'palette', v: {}, err: {} };
  $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="modal palette" role="dialog" aria-modal="true" aria-label="${tr('Пошук')}"><label class="search body" style="height:40px">${icon('magnifying-glass')}<input id="find" placeholder="${tr('Проєкти, задачі, люди й рахунки')}" aria-label="${tr('Пошук')}" autocomplete="off"></label><div id="found" class="col g4"></div></div></div>`;
  $('#app').inert = true; found(''); $('#find').focus();
}
const PAGES = () => [boss() && ['finance-budgets', 'folder', 'Бюджети'], boss() && ['finance-margin', 'trend-up', 'Маржа'], ['payment', 'wallet', 'Виплати'], ['activity', 'bell', 'Активність'], owner() && ['settings', 'gear-six', 'Налаштування']].filter(Boolean);
function found(q) {
  q = q.trim().toLowerCase(); const has = (...s) => !q || s.map(x => tr(x)).join(' ').toLowerCase().includes(q), row = (h, i, a, b, c = '') => `<a class="mi" href="#${h}" data-act="close">${i}<span class="body f cut">${esc(a)}</span><span class="small t2 cut">${esc(b)}</span>${c}</a>`;
  const mineP = active().filter(p => boss() || S.tasks.some(t => t.p === p.id && t.u === S.me));
  const l = [...mineP.filter(p => has(p.n, p.c)).slice(0, 4).map(p => row('project-' + p.id, pic(p, 16), p.n, p.c)), ...mine().filter(t => has(t.t, P(t.p).n)).slice(0, 6).map(t => row('task-' + t.id, icon('kanban'), t.t, SN[t.s])), ...crewIds().filter(u => has(U(u).n, U(u).role)).slice(0, 5).map(u => row('person-' + u, icon('users-three'), U(u).n, U(u).role)), ...(q ? (boss() ? S.bills : S.bills.filter(b => b.u === S.me)).filter(b => has(b.id, 'Рахунок', U(b.u).n)).slice(0, 3).map(b => row('invoice-' + b.id, icon('receipt'), tr('Рахунок {0}', b.id), U(b.u).n)) : []), ...(q ? PAGES() : []).filter(x => has(x[2])).map(([h, i, l]) => row(h, icon(i), l, tr('Сторінка')))].slice(0, 9);
  $('#found').innerHTML = l.join('') || tr('<div class="small t2 none-row">Нічого не знайдено</div>'); const f = $('#found .mi'); if (f) f.classList.add('on');
}

// ------------------------------------------------------------ drop-down menus
let menuOf = null;
function menu(el, items, o = {}) { closeToast();
  if (menuOf === el) return closeMenu(); closeMenu(); menuOf = el;
  const m = $('#menu'), r = el.getBoundingClientRect();
  m.innerHTML = `<div class="drop${items.some(x => x.who) ? ' who' : ''}" role="menu" style="position:fixed;visibility:hidden;${o.fit ? `width:${items.some(x => x.who) ? Math.min(innerWidth - 16, Math.max(r.width, 384)) : r.width}px;min-width:0` : ''}">${items.map((x, i) => x.cap ? `<div class="label decor" style="padding:8px 8px 0">${esc(x.cap)}</div>` : `<button type="button" role="menuitem" class="mi body${x.on ? ' on' : ''}${x.danger ? ' danger' : ''}" data-mi="${i}">${x.i ? icon(x.i) : ''}${x.who ? `${x.who.pre}<span class="col f"><span class="cut">${esc(x.l)}</span><span class="small t2 cut">${esc(x.who.sub)}</span></span><span class="small none end">${x.who.end}</span>` : `<span class="f cut">${esc(x.l)}</span>`}${x.on ? icon('check') : x.who ? '<i></i>' : ''}</button>`).join('')}</div>`;
  const d = m.firstChild, h = d.offsetHeight, w = d.offsetWidth, up = r.bottom + 4 + h > innerHeight && r.top - 4 - h > 0;
  d.style.top = (up ? r.top - 4 - h : Math.min(r.bottom + 4, innerHeight - h - 8)) + 'px'; d.style.left = Math.max(8, Math.min(o.left ? r.left : r.right - w, innerWidth - w - 8)) + 'px'; d.style.visibility = '';
  d.onclick = e => { const b = e.target.closest('[data-mi]'); if (b) { closeMenu(); items[b.dataset.mi].do(); } };
  const f = d.querySelector('.on') || d.querySelector('.mi'); if (f) f.focus({ preventScroll: true });
}
// a month to pick a date from; the workspace lives around New Year 2027
function calendar(el, name) {
  if (menuOf === el) return closeMenu(); closeMenu(); menuOf = el;
  const paid = ui.modal.k === 'paid', now = read(ui.modal.v[name]) || TODAY; let mo = dayN(now) < 190 ? 12 + MONTHS.indexOf(now.split(' ')[1]) : MONTHS.indexOf(now.split(' ')[1]);
  const paint = () => {
    const y = 2026 + Math.floor(mo / 12), k = mo % 12, shift = (new Date(y, k, 1).getDay() + 6) % 7, n = new Date(y, k + 1, 0).getDate(), r = el.closest('.control').getBoundingClientRect();
    $('#menu').innerHTML = `<div class="drop cal" role="dialog" aria-label="${tr('Календар')}" style="position:fixed"><div class="row g8"><button type="button" class="iconbtn" data-m="-1" aria-label="${tr('Попередній місяць')}" ${paid || mo <= 11 ? 'disabled' : ''}>${icon('caret-left', 20)}</button><span class="strong f" style="text-align:center">${tr(FULL[k])} ${y}</span><button type="button" class="iconbtn" data-m="1" aria-label="${tr('Наступний місяць')}" ${paid || mo >= 17 ? 'disabled' : ''}>${icon('caret-right', 20)}</button></div><div class="days small">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(d => `<span class="t2">${tr(d)}</span>`).join('')}${'<span></span>'.repeat(shift)}${Array.from({ length: n }, (_, i) => { const d = `${i + 1} ${MONTHS[k]}`, off = paid ? dueN(d) > dueN(TODAY) : dueN(d) < dueN(TODAY); return `<button type="button" data-d="${d}" class="${d === now ? 'on' : ''}${d === TODAY ? ' today' : ''}" ${off ? 'disabled' : ''}>${i + 1}</button>`; }).join('')}</div></div>`;
    const d = $('#menu').firstChild, h = d.offsetHeight, w = d.offsetWidth; d.style.top = (r.bottom + 4 + h > innerHeight ? Math.max(8, r.top - 4 - h) : r.bottom + 4) + 'px'; d.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    d.onclick = e => {
      e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) { mo += +b.dataset.m; return paint(); }
      ui.modal.v[name] = show(b.dataset.d); delete ui.modal.err[name]; closeMenu(); drawModal(); const i = $('#m-' + name); if (i) i.focus({ preventScroll: true });
    };
  };
  paint();
}
const FULL = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
function closeMenu() { if (menuOf) { $('#menu').innerHTML = ''; if (menuOf.isConnected) menuOf.focus({ preventScroll: true }); menuOf = null; } }
function finish(p) {
  if (p.state === 'Active' && S.tasks.some(t => t.p === p.id && t.s !== 'Paid')) return toast(tr('Ще не можна завершити'), tr('Є ще не оплачені задачі'), 'err');
  p.state = p.state === 'Active' ? 'Completed' : 'Active'; commit(); toast(p.state === 'Active' ? tr('Проєкт знову активний') : tr('Проєкт завершено'), p.n);
}
// a project leaves together with its tasks, news and payout history; the message lets it come back
function dropProject(p) {
  const old = { projects: S.projects, tasks: S.tasks, arch: S.arch, feed: S.feed, bills: S.bills }, was = S, ids = new Set(S.tasks.concat(S.arch).filter(t => t.p === p.id).map(t => t.id)), stay = t => t.p !== p.id;
  S.billNo = +nextBill().slice(2) - 1;
  S.projects = S.projects.filter(x => x !== p); S.tasks = S.tasks.filter(stay); S.arch = S.arch.filter(stay); S.feed = S.feed.filter(f => !ids.has(f.task) && !ids.has(f.on));
  S.bills = S.bills.map(b => b.ids.some(i => ids.has(i)) ? { ...b, ids: b.ids.filter(i => !ids.has(i)) } : b).filter(b => b.ids.length);
  ui.f.p = ui.f.p.filter(x => x !== p.id); save(); go('projects');
  let back = false; setTimeout(() => { if (!back && S === was) dropFiles(true); }, 15000);
  toast(tr('Проєкт видалено'), p.n, 'info', () => {
    if (S !== was) return; back = true;
    for (const k in old) S[k] = old[k].concat(S[k].filter(x => !old[k].some(y => y.id === x.id)));
    save(); go('project-' + p.id);
  });
}
function archive(t) {
  if (ORDER.indexOf(t.s) > 1) return toast(tr('Не вдалося архівувати'), tr('Прийнята робота лишається в бюджеті проєкту'), 'err');
  S.tasks = S.tasks.filter(x => x !== t); S.feed = S.feed.filter(f => f.task !== t.id && f.on !== t.id); S.arch.push(t); save(); if (route() === 'task-' + t.id) go('tasks'); else render(); toast(tr('Задачу архівовано'), t.t, 'info');
}

// ------------------------------------------------------------ everything that can be pressed
// a fresh state keeps the language and the folded menu
function restart(x, title, msg) { const f = S.fold, l = S.lang; S = fill(x); S.fold = f; S.lang = l; ui.f = noFilter(); ui.q = ''; save(); go('dashboard'); toast(title, msg, 'info'); }
function empt() { const x = seed(), k = owner() ? S.me : Object.keys(S.team).find(u => U(u).access === 'Owner'); return { ...x, me: k, team: { [k]: S.team[k] }, projects: [], tasks: [], feed: [], blank: true, tpls: S.tpls, org: S.org, perm: S.perm, next: S.next }; }
let pickFor = '';
$('#pick').addEventListener('change', e => {
  const l = [...e.target.files], f = l[0]; e.target.value = ''; if (!f) return;
  if (pickFor === 'import') return f.text().then(s => { const x = JSON.parse(s); if (x.v !== 2 || !Array.isArray(x.tasks) || !Array.isArray(x.projects) || !x.team[x.me]) throw 0; x.tasks.forEach(t => { t.a = +t.a || 0; t.hr = +t.hr || 8; }); return unpackFiles(x.files || {}).then(() => { delete x.files; restart(x, tr('Дані відновлено'), f.name); }); }).catch(() => toast(tr('Не вдалося прочитати файл'), tr('Потрібна копія, збережена у Wink'), 'err'));
  addFiles(l, pickFor);
});
// where: a task, the open form, or 'receipt'
function addFiles(l, where) {
  const m = ui.modal, x = (where === 'receipt' ? l.slice(0, 1) : l.slice(0, 20)).map(stored).filter(Boolean); if (!x.length) return;
  if (m && m.k === 'paid') { m.v.rf = x[0]; m.v.r = x[0][0]; return drawModal(); }
  if (m && m.v.files && m.k !== 'view') { m.v.files.push(...x); return drawModal(); }
  const t = TK(where); if (m || !t) return;
  t.files.push(...x); x.forEach(f => tell({ k: 'file', file: f, on: t.id, to: S.me === t.u ? '' : t.u })); commit(); toast(tr('Додано до задачі'), x.length === 1 ? x[0][0] : tr('Файлів: {0}', x.length), 'info');
}
// files can be dropped anywhere on a task page or on an open form
const dropPlace = () => !AUTH.on ? '' : ui.modal ? (ui.modal.v.files && ui.modal.k !== 'view') || ui.modal.k === 'paid' ? 'new' : '' : route().startsWith('task-') && TK(route().slice(5)) && (boss() || TK(route().slice(5)).u === S.me) ? route().slice(5) : '';
const withFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragover', e => { if (!withFiles(e)) return; e.preventDefault(); const p = dropPlace(); e.dataTransfer.dropEffect = p ? 'copy' : 'none'; document.body.classList.toggle('dropping', !!p); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', e => { document.body.classList.remove('dropping'); if (!withFiles(e)) return; e.preventDefault(); const p = dropPlace(); if (p) addFiles([...e.dataTransfer.files], p); });
// the filtered list comes into view and its rows step in, so the eye goes to what has changed
function showResult() {
  const e = $('.result'); if (!e) return; const r = e.getBoundingClientRect(), rows = document.querySelectorAll('#tasklist .tr:not(.th), #tasklist .dash');
  if (r.bottom > innerHeight * .6 || r.top < 0) scrollTo({ top: scrollY + r.top - Math.min(320, innerHeight * .3), behavior: calm.matches ? 'auto' : 'smooth' });
  if (!calm.matches) rows.forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: Math.min(i, 8) * 30, easing: 'ease-out', fill: 'backwards' }));
}
const DO = {
  ...DO_AUTH, ...DO_TPL,
  stage(k) { const on = ui.f.s.join() === SLUGS[k].join(); ui.f = { ...ui.f, s: on ? [] : SLUGS[k] }; render(); const b = $(`.filters [data-id="${k}"]`); if (b) b.focus({ preventScroll: true }); showResult(); },
  pick(x) { const [n, v] = x.split(':'), m = ui.modal; m.v[n] = v; delete m.err[n]; drawModal(); const b = $(`#layer [data-id="${x}"]`); if (b) b.focus({ preventScroll: true }); },
  openfile(x) { const [id, i] = x.split(':'); view(TK(id).files, +i, id); }, openfeed(id) { const f = S.feed.find(x => x.id === id), t = TK(f.on), n = t ? t.files.findIndex(x => x[0] === f.file[0] && (!f.file[3] || x[3] === f.file[3])) : -1; if (n >= 0) view(t.files, n, t.id); else view([f.file], 0); },
  openreceipt(id) { view([bill(id).rec], 0); }, preview(i) { view(ui.modal.v.files, +i); },
  viewto(i) { ui.modal.v.i = +i; drawView(); }, viewstep(d) { const v = ui.modal.v; v.i = (v.i + +d + v.files.length) % v.files.length; drawView(); }, savefile,
  unfile() { const v = ui.modal.v, x = v.files[v.i], t = TK(v.task); t.files.splice(v.i, 1); closeModal(); commit(); toast(tr('Файл прибрано'), x[0], 'info'); },
  pickfile(id) { pickFor = id || 'new'; $('#pick').accept = id === 'receipt' ? 'image/*,.pdf' : ''; $('#pick').multiple = id !== 'receipt'; $('#pick').click(); }, import() { pickFor = 'import'; $('#pick').accept = '.json'; $('#pick').multiple = false; $('#pick').click(); },
  cal: (n, el) => calendar(el, n),
  additem() { const v = ui.modal.v, x = (v.item || '').trim(); if (x) { v.todo.push(x); v.item = ''; drawModal(); } $('#m-item').focus({ preventScroll: true }); },
  dropitem(x) { const [k, i] = x.split(':'); ui.modal.v[k].splice(+i, 1); drawModal(); },
  byrate(n) { ui.modal.v.a = money(n); delete ui.modal.err.a; drawModal(); }, cleardraft() { S.draft = null; save(); ui.modal.v = MODALS.newtask.init({}); ui.modal.err = {}; drawModal(true); },
  take(id) { const t = TK(id), tg = t.u !== S.me; t.deal = null; t.offer = null; note(t, tg ? 'handshake' : 'lightning'); tell({ k: 'take', task: id, to: tg ? t.u : '' }); commit(); toast(tr('Задача в роботі'), `${tr(t.t)}, ${tr('до {0}', show(t.d))}`); },
  agree(id) { const t = TK(id); t.a = t.offer.a; t.d = t.offer.d; t.deal = null; t.offer = null; note(t, 'handshake'); tell({ k: 'agree', task: id, to: t.u }); commit(); toast(tr('Умови погоджено'), `${tr(t.t)}, ${uah(t.a)}`); },
  keep(id) { const t = TK(id); t.deal = 'new'; t.offer = null; note(t, 'x-circle'); tell({ k: 'keep', task: id, to: t.u }); if (ui.modal) closeModal(); commit(); toast(tr('Умови лишили без змін'), tr('{0} має дати згоду', first(t.u)), 'info'); },
  viewas: id => become(TK(id).u, 'task-' + id),
  joined(u) { delete U(u).pending; commit(); toast(tr('Людина в команді'), tr(U(u).n)); },
  fire(u) {
    const m = U(u), n = S.tasks.filter(t => t.u === u && t.s !== 'Paid').length; if (n) return toast(tr('Є незавершені задачі'), tr('Спершу оплати їх або передай іншій людині'), 'err');
    openModal('sure', { t: tr('Закрити доступ?'), s: tr('Історія задач і рахунки залишаться'), ok: tr('Закрити доступ'), l: [[tr('Людина'), m.n], [tr('Доступ'), ACCESS[m.access]]], do() { m.gone = true; save(); go('team'); toast(tr('Доступ закрито'), tr(m.n), 'info'); } });
  },
  perm(x) { const [a, k] = x.split(':'); S.perm[a][k] = !S.perm[a][k]; commit(); },
  restore(id) { const t = S.arch.find(x => x.id === id); if (!P(t.p)) return toast(tr('Проєкту вже немає'), tr(t.t), 'err'); S.arch = S.arch.filter(x => x !== t); S.tasks.push(t); commit(); toast(tr('Задачу повернуто'), tr(t.t)); },
  erase(id) { const t = S.arch.find(x => x.id === id); openModal('sure', { t: tr('Видалити назавжди?'), s: tr('Повернути задачу вже не вийде'), ok: tr('Видалити'), l: [[tr('Задача'), t.t], [tr('Сума'), uah(t.a)]], do() { S.arch = S.arch.filter(x => x !== t); commit(); toast(tr('Задачу видалено'), tr(t.t), 'info'); } }); },
  resetdata: () => { if (!isDemo()) return; dropFiles(); restart(seed(), tr('Тестові дані відновлено'), tr('Усе додане вручну видалено')); },
  blank: () => openModal('sure', { t: tr('Почати з порожнього?'), s: tr('Збережи копію, якщо поточні дані потрібні'), ok: tr('Очистити'), l: [[tr('Проєкти'), String(S.projects.length)], [tr('Задачі'), nTasks(S.tasks.length)]], do() { const x = empt(); dropFiles(); restart(x, tr('Простір порожній'), tr('Почни з першого проєкту')); } }),
  async export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...S, files: await packFiles() })], { type: 'application/json' })); a.download = 'wink-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(tr('Копію збережено'), 'wink-data.json', 'info'); },
  // a frame may silently block printing: then say where it works
  print() { let ok = false; const f = () => { ok = true; }; addEventListener('beforeprint', f, { once: true }); try { window.print(); } catch (e) { /* blocked */ } setTimeout(() => { removeEventListener('beforeprint', f); if (!ok) toast(tr('Тут друк недоступний'), tr('Відкрий сайт із папки на комп’ютері'), 'err'); }, 400); },
  go: id => go(id), task: id => go('task-' + id), project: id => go('project-' + id),
  lang(k) { S.lang = AUTH.lang = k; saveAuth(); closeToast(); commit(); },
  sub() { ui.sub = !ui.sub; render(); const b = $('.twist'); if (b) b.focus(); },
  fold() { S.fold = !S.fold; save(); document.body.classList.toggle('fold', S.fold); },
  palette, close: closeModal, scrim: (id, el, e) => { if (e.target === el) closeModal(); }, closetoast: closeToast,
  tabprojects(t) { ui.projects = t; render(); }, tabtasks(t) { ui.tasks = t; render(); }, tabteam(t) { ui.team = t; render(); }, tabfeed(t) { ui.feed = t; render(); }, tabfinance: t => go('finance-' + t),
  person: u => go('person-' + u), bill: id => go('invoice-' + id), taskfor: u => openModal('newtask', { u }), editperson: u => openModal('editperson', { u }), editspace: () => openModal('space'), offer: id => openModal('offer', { id }), answer: id => openModal('answer', { id }),
  nofilter() { ui.f = noFilter(); ui.q = ''; render(); },
  newproject: () => openModal('newproject'), newtask: id => openModal('newtask', { id }), editproject: id => openModal('editproject', { id }), invite: () => openModal('invite'), paydetails: () => openModal('paydetails'),
  askacc: u => copy(tr('Привіт! Додай, будь ласка, рахунок для виплат у Wink: {0}', siteUrl()), tr('Прохання скопійовано'), tr('Надішли його людині в Telegram')),
  review: id => advance(TK(id)), approve: id => openModal('accept', { id }), return: id => openModal('return', { id }),
  pay: id => openModal('paid', { u: TK(id).u, ids: [id] }), payperson: u => openModal('paid', { u, ids: queue().filter(t => t.u === u).map(t => t.id) }),
  todo(x) { const [id, i] = x.split(':'), t = TK(id); mark(t.todo[i], !t.todo[i].on); commit(); },
  copylink: id => copy(taskUrl(id), tr('Посилання скопійовано'), TK(id).t), copy: t => copy(t, tr('Скопійовано'), t), invitelink: () => copy(siteUrl() + '#team', tr('Запрошення скопійовано'), tr('Надішли його людині в Telegram')),
  invoice(id) { const v = invoiceOf(id), u = v.u, l = v.l; copy([`${tr('Рахунок {0}', v.id)}, ${show(v.d)}`, `${tr('Кому:')} ${tr(U(u).n)}`, `${tr('Реквізити:')} ${detail(u)}`, '', ...l.map(t => `${tr(t.t)} (${tr(P(t.p).n)}): ${uah(t.a)}`), '', `${tr('Разом:')} ${uah(sum(l))}`].join('\n'), tr('Рахунок скопійовано'), `${tr(U(u).n)}, ${uah(sum(l))}`); },
  dismiss(id) { S.feed.find(f => f.id === id).unread = false; commit(); }, readtask(id) { const f = S.feed.find(x => x.id === id); f.unread = false; save(); go('task-' + f.on); }, readall() { feedOf().filter(fresh).forEach(f => { f.unread = false; }); commit(); },
  persontasks(u) { ui.f = { ...noFilter(), u: boss() ? [u] : [] }; go('tasks'); },
  select(n, el) { const m = ui.modal; menu(el, OPTS[n]().map(([v, l, who]) => ({ l, who, on: v === m.v[n], do() { m.v[n] = v; delete m.err[n]; if (MODALS[m.k].on) MODALS[m.k].on(m, n); drawModal(); const b = $(`#layer [data-id="${n}"]`); if (b) b.focus(); } })), { fit: 1, left: 1 }); },
  projectmenu(id, el) { const p = P(id); menu(el, [{ l: p.state === 'Active' ? 'Завершити проєкт' : 'Зробити активним', i: p.state === 'Active' ? 'check-circle' : 'arrow-u-up-left', do: () => finish(p) }, { l: 'Зберегти як шаблон', i: 'stack', do: () => DO.savetpl(id) }, owner() && { l: 'Видалити проєкт', i: 'trash', danger: 1, do: () => DO.dropproject(id) }].filter(Boolean)); },
  dropproject(id) { const p = P(id), f = fin(p), n = S.tasks.concat(S.arch).filter(t => t.p === id).length; openModal('sure', { t: tr('Видалити проєкт?'), s: tr('Разом із задачами, файлами й історією виплат'), ok: tr('Видалити'), l: [[tr('Проєкт'), p.n], [tr('Задачі'), nTasks(n)], f.q && [tr('Прийнято, але не виплачено'), uah(f.q)], f.paid && [tr('Виплачено, зникне зі звітів'), uah(f.paid)]].filter(Boolean), do: () => dropProject(p) }); },
  taskmenu(id, el) { const t = TK(id); menu(el, [route() !== 'task-' + id && { l: 'Відкрити', i: 'eye', do: () => go('task-' + id) }, boss() && ORDER.indexOf(t.s) < 2 && { l: 'Змінити задачу', i: 'pencil-simple', do: () => openModal('edittask', { id }) }, boss() && t.s === 'In progress' && { l: 'Перенести термін', i: 'calendar-blank', do: () => DO.newdate(id) }, { l: 'Копіювати посилання', i: 'link', do: () => DO.copylink(id) }, boss() && { l: 'Архівувати', i: 'archive', danger: 1, do: () => archive(t) }].filter(Boolean)); },
  filemenu(id, el) { const f = S.feed.find(x => x.id === id); menu(el, [{ l: 'Переглянути', i: 'eye', do: () => DO.openfeed(id) }, { l: 'Відкрити задачу', i: 'kanban', do: () => go('task-' + f.on) }, { l: 'Копіювати назву', i: 'copy', do: () => copy(f.file[0], tr('Скопійовано'), f.file[0]) }]); },
  filter() { ui.facets = !ui.facets; render(); const c = $('.facets'); $('[data-act=filter]').focus({ preventScroll: true }); if (c) { const r = c.getBoundingClientRect(); if (r.bottom > innerHeight) scrollTo({ top: scrollY + r.top - 96, behavior: calm.matches ? 'auto' : 'smooth' }); } },
  // several values of one card add up, different cards narrow each other
  facet(x) {
    const i = x.indexOf(':'), k = x.slice(0, i), v = x.slice(i + 1), l = ui.f[k], at = [...document.querySelectorAll('.facet .panel')].map(e => e.scrollTop);
    ui.f = { ...ui.f, [k]: l.includes(v) ? l.filter(y => y !== v) : (k === 's' ? ORDER.filter(y => y === v || l.includes(y)) : [...l, v]) }; render();
    document.querySelectorAll('.facet .panel').forEach((e, n) => { e.scrollTop = at[n]; }); const b = $(`.facets [data-id="${x}"]`); if (b) b.focus({ preventScroll: true });
  },
  usermenu(id, el) {
    menu(el, [{ l: 'Мій профіль', i: 'user', do: () => go('person-' + S.me) }, owner() && { l: 'Налаштування', i: 'gear-six', do: () => go('settings') }, { cap: 'Дивитися як' }, ...crewIds().filter(u => !U(u).pending).map(u => ({ l: `${tr(U(u).s)} · ${tr(ACCESS[U(u).access])}`, on: u === S.me, do: () => become(u) })), { cap: 'Мова' }, ...[['uk', tr('Українська')], ['en', 'English']].map(([k, l]) => ({ l, on: S.lang === k, do: () => DO.lang(k) })), { cap: 'Акаунт' }, isDemo() && { l: 'Скинути тестові дані', i: 'arrow-u-up-left', danger: 1, do: () => DO.resetdata() }, { l: isDemo() ? 'Вийти з демо' : 'Вийти', i: 'sign-out', do: leave }].filter(Boolean), { left: 1 });
  }
};
function become(u, to = 'dashboard') {
  S.me = u; ui.f = noFilter(); ui.q = ''; save(); go(to); const n = (S.news || {})[u];
  if (n) { toast(tr('Оплата надійшла'), tr('{0} на {1}, {2}', uah(n.a), tr(me().pay).split(',')[0], nTasks(n.n))); delete S.news[u]; save(); }
}
// a press next to the text of a field, on its icon or edge, still goes to the field
document.addEventListener('mousedown', e => {
  const w = e.target.closest('.control, .todo, .search'); if (!w || e.target.closest('input, textarea, button, a')) return;
  const i = w.querySelector('input, textarea'); if (i) { e.preventDefault(); i.focus(); }
});
document.addEventListener('click', e => {
  if (menuOf && !e.target.closest('#menu') && !menuOf.contains(e.target)) { closeMenu(); }
  const ok = e.target.closest('[type=submit]'); if (ok) { e.preventDefault(); return send(ok.closest('form')); }
  const el = e.target.closest('[data-act]'), a = e.target.closest('a'); if (!el || (a && el.contains(a) && a !== el)) return;
  if (!el.disabled) DO[el.dataset.act](el.dataset.id, el, e);
});
// forms are handled by hand: a sandboxed frame blocks the browser's own submit
document.addEventListener('submit', e => e.preventDefault());
function send(f) {
  if (f.dataset.form === 'door') return knock(f);
  if (f.dataset.form === 'modal') { const m = ui.modal, d = MODALS[m.k]; const was = ui.back; if (d.save(m, f) === false) { drawModal(); const b = $('#layer .bad input, #layer .bad button'); if (b) b.focus(); } else if (ui.modal === m) { ui.back = was; closeModal(); } }
  if (f.dataset.form === 'file') {
    const v = f.querySelector('input').value.trim(), t = TK(f.dataset.id); if (!v) return;
    t.files.push(isUrl(v) ? linked(v) : [v, 'Файл']); commit(); toast(tr('Додано до задачі'), v, 'info');
  }
  if (f.dataset.form === 'todo') { const v = f.querySelector('input').value.trim(); if (v) { TK(f.dataset.id).todo.push({ x: v, on: false }); commit(); } }
}
document.addEventListener('input', e => {
  const i = e.target;
  if (i.id === 'tasksearch') { ui.q = i.value; $('#tasklist').innerHTML = tasksBody(); outlines(); return; }
  if (i.id === 'find') return found(i.value);
  if (i.id === 'todonew' || i.id === 'filenew' || i.type === 'file' || !ui.modal) return;
  if (i.inputMode === 'numeric') { i.value = money(i.value); }
  const cellAt = i.name.split(':'); if (cellAt[2]) ui.modal.v.rows[cellAt[1]][cellAt[2]] = i.value; else if (i.name) ui.modal.v[i.name] = i.value; const x = $('#impact'), m = ui.modal;
  if (x) x.innerHTML = m.k === 'newtask' ? taskSide(m) : m.v.rows ? tplSide(m) : taskImpact(m);
});
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!ui.modal && AUTH.on) palette(); return; }
  if (e.key === '/' && !typing && !ui.modal && $('#tasksearch')) { e.preventDefault(); return $('#tasksearch').focus(); }
  if (ui.modal && ui.modal.k === 'view' && ui.modal.v.files.length > 1 && /^Arrow(Left|Right)$/.test(e.key) && !/VIDEO|AUDIO/.test(e.target.tagName)) { e.preventDefault(); return DO.viewstep(e.key === 'ArrowRight' ? 1 : -1); }
  if (e.key === 'Escape') { if (menuOf) closeMenu(); else if (ui.modal) closeModal(); return; }
  const list = menuOf ? [...document.querySelectorAll('#menu .mi')] : ui.modal && ui.modal.k === 'palette' ? [...document.querySelectorAll('#found .mi')] : null;
  if (list && list.length && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const n = list.findIndex(x => menuOf ? x === document.activeElement : x.classList.contains('on')), k = (n + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; if (menuOf) list[k].focus(); else list.forEach((x, j) => x.classList.toggle('on', j === k)); return; }
  if (e.key === 'Enter' && e.target.id === 'find') { const x = $('#found .on'); if (x) x.click(); return; }
  if (e.key === 'Enter' && e.target.id === 'm-item') { e.preventDefault(); return DO.additem(); }
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.closest('form')) { e.preventDefault(); return send(e.target.closest('form')); }
  if (e.key === 'Enter' && e.target.matches('[role=link][data-act]')) e.target.click();
});

// names of the folded menu stand outside its scrolling part, so they are placed by hand
document.addEventListener('mouseover', e => { const n = S.fold && e.target.closest('.nav-item'); if (n) n.querySelector('.tip').style.top = n.getBoundingClientRect().top + 'px'; });

// ------------------------------------------------------------ board: drag a card one step forward, or back from review
let drag = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.kc'); if (!c) return; drag = c.dataset.id; e.dataTransfer.setData('text/plain', drag); e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag'); });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.drag, .over').forEach(x => x.classList.remove('drag', 'over')); });
document.addEventListener('dragover', e => { const c = e.target.closest('.colk'); if (!drag || !c) return; e.preventDefault(); document.querySelectorAll('.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); });
document.addEventListener('drop', e => {
  const c = e.target.closest('.colk'); if (!drag || !c) return; e.preventDefault(); const t = TK(drag), a = ORDER.indexOf(t.s), b = ORDER.indexOf(c.dataset.col);
  if (b === a + 1) advance(t); else if (a === 1 && b === 0 && boss()) openModal('return', { id: t.id }); else if (a !== b) toast(tr('Лише один крок за раз'), tr('Задача йде в наступну колонку або назад із перевірки'), 'err');
});
if (stale) dropFiles(true);
if (!straight()) render();
