// ------------------------------------------------------------ helpers
const $ = (s, el = document) => el.querySelector(s), esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const icon = (n, fill) => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${PH[n][fill ? 1 : 0]}</svg>`;
const btn = (kind, text, act, id = '', ic = '') => `<button class="btn ${kind}" data-act="${act}" data-id="${esc(id)}">${ic ? icon(ic) : ''}${text}</button>`;
const letters = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'bcdfghjkmnpqrstvwxz'[b % 19]).join('');
const many = (n, one, few, lot) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : lot); };
const keep = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('winktest-' + k)) || d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('winktest-' + k, JSON.stringify(v)); } catch (e) { } }, drop(k) { try { localStorage.removeItem('winktest-' + k); } catch (e) { } } };

// ------------------------------------------------------------ the tasks: from the «Досліди» table by the link, or these ones for a look without saving
const HERE = {
  id: 'wink-start', name: 'Wink', title: 'Тест зручності кабінету агенції', askName: true, final: 'Що ще сподобалося або заважало?',
  intro: 'Wink веде проєкти, задачі й виплати невеликої агенції. Уявіть, що ви її директор. Перевіряємо сайт, а не вас, тому неправильних дій немає.',
  items: [
    { id: 'a', kind: 'task', title: 'Знайдіть, кому з команди ви винні найбільше і скільки', asks: true },
    { id: 'b', kind: 'task', title: 'Знайдіть задачу, яка запізнюється найдовше. Напишіть її назву', asks: true },
    { id: 'c', kind: 'task', title: 'Поставте Аліні нову задачу за 5 000 ₴', asks: false },
    { id: 'd', kind: 'task', title: 'Дмитро здав анімації. Прийміть роботу й позначте, що заплатили', asks: false }
  ]
};
const own = new URLSearchParams(location.search), saved = (() => { try { return new URL(TEST_LINK).searchParams; } catch (e) { return new URLSearchParams(); } })();
// the address of the table: from the link, from config.js, or from «Досліди» opened in the same browser on the same site
const params = own.has('s') ? own : saved.has('s') ? saved : own;
const near = (() => { try { return (JSON.parse(localStorage.getItem('doslidy-conn')).url.match(/^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/([\w-]+)\/exec$/) || [])[1] || ''; } catch (e) { return ''; } })();
const table = params.get('s') || near, script = /^[\w-]{20,}$/.test(table) ? `https://script.google.com/macros/s/${table}/exec` : '';
async function ask(q) {
  // plain text, so that the browser sends the request to Google straight away
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 40000);
  try { const r = await fetch(script, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(q), signal: stop.signal }); return JSON.parse(await r.text()); }
  catch (e) { return { error: 'net' }; } finally { clearTimeout(t); }
}
let toastT; function toast(text, bad) { clearTimeout(toastT); $('#toast').innerHTML = `<span class="${bad ? 'err' : 'ok'}">${icon(bad ? 'warning-circle' : 'check-circle', 1)}</span><span>${esc(text)}</span>`; toastT = setTimeout(() => $('#toast').textContent = '', 4000); }
async function copy(text, said) {
  try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast(said);
}
