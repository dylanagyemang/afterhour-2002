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
// The button next to this one in a direction, by where they are on the screen: straight ahead counts more than close by.
export function beside(el, list, x, y) {
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [X, Y] = mid(el); let best = null, least = 1e9;
  for (const e of list) { if (e === el) continue; const [a, b] = mid(e), on = (a - X) * x + (b - Y) * y, off = Math.abs((a - X) * y) + Math.abs((b - Y) * x); if (on < 8) continue; const d = on + off * 1.6; if (d < least) { least = d; best = e; } }
  return best;
}
