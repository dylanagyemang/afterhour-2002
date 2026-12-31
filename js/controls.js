// The page where players change their controls: pick a row, then press the key or controller button you want there.
import { ACTIONS, MOUSE, bind, bindMouse, btn, changed, key, mouseOf, mouseTakes, onBinds, refuse, restore, snapshot } from './binds.js';

export function createControls({ store, touch, pad }) {
  const page = document.getElementById('keysBody'), say = document.getElementById('keysSay'), undo = document.getElementById('keysUndo'), reset = document.getElementById('keysReset');
  let ask = null, eat = ''; const past = [];
  const sections = [...new Set(ACTIONS.map(a => a.section))], cell = (dev, a) => `<button data-col="${dev}" data-id="${a.id}"></button>`;
  page.innerHTML = `<section class="touchset" ${touch ? '' : 'hidden'}><h3>Touch</h3><label for="lefty">Stick on the right, buttons on the left<input id="lefty" type="checkbox"></label></section>` +
    sections.map(s => `<section><h3>${s}</h3><div class="binds"><span></span><small>Key</small><small>Controller</small>${ACTIONS.filter(a => a.section === s).map(a => `<span>${a.words}</span>${cell('key', a)}${a.padIn ? cell('pad', a) : '<i>Left stick</i>'}`).join('')}</div></section>`).join('') +
    `<section><h3>Mouse</h3>${MOUSE.map(([name], b) => `<label for="mouse${b}">${name}<select id="mouse${b}" data-mouse="${b}"><option value="">Nothing</option>${mouseTakes(b).map(a => `<option value="${a.id}">${a.words.replace(/( \(|,).*/, '')}</option>`).join('')}</select></label>`).join('')}<p>The left button also turns the view, so it only takes fighting moves.</p></section>`;
  const cells = [...page.querySelectorAll('[data-id]')], words = id => ACTIONS.find(a => a.id === id).words.replace(/( \(|,).*/, '');
  function write() {
    for (const b of cells) {
      const { col, id } = b.dataset, on = ask?.cell === b, name = col === 'key' ? key(id) : btn(id) || (id === 'shock' ? 'Hold Kick' : '\u2013');
      b.textContent = on ? col === 'key' ? 'Press a key' : 'Press a button' : name; b.classList.toggle('ask', on); b.setAttribute('aria-label', `${words(id)}, ${col === 'key' ? 'key' : 'controller button'}: ${on ? 'press the new one' : name === '\u2013' ? 'none' : name}`);
    }
    for (const s of page.querySelectorAll('[data-mouse]')) s.value = mouseOf(+s.dataset.mouse); undo.disabled = !past.length; reset.disabled = !changed();
  }
  function stop(text) { if (!ask) return; clearTimeout(ask.timer); ask = null; if (text !== undefined) say.textContent = text; write(); }
  function start(b) {
    const { col, id } = b.dataset; stop(); if (col === 'pad' && !pad.connected) { say.textContent = 'No controller found. Connect one, press any button on it, then try again.'; return; }
    ask = { cell: b, dev: col, id, timer: setTimeout(() => stop('Nothing pressed, so nothing changed.'), 9000) }; say.textContent = col === 'key' ? `Press the new key for "${words(id)}". Esc cancels.` : `Press the new controller button for "${words(id)}".`; write();
  }
  function take(value) {
    const { dev, id } = ask, was = snapshot(), more = bind(dev, id, value), name = q => { const s = dev === 'key' ? key(q) : btn(q); return s ? `${words(q)} is now ${s}` : `${words(q)} has no button now`; };
    if (!more) return stop('The menu needs a button. Give it another one first.'); if (snapshot() !== was) past.push(was);
    stop(`${name(id)}.${more.length ? ` That one was taken, so ${more.map(a => name(a.id)).join(', ')}.` : ''}`);
  }
  // Before the game hears it.
  addEventListener('keydown', e => {
    if (!ask) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; eat = e.code; if (e.code === 'Escape') return stop('Nothing changed.');
    if (ask.dev === 'pad') return; const no = refuse(e.code); if (no) { say.textContent = no; return; } take(e.code);
  }, true);
  addEventListener('keyup', e => { if (e.code === eat) { eat = ''; e.preventDefault(); } }, true); // or Space would click the button again
  addEventListener('pointerdown', e => { if (ask && e.target !== ask.cell) stop('Nothing changed.'); }, true); addEventListener('blur', () => stop('Nothing changed.'));
  page.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) ask?.cell === b ? stop('Nothing changed.') : start(b); });
  page.addEventListener('change', e => { const b = e.target.dataset.mouse; if (b === undefined) return; past.push(snapshot()); bindMouse(+b, e.target.value); say.textContent = `${MOUSE[b][0]}: ${e.target.selectedOptions[0].text}.`; });
  undo.onclick = () => { stop(); restore(past.pop()); say.textContent = 'Undone.'; if (undo.disabled) reset.disabled ? page.querySelector('[data-id]').focus() : reset.focus(); };
  reset.onclick = () => { stop(); past.push(snapshot()); restore(); say.textContent = 'Everything is back to how it was. Undo brings your own controls back.'; undo.focus(); };
  const lefty = page.querySelector('#lefty'), side = () => document.body.classList.toggle('lefty', lefty.checked); lefty.checked = store.get('lefty', false); side(); lefty.onchange = () => { store.set('lefty', lefty.checked); side(); };
  onBinds(write); write();
  return {
    get waiting() { return !!ask; }, write, close() { stop(); say.textContent = 'Pick a key or button below, then press the new one.'; },
    // A controller button while the page waits for something. Waiting for a key, only B / Circle counts, and cancels.
    press(i) { if (ask?.dev === 'pad') take(i); else if (i === 1) stop('Nothing changed.'); }
  };
}
