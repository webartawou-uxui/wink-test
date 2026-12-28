// ------------------------------------------------------------ small pieces, one function per Figma component
// every text on the page goes through esc, so sample data is translated here too
const esc = s => String(s == null ? '' : tr(s)).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// 'folder' is the regular weight, 'folder!' the fill weight
const icon = (n, size = 16, c = '') => { const f = n.endsWith('!'); return `<svg class="${c}" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${PH[f ? n.slice(0, -1) : n][f ? 1 : 0]}</svg>`; };
const act = (a, id) => `data-act="${a}"${id === undefined ? '' : ` data-id="${esc(id)}"`}`;
const btn = (l, i, kind, a, id, fill) => `<button type="button" class="btn ${kind}${fill ? ' fill' : ''}" ${act(a, id)}>${i ? icon(i, 20) : ''}${esc(l)}</button>`;
const badge = (l, c, i) => `<span class="badge label ${c}">${icon(i)}${esc(l)}</span>`;
const status = s => badge(SN[s], STATUS[s].c, STATUS[s].i + '!');
const LEVEL = { High: ['orange', 'arrow-up'], Medium: ['t1', 'equals'], Low: ['t2', 'arrow-down'] };
// a task whose price is not agreed yet says so instead of its status
const state = t => t.deal === 'new' ? badge(tr('Чекає згоди'), 't2', 'handshake!') : t.deal === 'ask' ? badge(tr('Інші умови'), 'warn', 'chat-teardrop-text!') : status(t.s);
const priority = l => badge(PN[l], ...LEVEL[l]);
const chip = (t, c, i) => `<span class="chip small ${c}">${i ? icon(i, 14) : ''}${esc(t)}</span>`;
const change = d => !d[0] ? '' : chip(typeof d[0] === 'string' ? d[0] : uah(d[0]), d[1], d[2] > 0 ? 'arrow-up' : 'arrow-down');
const pic = (p, size = 24, c = 't1') => icon((KIND[p.k] || ['stack'])[0], size, c);
const small = u => `<span class="av sm label">${esc(U(u).i)}</span>`;
const avatar = u => `<span class="av h3">${esc(U(u).i)}</span>`;
// whoever does the task is named: two bare circles made people guess which one gets the money
const doer = u => `<span class="row g8 doer">${crew([u])}<span class="small cut">${esc(first(u))}</span></span>`;
const crew = l => `<span class="crew">${[...new Set(l)].slice(0, 3).map(u => `<span class="av sm label" title="${esc(U(u).n)}">${esc(U(u).i)}</span>`).join('')}</span>`;
const meta = (i, t, c = '') => `<span class="meta small ${c}">${icon(i)}${esc(t)}</span>`;
const titled = (t, s, cls = 'h3') => `<div class="f"><div class="${cls} cut t1">${esc(t)}</div>${s ? `<div class="small cut t2">${esc(s)}</div>` : ''}</div>`;
const line = '<div class="line"></div>';
const meter = used => { const n = Math.max(1, Math.min(20, Math.round(used / 5))); return `<div class="meter" role="img" aria-label="${tr('Використано {0}%', used)}">${Array.from({ length: 20 }, (_, i) => `<i class="${i < n ? used > 100 ? 'bad' : 'on' : ''}"></i>`).join('')}</div>`; };
const tabs = (l, on, a) => `<div class="tabs" role="tablist">${l.map(([t, i, name]) => `<button type="button" role="tab" aria-selected="${t === on}" class="tab strong${t === on ? ' on' : ''}" ${act(a, t)}>${icon(i + (t === on ? '!' : ''))}${tr(name)}</button>`).join('')}</div>`;
const crumb = (l, href) => `<a class="crumb small" href="${href}">${icon('caret-left')}${esc(l)}</a>`;
const pagehead = (t, s, ...b) => `<header class="row g24 between pagehead"><div class="col g4 f"><h1 class="display cut">${esc(t)}</h1><p class="body t2 cut">${esc(s)}</p></div><div class="row g8 none">${b.filter(Boolean).join('')}</div></header>`;
const heading = (l, r) => `<div class="row g16 sechead"><h2 class="h2 f">${l}</h2>${r ? `<span class="small t2">${r}</span>` : ''}</div>`;
const card = (head, body, foot = '', cls = '') => `<section class="card ${cls}"><div class="head">${head}</div>${body}${foot}</section>`;
const foot = (l, href, before = '') => `<a class="foot" href="${href}">${before}<span class="small cut f">${esc(l)}</span>${icon('caret-right', 16, 't1')}</a>`;
const legend = (c, l, v) => `<div class="row g8 small"><i style="width:8px;height:8px;border-radius:9px;background:var(--${c})"></i><span class="t2 f">${l}</span><span>${v}</span></div>`;
const info = (i, k, v) => `<div class="row g12">${icon(i, 20, 't2')}<span class="small t2 f">${k}</span><span class="strong">${esc(v)}</span></div>`;
const empty = (i, t, m, b) => `<div class="dash"><div class="inner">${icon(i, 32, 't2')}<div class="col g4"><div class="h3">${t}</div><div class="small t2">${m}</div></div>${b || ''}</div></div>`;

function stat(m, lay, href, cap, period) {
  const val = `<div class="col g4 words"><div class="row g8"><span class="h1">${m.val || uah(m.now)}</span>${change(m.d)}</div><div class="small t2">${cap}</div></div>`;
  // '@review' makes the card a filter of the list below, any other address makes it a link
  const stage = href[0] === '@' && href.slice(1), on = stage && ui.f.s.join() === SLUGS[stage].join();
  return `<${stage ? `button type="button" aria-pressed="${on}" ${act('stage', stage)}` : `a href="${href}"`} class="card stat${on ? ' on' : ''}"><div class="head">${icon(m.i, 20, m.c)}<span class="strong f cut">${tr(m.l)}</span><span class="small t2">${lay === 'Compact' ? tr('Груд.') : period || tr('Грудень')}</span>${stage ? `<span class="check one${on ? ' on' : ''}"></span>` : icon('caret-right', 16, 'caret')}</div><div class="panel f${lay === 'Wide' ? ' widepanel' : ''}">${val}${lay === 'Wide' ? chart(m, 96, 258) : chart(m, stage ? 56 : 80)}</div></${stage ? 'button' : 'a'}>`;
}
function stepper(s) {
  const k = ORDER.indexOf(s);
  return `<div class="steps">${ORDER.map((l, j) => { const c = j === k ? STATUS[s].h : j < k ? 't1' : ''; return `<div class="step"><div class="tk">${icon(STATUS[l].i + (j <= k ? '!' : ''), 20, c || 'decor')}${j < ORDER.length - 1 ? `<i class="${j < k ? 'done' : ''}"></i>` : ''}</div><div class="small cut ${c || 't2'}">${tr(SN[l])}</div></div>`; }).join('')}</div>`;
}
const taskMeta = t => `<div class="row g16">${priority(t.pr)}${dueMeta(t)}${meta('clock', hours(t.hr), 'f')}${doer(t.u)}</div>`;

// ------------------------------------------------------------ cards with a task
// the one next step this person can take with the task: [words, icon, action]
function nextStep(t) {
  if (t.deal === 'new') return t.u === S.me ? ['Взяти в роботу', 'lightning', 'take'] : null;
  if (t.deal === 'ask') return boss() ? ['Відповісти', 'chat-teardrop-text', 'answer'] : null;
  const a = STATUS[t.s].act; if (!a) return null;
  return a[2] === 'review' ? (boss() || t.u === S.me ? a : null) : a[2] === 'pay' ? (can('pay') ? a : null) : boss() ? a : null;
}
// a white button is your own move, an outlined one is somebody else's step that you can record for them
const mine2do = (t, a) => t.u === S.me || a[2] !== 'review';
function kcard(t) {
  // paid work needs only a trace: what, how much, when and to whom
  if (t.s === 'Paid') return `<div class="kc done" draggable="true" data-act="task" data-id="${t.id}" tabindex="0" role="link" aria-label="${esc(t.t)}"><div class="strong cut2">${esc(t.t)}</div><div class="row g8"><span class="col f"><span class="strong">${uah(t.a)}</span><span class="small t2">${show(t.paidOn)}</span></span>${crew([t.u])}</div></div>`;
  const a = nextStep(t);
  return `<div class="kc" draggable="true" data-act="task" data-id="${t.id}" tabindex="0" role="link" aria-label="${esc(t.t)}"><div class="row g8">${pic(P(t.p), 16)}<span class="small t2 f cut">${esc(P(t.p).c)}</span></div>
    <div class="col g4"><div class="strong cut2">${esc(t.t)}</div><div class="small t2 cut2">${esc(t.de)}</div></div>
    <div class="row g8"><span class="h3 f cut">${uah(t.a)}</span>${priority(t.pr)}</div>${line}
    <div class="row g8">${meta('calendar-blank', show(t.d))}${meta('clock', hours(t.hr), 'f')}${doer(t.u)}</div>${lateLine(t)}${t.deal ? `<div class="row g8 small ${t.deal === 'ask' ? 'warn' : 't2'}">${icon(t.deal === 'ask' ? 'chat-teardrop-text!' : 'handshake!')}<span class="f cut">${t.deal === 'ask' ? tr('Інші умови') : tr('Чекає згоди')}</span></div>` : ''}${a ? btn(a[0], a[1], mine2do(t, a) ? 'primary' : 'secondary', a[2], t.id, true) : ''}</div>`;
}
const table = l => `<div class="tablewrap"><div class="table"><div class="tr th label"><span>${tr('Задача')}</span><span>${tr('Виконує')}</span><span>${tr('Пріоритет')}</span><span>${tr('Термін')}</span><span>${tr('Час')}</span><span>${tr('Статус')}</span><span>${tr('Сума')}</span><span></span></div>${l.map(t => `<div class="tr" data-act="task" data-id="${t.id}" tabindex="0" role="link" aria-label="${esc(t.t)}"><div class="row g12">${pic(P(t.p))}${titled(t.t, P(t.p).n, 'strong')}</div><div class="row g8">${small(t.u)}<span class="body cut">${esc(U(t.u).s)}</span></div><div>${priority(t.pr)}</div><div class="row g8 ${lateBy(t) ? 'err' : 't2'} body"${lateBy(t) ? ` title="${lateWords(t)}"` : ''}>${icon(lateBy(t) ? 'calendar-x!' : 'calendar-blank')}${show(t.d)}</div><div class="row g8 t2 body">${icon('clock')}${hours(t.hr)}</div><div>${state(t)}</div><span class="h3">${uah(t.a)}</span><button type="button" class="iconbtn" aria-label="${tr('Меню задачі')}" ${act('taskmenu', t.id)}>${icon('dots-three', 24)}</button></div>`).join('') || tr('<div class="none-row small t2">Нічого не знайдено. Зміни фільтр або пошук.</div>')}</div></div>`;
// what a project card shows of its tasks: the nearest due dates, then work that waits for its payment; paid tasks only when nothing else is left
function nearest(l, max = 3) {
  const due = (a, b) => dueN(a.d) - dueN(b.d), open = l.filter(t => t.s === 'In progress' || t.s === 'In review').sort(due), rest = open.concat(l.filter(t => t.s === 'Pending').sort(due));
  return (rest.length ? rest : l.slice().sort((a, b) => dayAt(b.paidOn || b.d) - dayAt(a.paidOn || a.d))).slice(0, max);
}
// a status icon, not a square: nothing can be ticked here, the row opens the task
const taskLine = t => `<a class="row g12 taskline" href="#task-${t.id}">${icon(STATUS[t.s].i + '!', 20, STATUS[t.s].h)}<span class="body f cut ${t.s === 'Paid' ? 't2' : ''}">${esc(t.t)}</span><span class="small ${lateBy(t) ? 'err' : 't2'}">${t.s === 'In progress' ? tr('До {0}', show(t.d)) : tr(SN[t.s])}</span><span class="strong ${t.s === 'Paid' ? 't2' : ''}">${uah(t.a)}</span></a>`;

function projectCard(p) {
  const f = fin(p), l = boss() ? f.l : f.l.filter(t => t.u === S.me), people = f.l.flatMap(t => [t.u, ...t.w]);
  const mini = (k, v, c = '') => `<div class="mini"><span class="small t2">${k}</span><span class="h3 cut ${c}">${v}</span></div>`;
  return `<section class="card clickable" data-act="project" data-id="${p.id}"><div class="head">${pic(p)}${titled(p.n, `${tr(p.c)} · ${tr('до {0}', show(p.end))}`)}</div>
    ${boss() ? `<div class="panel widepanel"><div class="col g4 words" style="align-items:flex-start"><div class="h1">${uah(f.left)}</div><div class="small t2">${tr('Лишилося з {0}', uah(p.b))}</div>${chip(tr('Використано {0}%', f.used), f.used > 100 ? 'err' : 't1')}</div>${chart(burn(p), 96, 258)}</div>
    <div class="row g8">${mini(tr('Оплачено'), uah(f.paid))}${mini(tr('У черзі'), uah(f.q))}${mini(tr('Маржа'), f.margin + '%', f.margin < 35 ? 'warn' : '')}</div>` : `<div class="panel" style="flex-direction:row;gap:8px;align-items:center">${icon('lock-simple', 16, 't2')}<span class="small t2 f">${tr('Бюджет і маржу бачать лише власник і')} PM</span></div>`}
    <div class="panel g12" style="gap:12px">${nearest(l).map(taskLine).join('') || tr('<span class="small t2">Задач ще немає</span>')}</div>${foot(tr('Усі задачі: {0}', l.length), '#project-' + p.id, people.length ? crew(people) : '')}</section>`;
}

const FEED = { review: ['eye!', 'blueT', 'info'], note: ['chat-teardrop-text!', 'pinkT', 'pinkL'], file: ['file-text!', 'violetT', 'violetL'], queue: ['wallet!', 'amberT', 'warn'], paid: ['seal-check!', 'greenT', 'ok'], done: ['check-circle!', 'border', 't1'], new: ['plus-circle!', 'border', 't1'], take: ['lightning!', 'blueT', 'info'], ask: ['chat-teardrop-text!', 'amberT', 'warn'], agree: ['handshake!', 'greenT', 'ok'], keep: ['x-circle!', 'border', 't1'], date: ['calendar-blank!', 'border', 't1'] };
const SAID = { review: 'Задача на перевірку', note: 'Нотатка до задачі', file: 'Новий файл', queue: 'Задача в черзі на виплату', paid: 'Задачу оплачено', done: 'Роботу прийнято', new: 'Нова задача, чекає згоди', take: 'Задачу взято в роботу', ask: 'Запропоновано інші умови', agree: 'Нові умови погоджено', keep: 'Умови лишили без змін', date: 'Термін перенесено' };
// what this person sees in the feed; news addressed to someone else is not theirs to read
const feedOf = () => boss() ? S.feed : S.feed.filter(f => { const t = TK(f.task || f.on); return t && t.u === S.me; });
const fresh = f => f.unread && f.u !== S.me && (f.to ? f.to === S.me : boss());
const ago = f => { if (!f.at) return show(tr(f.when)); const m = Math.floor((Date.now() - f.at) / 6e4); return m < 1 ? tr('щойно') : m < 60 ? tr('{0} хв тому', m) : m < 1440 ? tr('{0} год тому', Math.floor(m / 60)) : show(f.when); };
function feedItem(f, last) {
  const [i, bg, c] = FEED[f.k], t = TK(f.task || f.on);
  const what = f.note ? `<div class="about" style="display:block"><p class="body" style="overflow-wrap:anywhere">${esc(f.note)}</p></div>`
    : f.file ? `<div class="about"><button type="button" class="row g12 f" ${act('openfeed', f.id)}>${thumb(f.file)}${titled(f.file[0], f.file[1], 'small')}</button><button type="button" class="iconbtn" aria-label="${tr('Меню файлу')}" ${act('filemenu', f.id)}>${icon('dots-three', 20)}</button></div>`
    : t ? `<a class="about" href="#task-${t.id}">${pic(P(t.p))}${titled(t.t, f.u === t.u ? uah(t.a) : `${uah(t.a)} · ${tr(U(t.u).s)}`, 'small')}</a>` : '';
  return `<div class="fitem"><div class="rail"><b style="background:var(--${bg});color:var(--${c})">${icon(i, 20)}</b>${last ? '' : '<i></i>'}</div><div class="bodyc"><div><div class="row g8"><span class="strong cut">${esc(U(f.u).n)}</span><span class="small t2 f cut">${esc(ago(f))}</span>${fresh(f) ? '<i class="unread"></i>' : ''}</div><div class="small t2 cut">${esc(f.note && t ? tr('Нотатка: {0}', tr(t.t)) : SAID[f.k])}</div></div>${what}${f.note && fresh(f) ? `<div class="row g4">${t ? btn(tr('Відкрити'), null, 'primary', 'readtask', f.id) : ''}${btn(tr('Приховати'), null, 'ghost', 'dismiss', f.id)}</div>` : ''}</div></div>`;
}
// where the money goes: whoever pays copies every field into the bank, the person checks and changes their own; b: the invoice it stands on
function payCard(u, b) {
  const m = U(u), self = u === S.me, l = b ? b.done ? [] : b.l : queue().filter(t => t.u === u), last = S.bills.filter(x => x.u === u).pop(), acc = tr(m.acc || '');
  const field = (k, v, raw) => { const w = `<span class="col f"><span class="small t2">${k}</span><span class="strong wrap">${esc(v)}</span></span>`; return raw ? `<button type="button" class="row g12 copyrow" ${act('copy', raw)} aria-label="${tr('Копіювати')}: ${esc(v)}">${w}${icon('copy', 20, 't2')}</button>` : `<div class="row g12">${w}</div>`; };
  const head = `${icon(/IBAN/.test(m.pay) ? 'bank' : 'credit-card', 24, 't1')}${titled(m.pay || tr('Не вказано'), tr('Реквізити для виплат'))}`;
  const edit = kind => btn(acc ? tr('Змінити реквізити') : tr('Додати рахунок'), acc ? 'pencil-simple' : 'plus-circle', kind, 'paydetails', undefined, true);
  if (!acc) return card(head, `<div class="panel"><p class="body t2">${self ? tr('Без рахунку тобі не зможуть заплатити') : tr('Людина ще не вказала, куди платити')}</p></div>`, self ? edit('secondary') : btn(tr('Скопіювати прохання'), 'copy', 'secondary', 'askacc', u, true));
  // sample accounts are partly hidden, there is nothing to copy from them
  return card(head, `<div class="panel payinfo">${self ? '' : field(tr('Отримувач'), m.n, tr(m.n))}${field(tr('Рахунок для виплат'), acc, /···/.test(acc) ? '' : acc)}${l.length ? field(self ? tr('Чекає на виплату') : tr('Сума до виплати'), uah(sum(l)), self ? '' : String(sum(l))) : ''}${last && !b ? `${line}<a class="row g8 small" href="#invoice-${last.id}"><span class="t2 f">${tr('Остання оплата {0}', show(last.d))}</span><span>${uah(billSum(last))}</span>${icon('caret-right', 16, 't2')}</a>` : ''}</div>`,
    self ? edit('secondary') : !b && l.length && can('pay') ? btn(tr('Записати оплату'), 'seal-check', 'primary', 'payperson', u, true) : '');
}
