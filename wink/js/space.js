// ------------------------------------------------------------ finance: the page behind every money chart
// a table with its own columns: cls sets the grid, rows are [attributes, cells]; on small screens every row is a card, so a cell also keeps the name of its column
const named = (cells, heads) => cells.map((c, i) => c.replace(/^<\w+/, x => `${x} data-l="${esc(heads[i])}"`)).join('');
const grid = (cls, heads, rows, total) => `<div class="tablewrap"><div class="table"><div class="tr th label ${cls}">${heads.map(h => `<span>${h}</span>`).join('')}</div>${rows.map(([a, cells]) => `<div class="tr ${cls}" ${a} tabindex="0" role="link">${named(cells, heads)}</div>`).join('')}${total ? `<div class="tr total ${cls}">${named(total, heads)}</div>` : ''}</div></div>`;
const cell = (v, c = 'body t2') => `<span class="${c}">${v}</span>`;
const caretCell = icon('caret-right', 16, 't2');
// how far the margin stands from the goal line
const goalBar = m => `<div class="row g12"><span class="strong ${m < S.org.goal ? 'warn' : 'ok'}" style="width:40px">${m}%</span><div class="goalbar f"><i style="width:${Math.max(0, Math.min(100, m))}%;background:var(--${m < S.org.goal ? 'warn' : 't1'})"></i><b style="left:${S.org.goal}%"></b></div></div>`;
// the number on the chart as a sum: [icon, words, value, sign]
const formula = (l, res) => `<div class="panel f">${l.map(([i, k, v, sign]) => `<div class="row g12">${icon(i, 20, 't2')}<span class="small t2 f">${esc(k)}</span><span class="strong">${sign || ''}${v}</span></div>`).join('')}${line}<div class="row g12"><span class="strong f">${esc(res[0])}</span><span class="h2 ${res[2] || ''}">${res[1]}</span></div></div>`;

function finance(k) {
  if (!boss()) return lost(tr('Мій фокус'), '#dashboard');
  if (!['budgets', 'margin', 'paid'].includes(k)) k = 'budgets';
  const x = totals(), m = { budgets: mBudget, margin: mMargin, paid: () => metric('paid') }[k](), goal = S.org.goal;
  const top = `${pagehead(tr('Фінанси'), tr('З чого складається кожне число на графіках'))}<div>${tabs([['budgets', 'folder', tr('Бюджети')], ['margin', 'trend-up', tr('Маржа')], ['paid', 'seal-check', tr('Виплачено')]], k, 'tabfinance')}</div>`;
  const cap = { budgets: count(x.l.length, 'активний проєкт', 'активні проєкти', 'активних проєктів'), margin: tr('Маржа {0}', uah(x.left)), paid: tr('{0} за місяць', nTasks(by('Paid').length)) }[k];
  const big = `<section class="card"><div class="head">${icon(m.i, 20, m.c)}<span class="strong f">${tr(m.l)}</span><span class="small t2">${k === 'paid' ? tr('Грудень') : tr('6 місяців')}</span></div><div class="panel f" style="justify-content:space-between"><div class="col g4"><div class="row g12"><span class="display">${m.val || uah(m.now)}</span>${change(m.d)}</div><span class="small t2">${cap}</span></div>${chart(m, 220)}</div></section>`;
  const how = (t, body) => `<section class="card"><div class="head">${titled(t)}</div>${body}</section>`;
  if (k === 'paid') {
    const l = by('Paid'), who = [...new Set(l.map(t => t.u))].map(u => [u, l.filter(t => t.u === u)]).sort((a, b) => sum(b[1]) - sum(a[1])), all = sum(l) || 1;
    return `${top}<div class="split">${big}${how(tr('Кому виплачено'), `<div class="panel f">${who.map(([u, t]) => `<a class="col g8" href="#person-${u}"><div class="row g12">${small(u)}<div class="f"><div class="strong cut">${esc(U(u).n)}</div><div class="small t2">${nTasks(t.length)}</div></div><span class="h3">${uah(sum(t))}</span></div>${meter(Math.round(sum(t) / all * 100))}</a>`).join(line) || `<span class="small t2">${tr('Цього місяця ще нічого не виплачено')}</span>`}</div>`)}</div>${pBars(true)}<section class="col g16">${heading(tr('Рахунки й оплати'), count(S.bills.length, 'рахунок', 'рахунки', 'рахунків'))}${billTable(S.bills)}</section>`;
  }
  const side = k === 'budgets'
    ? how(tr('Як складається сума'), formula(x.l.map(p => [(KIND[p.k] || ['stack'])[0], p.n, uah(p.b)]), [tr('Разом'), uah(x.b)]))
    : how(tr('Як рахується маржа'), formula([['folder', tr('Бюджети проєктів'), uah(x.b)], ['seal-check', tr('Оплачено'), uah(x.pd), '− '], ['wallet', tr('У черзі на виплату'), uah(x.q), '− '], ['equals', tr('Лишається агенції'), uah(x.left)], ['target', tr('Ціль'), goal + '%']], [x.mg >= goal ? tr('На {0}% вище цілі', x.mg - goal) : tr('На {0}% нижче цілі', goal - x.mg), x.mg + '%', x.mg >= goal ? 'ok' : 'warn']));
  const l = x.l.slice().sort((a, b) => k === 'budgets' ? b.b - a.b : fin(a).margin - fin(b).margin);
  return `${top}<div class="split">${big}${side}</div><section class="col g16">${heading(k === 'budgets' ? tr('Бюджет кожного проєкту') : tr('Маржа кожного проєкту'), k === 'budgets' ? tr('Прийняті задачі вже враховано') : tr('Риска на смузі показує ціль {0}%', goal))}${l.length ? grid('t-fin', [tr('Проєкт'), tr('Бюджет'), tr('Оплачено'), tr('У черзі'), tr('Лишилося'), tr('Маржа'), ''], l.map(p => { const f = fin(p); return [act('project', p.id), [`<div class="row g12">${pic(p)}${titled(p.n, p.c, 'strong')}</div>`, cell(uah(p.b), 'strong'), cell(uah(f.paid)), cell(uah(f.q)), cell(uah(f.left), 'strong'), goalBar(f.margin), caretCell]]; }), [cell(tr('Разом'), 'strong'), cell(uah(x.b), 'h3'), cell(uah(x.pd), 'strong'), cell(uah(x.q), 'strong'), cell(uah(x.left), 'h3'), goalBar(x.mg), '<span></span>']) : empty('folder', tr('Проєктів ще немає'), tr('Створи проєкт, і тут з’явиться його бюджет і маржа'), can('projects') && btn(tr('Новий проєкт'), 'plus-circle', 'secondary', 'newproject'))}</section>`;
}

// ------------------------------------------------------------ invoices: an open one gathers the person's queue, a paid one is kept as it was
function billTable(l) {
  if (!l.length) return empty('receipt', tr('Рахунків ще немає'), tr('Рахунок з’явиться після першої оплати'));
  return grid('t-bill', [tr('Рахунок'), tr('Кому'), tr('Задачі'), tr('Дата'), tr('Квитанція'), tr('Сума'), ''], l.slice().reverse().map(b => [act('bill', b.id), [`<div class="row g12">${icon('receipt', 24, 't1')}<span class="strong">${b.id}</span></div>`, `<div class="row g8">${small(b.u)}<span class="body cut">${esc(U(b.u).s)}</span></div>`, cell(esc(b.ids.map(i => TK(i)).filter(Boolean).map(t => tr(t.t)).join(', ')), 'body t2 cut'), cell(show(b.d)), cell(b.r ? esc(b.r) : tr('Немає'), 'body t2 cut'), cell(uah(billSum(b)), 'h3'), caretCell]]));
}
function invoiceOf(id) {
  const b = bill(id); if (b) return { ...b, l: b.ids.map(TK).filter(Boolean), done: true };
  const l = U(id) ? queue().filter(t => t.u === id) : [];
  return l.length ? { id: nextBill(), u: id, l, d: TODAY, r: '' } : null;
}
function invoice(id) {
  const v = invoiceOf(id); if (!v || (!boss() && v.u !== S.me)) return lost(tr('Виплати'), '#payment');
  const m = U(v.u), side = (k, n, ...s) => `<div class="col g4 f"><span class="label t2">${k}</span><span class="h3">${esc(n)}</span>${s.filter(Boolean).map(x => `<span class="small t2">${esc(x)}</span>`).join('')}</div>`;
  return `<div class="col g16">${crumb(tr('Виплати'), '#payment')}${pagehead(tr('Рахунок {0}', v.id), `${tr(m.n)} · ${nTasks(v.l.length)}`, btn(tr('Друк'), 'printer', 'secondary', 'print'), btn(tr('Копіювати текст'), 'copy', 'secondary', 'invoice', id), !v.done && can('pay') && btn(tr('Записати оплату'), 'seal-check', 'accent', 'payperson', v.u))}</div>
  <div class="split topped"><section class="card paper"><div class="row g12">${LOGO.mark}<div class="f"><div class="h2">${tr('Рахунок {0}', v.id)}</div><div class="small t2">${v.done ? tr('Оплачено {0}', show(v.d)) : tr('Складено {0}', show(v.d))}</div></div>${v.done ? badge(tr('Оплачено'), 'ok', 'seal-check!') : badge(tr('До виплати'), 'warn', 'wallet!')}</div>
  <div class="row g24 top sides">${side(tr('Від кого'), m.n, m.role, detail(v.u))}${side(tr('Замовник'), S.org.n, tr('Веде: {0}', tr((Object.values(S.team).find(x => x.access === 'Owner') || {}).n || '')))}</div>
  <div class="lines"><div class="lrow label t2"><span>${tr('Задача')}</span><span>${tr('Час')}</span><span>${tr('Сума')}</span></div>${v.l.map(t => `<a class="lrow" href="#task-${t.id}">${titled(t.t, P(t.p).n, 'strong')}<span class="body t2">${hours(t.hr)}</span><span class="strong">${uah(t.a)}</span></a>`).join('')}<div class="lrow sum"><span class="h3">${tr('До сплати разом')}</span><span class="body t2">${hours(v.l.reduce((s, t) => s + t.hr, 0))}</span><span class="h1">${uah(sum(v.l))}</span></div></div>
  <p class="small t2">${tr('Wink записує оплати, але не переказує гроші')}</p></section>
  <div class="col g16">${payCard(v.u, v)}${card(titled(v.done ? tr('Оплата') : tr('Що далі')), v.done ? `<div class="panel">${info('calendar-blank', tr('Дата оплати'), show(v.d))}${v.rec ? `<button type="button" class="row g12" ${act('openreceipt', v.id)}>${thumb(v.rec)}${titled(v.rec[0], tr('Квитанція'), 'strong')}${icon('eye', 20, 't2')}</button>` : info('receipt', tr('Квитанція'), v.r || tr('Немає'))}${info('user', tr('Записано'), U(v.by || 'alex') ? U(v.by || 'alex').s : '')}</div>` : `<div class="panel"><p class="body t2">${tr('Перекажи суму за реквізитами, а потім запиши оплату. Статус задач зміниться, а людина отримає сповіщення.')}</p></div>`)}</div></div>`;
}
// payouts as the person who does the work sees them
function mypay() {
  const u = S.me, q = queue().filter(t => t.u === u), l = S.bills.filter(b => b.u === u);
  return `${pagehead(tr('Виплати'), tr('Твої рахунки й оплати'))}<div class="split topped"><div class="col g16">${q.length ? `<section class="card"><div class="head">${icon('wallet', 20, 'warn')}<span class="strong f">${tr('Чекає на виплату')}</span><span class="small t2">${nTasks(q.length)}</span></div><div class="panel"><div class="h1">${uah(sum(q))}</div>${line}${q.map(t => `<a class="row g8" href="#task-${t.id}">${pic(P(t.p), 16)}<span class="body f cut">${esc(t.t)}</span><span class="strong">${uah(t.a)}</span></a>`).join('')}</div>${foot(tr('Відкрити рахунок'), '#invoice-' + u)}</section>` : empty('wallet', tr('Черга порожня'), tr('Прийняті задачі з’являться тут'))}</div><div class="col g16">${payCard(u)}</div></div><section class="col g16">${heading(tr('Оплачені рахунки'), l.length ? uah(l.reduce((s, b) => s + billSum(b), 0)) : '')}${billTable(l)}</section>`;
}

// ------------------------------------------------------------ a task before the price is agreed
function dealCard(t) {
  if (!t.deal) return '';
  if (t.deal === 'ask') return card(`${avatar(t.u)}${titled(tr('{0} пропонує інші умови', first(t.u)), t.offer.why)}`, `<div class="panel"><div class="row g24 swap">${[[tr('Зараз'), t.a, t.d, 't2'], [tr('Пропозиція'), t.offer.a, t.offer.d, 't1']].map(([k, a, d, c]) => `<div class="col g4 f"><span class="small t2">${k}</span><span class="h1 ${c}">${uah(a)}</span><span class="small t2">${tr('до {0}', show(d))}</span></div>`).join('')}</div></div>`, boss() ? `<div class="row g8 right">${btn(tr('Лишити свої умови'), null, 'secondary', 'keep', t.id)}${btn(tr('Погодити'), 'check-circle', 'primary', 'agree', t.id)}</div>` : '');
  if (t.u === S.me) return card(`${avatar(S.me)}${titled(tr('Задачу запропоновано тобі'), tr('Робота почнеться, коли погодиш ціну й термін'))}`, `<div class="panel"><div class="row g24 swap">${[[tr('Ціна'), uah(t.a)], [tr('Термін'), show(t.d)], [tr('Оцінка'), hours(t.hr)]].map(([k, v]) => `<div class="col g4 f"><span class="small t2">${k}</span><span class="h2">${v}</span></div>`).join('')}</div></div>`);
  return card(`${avatar(t.u)}${titled(tr('{0} ще не дає відповіді', first(t.u)), tr('Сповіщення надіслано, посилання можна продублювати в Telegram'))}`, '', `<div class="row g8 taskfoot" style="flex-wrap:wrap">${btn(tr('Копіювати посилання'), 'link', 'secondary', 'copylink', t.id)}${btn(tr('Погоджено в Telegram'), 'handshake', 'secondary', 'take', t.id)}${U(t.u).pending ? '' : btn(tr('Подивитися як {0}', tr(U(t.u).s)), 'eye', 'ghost', 'viewas', t.id)}</div>`);
}

// ------------------------------------------------------------ one person
function person(u) {
  const m = U(u); if (!m) return lost(tr('Команда'), '#team');
  const self = u === S.me, open = self || can('rates'), l = S.tasks.filter(t => t.u === u), see = boss() || self, act1 = l.filter(t => t.s !== 'Paid'), q = l.filter(t => t.s === 'Pending'), pd = l.filter(t => t.s === 'Paid');
  const box = (i, c, k, v, s, href) => `<a class="card stat" href="${href}"><div class="head">${icon(i, 20, c)}<span class="strong f cut">${k}</span>${icon('caret-right', 16, 'caret')}</div><div class="panel"><div class="h1">${v}</div><div class="small t2">${s}</div></div></a>`;
  return `<div class="col g16">${crumb(tr('Команда'), '#team')}${pagehead(m.n, m.role, (self || owner()) && btn(self ? tr('Змінити профіль') : tr('Змінити'), 'pencil-simple', 'secondary', 'editperson', u), boss() && !m.gone && btn(tr('Поставити задачу'), 'plus-circle', 'accent', 'taskfor', u))}</div>
  ${see ? `<div class="grid3">${box('hourglass-medium', 't1', tr('Активна робота'), uah(sum(act1.filter(t => !q.includes(t)))), nTasks(act1.length - q.length), '#tasks-of-' + u)}${box('wallet', 'warn', tr('Чекає на виплату'), uah(sum(q)), nTasks(q.length), q.length ? '#invoice-' + u : '#payment')}${box('seal-check', 'ok', tr('Виплачено'), uah(sum(pd)), nTasks(pd.length), boss() ? '#finance-paid' : '#payment')}</div>` : ''}
  <div class="split topped"><div class="col g16">${see ? `${heading(tr('Задачі'), nTasks(l.length))}${l.length ? `<section class="card">${`<div class="panel">${l.slice().sort((a, c) => ORDER.indexOf(a.s) - ORDER.indexOf(c.s)).map(t => `<a class="row g12 ptask" href="#task-${t.id}">${pic(P(t.p))}${titled(t.t, `${tr(P(t.p).n)} · ${show(t.d)}`, 'strong')}${state(t)}<span class="h3 amount">${uah(t.a)}</span></a>`).join(line)}</div>`}</section>` : empty('kanban', tr('Задач ще немає'), tr('Постав першу задачу з ціною і терміном'), boss() && !m.gone && btn(tr('Поставити задачу'), 'plus-circle', 'secondary', 'taskfor', u))}` : `<section class="card"><div class="panel" style="flex-direction:row;gap:12px;align-items:center">${icon('lock-simple', 20, 't2')}<span class="small t2 f">${tr('Чужі задачі й виплати бачать лише власник і')} PM</span></div></section>`}</div>
  <div class="col g16">${card(`${avatar(u)}${titled(ACCESS[m.access], m.gone ? tr('Доступ закрито') : m.pending ? tr('Запрошення надіслано') : tr('Має доступ'))}${avBadge(u)}`, `<div class="panel">${info('percent', tr('Ставка'), open ? rate(m) : tr('Приховано'))}${info('chat-teardrop-text', 'Telegram', m.tg || tr('Не вказано'))}${line}<div class="row g8" style="flex-wrap:wrap">${m.tags.map(t => `<span class="tag small">${esc(t)}</span>`).join('') || `<span class="small t2">${tr('Навичок ще немає')}</span>`}</div></div>`, m.pending && owner() ? btn(tr('Людина вже в команді'), 'check-circle', 'secondary', 'joined', u, true) : '')}
  ${card(titled(tr('Завантаження')), `<div class="panel" style="gap:12px">${workload(u)}</div>`)}${open ? payCard(u) : ''}</div></div>`;
}

// ------------------------------------------------------------ settings
const RIGHTS = [
  ['Бачити свої задачі й виплати', 1, 1, 1], ['Бачити всі задачі, бюджети й маржу', 1, 1, 0], ['Ставити задачі й приймати роботу', 1, 1, 0],
  ['Створювати й змінювати проєкти', 1, 'projects', 0], ['Записувати оплати', 1, 'pay', 0], ['Запрошувати людей', 1, 'invite', 0],
  ['Бачити ставки команди', 1, 1, 'rates'], ['Пропонувати свою ціну й термін', 1, 1, 'offer']
];
function settings() {
  if (!owner()) return lost(tr('Огляд'), '#dashboard');
  const mark = (v, a, l) => typeof v === 'string' ? (on => `<button type="button" class="tick" data-l="${esc(ACCESS[a])}" role="checkbox" aria-checked="${on}" aria-label="${esc(l)}: ${esc(ACCESS[a])}" ${act('perm', a + ':' + v)}><span class="check${on ? ' on' : ''}">${on ? icon('check', 14) : ''}</span></button>`)(!!S.perm[a][v]) : `<span class="tick" data-l="${esc(ACCESS[a])}">${v ? icon('check', 20, 't2') : '<i></i>'}</span>`;
  const row = (i, t, s, b) => `<div class="row g12 setrow">${icon(i, 24, 't1')}${titled(t, s, 'strong')}${b}</div>`;
  return `${pagehead(tr('Налаштування'), tr('Простір, доступи й дані'))}
  <div class="grid2 topped">${card(titled(tr('Робочий простір')), `<div class="panel">${row('storefront', S.org.n, tr('Назва в меню й рахунках'), '')}${line}${row('target', tr('Ціль маржі {0}%', S.org.goal), tr('Лінія на графіку і в таблиці маржі'), '')}</div>`, `<div class="row right">${btn(tr('Змінити простір'), 'pencil-simple', 'secondary', 'editspace')}</div>`)}
  ${card(titled(tr('Дані')), `<div class="panel">${row('download-simple', tr('Копія даних'), tr('Проєкти, задачі, рахунки й файли'), btn(tr('Зберегти'), null, 'secondary', 'export'))}${line}${row('upload-simple', tr('Відновити з копії'), tr('Замінить усе, що є зараз'), btn(tr('Вибрати файл'), null, 'secondary', 'import'))}</div>`, `<div class="row g8 right" style="flex-wrap:wrap">${isDemo() ? btn(tr('Скинути тестові дані'), null, 'ghost', 'resetdata') : ''}${btn(tr('Почати з порожнього'), null, 'secondary', 'blank')}</div>`)}</div>
  ${accountCard()}
  <section class="card"><div class="head">${titled(tr('Ролі й доступи'), tr('Клікни квадрат, щоб дати або забрати дозвіл'))}</div><div class="panel rights"><div class="rrow label t2"><span></span><span>${tr('Власник')}</span><span>PM</span><span>${tr('Учасник')}</span></div>${RIGHTS.map(([l, o, p, m]) => `<div class="rrow"><span class="body">${tr(l)}</span>${mark(o, 'Owner', l)}${mark(p, 'PM', l)}${mark(m, 'Member', l)}</div>`).join('')}</div></section>
  <section class="card"><div class="head">${titled(tr('Архів задач'), tr('Задачу можна повернути будь-коли'))}<span class="small t2">${nTasks(S.arch.length)}</span></div><div class="panel">${S.arch.map(t => `<div class="row g12">${pic(P(t.p) || {})}${titled(t.t, `${tr((P(t.p) || { n: '' }).n)} · ${uah(t.a)}`, 'strong')}${btn(tr('Відновити'), 'arrow-u-up-left', 'secondary', 'restore', t.id)}<button type="button" class="iconbtn" aria-label="${tr('Видалити назавжди')}" ${act('erase', t.id)}>${icon('trash', 20)}</button></div>`).join(line) || `<span class="small t2">${tr('Архів порожній')}</span>`}</div></section>`;
}
