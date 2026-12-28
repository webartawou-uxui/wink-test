// ------------------------------------------------------------ the right side of the login page: two small scenes that take turns
// the usual questions from the work chat, each one gets its answer from Wink
const CHAT = [
  ['ДК', 'Де оплата? Ви не забули?', 'seal-check!', 'ok', 'Виплату записано', '14 500 ₴, Дмитро бачить дату і квитанцію'],
  ['АТ', 'То макет прийняли чи ще дивитесь?', 'wallet!', 'warn', 'Роботу прийнято', '6 500 ₴ уже в черзі на виплату'],
  ['ІМ', 'А скільки там лишилося від бюджету?', 'folder!', 'info', 'Лишилося 45 700 ₴', 'Редизайн магазину, маржа 57%'],
  ['СР', 'Хто бере банери? Мені ніхто не писав', 'kanban!', 't1', 'Нова задача для Софії', 'Банери, 4 800 ₴, до 28 грудня'],
  ['ДК', 'Скиньте ще раз фінальний файл', 'paperclip!', 't1', 'Сцени.fig', 'Лежить у задачі, у чаті шукати не треба']
];
// the board: stage, name, price, person; the first one is the task that travels
const DEMO = [[0, 'Анімації для мобільної', 14500, 'ДК'], [0, 'Аудит креативів', 5500, 'СР'], [1, 'Головна і каталог', 12000, 'АТ'], [2, 'Банери', 4800, 'СР'], [2, 'Сторінка цін', 6500, 'АТ'], [3, 'UI-кіт', 5500, 'АТ']];
// name, icon, how long it stays, and the headlines: each time round the next one
const SCENES = {
  chat: ['Чат', 'chat-circle', 9000, ['Щоб ніхто не питав, де оплата', 'Чат для жартів, гроші у Wink', 'Менше «а що там по грошах?»']],
  board: ['Дошка', 'kanban', 9600, ['Перетягни задачу аж до оплати', 'Роботу прийнято, гроші вже в черзі']],
  budget: ['Бюджет', 'wallet', 8600, ['Бюджет скаже «стоп» раніше за клієнта', 'Видно, що лишиться, ще до початку роботи']],
  team: ['Команда', 'users-three', 7600, ['Одразу видно, хто вільний', 'Роздай задачі так, щоб ніхто не згорів']],
  bill: ['Рахунок', 'receipt', 7600, ['Рахунок збирається сам', 'Заплатили, і всім це видно']]
};
// run: the number of the scene that plays now, an older one stops by itself; said: how many headlines a scene has already shown; from: where the chat goes on
const stage = { k: 'chat', run: 0, said: {}, from: 0 };
const EASE = 'cubic-bezier(.2, .8, .2, 1)', GLIDE = 'cubic-bezier(.5, 0, .2, 1)';
const scenes = () => `<div class="doorart" lang="${S.lang}"><div class="scene" aria-hidden="true"></div><div class="doorhead"><img src="img/wink-animated.svg" alt=""><div class="col g12 f"><h2 class="h1"></h2><div class="scenetabs"></div></div></div></div>`;
async function play(k) {
  const run = ++stage.run, box = $('.scene'), bar = $('.scenetabs'), all = Object.keys(SCENES), [, , ms, heads] = SCENES[k], n = stage.said[k] = (stage.said[k] ?? -1) + 1, start = performance.now(), held = bar.contains(document.activeElement); stage.k = k;
  bar.innerHTML = tabs(all.map(x => [x, SCENES[x][1], SCENES[x][0]]), k, 'scene'); if (held) bar.querySelector('.on').focus({ preventScroll: true });
  const head = $('.doorhead h2'); head.textContent = tr(heads[n % heads.length]);
  box.className = 'scene ' + k; box.innerHTML = '';
  // a scene waits only through this: false means that the page or the scene has changed
  const wait = ms => new Promise(ok => setTimeout(() => ok(run === stage.run && box.isConnected), ms));
  if (!calm.matches) {
    head.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
    // the line on the open tab shows how soon the next scene comes
    const line = document.createElement('i'); bar.querySelector('.on').append(line); line.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], ms);
  }
  const act = { chat: chatScene, board: boardScene, budget: budgetScene, team: teamScene, bill: billScene }[k];
  if (await act(box, wait) && await wait(Math.max(0, ms - (performance.now() - start)))) play(all[(all.indexOf(k) + 1) % all.length]);
}
const rise = (e, y = 12) => { if (!calm.matches) e.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE }); };
// a number that runs to its new value
function runTo(e, from, to, show, ms = 500) {
  if (calm.matches) { e.textContent = show(to); return; }
  const t0 = performance.now(), tick = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); e.textContent = show(Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 100) * 100); if (k < 1 && e.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
const sceneNote = (box, i, c, t, m) => { const e = document.createElement('div'); e.className = 'reply paidnote on'; e.innerHTML = `${icon(i, 24, c)}<div class="f"><div class="strong cut">${tr(t)}</div><div class="small t2 cut">${tr(m)}</div></div>`; box.append(e); rise(e, 16); return e; };
async function chatScene(box, wait) {
  const ask = m => `<span class="av label">${esc(m[0])}</span><span class="say body">${tr(m[1])}</span>`;
  const reply = m => `${icon(m[2], 24, m[3])}<div class="f"><div class="strong cut">${tr(m[4])}</div><div class="small t2 cut">${tr(m[5])}</div></div>`;
  const add = (cls, html) => {
    const e = document.createElement('div'); e.className = cls; e.innerHTML = html; box.append(e);
    if (calm.matches) return e;
    // everything above moves up by the height of the new one
    const h = e.offsetHeight + 12, o = { duration: 260, easing: EASE };
    for (const x of box.children) if (x !== e) x.animate([{ transform: `translateY(${h}px)` }, { transform: 'none' }], o);
    e.animate([{ opacity: 0, transform: `translateY(${h / 2}px)` }, { opacity: 1, transform: 'none' }], o); return e;
  };
  if (calm.matches) { CHAT.slice(0, 3).forEach(m => { add('ask', ask(m)); add('reply', reply(m)); }); return false; }
  // three questions a round, the next round goes on from there
  for (let n = 0; n < 3; n++) {
    const m = CHAT[stage.from++ % CHAT.length];
    // it does not open empty
    if (!n) { box.innerHTML = `<div class="ask">${ask(m)}</div><div class="reply">${reply(m)}</div>`; if (!await wait(1300)) return false; continue; }
    const e = add('ask', `<span class="av label">${esc(m[0])}</span><span class="say"><span class="dots"><i></i><i></i><i></i></span></span>`);
    if (!await wait(800)) return false; e.innerHTML = ask(m);
    if (!await wait(1000)) return false; add('reply', reply(m));
    if (!await wait(1500)) return false;
  }
  return true;
}
async function boardScene(box, wait) {
  const at = DEMO.map(x => x[0]);
  box.innerHTML = ORDER.map((s, k) => `<div class="lane"><div class="row g8">${icon(STATUS[s].i + '!', 20, STATUS[s].h)}<span class="small strong cut">${tr(SN[s])}</span></div><div class="small t2 total"></div>${DEMO.filter(x => x[0] === k).map(x => `<div class="dcard" data-n="${DEMO.indexOf(x)}"><span class="small strong">${tr(x[1])}</span><span class="row between"><span class="small">${uah(x[2])}</span><span class="av label">${esc(x[3])}</span></span></div>`).join('')}</div>`).join('') + '<svg class="arrow" viewBox="0 0 24 24" width="28" height="28"><path d="M5 3l14.5 7.2-6.2 2-2.6 6z" fill="#fff" stroke="#0a0a0a" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const lanes = [...box.querySelectorAll('.lane')], card = box.querySelector('[data-n="0"]'), hand = box.querySelector('.arrow');
  const totals = () => lanes.forEach((l, k) => { l.querySelector('.total').textContent = uah(sum(DEMO.filter((x, i) => at[i] === k).map(x => ({ a: x[2] })))); });
  const drop = k => { at[0] = k; lanes[k].querySelector('.total').after(card); totals(); };
  const paidNote = () => sceneNote(box, 'seal-check!', 'ok', 'Виплату записано', '14 500 ₴, Дмитро бачить дату і квитанцію');
  totals(); if (calm.matches) { drop(3); hand.remove(); paidNote(); return false; }
  // the arrow points at a spot of the card, and both travel together
  let x = box.clientWidth * .6, y = box.clientHeight * .7; hand.style.transform = `translate(${x}px, ${y}px)`;
  const spot = () => { const b = box.getBoundingClientRect(), r = card.getBoundingClientRect(); return [r.left - b.left + r.width * .55, r.top - b.top + r.height * .6]; };
  const glide = (to, ms) => { hand.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${to[0]}px, ${to[1]}px)` }], { duration: ms, easing: GLIDE }); [x, y] = to; hand.style.transform = `translate(${x}px, ${y}px)`; };
  if (!await wait(700)) return false;
  for (let k = 1; k < 4; k++) {
    glide(spot(), k === 1 ? 700 : 250); if (!await wait(k === 1 ? 760 : 300)) return false;
    card.classList.add('held'); if (!await wait(220)) return false;
    const minis = [...box.querySelectorAll('.dcard')], was = minis.map(e => e.getBoundingClientRect());
    lanes[k].classList.add('over'); const old = at[0]; drop(k); at[0] = old; totals(); const to = spot();
    minis.forEach((e, i) => { const r = e.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top; if (dx || dy) e.animate([{ transform: `translate(${dx}px, ${dy}px)${e === card ? ' rotate(2deg)' : ''}` }, { transform: `none` }], { duration: e === card ? 800 : 260, easing: e === card ? GLIDE : EASE }); });
    glide(to, 800); if (!await wait(820)) return false;
    at[0] = k; totals(); card.classList.remove('held'); lanes[k].classList.remove('over');
    if (k === 3) paidNote();
    if (!await wait(k === 3 ? 600 : 800)) return false;
  }
  glide([box.clientWidth * .5, box.clientHeight * .6], 700); return true;
}
// a budget goes down task by task, and the one that does not fit is stopped
async function budgetScene(box, wait) {
  const all = 80000, SPEND = [['Головна і каталог', 12000], ['Анімації для мобільної', 14500], ['Фільтри каталогу', 7800]]; let left = all;
  box.innerHTML = `<div class="show"><div class="row g12">${icon('storefront!', 24, 'info')}<span class="strong f cut">${tr('Редизайн магазину')}</span><span class="small t2">${uah(all)}</span></div><div class="col g4"><span class="small t2">${tr('Лишилося')}</span><span class="display snum">${uah(all)}</span></div><div class="gauge">${'<i class="on"></i>'.repeat(20)}</div><div class="col g8 rows"></div></div>`;
  const num = box.querySelector('.snum'), cells = [...box.querySelectorAll('.gauge i')], rows = box.querySelector('.rows');
  const row = (t, a, bad) => { const e = document.createElement('div'); e.className = 'srow' + (bad ? ' bad' : ''); e.innerHTML = `<span class="body f cut">${tr(t)}</span><span class="strong none">−${uah(a)}</span>`; rows.append(e); rise(e); };
  if (!calm.matches && !await wait(700)) return false;
  for (const [t, a] of SPEND) {
    row(t, a); runTo(num, left, left - a, uah); left -= a; cells.forEach((c, i) => c.classList.toggle('on', i < Math.round(left / all * 20)));
    if (!calm.matches && !await wait(1100)) return false;
  }
  if (!calm.matches && !await wait(300)) return false;
  row('Відеоролик для каталогу', 52000, true); if (!calm.matches && !await wait(500)) return false;
  sceneNote(box, 'warning-circle!', 'err', 'Не вміщується в бюджет', 'Бракує 6 300 ₴, скажи клієнту зараз'); return !calm.matches;
}
// hours of the team fill up, and the free person gets the task
async function teamScene(box, wait) {
  const PEOPLE = [['ДК', 'Дмитро Коваленко', 19, 20], ['СР', 'Софія Руденко', 15, 16], ['ІМ', 'Ірина Мельник', 8, 10], ['АТ', 'Аліна Ткаченко', 12, 40]];
  const words = (h, cap) => tr('{0} з {1} год', h, cap);
  box.innerHTML = `<div class="show">${PEOPLE.map(([i, n, h, cap]) => `<div class="srow person"><span class="av label">${esc(i)}</span><div class="col g8 f"><div class="row between"><span class="strong cut">${tr(n)}</span><span class="small t2 none hours">${words(h, cap)}</span></div><div class="hload"><i style="width:${h / cap * 100}%;background:var(--${h / cap > .75 ? 'warn' : 'ok'})"></i></div></div></div>`).join('')}</div>`;
  const list = [...box.querySelectorAll('.person')], free = list[3], bar = free.querySelector('.hload i');
  if (!calm.matches) {
    list.forEach((e, i) => { rise(e); e.querySelector('.hload i').animate([{ width: 0 }, {}], { duration: 700, delay: 150 * i, easing: EASE, fill: 'backwards' }); });
    if (!await wait(1900)) return false;
  }
  free.classList.add('pick'); free.querySelector('.hours').outerHTML = `<span class="small ok none hours">${tr('Вільно 28 год')}</span>`;
  if (!calm.matches && !await wait(1500)) return false;
  bar.style.width = '50%'; free.querySelector('.hours').textContent = tr('Вільно 20 год');
  if (!calm.matches) bar.animate([{ width: '30%' }, {}], { duration: 500, easing: EASE });
  sceneNote(box, 'kanban!', 't1', 'Нова задача для Аліни', 'Банери, 8 год, до 30 грудня'); return !calm.matches;
}
// accepted tasks add up to an invoice, then it is paid
async function billScene(box, wait) {
  const LINES = [['Анімації для мобільної', 14500], ['Кошик і оформлення', 9000], ['Фільтри каталогу', 7800]]; let all = 0;
  box.innerHTML = `<div class="show"><div class="row g12">${icon('receipt!', 24, 't1')}<div class="f"><div class="h3">${tr('Рахунок')} W-004</div><div class="small t2 cut">${tr('Дмитро Коваленко')}</div></div><span class="state"></span></div><div class="col g8 rows"></div><div class="row between"><span class="body t2">${tr('Разом')}</span><span class="h1 snum">${uah(0)}</span></div></div>`;
  const num = box.querySelector('.snum'), rows = box.querySelector('.rows'), state = box.querySelector('.state'), mark = (t, c, i) => { state.innerHTML = chip(tr(t), c, i); rise(state, 0); };
  mark('До виплати', 'warn', 'wallet!'); if (!calm.matches && !await wait(600)) return false;
  for (const [t, a] of LINES) {
    const e = document.createElement('div'); e.className = 'srow'; e.innerHTML = `${icon('check-circle!', 20, 'ok')}<span class="body f cut">${tr(t)}</span><span class="strong none">${uah(a)}</span>`; rows.append(e); rise(e);
    runTo(num, all, all + a, uah); all += a; if (!calm.matches && !await wait(950)) return false;
  }
  if (!calm.matches && !await wait(500)) return false;
  mark('Оплачено', 'ok', 'seal-check!'); sceneNote(box, 'seal-check!', 'ok', 'Виплату записано', '31 300 ₴, квитанція вже в рахунку'); return !calm.matches;
}
