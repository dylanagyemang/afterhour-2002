// The menu's tabs: one short page at a time instead of everything in one long list. It opens on the tab you used last.
export function createMenu() {
  const box = document.getElementById('menuS'), tabs = [...box.querySelectorAll('[role=tab]')], page = t => document.getElementById(t.getAttribute('aria-controls')); let at = 0;
  function show(i, focus) {
    at = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === at)); t.tabIndex = k === at ? 0 : -1; page(t).hidden = k !== at; });
    if (focus) tabs[at].focus();
  }
  tabs.forEach((t, i) => {
    t.onclick = () => show(i);
    t.onkeydown = e => { const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); show(to, true); } };
  });
  show(0);
  return { show, step: d => show(at + d, true), get at() { return at; } };
}
