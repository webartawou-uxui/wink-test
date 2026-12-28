// ------------------------------------------------------------ Wink on the whole page, the task in a window over it: nobody leaves the page
const EASE = [[1, 'Дуже важко', 'smiley-angry'], [2, 'Важко', 'smiley-sad'], [3, 'Так собі', 'smiley-meh'], [4, 'Легко', 'smiley'], [5, 'Дуже легко', 'smiley-wink']];
// the same words as in «Досліди»: the results page counts them
const WHY = { bad: ['Довгий пошук', 'Непомітна кнопка', 'Незрозумілі назви', 'Забагато всього', 'Забагато кроків', 'Щось не спрацювало'], good: ['Усе одразу видно', 'Зрозумілі назви', 'Мало кроків', 'Приємний вигляд'] };
const DONE = { yes: 'Вийшло', part: 'Частково', no: 'Не вийшло' };
const mood = x => x.ease > 3 && x.done === 'yes' ? 'good' : 'bad';
const asks = i => i.asks === undefined ? /знайд|напиш|скільки|\?\s*$/i.test(i.title) : i.asks;
// a new number lets everyone take the test again from the start
const ROUND = 1, slot = (what, id) => what + ROUND + '-' + id, trial = own.has('try');
const fresh = () => ({ uid: 'u' + letters(16), step: -1, part: 0, who: '', final: '', items: {} });
let T = null, A = null, state = '', from = 0;
const item = () => T.items[A.step], doing = () => !!item() && item().kind === 'task' && !A.part;
const cell = () => A.items[item().id] = A.items[item().id] || { text: '', note: '', done: '', ease: 0, sec: 0, pick: [], tags: [], way: [] };
const keepIt = () => { if (!trial) keep.set(slot('draft', T.id), A); };
// the clock and the path run only while the person works in Wink
const stamp = () => { if (from && doing()) cell().sec += (Date.now() - from) / 1000; from = 0; };
const tick = () => { from = doing() ? Date.now() : 0; };
const walk = name => { if (!doing()) return; const w = cell().way; if (w[w.length - 1] !== name && w.length < 40) { w.push(String(name).slice(0, 60)); keepIt(); } };
let screen = '';
addEventListener('message', e => { const f = $('#stage iframe'); if (!f || e.source !== f.contentWindow || !e.data || typeof e.data.winkScreen !== 'string') return; screen = e.data.winkScreen; walk(screen); });

// first the reasons, then the person's words, then the path: the sheet needs no new column
const wayText = x => (x.way || []).length > 1 ? 'Шлях: ' + x.way.join(' → ') : '';
const noteOf = x => { const own = [(x.tags || []).join(' · '), (x.note || '').trim()].filter(Boolean).join('\n'), w = wayText(x), room = 990 - own.length; return w && room > 40 ? (own ? own + '\n' : '') + (w.length > room ? w.slice(0, room - 1) + '…' : w) : own; };

async function open() {
  const box = (h, p, b = '') => { $('#test').className = 'alone'; $('#panel').innerHTML = `<div class="sheet"><h1 class="h1">${h}</h1><p class="lead t2">${p}</p>${b}</div>`; };
  if (script) {
    $('#test').className = 'alone'; $('#panel').innerHTML = '<div class="sheet"><p class="t2">Відкриваємо тест…</p></div>';
    const r = await ask({ act: 'get', id: params.get('t') || HERE.id });
    if (r.error === 'closed') return box('Тест уже закрито', 'Дякуємо, що завітали. Відповіді більше не збираємо.');
    if (r.error === 'none') return box('Такого тесту немає', 'Перевірте посилання або попросіть надіслати його ще раз.');
    if (r.error || !r.test) return box('Не вдалося відкрити тест', 'Перевірте інтернет і спробуйте ще раз.', `<div>${btn('primary big', 'Спробувати ще раз', 'reload')}</div>`);
    T = r.test;
  } else T = HERE;
  A = trial ? fresh() : keep.get(slot('draft', T.id), null) || fresh();
  if (!trial && keep.get(slot('sent', T.id), false)) state = 'sent';
  document.title = T.name + ' · тест'; draw(); tick();
}
function stage() {
  const on = A.step >= 0 && state !== 'sent', s = $('#stage'); s.hidden = !on;
  if (on && !s.firstChild) { const f = document.createElement('iframe'); f.title = T.name; f.src = 'wink/index.html?run=' + A.uid + '#demo'; s.append(f); }
  if (!on) s.textContent = '';
}
const radio = (cls, l, on, act) => l.map(([v, n, ic]) => `<button class="${cls}" role="radio" aria-checked="${v === on}" data-act="${act}" data-id="${esc(v)}">${ic ? icon(ic, v === on) + `<span>${n}</span>` : cls === 'opt' ? `<i></i>${esc(n)}` : esc(n)}</button>`).join('');
function draw() {
  const n = T.items.length, i = item(), tasks = T.items.filter(x => x.kind === 'task').length, root = $('#test'), panel = $('#panel');
  root.className = state === 'sent' || A.step < 0 ? 'alone' : doing() ? 'doing' : 'telling'; stage();
  if (state === 'sent') return (put(1), panel.innerHTML = `<div class="sheet"><span class="ok big">${icon('check-circle', 1)}</span><div class="col g12"><h1 class="h0">${trial ? 'Так виглядає кінець тесту' : script ? 'Дякуємо, відповіді надіслано' : 'Дякуємо, це все'}</h1><p class="lead t2">${trial ? 'Це був перегляд, тому відповіді не збережено.' : script ? 'Вони допоможуть зробити сайт зручнішим. Сторінку можна закрити.' : 'Скопіюйте відповіді й надішліть тому, хто дав вам посилання.'}</p></div>${script || trial ? '' : `<div>${btn('primary big', 'Скопіювати відповіді', 'copy', '', 'copy')}</div>`}</div>`);
  if (A.step < 0) return panel.innerHTML = `<div class="sheet"><div class="col g12"><h1 class="h0">${esc(T.title)}</h1><p class="lead t2 text">${esc(T.intro)}</p></div>
    <div class="col g12"><div>${btn('primary big', 'Почати', 'start')}</div><p class="t2 small">${tasks === n ? many(n, 'завдання', 'завдання', 'завдань') : many(n, 'крок', 'кроки', 'кроків')}, приблизно ${many(Math.max(2, Math.round(tasks * 1.5 + (n - tasks) / 2)), 'хвилина', 'хвилини', 'хвилин')}. Зберігаємо відповіді, час, тип пристрою і які екрани ви відкривали</p></div></div>`;
  const steps = `<div class="way" role="img" aria-label="Крок ${A.step + 1} з ${n + 1}">${Array.from({ length: n + 1 }, (_, k) => `<i class="${k <= A.step ? 'on' : ''}"></i>`).join('')}</div>`;
  const fail = state === 'fail' ? `<div class="note"><span class="err">${icon('warning-circle', 1)}</span><p class="f">Не вдалося надіслати. Відповіді збережено тут, спробуйте ще раз або скопіюйте їх і надішліть повідомленням.</p>${btn('secondary', 'Скопіювати відповіді', 'copy', '', 'copy')}</div>` : '';
  const show = (body, foot) => { panel.innerHTML = `<div class="inner"><button class="grip" aria-label="Пересунути вікно. Тягніть мишкою або натискайте стрілки" title="Вікно можна пересунути">${icon('dots-six')}${steps}</button><div class="body">${body}${fail}</div><div class="foot">${foot}</div></div>`; put(); };
  if (!i) return show(`<div class="col g8"><p class="t2">Наостанок</p><h1 class="h2">${esc(T.final || 'Дякуємо, лишилося надіслати')}</h1></div>${T.final ? `<label class="field"><span>Ваша думка <i>Необов’язково</i></span><textarea class="input" data-in="final" maxlength="1000" placeholder="Пишіть як є, одного речення досить">${esc(A.final)}</textarea></label>` : ''}<label class="field"><span>Як вас звати? <i>Необов’язково</i></span><input class="input" data-in="who" maxlength="60" value="${esc(A.who)}"></label>`,
    `<button class="btn primary big" data-act="send" ${state === 'wait' ? 'disabled' : ''}>${state === 'wait' ? 'Надсилаємо…' : state === 'fail' ? 'Надіслати ще раз' : script || trial ? 'Надіслати' : 'Завершити'}</button>${btn('ghost big', 'Назад', 'back')}`);
  const x = cell(), head = (small, big) => `<div class="col g8"><p class="t2 text">${small}</p><h1 class="h2 text">${big}</h1></div>`;
  if (doing()) return show(head(`Завдання ${A.step + 1} з ${n}`, esc(i.title)), btn('primary big', 'Готово', 'done', 'yes') + btn('ghost big', 'Не виходить', 'done', 'no'));
  if (i.kind === 'task') {
    const good = mood(x) === 'good', word = (T.items[A.step + 1] ? T.items[A.step + 1].kind === 'task' ? 'Наступне завдання' : 'Далі' : 'Далі');
    return show(`${head(esc(i.title), x.done === 'yes' ? 'Як це було?' : 'Нічого страшного. Розкажіть, як це було')}
      ${asks(i) && x.done === 'yes' ? `<label class="field"><span>Що ви знайшли?</span><textarea class="input short" data-in="text" maxlength="1000" placeholder="Коротко, кількома словами">${esc(x.text)}</textarea></label>` : ''}
      <div class="field"><span>Наскільки це було легко?</span><div class="faces" role="radiogroup" aria-label="Наскільки легко">${EASE.map(([v, w, ic]) => `<button class="tile" role="radio" aria-checked="${v === x.ease}" aria-label="${w}" title="${w}" data-act="ease" data-id="${v}">${icon(ic, v === x.ease)}</button>`).join('')}</div><p class="row between small t2">${x.ease ? `<b class="said1">${EASE[x.ease - 1][1]}</b>` : '<span>Важко</span><span>Легко</span>'}</p></div>
      ${x.ease ? `<div class="field"><span>${good ? 'Що допомогло?' : 'Що завадило?'}</span><div class="tags">${WHY[good ? 'good' : 'bad'].map(w => `<button class="tag" role="checkbox" aria-checked="${x.tags.includes(w)}" data-act="tag" data-id="${w}">${w}</button>`).join('')}</div></div>
      <label class="field"><span>${good ? 'Чи було щось дивне?' : 'Що саме сталося?'} <i>Необов’язково</i></span><textarea class="input short" data-in="note" maxlength="800" placeholder="${good ? 'Навіть дрібниця допоможе' : 'Наприклад: кнопку шукаєш унизу, а вона вгорі'}">${esc(x.note)}</textarea></label>` : ''}`,
      (x.ease ? btn('primary big', word, 'next') : '') + btn('ghost big', 'Назад до завдання', 'again'));
  }
  const body = i.kind === 'scale' ? `<div class="col g8"><div class="marks" role="radiogroup">${radio('mark', [1, 2, 3, 4, 5].map(v => [v, v]), x.ease, 'ease')}</div><div class="row between small t2"><span>${esc(i.low || 'Зовсім ні')}</span><span>${esc(i.high || 'Дуже')}</span></div></div>`
    : i.kind === 'choice' ? i.multi ? `<div class="opts">${i.options.map(o => `<button class="opt many" role="checkbox" aria-checked="${x.pick.includes(o)}" data-act="many" data-id="${esc(o)}"><i>${icon('check')}</i>${esc(o)}</button>`).join('')}</div>` : `<div class="opts" role="radiogroup">${radio('opt', i.options.map(o => [o, o]), x.pick[0], 'pick')}</div>`
      : `<textarea class="input" data-in="text" maxlength="1000" aria-label="Відповідь" placeholder="Пишіть як є, коротко теж добре">${esc(x.text)}</textarea>`;
  show(head(`Питання ${A.step + 1} з ${n}`, esc(i.title)) + body, btn('primary big', 'Далі', 'next') + btn('ghost big', 'Назад', 'back'));
}
// ------------------------------------------------------------ the window with the task can be moved; it keeps to the nearer edges, so it grows inward and stays whole
let place = keep.get('place', null);
const GAP = 8, wide = () => innerWidth > 720;
function put(off) {
  const s = $('#panel').style; if (off || !wide() || !place) return s.cssText = '';
  const p = $('#panel'), x = Math.max(GAP, Math.min(place.x, innerWidth - p.offsetWidth - GAP)), y = Math.max(GAP, Math.min(place.y, innerHeight - p.offsetHeight - GAP));
  s.cssText = `${place.r ? 'left:auto;right' : 'right:auto;left'}:${x}px;${place.b ? 'top:auto;bottom' : 'bottom:auto;top'}:${y}px`;
}
function moveTo(left, top) {
  const p = $('#panel'), w = innerWidth - p.offsetWidth, h = innerHeight - p.offsetHeight, x = Math.max(GAP, Math.min(left, w - GAP)), y = Math.max(GAP, Math.min(top, h - GAP)), r = x > w / 2, b = y > h / 2;
  place = { r, b, x: r ? w - x : x, y: b ? h - y : y }; put();
}
let hold = null;
$('#panel').addEventListener('pointerdown', e => {
  if (!wide() || e.button || $('#test').className === 'alone') return;
  const grip = e.target.closest('.grip'); if (!grip && (e.pointerType !== 'mouse' || e.target.closest('button, input, textarea, label, .body') && !(doing() && e.target.closest('.body')))) return;
  const b = $('#panel').getBoundingClientRect(); hold = { x: e.clientX - b.left, y: e.clientY - b.top }; $('#panel').setPointerCapture(e.pointerId); $('#test').classList.add('drag'); if (!grip) e.preventDefault();
});
$('#panel').addEventListener('pointermove', e => { if (hold) moveTo(e.clientX - hold.x, e.clientY - hold.y); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#panel').addEventListener(n, () => { if (!hold) return; hold = null; $('#test').classList.remove('drag'); keep.set('place', place); });
$('#panel').addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !e.target.closest('.grip') || !wide()) return; e.preventDefault(); const b = $('#panel').getBoundingClientRect(); moveTo(b.left + d[0] * 24, b.top + d[1] * 24); keep.set('place', place); });
addEventListener('resize', () => { if (T && A && !hold) put($('#test').className === 'alone'); });

const change = f => { const b = $('#panel .body'), y = b ? b.scrollTop : 0; f(cell()); keepIt(); draw(); const c = $('#panel .body'); if (c) c.scrollTop = y; };
const to = (step, part = 0) => { stamp(); A.step = step; A.part = part; state = ''; $('#toast').textContent = ''; keepIt(); draw(); tick(); if (doing() && screen) walk(screen); };
const ready = () => {
  const i = item(), x = cell();
  if (i.kind === 'task') { if (x.done === 'yes' && asks(i) && !x.text.trim()) { toast('Напишіть, що ви знайшли', 1); $('[data-in=text]').focus(); return false; } return true; }
  const ok = i.kind === 'scale' ? x.ease : i.kind === 'choice' ? x.pick.length : x.text.trim(); if (!ok) toast('Дайте відповідь, щоб іти далі', 1); return ok;
};
const device = () => innerWidth <= 720 ? 'Телефон' : innerWidth <= 1100 && matchMedia('(pointer: coarse)').matches ? 'Планшет' : 'Комп’ютер';
async function send() {
  if (state === 'wait') return;
  if (trial) { state = 'sent'; return draw(); }
  if (script) {
    state = 'wait'; draw();
    const items = Object.fromEntries(Object.entries(A.items).map(([k, x]) => [k, { text: x.text, note: noteOf(x), done: x.done, ease: x.ease, sec: x.sec, pick: x.pick }]));
    const r = await ask({ act: 'send', id: T.id, answer: { uid: A.uid, who: A.who, final: A.final, device: device(), items } });
    if (!r.ok) { state = 'fail'; return draw(); }
    keep.drop(slot('draft', T.id));
  }
  // without a table the answers stay here until the person copies them
  state = 'sent'; keep.set(slot('sent', T.id), true); draw();
}
const inWords = () => [T.name + ': ' + T.title].concat(A.who ? ['Ім’я: ' + A.who] : [], T.items.map((i, k) => { const x = A.items[i.id] || { pick: [] }; return `${k + 1}. ${i.title}\n` + (i.kind === 'choice' ? x.pick.join(', ') : i.kind === 'scale' ? x.ease : i.kind === 'text' ? x.text : [`Вийшло: ${DONE[x.done] || ''}`, `Легкість: ${x.ease}`, `Час: ${Math.round(x.sec)} с`, x.text, noteOf(x)].filter(Boolean).join('\n')); }), A.final ? ['Наостанок: ' + A.final] : []).join('\n\n');
const DO = {
  reload: () => location.reload(), start: () => to(0), copy: () => copy(inWords(), 'Відповіді скопійовано'), send,
  done(id) { const x = cell(); if (x.done !== id) x.tags = []; x.done = id; to(A.step, 1); },
  again: () => to(A.step, 0), next() { if (ready()) to(A.step + 1); },
  back() { const p = A.step - 1; to(p, p >= 0 && T.items[p].kind === 'task' ? 1 : 0); },
  ease: id => change(x => { const was = mood(x); x.ease = +id; if (was !== mood(x)) x.tags = []; }), tag: id => change(x => x.tags = x.tags.includes(id) ? x.tags.filter(t => t !== id) : [...x.tags, id]),
  pick: id => change(x => x.pick = [id]), many: id => change(x => x.pick = x.pick.includes(id) ? x.pick.filter(o => o !== id) : [...x.pick, id])
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && DO[b.dataset.act]) DO[b.dataset.act](b.dataset.id); });
document.addEventListener('input', e => { const k = e.target.dataset.in; if (!k) return; if (k === 'who' || k === 'final') A[k] = e.target.value; else cell()[k] = e.target.value; keepIt(); });
// a closed or hidden page does not count as work on the task
document.addEventListener('visibilitychange', () => { if (!T || !A) return; if (document.hidden) { stamp(); keepIt(); } else tick(); });
open();
