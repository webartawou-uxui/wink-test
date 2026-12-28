// Sample workspace. Everything the interface shows is computed from this state.
const TODAY = '27 Dec', TODAY_N = 27;
const STATUS = {
  'In progress': { c: 't2', i: 'hourglass-medium', h: 't1', act: ['На перевірку', 'arrow-right', 'review'] },
  'In review': { c: 'info', i: 'eye', h: 'info', act: ['Прийняти', 'check-circle', 'approve'] },
  'Pending': { c: 'warn', i: 'wallet', h: 'warn', act: ['Записати оплату', 'seal-check', 'pay'] },
  'Paid': { c: 'ok', i: 'seal-check', h: 'ok', act: null }
};
const ORDER = Object.keys(STATUS);
const KIND = { Store: ['storefront', 'sky'], SaaS: ['rocket-launch', 'pink'], Ads: ['megaphone', 'orange'], Design: ['paint-brush', 'violet'] };

// what the interface calls the statuses and levels; the keys in the data stay the same
const SN = { 'In progress': 'В роботі', 'In review': 'На перевірці', Pending: 'До виплати', Paid: 'Оплачено' };
const PN = { High: 'Високий', Medium: 'Середній', Low: 'Низький' };
const ACCESS = { Owner: 'Власник', PM: 'PM', Member: 'Учасник' };
// history: icon of the event -> its words
const EVENT = { 'plus-circle': 'Задачу створено', 'arrow-right': 'Здано на перевірку', 'check-circle': 'Роботу прийнято', wallet: 'Додано в чергу', 'seal-check': 'Оплату записано', 'pencil-simple': 'Задачу змінено', 'calendar-blank': 'Термін перенесено', 'arrow-u-up-left': 'Повернуто в роботу', lightning: 'Взято в роботу', 'chat-teardrop-text': 'Запропоновано інші умови', handshake: 'Нові умови погоджено', 'x-circle': 'Умови лишили без змін' };

function seed() {
  const team = {
    alex: { n: 'Олександр Громов', i: 'ОГ', s: 'Олександр Г.', role: 'Власник', access: 'Owner', cap: 0, tags: ['Стратегія', 'Продажі'], tg: '@gromov_agency', rate: 0, pay: 'ФОП, IBAN', acc: 'UA17 ···· 9021' },
    iryna: { n: 'Ірина Мельник', i: 'ІМ', s: 'Ірина М.', role: 'Проджект-менеджерка', access: 'PM', cap: 10, tags: ['Планування', 'Клієнти'], tg: '@iryna_pm', rate: 96000, per: 'міс', pay: 'ФОП, IBAN', acc: 'UA82 ···· 3344' },
    alina: { n: 'Аліна Ткаченко', i: 'АТ', s: 'Аліна Т.', role: 'UI/UX-дизайнерка', access: 'Member', cap: 40, tags: ['Figma', 'Дизайн-системи'], tg: '@alina_design', rate: 1400, per: 'год', pay: 'Wise', acc: 'alina.t@wise.com' },
    dmytro: { n: 'Дмитро Коваленко', i: 'ДК', s: 'Дмитро К.', role: 'Розробник, фриланс', access: 'Member', cap: 20, tags: ['React', 'Next.js', 'Stripe'], tg: '@dmytro_dev', rate: 1800, per: 'год', pay: 'Payoneer', acc: 'dmytro.k' },
    sofia: { n: 'Софія Руденко', i: 'СР', s: 'Софія Р.', role: 'Маркетологиня, фриланс', access: 'Member', cap: 16, tags: ['Meta Ads', 'Google Ads'], tg: '@sofia_ads', rate: 1200, per: 'год', pay: 'Wise', acc: 'sofia.r@wise.com' }
  };
  const projects = [
    { id: 'p1', n: 'Редизайн магазину', c: 'Krono Store', b: 80000, k: 'Store', pm: 'iryna', end: '20 Jan', state: 'Active', base: { left: 53.5, pts: [[1, 80], [10, 80], [13, 68], [18, 68], [21, 53.5]] } },
    { id: 'p2', n: 'Лендинг для SaaS', c: 'MetricFlow', b: 42000, k: 'SaaS', pm: 'iryna', end: '15 Jan', state: 'Active', base: { left: 30, pts: [[1, 42], [8, 42], [11, 36.5], [17, 36.5], [20, 30]] } },
    { id: 'p3', n: 'Запуск Meta Ads', c: 'Nordic Home', b: 7000, k: 'Ads', pm: 'iryna', end: '10 Jan', state: 'Active', base: { left: 2.2, pts: [[1, 7], [16, 7], [19, 2.2]] } }
  ];
  const T = (id, t, p, u, a, s, d, pr, hr, w, de, todo, file) => ({ id, t, p, u, a, s, d, pr, hr, w, de, todo: todo.map((x, i) => ({ x, on: s !== 'In progress' || i < todo.length - 1 })), files: [[file, 'Файл Figma']], paidOn: s === 'Paid' ? d : null, log: seedLog(s, u, id === '104' ? TODAY : d) });
  const tasks = [
    T('101', 'Головна і каталог', 'p1', 'alina', 12000, 'Paid', '12 Dec', 'Medium', 24, [], 'Головна, категорія і сторінка товару для десктопа.', ['Головна', 'Сторінка категорії', 'Сторінка товару'], 'Каталог.fig'),
    T('102', 'Кошик і оформлення', 'p1', 'dmytro', 14500, 'Pending', '20 Dec', 'High', 18, ['alina'], 'Три кроки, збережені картки і покупка без реєстрації.', ['Кошик зі збереженими картками', 'Три кроки оформлення', 'Покупка без реєстрації'], 'Оформлення.fig'),
    T('103', 'Прототип сторінки цін', 'p2', 'alina', 6500, 'Pending', '19 Dec', 'Medium', 10, [], 'Перемикач тарифів, таблиця порівняння і питання.', ['Перемикач тарифів', 'Таблиця порівняння', 'Часті питання'], 'Сторінка цін.fig'),
    T('104', 'Анімації для мобільної', 'p2', 'dmytro', 9000, 'In review', '21 Dec', 'High', 16, ['alina'], 'Сцени при прокручуванні до 60 КБ, готові до передачі.', ['Сцени для трьох блоків', 'Вага до 60 КБ', 'Версія зі зменшеним рухом'], 'Сцени.fig'),
    T('105', 'Кампанія і піксель', 'p3', 'sofia', 4800, 'Pending', '18 Dec', 'Medium', 8, ['iryna'], 'Події пікселя, три аудиторії і UTM-мітки.', ['Події пікселя', 'Три аудиторії', 'UTM-мітки'], 'План кампанії.fig'),
    T('106', 'Аудит креативів', 'p3', 'sofia', 1200, 'In progress', '23 Dec', 'Low', 4, [], 'Знайти креативи, що вигоріли, і що замінити.', ['Список креативів, що вигоріли', 'Що замінити'], 'Креативи.fig'),
    T('107', 'Фільтри каталогу', 'p1', 'dmytro', 7800, 'In progress', '24 Dec', 'High', 12, ['iryna'], 'Зберігати вибрані фільтри після повернення.', ['Фільтри лишаються після повернення', 'Вигляд, коли нічого не знайдено'], 'Фільтри.fig'),
    T('108', 'UI-кіт: кнопки і форми', 'p2', 'alina', 5500, 'Paid', '10 Dec', 'Low', 9, [], 'Стани, розміри і помилки форм в одній бібліотеці.', ['Кнопки', 'Поля', 'Помилки форм'], 'UI-кіт.fig')
  ];
  const feed = [
    { id: 'f1', k: 'review', u: 'dmytro', when: '12 хв тому', task: '104', unread: true },
    { id: 'f2', k: 'note', u: 'iryna', when: '1 год тому', note: 'Збережи вибрані фільтри після повернення і перевір вигляд, коли нічого не знайдено.', on: '107', unread: true },
    { id: 'f3', k: 'file', u: 'alina', when: '3 год тому', file: ['Сторінка цін.fig', '24 МБ'], on: '103' },
    { id: 'f4', k: 'queue', u: 'iryna', when: '20 Dec', task: '102' },
    { id: 'f5', k: 'paid', u: 'alex', when: '12 Dec', task: '101' }
  ];
  return { v: 2, lang: 'uk', me: 'alex', fold: false, team, projects, tasks, feed, next: 118 };
}
// templates every workspace starts with
function starters() {
  const T = (t, u, a, hr, day, pr, todo) => ({ t, de: '', u, a, hr, day, pr, todo });
  return [
    { id: 't1', n: 'Лендинг', k: 'SaaS', b: 50000, days: 24, l: [
      T('Прототип сторінки', 'alina', 4500, 8, 4, 'High', ['Структура блоків', 'Версія для телефона']),
      T('Дизайн сторінки', 'alina', 6000, 12, 10, 'Medium', ['Усі блоки для десктопа й телефона', 'Стани кнопок і форм']),
      T('Верстка', 'dmytro', 7500, 14, 18, 'Medium', ['Форма надсилає заявки', 'Швидке завантаження']),
      T('Перевірка і запуск', 'dmytro', 2000, 4, 22, 'High', ['Домен і аналітика', 'Перевірка на телефоні'])] },
    { id: 't2', n: 'Інтернет-магазин', k: 'Store', b: 120000, days: 45, l: [
      T('Головна і каталог', 'alina', 14000, 24, 12, 'High', ['Головна', 'Сторінка категорії', 'Сторінка товару']),
      T('Кошик і оформлення', 'dmytro', 14500, 18, 26, 'High', ['Кошик зі збереженими картками', 'Три кроки оформлення', 'Покупка без реєстрації']),
      T('Фільтри каталогу', 'dmytro', 7800, 12, 34, 'Medium', ['Фільтри лишаються після повернення', 'Вигляд, коли нічого не знайдено']),
      T('Перевірка і запуск', 'dmytro', 3500, 6, 43, 'High', ['Домен і аналітика', 'Перевірка на телефоні'])] },
    { id: 't3', n: 'Запуск реклами', k: 'Ads', b: 16000, days: 14, l: [
      T('Кампанія і піксель', 'sofia', 3500, 8, 4, 'High', ['Події пікселя', 'Три аудиторії', 'UTM-мітки']),
      T('Креативи для оголошень', 'alina', 2400, 5, 7, 'Medium', ['Три варіанти банера', 'Розміри для сторіс і стрічки']),
      T('Звіт за перший тиждень', 'sofia', 1200, 3, 14, 'Low', ['Ціна заявки', 'Що змінити далі'])] }
  ];
}
// history a task arrives with: [icon of the event, who, when]
function seedLog(s, u, d) {
  return [['plus-circle', 'alex', '10:20'], ['arrow-right', u, '14:05'], ['check-circle', 'alex', '14:30'], ['seal-check', 'alex', '15:00']].slice(0, ORDER.indexOf(s) + 1).map(([i, w, h]) => [i, w, `${d}, ${h}`]);
}
// data saved by the first, English version: keep everything the person did, take the sample words from the new seed
function fromV1(o) {
  const n = seed(), was = { Alex: 'alex', Iryna: 'iryna', Alina: 'alina', Dmytro: 'dmytro', Sofia: 'sofia' }, names = { p1: 'E-commerce redesign', p2: 'SaaS landing page', p3: 'Meta Ads launch' };
  for (const u in o.team) { const m = o.team[u], pay = { pay: m.pay.replace('FOP', 'ФОП').replace('Not set', ''), acc: m.acc }; o.team[u] = n.team[u] ? { ...n.team[u], ...pay } : { ...m, ...pay, rate: 0, role: m.access === 'PM' ? 'Менеджмент проєктів' : 'Нова людина в команді' }; }
  o.projects.forEach(p => { const x = n.projects.find(y => y.id === p.id); if (x && p.n === names[p.id]) p.n = x.n; });
  const task = t => {
    const x = n.tasks.find(y => y.id === t.id), edited = t.log.some(l => l[0] === 'pencil-simple'); t.hr = parseInt(t.hr, 10) || 8;
    if (x) { if (!edited) { t.t = x.t; t.de = x.de; } x.todo.forEach((y, i) => { if (t.todo[i]) t.todo[i].x = y.x; }); if (t.files[0]) t.files[0] = x.files[0]; }
    t.files.forEach(f => { if (f[1] === 'Receipt') f[1] = 'Квитанція'; });
    t.log = t.log.map(([i, e, w]) => { const f = e.split(' ')[0]; return [i, was[f] || f, w]; });
  };
  o.tasks.forEach(task); (o.arch || []).forEach(task);
  o.feed = o.feed.map(f => { const x = n.feed.find(y => y.id === f.id); return x ? { ...x, unread: f.unread } : f; });
  return { ...o, v: 2, lang: 'uk' };
}

// the interface is written in Ukrainian; js/lang.js holds the English words
const tr = (s, ...a) => { const x = S.lang === 'en' && EN[s] || s; return a.length ? x.replace(/{(\d)}/g, (m, i) => a[i]) : x; };

const KEY = 'winktest-site';
// what newer versions of the site expect in the saved data
function fill(s) {
  s.org = s.org || { n: 'Агенція Громова', goal: 60 }; s.perm = s.perm || { PM: { projects: true, pay: true, invite: true }, Member: { rates: false, offer: true } }; s.arch = s.arch || [];
  s.tpls = s.tpls || starters();
  // accepted work used to wait for one more click before the queue
  s.tasks.concat(s.arch).forEach(t => { if (t.s === 'Accepted') t.s = 'Pending'; });
  // a sample text file, added once: after that it can be removed like any other
  if (!s.note) { s.note = true; const t = s.tasks.find(x => x.id === '107' && x.files.some(f => f[0] === 'Фільтри.fig')); if (t && !t.files.some(f => f[0] === 'Вимоги.txt')) t.files.splice(1, 0, ['Вимоги.txt', '1 КБ']); }
  // who closed a point: older data did not keep it, but sending to review closed them all
  s.tasks.concat(s.arch).forEach(t => t.todo.forEach(x => { const l = t.log.findLast(l => l[0] === 'arrow-right') || (!t.own && t.log[t.log.length - 1]); if (x.on && !x.by && l) { x.by = t.u; x.at = l[2]; } }));
  s.bills = s.bills || []; const old = {}, caps = { alex: 0, iryna: 10, dmytro: 20, sofia: 16 };
  // hours a week a person gives to the agency; older data had a made-up percent instead
  for (const u in s.team) if (s.team[u].cap == null) s.team[u].cap = u in caps ? caps[u] : 40;
  s.tasks.filter(t => t.s === 'Paid' && !s.bills.some(b => b.ids.includes(t.id))).forEach(t => { const k = t.u + t.paidOn; (old[k] = old[k] || { u: t.u, d: t.paidOn, r: '', ids: [] }).ids.push(t.id); });
  Object.values(old).sort((a, b) => dayN(a.d) - dayN(b.d)).forEach(b => s.bills.push({ id: 'W-' + String(s.bills.length + 1).padStart(3, '0'), ...b }));
  return s;
}
// who is in: nobody, the demo or an account; every account has its own workspace, the demo keeps the old address of the data
let AUTH = { on: '', list: [], lang: '' };
try { const x = JSON.parse(localStorage.getItem('winktest-auth')); if (x && Array.isArray(x.list)) AUTH = x; } catch (e) { /* storage is off: accounts live until the page is closed */ }
const saveAuth = () => { try { localStorage.setItem('winktest-auth', JSON.stringify(AUTH)); } catch (e) { /* same */ } };
// a new number makes every browser forget the demo once, so that a new round of tests starts clean; accounts and their data stay
// every run of the test has its own number, so each person starts with a clean demo
const ROUND = new URLSearchParams(location.search).get('run') || 1, stale = AUTH.round !== ROUND;
if (stale) { AUTH = { on: '', list: AUTH.list, lang: '', met: true, round: ROUND }; try { localStorage.removeItem(KEY); localStorage.removeItem('winktest-old'); } catch (e) { /* same */ } saveAuth(); }
const isDemo = () => !AUTH.on || AUTH.on === 'demo', spaceKey = () => isDemo() ? KEY : KEY + ':' + AUTH.on, spaces = {};
function loadSpace() {
  const k = spaceKey(); let s = spaces[k];
  try { const x = JSON.parse(localStorage.getItem(k)), old = isDemo() && JSON.parse(localStorage.getItem('winktest-old')); if (x && x.v === 2) s = x; else if (old && old.v === 1) s = fromV1(old); } catch (e) { /* storage is off: the site still works until the page is closed */ }
  return fill(s || seed());
}
let S;
const save = () => { spaces[spaceKey()] = S; try { localStorage.setItem(spaceKey(), JSON.stringify(S)); } catch (e) { /* same */ } };

// ------------------------------------------------------------ questions to the state
const NB = '\u00a0';
const group = (n, by) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, by);
const uah = n => (n < 0 ? '−' : '') + (S.lang === 'en' ? '₴' + group(n, ',') : group(n, NB) + NB + '₴');
const klab = x => S.lang === 'en' ? x + 'k' : String(x).replace('.', ',') + tr('к');
// 1 задача, 2 задачі, 5 задач
const form = (n, a, b, c) => { if (S.lang === 'en') return tr(a).split('|')[n === 1 ? 0 : 1]; const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
const count = (n, a, b, c) => `${n} ${form(n, a, b, c)}`;
const nTasks = n => count(n, 'задача', 'задачі', 'задач');
const hours = h => S.lang === 'en' ? h + 'h' : h + NB + 'год';
const rate = m => m.rate ? `${uah(m.rate)} / ${tr(m.per)}` : tr('Не вказано');
const sum = l => l.reduce((s, t) => s + t.a, 0);
const P = id => S.projects.find(p => p.id === id), U = id => S.team[id], TK = id => S.tasks.find(t => t.id === id);
const first = u => tr(U(u).n).split(' ')[0];
const by = (...s) => S.tasks.filter(t => s.includes(t.s));
const queue = () => by('Pending');
const paid = () => by('Paid').sort((a, b) => dayN(b.paidOn) - dayN(a.paidOn) || S.tasks.indexOf(a) - S.tasks.indexOf(b));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayN = d => { const [a, m] = String(d || '1 Jan').split(' '); return MONTHS.indexOf(m) * 31 + +a; };
// dates are kept as '20 Dec' and shown and typed as 20.12
const two2 = n => String(n).padStart(2, '0');
const show = d => S.lang === 'en' ? String(d || '') : String(d || '').replace(/(\d{1,2}) ([A-Z][a-z]{2})/, (m, a, b) => `${two2(a)}.${two2(MONTHS.indexOf(b) + 1)}`);
const GEN = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const GENF = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const longDay = d => S.lang === 'en' ? d : d.replace(/^(\d+) (\w+)$/, (m, a, b) => `${a} ${GENF[MONTHS.indexOf(b)]}`);
const read = v => { const t = String(v || '').trim().toLowerCase(), m = /^(\d{1,2})[./-](\d{1,2})([./-]\d{2,4})?$/.exec(t), w = /^(\d{1,2}) ([a-zа-яіїєґ]{3})/.exec(t), k = m ? m[2] - 1 : w ? Math.max(GEN.indexOf(w[2]), MONTHS.findIndex(x => x.toLowerCase() === w[2])) : -1; const d = k >= 0 && k < 12 ? `${+(m || w)[1]} ${MONTHS[k]}` : ''; return d && goodDate(d) ? d : ''; };
// real days between dates: the year of the workspace turns after December
const dayAt = d => { const [a, m] = d.split(' ').map((x, i) => i ? MONTHS.indexOf(x) : +x); return Math.round(Date.UTC(m < 6 ? 2027 : 2026, m, a) / 864e5); };
const addDays = n => { const d = new Date((dayAt(TODAY) + n) * 864e5); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
// days past the due date; handed over work is no longer late
const lateBy = t => t.s === 'In progress' ? Math.max(0, dayAt(TODAY) - dayAt(t.d)) : 0;
const goodDate = s => { const m = /^(\d{1,2}) ([A-Z][a-z]{2})$/.exec(s.trim()); return !!m && MONTHS.includes(m[2]) && +m[1] >= 1 && +m[1] <= new Date(2027, MONTHS.indexOf(m[2]) + 1, 0).getDate(); };
function fin(p) {
  const l = S.tasks.filter(t => t.p === p.id), pd = sum(l.filter(t => t.s === 'Paid')), q = sum(l.filter(t => t.s === 'Pending'));
  const left = p.b - pd - q;
  return { l, paid: pd, q, left, plan: sum(l.filter(t => t.s === 'In progress' || t.s === 'In review')), used: Math.round((pd + q) / p.b * 100), margin: Math.round(left / p.b * 100) };
}
const me = () => U(S.me), boss = () => me().access !== 'Member', owner = () => me().access === 'Owner';
// permissions the owner can switch in the settings; what a role always has is not asked here
const can = k => { const a = me().access; return a === 'Owner' || (a === 'PM' && (k === 'rates' || k === 'offer')) || !!(S.perm[a] || {})[k]; };
const crewIds = () => Object.keys(S.team).filter(u => !U(u).gone);
// the data lives around New Year, so spring dates come after December
const dueN = d => dayN(d) + (dayN(d) < 190 ? 372 : 0);
// what a person has to do in the next 7 days: the whole task when it is due sooner, an even share when it is due later
const WEEK = 7;
const share = (hr, d) => Math.ceil((+hr || 0) * WEEK / Math.max(WEEK, dueN(d) - dueN(TODAY)));
function loadOf(u, extra) {
  const cap = U(u).cap, l = S.tasks.filter(t => t.u === u && t.s === 'In progress').concat(extra || []).sort((a, b) => dueN(a.d) - dueN(b.d)).map(t => ({ t, h: share(t.hr, t.d) }));
  const used = l.reduce((s, x) => s + x.h, 0), left = cap - used;
  return { cap, l, used, left, back: S.tasks.filter(t => t.u === u && t.s === 'In review').reduce((s, t) => s + (+t.hr || 0), 0), k: !cap && !used ? 'Off' : left <= 0 ? 'Busy' : left < cap / 2 ? 'Partly' : 'Free' };
}
// numbers never repeat, even after a project is deleted together with its invoices
const nextBill = () => 'W-' + String(S.bills.reduce((n, b) => Math.max(n, +b.id.slice(2)), S.billNo || 0) + 1).padStart(3, '0');
const bill = id => S.bills.find(b => b.id === id), billSum = b => sum(b.ids.map(TK).filter(Boolean));
const isUrl = s => /^https?:\/\/\S+$/i.test(s);
const active = () => S.projects.filter(p => p.state === 'Active');
const mine = () => boss() ? S.tasks : S.tasks.filter(t => t.u === S.me);
S = loadSpace(); if (AUTH.lang) S.lang = AUTH.lang;
