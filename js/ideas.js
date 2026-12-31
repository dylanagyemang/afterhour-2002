// Something to do. When you start out at the loft a small card has one idea for the night: a club to go to, a game, the Pit. Take it and the visor shows
// you the way, ask for another one, or leave it: it goes away by itself, or when you leave the roof. Nobody is put down anywhere: you go there yourself.
const STAY = 40;

// list: () => [{ t: title, s: one line, name: what the visor calls it, step(): where to go next { p, name }, there(): have you arrived, start(): what begins there, if
// anything, net(): the way through the alleys, for js/route.js }]. eyes: do you look through the visor. look: do so.
export function createIdeas({ list, keys, near3, snd, hint, eyes, look, view, far }) {
  const card = document.getElementById('idea'), $ = s => card.querySelector(s); let now = null, st = '', left = 0, bag = [], was = '', tick = 0; // st: 'offer', 'way' or 'here'
  const k = s => s ? `<kbd>${s}</kbd>` : '';
  function put(b, p, yes, no) { const s = [b, p, yes, no].join('|'); if (s === was) return; was = s; $('b').textContent = b; $('p').textContent = p; $('p').hidden = !p; for (const [q, v] of [['go', yes], ['next', no]]) { const e = $(`[data-idea=${q}]`); e.hidden = !v; e.innerHTML = v; } card.hidden = false; }
  function next() { const last = now?.t; if (!bag.length) { bag = list(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.length > 1 && bag.at(-1).t === last) bag.unshift(bag.pop()); } now = bag.pop(); st = 'offer'; left = STAY; write(); }
  function write() {
    const [y, n] = keys(); if (st === 'offer') return put(now.t, now.s, k(y) + 'Show me the way', k(n) + 'Something else'); if (st === 'here') return put(now.t, 'You are there.', k(y) + 'Start', k(n) + 'Not now');
    const g = now.step(); put(`${now.name}, ${Math.round(far(g.p) / 5) * 5} m`, eyes() ? '' : `Only your visor shows the way. ${near3('Tap View', `Press ${view()}`, `Press ${view()}`)} for first person.`, eyes() ? '' : 'First person', 'Stop');
  }
  function close() { now = null; st = was = ''; card.hidden = true; }
  function follow() { st = 'way'; tick = 0; snd.chime(); write(); hint(eyes() ? `Your visor shows the way to ${now.name}.` : near3('Tap View to look through your visor. It shows the way.', `Press ${view()} for first person. Your visor shows the way.`, `Press ${view()} for first person. Your visor shows the way.`), 6); }
  function choose(yes) { if (!now) return; if (st === 'way') return yes ? look() : close(); if (st === 'offer') { if (yes) return follow(); snd.tick?.(false); return next(); } const o = now; close(); if (yes) o.start(); }
  card.addEventListener('click', e => { const q = e.target.closest('[data-idea]')?.dataset.idea; if (q === 'shut') close(); else if (q) choose(q === 'go'); });
  return {
    get on() { return st === 'offer' || st === 'here'; }, get here() { return st === 'here'; }, get now() { return now; }, get way() { return st === 'way' ? now : null; }, show: next, choose, close, set pick(q) { now = q; st = 'offer'; left = STAY; write(); }, list,
    goal: () => st === 'way' ? now.step() : null, help: () => st === 'way' ? now.net?.() || null : null,
    // home: still at the loft. free: on your way with nothing else going on. off: a game has begun or the years go by, so forget about it.
    update(dt, { home, free, off }) {
      if (!now) return; if (off) return close(); if (st === 'offer') { if (!home || (left -= dt) <= 0) close(); return; } if (!free) return;
      if (st === 'here') { if ((left -= dt) <= 0 || !now.there(6)) close(); return; }
      if (now.there(0)) { const o = now; if (!o.start) { close(); return hint(`${o.name}. You are there.`, 3); } st = 'here'; left = STAY; snd.chime(); return write(); } if ((tick -= dt) <= 0) { tick = .3; write(); }
    }
  };
}
