// ------------------------------------------------------------ accounts: they live in this browser only, there is no server behind them yet
// AUTH = { on: '' | 'demo' | account id, list: [{ id, n, e, salt, h }], lang }, kept next to the workspaces; see js/data.js
const byMail = e => AUTH.list.find(a => a.e === String(e || '').trim().toLowerCase());
const account = () => AUTH.list.find(a => a.id === AUTH.on);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
// the password itself is never saved, only what PBKDF2 makes of it
async function hashOf(pass, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, k, 256));
}
async function setPass(a, pass) { a.salt = hex(crypto.getRandomValues(new Uint8Array(16))); a.h = await hashOf(pass, a.salt); }
const MIN = 8, MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const nameParts = n => { const w = n.split(/\s+/); return { n, s: w[1] ? `${w[0]} ${w[1][0]}.` : n, i: (w[1] ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase() }; };
// a new account starts with an empty workspace and one person in it, the owner
const newSpace = (n, org) => ({ ...seed(), lang: S.lang, me: 'u1', team: { u1: { ...nameParts(n), role: 'Власник', access: 'Owner', cap: 40, tags: [], tg: '', rate: 0, pay: '', acc: '' } }, projects: [], tasks: [], feed: [], blank: true, org: { n: org, goal: 60 } });

// ------------------------------------------------------------ the pages before the workspace
const DOORS = {
  login: { t: 'Вхід', s: 'Раді бачити знову', ok: 'Увійти', f: ['e', 'pass'] },
  signup: { t: 'Реєстрація', s: 'Чотири поля, і можна ставити задачі', ok: 'Створити акаунт', f: ['n', 'org', 'e', 'fresh'] },
  newpass: { t: 'Новий пароль', s: 'Листів Wink ще не надсилає, тому пароль міняється одразу тут', ok: 'Змінити й увійти', f: ['e', 'fresh'] }
};
const FIELD = {
  n: ['Ім’я', 'Максим Бондар', 'text', 'name'], org: ['Назва компанії', 'Моя агенція', 'text', 'organization'], e: ['Email', 'name@company.com', 'email', 'username'],
  pass: ['Пароль', '', 'password', 'current-password'], fresh: ['Пароль', '', 'password', 'new-password']
};
const door = { v: {}, err: {}, see: false, busy: false };
const longEnough = () => { const ok = (door.v.fresh || '').length >= MIN; return `<span class="row g8 small ${ok ? 'ok' : 't2'}" id="long">${icon(ok ? 'check-circle!' : 'lock-simple')}${tr('Щонайменше 8 символів')}</span>`; };
function doorField(k, page) {
  const [l, ph, type, auto] = FIELD[k], e = door.err[k], secret = type === 'password';
  return `<div class="field${e ? ' bad' : ''}"><span class="row between"><label class="label" for="d-${k}">${tr(page === 'newpass' && secret ? 'Новий пароль' : l)}</label>${k === 'pass' ? `<a class="linkbtn small" href="#newpass">${tr('Не пам’ятаю пароль')}</a>` : ''}</span><span class="control body"><input id="d-${k}" name="${k}" type="${secret && door.see ? 'text' : type}" value="${esc(door.v[k])}" placeholder="${ph ? esc(tr(ph)) : ''}" autocomplete="${auto}" ${secret || k === 'e' ? 'autocapitalize="none" spellcheck="false"' : ''} maxlength="120" ${e ? 'aria-invalid="true"' : ''}>${secret ? `<button type="button" class="iconbtn" aria-label="${door.see ? tr('Сховати пароль') : tr('Показати пароль')}" data-act="seepass">${icon(door.see ? 'eye-slash' : 'eye', 20)}</button>` : ''}</span>${e ? `<span class="small msg" role="alert">${tr(e)}</span>` : k === 'fresh' ? longEnough() : ''}</div>`;
}
function doorPage(r) {
  const page = DOORS[r] ? r : 'login', d = DOORS[page], ln = S.lang === 'en';
  document.title = tr(d.t); document.documentElement.lang = S.lang; document.body.classList.remove('fold');
  // the right side keeps running while the form is redrawn
  const side = $('.doorart'), keep = side && side.lang === S.lang, art = keep ? '' : scenes();
  const page1 = `<div class="door"><div class="doorside"><div class="row g12 between"><span class="row g12"><img src="img/wink-mark.svg" width="32" height="32" alt=""><span class="h3">Wink</span></span><button type="button" class="langbtn label" ${act('lang', ln ? 'uk' : 'en')} aria-label="${ln ? 'Українська' : 'English'}">${ln ? 'EN' : 'UA'}</button></div>
    <form class="doorform" data-form="door" data-id="${page}" novalidate><div class="col g4"><h1 class="display">${tr(d.t)}</h1><p class="body t2">${tr(d.s)}</p></div>${page === 'login' ? `<div class="col g12">${btn(tr('Подивитися демо'), 'eye', 'accent', 'demo', '', true)}<p class="small t2" style="text-align:center">${tr('Без реєстрації, з готовими даними')}</p></div><p class="orline small t2"><span>${tr('або увійди в акаунт')}</span></p>` : ''}<div class="fields">${d.f.map(k => doorField(k, page)).join('')}</div>
      <div class="col g12"><button type="submit" class="btn ${page === 'login' ? 'secondary' : 'accent'} fill" ${door.busy ? 'disabled' : ''}>${tr(d.ok)}</button></div>
      <p class="body t2 mid row g8">${page === 'login' ? `${tr('Ще немає акаунта?')} <a class="doorlink strong" href="#signup">${tr('Зареєструватися')}</a>` : `${tr(page === 'signup' ? 'Уже є акаунт?' : 'Пригадався пароль?')} <a class="doorlink strong" href="#login">${tr('Увійти')}</a>`}</p></form>
    <p class="small t2">${tr('Акаунт і дані зберігаються лише в цьому браузері. Не вводь пароль від інших сервісів.')}</p></div>
    ${art}</div>`;
  if (keep) $('.doorside').outerHTML = page1.slice('<div class="door">'.length, -6); else { $('#app').innerHTML = page1; play(stage.k); }
}
// what is typed stays while moving between the pages, except the passwords
function enter(id, space, title, msg) {
  AUTH.on = id; if (space) S = fill(space); else S = loadSpace(); S.lang = AUTH.lang || S.lang; saveAuth(); save();
  Object.assign(door, { v: {}, err: {}, see: false, busy: false }); ui.f = noFilter(); ui.q = '';
  if (DOORS[route()]) go('dashboard'); else render(); if (title) toast(title, msg);
}
// who you are here and that nothing can be broken: without it a full workspace is confusing at first
function openDemo() {
  const moves = DOORS[route()]; enter('demo'); if (AUTH.met || !owner()) return;
  // the change of the page closes every window, so this one waits for it
  if (moves) addEventListener('hashchange', hello, { once: true }); else hello();
}
function hello() {
  AUTH.met = true; saveAuth(); ui.back = null; ui.modal = { k: 'hello', v: {}, err: {} };
  $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="modal hello" role="dialog" aria-modal="true" aria-labelledby="mt" aria-describedby="ms"><img src="img/wink-mark.svg" width="72" height="72" alt=""><div class="col g8"><h2 class="h2" id="mt">${tr('Це демо, ти власник агенції')}</h2><p class="body t2" id="ms">${tr('Дані вигадані, натискай що завгодно')}</p></div>${btn(tr('Все зрозуміло'), '', 'accent', 'close', '', true)}</div></div>`;
  $('#app').inert = true; document.body.style.overflow = 'hidden'; $('#layer .btn').focus({ preventScroll: true });
}
function leave() {
  while (ui.modal) closeModal(); closeMenu(); closeToast(); const l = S.lang; AUTH.on = ''; S = loadSpace(); S.lang = l; saveAuth(); go('login');
}
const doorErr = (k, msg) => { door.err = { [k]: msg }; render(); const i = $(`#d-${k}`); if (i) i.focus(); };
async function knock(f) {
  if (door.busy) return; const page = f.dataset.id, v = door.v, t = k => (v[k] || '').trim(), e = t('e').toLowerCase(), a = byMail(e);
  if (page === 'signup' && !t('n')) return doorErr('n', 'Напиши ім’я');
  if (page === 'signup' && !t('org')) return doorErr('org', 'Напиши назву');
  if (!MAIL.test(e)) return doorErr('e', 'Напиши email як name@company.com');
  if (page === 'signup' && a) return doorErr('e', 'Такий акаунт уже є. Увійди або зміни пароль');
  if (page === 'newpass' && !a) return doorErr('e', 'У цьому браузері немає такого акаунта');
  if (page === 'login' && !v.pass) return doorErr('pass', 'Напиши пароль');
  if (page !== 'login' && (v.fresh || '').length < MIN) return doorErr('fresh', 'Щонайменше 8 символів');
  door.busy = true; door.err = {}; $('.doorform [type=submit]').disabled = true;
  try {
    if (page === 'login') {
      // the same answer for a wrong address and a wrong password
      const ok = await hashOf(v.pass, a ? a.salt : 'none') === (a && a.h); door.busy = false;
      return ok ? enter(a.id) : doorErr('pass', 'Email або пароль не підходить');
    }
    const x = a || { id: 'a' + Date.now().toString(36), n: t('n'), e }; await setPass(x, v.fresh);
    if (a) return enter(a.id, null, tr('Пароль змінено'), a.e);
    AUTH.list.push(x); enter(x.id, newSpace(x.n, t('org')), tr('Акаунт створено'), tr('Почни з першого проєкту'));
  } catch (err) { door.busy = false; render(); toast(tr('Не вдалося зберегти пароль'), tr('Відкрий сайт через https або з теки на комп’ютері'), 'err'); }
}
document.addEventListener('input', e => {
  const i = e.target; if (!i.closest('.doorform')) return; door.v[i.name] = i.value;
  if (i.name === 'fresh' && $('#long')) $('#long').outerHTML = longEnough();
});

// ------------------------------------------------------------ the account inside the workspace
function accountCard() {
  const a = account();
  return `<section class="card"><div class="head">${titled(tr('Акаунт'), a ? tr('Зберігається лише в цьому браузері') : tr('Це демо з тестовими даними'))}</div><div class="panel"><div class="row g12 setrow">${icon(a ? 'user' : 'eye', 24, 't1')}${titled(a ? a.e : tr('Свій простір'), a ? a.n : tr('Порожній, з назвою твоєї компанії'), 'strong')}${a ? btn(tr('Змінити пароль'), null, 'secondary', 'password') : btn(tr('Зареєструватися'), null, 'secondary', 'tosignup')}</div></div><div class="row g8 right" style="flex-wrap:wrap">${a ? btn(tr('Видалити акаунт'), null, 'ghost', 'dropaccount') : ''}${btn(a ? tr('Вийти') : tr('Вийти з демо'), 'sign-out', 'secondary', 'logout')}</div></section>`;
}
const MODALS_AUTH = {
  password: {
    t: 'Змінити пароль', s: 'Старий пароль більше не підійде', ok: 'Змінити', init: () => ({ old: '', fresh: '' }),
    body: () => input('old', tr('Поточний пароль'), '', { type: 'password', auto: 'current-password', max: 120 }) + input('fresh', tr('Новий пароль'), tr('Щонайменше 8 символів'), { type: 'password', auto: 'new-password', max: 120 }),
    save(m) {
      const v = m.v, a = account(); if (m.busy || !need(m, [['old', v.old, 'Напиши пароль'], ['fresh', (v.fresh || '').length >= MIN, 'Щонайменше 8 символів']])) return false;
      m.busy = true; hashOf(v.old, a.salt).then(async h => {
        m.busy = false; if (h !== a.h) { m.err = { old: 'Поточний пароль не підходить' }; if (ui.modal === m) drawModal(); return; }
        await setPass(a, v.fresh); saveAuth(); if (ui.modal === m) closeModal(); toast(tr('Пароль змінено'), a.e);
      }); return false;
    }
  }
};
const DO_AUTH = {
  scene: k => play(k),
  demo: openDemo, logout: leave, password: () => openModal('password'),
  tosignup() { leave(); go('signup'); },
  seepass() { door.see = !door.see; const i = $('.doorform input[name=pass], .doorform input[name=fresh]'), k = i.name; render(); const n = $('#d-' + k); n.focus(); n.setSelectionRange(n.value.length, n.value.length); },
  dropaccount() {
    const a = account(); openModal('sure', { t: tr('Видалити акаунт?'), s: tr('Проєкти, задачі й файли зникнуть назавжди'), ok: tr('Видалити'), l: [['Email', a.e], [tr('Проєкти'), String(S.projects.length)], [tr('Задачі'), nTasks(S.tasks.length)]], do() {
      dropFiles(); try { localStorage.removeItem(spaceKey()); } catch (e) { /* storage is off */ } AUTH.list = AUTH.list.filter(x => x !== a); setTimeout(() => { leave(); toast(tr('Акаунт видалено'), a.e, 'info'); }); } });
  }
};
