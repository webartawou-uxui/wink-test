// tells the panel with tasks which screen is open; nothing else leaves this page
(() => {
  let last = '';
  const tell = () => {
    const m = document.querySelector('#layer #mt'), name = m ? m.textContent.trim() : !location.hash || location.hash === '#dashboard' ? 'Огляд' : document.title;
    if (name && name !== last) { last = name; if (parent !== window) parent.postMessage({ winkScreen: name }, '*'); }
  };
  new MutationObserver(tell).observe(document.body, { childList: true, subtree: true }); addEventListener('hashchange', () => setTimeout(tell)); tell();
})();
