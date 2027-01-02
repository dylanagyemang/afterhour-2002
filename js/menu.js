// Secondary menus use the same category controls for clicks and bumpers.
export function categories(parent, names, show) {
  const nav = document.createElement('div');
  nav.className = 'groupNav';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Categories');
  parent.before(nav);
  let at = 0;
  function select(i, focus = false) {
    at = (i + names.length) % names.length;
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b === nav.children[at]));
    show(at);
    parent.scrollTop = 0;
    if (focus) nav.children[at].focus();
  }
  names.forEach((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => select(i);
    nav.append(button);
  });
  nav.onkeydown = e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select([...nav.children].indexOf(e.target) + (e.key === 'ArrowLeft' ? -1 : 1), true);
  };
  select(0);
  return { step: d => select(at + d, true), refresh: () => show(at) };
}

export function trapTab(box, e) {
  const items = [...box.querySelectorAll('button,select,input,summary,textarea,a[href],[tabindex]')]
    .filter(b => b.tabIndex >= 0 && !b.disabled && b.getClientRects().length);
  const i = items.indexOf(document.activeElement);
  if (!items.length || i >= 0 && (e.shiftKey ? i > 0 : i < items.length - 1)) return;
  e.preventDefault();
  items[e.shiftKey ? items.length - 1 : 0]?.focus();
}

// The menu's tabs: one short page at a time instead of everything in one long list. It opens on the tab you used last.
export function createMenu() {
  for (const section of document.querySelectorAll('#pageSettings > .set')) {
    const heading = section.querySelector('h3');
    if (!heading) continue;
    const details = document.createElement('details'), summary = document.createElement('summary');
    details.open = true;
    summary.textContent = heading.textContent;
    heading.remove();
    details.append(summary, ...section.childNodes);
    section.append(details);
  }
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
// Where up, down, left and right go in a page of buttons. Down is the next row, in the column you are in, and not the next button along. Within a section first,
// then on to whatever lies beyond it. Passing a wide button does not make you lose your column.
let lane = { el: null, x: 0 };
export function neighbour(el, list, x, y) {
  const R = new Map(list.map(e => [e, e.getBoundingClientRect()])), r = R.get(el), part = e => e.closest('section') || e.closest('.sheet'), mine = part(el), X = lane.el === el ? lane.x : r.left + r.width / 2, off = q => Math.max(0, q.left - X, X - q.right), mid = q => (q.top + q.bottom) / 2;
  let best = null;
  if (y > 0 && el.matches('select,input[type=range]')) { const on = el.nextElementSibling; if (R.has(on) && R.get(on).top < r.bottom && R.get(on).bottom > r.top) { lane = { el: on, x: X }; return on; } } // sideways changes its value, so down takes you to the button beside it
  if (y) {
    const on = list.filter(e => e !== el && (y > 0 ? R.get(e).top >= mid(r) : R.get(e).bottom <= mid(r)) && !(mid(R.get(e)) > r.top && mid(R.get(e)) < r.bottom)), gap = q => y > 0 ? q.top - r.bottom : r.top - q.bottom;
    let near = on.filter(e => part(e) === mine); const same = near.length > 0; if (!same) near = on; if (!near.length) return null;
    if (same) { const first = R.get(near.reduce((a, b) => gap(R.get(b)) < gap(R.get(a)) ? b : a)); near = near.filter(e => { const q = R.get(e); return mid(q) > first.top && mid(q) < first.bottom || mid(first) > q.top && mid(first) < q.bottom; }); }
    const cost = e => { const q = R.get(e); return same ? off(q) * 10 + Math.abs(q.left + q.width / 2 - X) * .01 : Math.max(0, gap(q)) + off(q) * 2; }; best = near.reduce((a, b) => cost(b) < cost(a) ? b : a); lane = { el: best, x: X };
  } else {
    const on = list.filter(e => e !== el && (x > 0 ? R.get(e).left >= r.right - 2 : R.get(e).right <= r.left + 2)), gap = q => x > 0 ? q.left - r.right : r.left - q.right, level = on.filter(e => { const q = R.get(e); return Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 4; }), from = level.length ? level : on.filter(e => part(e) !== mine); if (!from.length) return null;
    const cost = e => { const q = R.get(e); return Math.max(0, gap(q)) + Math.abs(mid(q) - mid(r)) * 2; }; best = from.reduce((a, b) => cost(b) < cost(a) ? b : a); lane = { el: null, x: 0 };
  }
  return best;
}
