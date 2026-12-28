// ------------------------------------------------------------ work that is late: only while it is in the hands of the person who does it
const lateWords = t => tr('Прострочено на {0}', count(lateBy(t), 'день', 'дні', 'днів'));
const dueMeta = t => lateBy(t) ? meta('calendar-x!', show(t.d), 'err') : meta('calendar-blank', show(t.d));
const lateLine = t => lateBy(t) ? `<div class="row g8 small err">${icon('calendar-x!')}<span class="f cut">${lateWords(t)}</span></div>` : '';
const lateList = () => mine().filter(lateBy);
// on the task page: what can be done about it, ask in Telegram or agree on another day
function lateCard(t) {
  if (!lateBy(t)) return '';
  const self = t.u === S.me, move = btn(tr('Перенести термін'), 'calendar-blank', 'secondary', 'newdate', t.id);
  return card(`${icon('calendar-x!', 24, 'err')}${titled(lateWords(t), tr('Термін був {0}', longDay(t.d)))}`, '', `<div class="row g8 taskfoot latefoot">${self ? '' : btn(tr('Скопіювати нагадування'), 'copy', 'primary', 'nag', t.id)}${boss() ? move : btn(tr('Попросити новий термін'), 'copy', 'secondary', 'askdate', t.id)}</div>`);
}

// ------------------------------------------------------------ templates: a set of tasks with prices; days are counted from the day the project is created
const tplPeople = u => U(u) && !U(u).gone ? u : S.me;
const tplTasks = l => count(l.length, 'задача', 'задачі', 'задач');
const nDays = n => count(n, 'день', 'дні', 'днів');
const TPL = id => S.tpls.find(x => x.id === id);
const kindIcon = (k, size = 24) => icon((KIND[k] || ['stack'])[0], size, (KIND[k] || [0, 't2'])[1]);
function templates() {
  const mini = (k, v, c = '') => `<div class="mini"><span class="small t2">${k}</span><span class="h3 cut ${c}">${v}</span></div>`;
  const one = x => {
    const all = sum(x.l), mg = Math.round((x.b - all) / x.b * 100);
    return `<section class="card"><div class="head">${kindIcon(x.k)}${titled(x.n, `${tplTasks(x.l)} · ${nDays(x.days)}`)}<button type="button" class="iconbtn" aria-label="${tr('Меню шаблону')}" ${act('tplmenu', x.id)}>${icon('dots-three', 24)}</button></div>
    <div class="row g8">${mini(tr('Бюджет'), uah(x.b))}${mini(tr('На задачі'), uah(all))}${mini(tr('Маржа'), mg + '%', mg < 35 ? 'warn' : '')}</div>
    <div class="panel tpllist">${x.l.map(t => `<div class="row g12">${small(tplPeople(t.u))}<span class="body f cut">${esc(t.t)}</span><span class="small t2 none">${tr('{0}-й день', t.day)}</span><span class="strong none tplsum">${uah(t.a)}</span></div>`).join('')}</div>
    ${btn(tr('Створити проєкт'), 'plus-circle', 'primary', 'usetpl', x.id, true)}</section>`;
  };
  const hint = empty('stack', tr('Збережи вдалий проєкт'), tr('Відкрий проєкт, натисни «⋯» і вибери «Зберегти як шаблон». Задачі, ціни й терміни перейдуть сюди.'));
  return `<div class="grid2" style="align-items:start">${S.tpls.map(one).join('')}${S.tpls.length % 2 ? `<div style="align-self:stretch">${hint}</div>` : hint}</div>`;
}
// a finished or running project turned into a template: the first due task is a week after the start
function fromProject(p) {
  const l = S.tasks.filter(t => t.p === p.id).sort((a, b) => dueN(a.d) - dueN(b.d)), from = l.length ? dayAt(l[0].d) - 7 : dayAt(TODAY);
  return { n: tr(p.n), k: p.k, b: money(p.b), days: String(Math.max(1, dayAt(p.end) - from)), rows: l.map(t => ({ t: tr(t.t), de: t.de, a: money(t.a), hr: String(t.hr), pr: t.pr, u: t.u, day: String(dayAt(t.d) - from), todo: t.todo.map(x => x.x) })) };
}
const tcell = (i, k, l, ph, num) => { const m = ui.modal, n = `rows:${i}:${k}`, e = m.err[n]; return `<span class="field${e ? ' bad' : ''}"><span class="control body"><input id="m-${n}" name="${n}" value="${esc(m.v.rows[i][k])}" placeholder="${esc(ph)}" aria-label="${l}" autocomplete="off" maxlength="${num ? 9 : 80}" ${num ? 'inputmode="numeric"' : ''} ${e ? 'aria-invalid="true"' : ''}></span></span>`; };
const whoBtn = (i, u) => `<button type="button" class="whobtn" aria-haspopup="listbox" aria-label="${tr('Виконує')}: ${esc(U(u).n)}" title="${esc(U(u).n)}" ${act('rowwho', i)}>${small(u)}${icon('caret-down', 14, 't2')}</button>`;
// the sum under the list follows what is being typed or switched off
function tplSide(m) {
  const l = (m.v.rows || []).filter(x => x.on !== false), b = digits(m.v.b), all = l.reduce((s, x) => s + digits(x.a), 0);
  if (!l.length || !b) return '';
  return `<div class="box"><div class="row g12"><span class="small t2 f">${tplTasks(l)}</span><span class="strong">${uah(all)}</span></div><div class="row g12"><span class="small t2 f">${tr('Лишиться від бюджету')}</span><span class="strong ${all > b ? 'err' : ''}">${uah(b - all)} · ${Math.round((b - all) / b * 100)}%</span></div></div>`;
}
const START = () => [['', tr('Порожній проєкт')], ...S.tpls.map(x => [x.id, x.n])];
// a chosen template fills the form; every value can still be changed
function applyTpl(m) {
  const v = m.v, x = TPL(v.from); if (!x) { v.rows = []; return; }
  m.err = {}; Object.assign(v, { k: x.k, b: money(x.b), end: show(addDays(x.days)), rows: x.l.map(t => ({ ...t, u: tplPeople(t.u), a: money(t.a), on: true })) });
}
const tplRows = m => m.v.rows && m.v.rows.length ? `<div class="field"><span class="label">${tr('Задачі з шаблону')}</span><div class="box">${m.v.rows.map((x, i) => `<div class="row g12 tplrow${x.on ? '' : ' off'}"><button type="button" class="row g12 f" role="checkbox" aria-checked="${x.on}" ${act('rowon', i)}><span class="check${x.on ? ' on' : ''}">${x.on ? icon('check', 14) : ''}</span><span class="col f"><span class="body cut">${esc(x.t)}</span><span class="small t2">${tr('до {0}', show(addDays(x.day)))} · ${uah(digits(x.a))}</span></span></button>${whoBtn(i, x.u)}</div>`).join('')}</div></div>` : '';
// the tasks of a new project; everyone but the author has to agree first, as with any other task
function startTasks(p, rows) {
  rows.forEach(x => {
    const t = { id: String(S.next++), t: x.t, p: p.id, u: x.u, a: digits(x.a), s: 'In progress', d: addDays(x.day), pr: x.pr, hr: x.hr, w: [], de: x.de || '', todo: x.todo.map(y => ({ x: y, on: false })), files: [], own: true, paidOn: null, log: [], deal: x.u === S.me ? null : 'new' };
    note(t, 'plus-circle'); S.tasks.push(t); if (t.deal) tell({ k: 'new', task: t.id, to: t.u });
  });
}

const MODALS_TPL = {
  tpl: {
    t: m => m.v.id ? tr('Змінити шаблон') : tr('Новий шаблон'), s: 'Дні рахуються від створення проєкту', ok: 'Зберегти шаблон', wide: 1,
    init: x => { const t = x.id && TPL(x.id); return x.p ? fromProject(P(x.p)) : t ? { id: t.id, n: tr(t.n), k: t.k, b: money(t.b), days: String(t.days), rows: t.l.map(y => ({ ...y, t: tr(y.t), was: y.t, u: tplPeople(y.u), a: money(y.a), hr: String(y.hr), day: String(y.day) })) } : { k: 'Design', rows: [newRow()] }; },
    body: m => two(input('n', tr('Назва шаблону'), tr('Лендинг')), select('k', tr('Тип'), KINDS)) + two(input('b', tr('Бюджет, ₴'), '40 000', { num: 1, max: 12 }), input('days', tr('Тривалість, днів'), '30', { num: 1, max: 3 }))
      + `<div class="field"><span class="label">${tr('Задачі')}</span><div class="box tpledit"><div class="tplcells small t2 tplhead"><span>${tr('Назва')}</span><span>${tr('Ціна, ₴')}</span><span>${tr('Годин')}</span><span>${tr('День')}</span><span>${tr('Виконує')}</span><span></span></div>${m.v.rows.map((x, i) => `<div class="tplcells">${tcell(i, 't', tr('Назва задачі'), tr('Назва задачі'))}${tcell(i, 'a', tr('Ціна, ₴'), tr('Ціна, ₴'), 1)}${tcell(i, 'hr', tr('Годин'), tr('Годин'), 1)}${tcell(i, 'day', tr('День'), tr('День'), 1)}${whoBtn(i, x.u)}<button type="button" class="iconbtn" aria-label="${tr('Прибрати')}: ${esc(x.t)}" ${act('rowdrop', i)}>${icon('x')}</button></div>`).join('')}<button type="button" class="row g8 small addrow" data-act="rowadd">${icon('plus-circle', 20)}${tr('Додати задачу')}</button></div></div><div id="impact">${tplSide(m)}</div>`,
    save(m) {
      const v = m.v; v.rows = v.rows.filter(x => (x.t || '').trim() || digits(x.a)); if (!v.rows.length) v.rows.push(newRow());
      if (!need(m, [['n', (v.n || '').trim(), tr('Дай шаблону назву')], ['b', digits(v.b) > 0, tr('Вкажи бюджет')], ['days', digits(v.days) > 0, tr('Вкажи кількість днів')], ...v.rows.flatMap((x, i) => [[`rows:${i}:t`, (x.t || '').trim(), 1], [`rows:${i}:a`, digits(x.a) > 0, 1]])])) return false;
      const old = v.id && TPL(v.id), l = v.rows.map(x => ({ t: x.was ? same(x.t.trim(), x.was) : x.t.trim(), de: x.de || '', u: x.u, a: digits(x.a), hr: digits(x.hr) || 8, pr: x.pr || 'Medium', day: digits(x.day) || digits(v.days), todo: x.todo || [] })).sort((a, b) => a.day - b.day);
      const x = { id: v.id || 't' + S.next++, n: old ? same(v.n.trim(), old.n) : v.n.trim(), k: v.k, b: digits(v.b), days: Math.max(digits(v.days), ...l.map(t => t.day)), l };
      if (old) S.tpls[S.tpls.indexOf(old)] = x; else S.tpls.unshift(x);
      ui.projects = 'Templates'; save(); go('projects'); toast(tr('Шаблон збережено'), `${tr(x.n)}, ${tplTasks(l)}`);
    }
  },
  newdate: {
    t: 'Перенести термін', s: 'Нова дата з’явиться в задачі й історії', ok: 'Перенести', init: x => ({ id: x.id, d: show(addDays(3)) }),
    body: m => facts([[tr('Задача'), TK(m.v.id).t], [tr('Термін був'), show(TK(m.v.id).d)]]) + `<div class="seg small" role="group" aria-label="${tr('Новий термін')}">${[[1, tr('Завтра')], [3, tr('За 3 дні')], [7, tr('За тиждень')]].map(([n, l]) => { const on = read(m.v.d) === addDays(n); return `<button type="button" aria-pressed="${on}" class="${on ? 'on' : ''}" ${act('setday', n)}>${l}</button>`; }).join('')}</div>` + input('d', tr('Новий термін'), '31.12', { cal: 1 }),
    save(m) {
      const v = m.v, t = TK(v.id); if (!need(m, [['d', read(v.d) && later(v.d), read(v.d) ? tr(LATE) : DATE]])) return false;
      t.d = read(v.d); note(t, 'calendar-blank'); tell({ k: 'date', task: t.id, to: t.u }); commit(); toast(tr('Термін перенесено'), `${tr(t.t)}, ${tr('до {0}', show(t.d))}`);
    }
  }
};
const newRow = () => ({ t: '', a: '', hr: '', day: '', u: firstPm(), pr: 'Medium', de: '', todo: [] });
const DO_TPL = {
  late() { ui.f = { ...ui.f, d: ui.f.d.length ? [] : ['late'] }; render(); const b = $('.facets [data-act=late]'); if (b) b.focus({ preventScroll: true }); },
  newdate: id => openModal('newdate', { id }), setday(n) { ui.modal.v.d = show(addDays(+n)); ui.modal.err = {}; drawModal(); $(`#layer [data-act=setday][data-id="${n}"]`).focus({ preventScroll: true }); },
  nag: id => { const t = TK(id); copy(tr('Привіт! Задача «{0}» мала бути готова {1}. Коли зможеш здати? {2}', tr(t.t), show(t.d), taskUrl(id)), tr('Нагадування скопійовано'), tr('Надішли його людині в Telegram')); },
  askdate: id => { const t = TK(id); copy(tr('Привіт! Не встигаю із задачею «{0}», термін був {1}. Можна перенести? {2}', tr(t.t), show(t.d), taskUrl(id)), tr('Прохання скопійовано'), tr('Надішли його менеджеру в Telegram')); },
  newtpl: () => openModal('tpl'), savetpl: p => openModal('tpl', { p }), usetpl: id => openModal('newproject', { from: id }),
  tplmenu(id, el) { menu(el, [{ l: 'Змінити', i: 'pencil-simple', do: () => openModal('tpl', { id }) }, { l: 'Видалити', i: 'trash', danger: 1, do: () => DO.droptpl(id) }]); },
  droptpl(id) { const x = TPL(id), i = S.tpls.indexOf(x), was = S; S.tpls.splice(i, 1); commit(); toast(tr('Шаблон видалено'), x.n, 'info', () => { if (S !== was) return; S.tpls.splice(i, 0, x); commit(); }); },
  rowon(i) { const x = ui.modal.v.rows[i]; x.on = !x.on; drawModal(); $(`#layer [data-act=rowon][data-id="${i}"]`).focus({ preventScroll: true }); },
  rowwho(i, el) { const x = ui.modal.v.rows[i]; menu(el, OPTS.u().map(([u, l, who]) => ({ l, who, on: u === x.u, do() { x.u = u; drawModal(); const b = $(`#layer [data-act=rowwho][data-id="${i}"]`); if (b) b.focus({ preventScroll: true }); } })), { fit: 1 }); },
  rowdrop(i) { ui.modal.v.rows.splice(+i, 1); ui.modal.err = {}; drawModal(); $('.addrow').focus({ preventScroll: true }); },
  rowadd() { const r = ui.modal.v.rows; r.push(newRow()); drawModal(); document.getElementById(`m-rows:${r.length - 1}:t`).focus(); }
};
