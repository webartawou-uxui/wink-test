// ------------------------------------------------------------ files: the content lives in the browser's database, the task keeps [name, size or kind, link, file id]
const FS = {
  mem: {}, max: 50e6,
  db: new Promise(ok => { try { const r = indexedDB.open('winktest-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch (e) { ok(null); /* a closed frame: files stay until the page is closed */ } }),
  async run(mode, f) { const d = await this.db; if (!d) return null; return new Promise(ok => { try { const t = d.transaction('f', mode), r = f(t.objectStore('f')); t.oncomplete = () => ok(r && r.result !== undefined ? r.result : null); t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }); },
  keep(id, blob) { return this.mem[id] = { blob, url: URL.createObjectURL(blob) }; },
  put(id, blob) { this.keep(id, blob); return this.run('readwrite', s => s.put(blob, id)); },
  async get(id) { if (this.mem[id]) return this.mem[id]; const b = await this.run('readonly', s => s.get(id)); return this.mem[id] || (b ? this.keep(id, b) : null); },
  drop(id) { if (this.mem[id]) URL.revokeObjectURL(this.mem[id].url); delete this.mem[id]; return this.run('readwrite', s => s.delete(id)); },
  clear() { Object.values(this.mem).forEach(x => URL.revokeObjectURL(x.url)); this.mem = {}; return this.run('readwrite', s => s.clear()); }
};
const TYPE = { image: /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i, pdf: /\.pdf$/i, video: /\.(mp4|webm|mov|m4v)$/i, audio: /\.(mp3|wav|ogg|m4a)$/i, text: /\.(txt|md|csv|json|js|ts|css|html?|xml|ya?ml|log|srt)$/i };
const typeOf = x => x[2] ? 'link' : SKETCH[x[0]] && !x[3] ? 'sketch' : Object.keys(TYPE).find(k => TYPE[k].test(x[0])) || 'file';
const FILE_ICON = { link: 'link', image: 'image', pdf: 'file-pdf', video: 'play-circle', audio: 'play-circle' };

// ------------------------------------------------------------ drawings for the sample .fig files, so the sample workspace has something to show
const shape = (x, y, w, h, c = '#2a2a2a', r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const topbar = shape(0, 0, 960, 56, '#191919', 0) + shape(32, 20, 72, 16, '#ededed', 4) + rep(4, i => shape(520 + i * 80, 24, 56, 8, '#5d5d5d', 4)) + shape(872, 14, 56, 28, '#b7ff5a');
const lines = (x, y, l, c = '#5d5d5d') => l.map((w, i) => shape(x, y + i * 20, w, 8, c, 4)).join('');
const SKETCH = {
  'Каталог.fig': () => topbar + shape(32, 80, 896, 176, '#191919', 16) + shape(64, 120, 280, 24, '#ededed', 4) + lines(64, 164, [220, 180]) + shape(640, 96, 256, 144, '#142339') + rep(4, i => shape(32 + i * 228, 280, 212, 288, '#191919', 16) + shape(48 + i * 228, 296, 180, 160, ['#142339', '#1e1a36', '#2f240e', '#2f1523'][i]) + lines(48 + i * 228, 476, [140, 100]) + shape(48 + i * 228, 528, 72, 16, '#ededed', 4)),
  'Оформлення.fig': () => topbar + rep(3, i => shape(32 + i * 192, 88, 176, 32, i ? '#191919' : '#ededed')) + shape(32, 144, 560, 424, '#191919', 16) + rep(5, i => lines(56, 176 + i * 76, [96]) + shape(56, 196 + i * 76, 512, 40, '#0a0a0a')) + shape(616, 144, 312, 320, '#191919', 16) + rep(3, i => shape(640, 168 + i * 72, 56, 56) + lines(712, 180 + i * 72, [140, 88])) + shape(640, 400, 264, 40, '#b7ff5a'),
  'Сторінка цін.fig': () => topbar + shape(340, 88, 280, 28, '#ededed', 4) + shape(388, 132, 184, 36, '#191919') + shape(392, 136, 88, 28, '#2a2a2a') + rep(3, i => shape(104 + i * 256, 196, 240, 372, i === 1 ? '#2a2a2a' : '#191919', 16) + lines(128 + i * 256, 224, [88]) + shape(128 + i * 256, 252, 112, 28, '#ededed', 4) + rep(5, j => shape(128 + i * 256, 312 + j * 32, 12, 12, '#3ddc97', 4) + shape(152 + i * 256, 314 + j * 32, 120 + j * 8, 8, '#5d5d5d', 4)) + shape(128 + i * 256, 504, 192, 40, i === 1 ? '#b7ff5a' : '#0a0a0a')),
  'Сцени.fig': () => rep(3, i => shape(96 + i * 272, 24, 224, 552, '#191919', 32) + shape(112 + i * 272, 72, 192, 200, ['#1e1a36', '#142339', '#0d2a1f'][i], 16) + `<circle cx="${208 + i * 272}" cy="${220 - i * 48}" r="${28 + i * 10}" fill="${['#8a78ff', '#6ea8ff', '#3ddc97'][i]}"/>` + shape(112 + i * 272, 296, 152, 20, '#ededed', 4) + lines(112 + i * 272, 336, [192, 176, 120]) + shape(112 + i * 272, 512, 192, 40, i === 2 ? '#b7ff5a' : '#2a2a2a')),
  'План кампанії.fig': () => shape(32, 32, 260, 24, '#ededed', 4) + rep(3, i => shape(32 + i * 304, 88, 288, 160, '#191919', 16) + shape(56 + i * 304, 112, 40, 40, ['#142339', '#2f1523', '#2f240e'][i]) + lines(56 + i * 304, 176, [180, 132])) + shape(32, 272, 896, 296, '#191919', 16) + rep(6, i => shape(56, 300 + i * 44, 120, 8, '#5d5d5d', 4) + shape(216 + i * 72, 292 + i * 44, 280 - i * 16, 24, ['#6ea8ff', '#e3569f', '#ffc247', '#8a78ff', '#3ddc97', '#5d5d5d'][i], 4)),
  'Креативи.fig': () => rep(8, i => { const x = 32 + i % 4 * 228, y = 32 + Math.floor(i / 4) * 276; return shape(x, y, 212, 260, '#191919', 16) + shape(x + 16, y + 16, 180, 164, ['#2f1523', '#142339', '#2f240e', '#1e1a36'][i % 4]) + shape(x + 40, y + 84, 100, 16, '#ededed', 4) + lines(x + 16, y + 200, [120, 80]) + `<circle cx="${x + 184}" cy="${y + 216}" r="8" fill="${[1, 4, 6].includes(i) ? '#ff5c6c' : '#3ddc97'}"/>`; }),
  'Фільтри.fig': () => topbar + shape(32, 80, 232, 488, '#191919', 16) + rep(3, i => shape(56, 108 + i * 148, 96, 12, '#ededed', 4) + rep(4, j => shape(56, 140 + i * 148 + j * 26, 14, 14, j === i ? '#ededed' : '#2a2a2a', 4) + shape(82, 143 + i * 148 + j * 26, 80 + j * 14, 8, '#5d5d5d', 4))) + rep(3, i => shape(288 + i * 112, 80, 100, 32, '#2a2a2a')) + rep(6, i => shape(288 + i % 3 * 216, 136 + Math.floor(i / 3) * 220, 200, 204, '#191919', 16) + shape(304 + i % 3 * 216, 152 + Math.floor(i / 3) * 220, 168, 112) + lines(304 + i % 3 * 216, 284 + Math.floor(i / 3) * 220, [120, 72])),
  'UI-кіт.fig': () => shape(32, 32, 160, 24, '#ededed', 4) + rep(4, i => rep(3, j => shape(32 + i * 168, 88 + j * 60, 152, 44, [['#b7ff5a', '#d0ff94', '#2f3f1c'], ['#ffffff', '#ededed', '#5d5d5d'], ['#191919', '#2a2a2a', '#141414'], ['#32161a', '#ff5c6c', '#191919']][i][j]))) + rep(3, i => lines(32 + i * 304, 300, [88]) + shape(32 + i * 304, 320, 288, 44, i === 2 ? '#ff5c6c' : '#2a2a2a') + shape(33 + i * 304, 321, 286, 42, '#191919', 7) + shape(48 + i * 304, 338, 120, 8, '#5d5d5d', 4)) + rep(6, i => shape(32 + i * 152, 420, 136, 148, ['#6ea8ff', '#3ddc97', '#ffc247', '#ff5c6c', '#8a78ff', '#ededed'][i], 16))
};
const sketch = n => `<svg viewBox="0 0 960 600" role="img" aria-label="${esc(n)}"><rect width="960" height="600" fill="#0a0a0a"/>${SKETCH[n]()}</svg>`;

// a sample text file, so the text preview can be seen without uploading anything
const SAMPLE = {
  'Вимоги.txt': () => S.lang === 'en' ? `CATALOG FILTERS
Client: Krono Store
Assignee: Dmytro Kovalenko

What to do
1. Chosen filters stay after going back from a product page.
2. The number of products found is shown above the list.
3. When nothing is found, offer to clear the filters.

Filters
- Category
- Price, from and to
- Color
- In stock only

How to check
- Pick two filters, open a product, go back.
- Reload the page: the filters are still there.
- Check on a phone, 390 px wide.

Not in this task
- Sorting and search.
` : `ФІЛЬТРИ КАТАЛОГУ
Клієнт: Krono Store
Виконує: Дмитро Коваленко

Що зробити
1. Вибрані фільтри лишаються після повернення зі сторінки товару.
2. Над списком видно, скільки товарів знайдено.
3. Коли нічого не знайдено, запропонувати скинути фільтри.

Фільтри
- Категорія
- Ціна, від і до
- Колір
- Лише в наявності

Як перевірити
- Вибрати два фільтри, відкрити товар, повернутися назад.
- Оновити сторінку: фільтри мають лишитися.
- Перевірити на телефоні, ширина 390 px.

Не входить у задачу
- Сортування і пошук.
`
};
const sampleOf = x => !x[2] && !x[3] && SAMPLE[x[0]] ? new Blob([SAMPLE[x[0]]()], { type: 'text/plain' }) : null;

// ------------------------------------------------------------ small pictures in lists
function thumb(x) {
  const k = typeOf(x), m = x[3] && FS.mem[x[3]];
  return `<span class="thumb${k === 'image' && x[3] || k === 'sketch' ? ' shot' : ''}" ${k === 'image' && x[3] && !m ? `data-file="${esc(x[3])}"` : ''}>${k === 'sketch' ? sketch(x[0]) : m && k === 'image' ? `<img src="${m.url}" alt="">` : icon(FILE_ICON[k] || 'file-text', 20, 't2')}</span>`;
}
// pictures come from the database a moment after the page is drawn
function thumbs() { document.querySelectorAll('.thumb[data-file]').forEach(async e => { const m = await FS.get(e.dataset.file); if (m && e.isConnected) e.innerHTML = `<img src="${m.url}" alt="">`; else e.classList.remove('shot'); }); }
const sizeOf = n => n > 1e6 ? (n / 1e6).toFixed(1).replace('.', S.lang === 'en' ? '.' : ',') + ' ' + tr('МБ') : Math.max(1, Math.round(n / 1e3)) + ' ' + tr('КБ');
// a picked or dropped file becomes a line of the task
function stored(f) {
  const x = [f.name.slice(0, 120), sizeOf(f.size)]; if (f.size > FS.max) { toast(tr('Файл завеликий'), tr('До 50 МБ. Додай посилання на нього'), 'err'); return null; }
  x[2] = ''; x[3] = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); FS.put(x[3], f); return x;
}
const linked = (u, kind = 'Посилання') => [u.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 60), kind, u];
// the box with files inside a form
const fileBox = v => `<div class="field"><span class="label">${tr('Матеріали')}</span><div class="box">${v.files.map((x, i) => `<div class="row g12"><button type="button" class="row g12 f" ${act('preview', i)}>${thumb(x)}${titled(x[0], x[1], 'body')}</button><button type="button" class="iconbtn" aria-label="${tr('Прибрати')}: ${esc(x[0])}" ${act('dropitem', 'files:' + i)}>${icon('x')}</button></div>`).join('')}<div class="todo">${icon('paperclip', 20, 't2')}<input id="m-link" name="link" class="body" value="${esc(v.link)}" placeholder="${tr('Посилання або файл сюди')}" aria-label="${tr('Посилання або файл сюди')}" autocomplete="off" maxlength="400"><button type="button" class="linkbtn small" data-act="pickfile" data-id="">${tr('Вибрати файл')}</button></div></div></div>`;

// ------------------------------------------------------------ the viewer
// o: files, i: which one, task: where they belong, under: the form to come back to
function view(files, i, task) {
  closeMenu(); const under = ui.modal; if (!under) ui.back = document.activeElement;
  ui.modal = { k: 'view', v: { files, i, task }, err: {}, under }; drawView();
}
function drawView() {
  const { files, i, task } = ui.modal.v, x = files[i], k = typeOf(x), t = task && TK(task), many = files.length > 1;
  const mayDrop = t && t.files.includes(x) && (boss() || t.u === S.me) && t.s !== 'Paid' && x[1] !== 'Квитанція';
  $('#layer').innerHTML = `<div class="scrim" data-act="scrim"><div class="modal viewer" role="dialog" aria-modal="true" aria-label="${tr('Перегляд файлу')}"><div class="row g12"><div class="f"><h2 class="h2 cut">${esc(x[0])}</h2><p class="small t2 cut">${esc(k === 'sketch' ? tr('Ескіз для прикладу') : x[1])}${t ? ` · ${esc(t.t)}` : ''}</p></div>
    <span class="row g8 none">${mayDrop ? `<button type="button" class="btn ghost sq" aria-label="${tr('Прибрати файл')}" data-act="unfile">${icon('trash', 24)}</button>` : ''}${k === 'link' && isUrl(x[2]) ? `<a class="btn secondary" href="${esc(x[2])}" target="_blank" rel="noopener noreferrer">${tr('Відкрити')}</a>` : ''}${x[3] || k === 'sketch' || sampleOf(x) ? `<button type="button" class="btn secondary sq" aria-label="${tr('Завантажити')}" data-act="savefile">${icon('download-simple', 24)}</button>` : ''}<button type="button" class="btn ghost sq" aria-label="${tr('Закрити')}" data-act="close">${icon('x', 24)}</button></span></div>
    <div class="stagebox" id="stage">${k === 'sketch' ? sketch(x[0]) : k === 'link' ? plain(x, tr('Посилання відкриється в новій вкладці')) : x[3] || sampleOf(x) ? `<span class="small t2">${tr('Відкриваю…')}</span>` : plain(x, tr('Для цього файлу збережено лише назву'))}</div>
    ${many ? `<div class="row g8 between"><button type="button" class="btn secondary sq" aria-label="${tr('Попередній файл')}" ${act('viewstep', -1)}>${icon('caret-left', 24)}</button><div class="strip">${files.map((f, n) => `<button type="button" class="${n === i ? 'on' : ''}" aria-label="${esc(f[0])}" ${act('viewto', n)}>${thumb(f)}</button>`).join('')}</div><button type="button" class="btn secondary sq" aria-label="${tr('Наступний файл')}" ${act('viewstep', 1)}>${icon('caret-right', 24)}</button></div>` : ''}</div></div>`;
  $('#app').inert = true; document.body.style.overflow = 'hidden'; $('#layer [data-act=close]').focus({ preventScroll: true }); thumbs();
  if (x[3] || sampleOf(x)) paintFile(x, k);
}
const plain = (x, msg) => `<div class="col g16 end" style="align-items:center">${icon(FILE_ICON[typeOf(x)] || 'file-text', 32, 't2')}<div class="col g4" style="text-align:center;max-width:420px"><span class="h3 cut">${esc(x[0])}</span><span class="small t2">${msg}</span></div></div>`;
async function paintFile(x, k) {
  const own = sampleOf(x), m = own ? { blob: own } : await FS.get(x[3]), s = $('#stage'); if (!s || !ui.modal || ui.modal.v.files[ui.modal.v.i] !== x) return;
  const cannot = msg => { s.innerHTML = plain(x, msg); };
  if (!m) return cannot(tr('Файл лишився в іншому браузері, тут є лише його назва'));
  if (k === 'text') { const t = await m.blob.slice(0, 2e5).text(); s.className = 'stagebox text'; s.innerHTML = '<pre></pre>'; s.firstChild.textContent = t + (m.blob.size > 2e5 ? '\n…' : ''); return; }
  // browsers show a PDF only outside a closed frame
  if (k === 'pdf') { if (self !== top || navigator.pdfViewerEnabled === false) return cannot(tr('Тут PDF не показується. Завантаж його або відкрий сайт із папки')); const f = document.createElement('iframe'); f.src = URL.createObjectURL(new Blob([m.blob], { type: 'application/pdf' })); f.title = x[0]; s.className = 'stagebox page'; s.replaceChildren(f); return; }
  if (k === 'file') return cannot(tr('Цей формат не показується у браузері. Його можна завантажити'));
  const e = document.createElement({ image: 'img', video: 'video', audio: 'audio' }[k]); if (k === 'image') e.alt = x[0]; else e.controls = true;
  e.onerror = () => cannot(tr('Файл не вдалося відкрити. Його можна завантажити')); e.src = m.url; s.replaceChildren(e);
}
function savefile() {
  const { files, i } = ui.modal.v, x = files[i], a = document.createElement('a'), go = (b, n) => { a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  if (sampleOf(x)) return go(sampleOf(x), tr(x[0]));
  if (!x[3]) return go(new Blob([sketch(x[0]).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')], { type: 'image/svg+xml' }), tr(x[0]).replace(/\.fig$/, '.svg'));
  FS.get(x[3]).then(m => m ? go(m.blob, x[0]) : toast(tr('Файлу тут немає'), x[0], 'err'));
}
// files travel inside the backup as text
const asText = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
// clears the files of this workspace and leaves alone everything another account still mentions; used: also keeps what this one mentions
async function dropFiles(used) {
  const mine = spaceKey(), rest = Object.keys(spaces).filter(k => k !== mine).map(k => JSON.stringify(spaces[k]));
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY) && k !== mine) rest.push(localStorage.getItem(k)); } catch (e) { /* storage is off */ }
  if (used) rest.push(JSON.stringify([S, ui.modal && ui.modal.v]));
  const all = rest.join(''), ids = new Set([...Object.keys(FS.mem), ...(await FS.run('readonly', s => s.getAllKeys()) || [])]);
  return Promise.all([...ids].filter(id => !all.includes(id)).map(id => FS.drop(id)));
}
const allFiles = () => [...S.tasks, ...S.arch].flatMap(t => t.files).filter(x => x[3]).map(x => x[3]);
async function packFiles() { const o = {}; for (const id of new Set(allFiles())) { const m = await FS.get(id); if (m) o[id] = await asText(m.blob); } return o; }
async function unpackFiles(o) { for (const id in o) { const [h, d] = String(o[id]).split(','), type = (/^data:([^;]*)/.exec(h) || [])[1] || ''; if (d && !FS.mem[id]) await FS.put(id, new Blob([Uint8Array.from(atob(d), c => c.charCodeAt(0))], { type })); } }
