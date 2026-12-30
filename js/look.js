// Your look: skin, hair, and what you wear, piece by piece. An outfit is where you start. Whatever you change on top of it is kept here, and an
// outfit you own lends its pieces to all the others. Three looks can be put away and worn again.
import { OUTFITS } from './people.js';

const HATS = { cap: 'Cap', back: 'Cap, backwards', bucket: 'Bucket hat', beanie: 'Beanie', straw: 'Straw hat', hood: 'Hood', helmet: 'Helmet', halo: 'Halo' };
const STYLES = { bald: 'Bald', crop: 'Short', bob: 'Bob', long: 'Long', pony: 'Ponytail', buns: 'Buns', locs: 'Locs', afro: 'Afro', spikes: 'Spikes', blaze: 'Swept up' };
const TOPS = { suit: 'Float jacket', tee: 'T-shirt', hoodie: 'Hoodie', puffer: 'Puffer', crop: 'Crop top', track: 'Track top', open: 'Open shirt', coat: 'Long coat', harness: 'Harness', gi: 'Gi', plate: 'Armour' };
const BOTS = { tech: 'Knee pads', baggy: 'Jeans', cargo: 'Cargo', track: 'Track bottoms', skirt: 'Skirt', shorts: 'Shorts', fluffy: 'Shorts and fluffies', gi: 'Gi trousers' };
const EXTRAS = { phones: 'Headphones', shades: 'Shades', chain: 'Chain', beads: 'Beads', bangles: 'Bangles', band: 'Headband', beard: 'Beard', mask: 'Mask', apron: 'Apron' };
const SKINS = ['#3a2318', '#4c2f20', '#6b432c', '#8a5a3c', '#a9714b', '#c58f6b', '#d9a581', '#e6b795', '#f2cdb0', '#7f8fa8'];
const DYES = { Black: '#15171a', Charcoal: '#3a4046', Silver: '#b9c3c9', White: '#f4f7f8', Cream: '#fff0d2', Sand: '#a8936b', Brown: '#5a3a24', Red: '#d8231c', Orange: '#ff6410', Gold: '#ffc21a', Lime: '#c0ea2a', Green: '#1f8a4c', Teal: '#1fae9e', Cyan: '#22c8ff', Blue: '#0b63c8', Navy: '#1b2f52', Violet: '#6845ff', Pink: '#ff4fb0' };
const HAIRS = { Black: '#15110f', 'Dark brown': '#3a2416', Brown: '#6b4a2c', Copper: '#a8481e', Blonde: '#c9a463', Platinum: '#f0e6cc', Grey: '#8a8f94', Pink: '#ff4fa0', Blue: '#2f9fff', Green: '#8dff2a', Violet: '#7a4dff', Red: '#e0261c' };
const PIECES = [['hat', 'Hat', HATS], ['top', 'Top', TOPS], ['bot', 'Bottom', BOTS], ['extra', 'Extras', EXTRAS]], INKS = [['top', 'Top'], ['bot', 'Bottom'], ['shoe', 'Shoes'], ['trim', 'Details'], ['glass', 'Visor']];
const EITHER = [['beard', 'mask'], ['phones', 'band']]; // only one of these fits
const known = (o, v, or) => typeof v === 'string' && v in o ? v : or, colour = v => /^#[0-9a-f]{6}$/i.test(v) ? v : null;

// What an outfit is made of.
function parts(id) { const o = OUTFITS[id] || OUTFITS.float, hat = o.head in HATS ? o.head : ''; return { hat, style: hat ? null : o.head, top: o.top || 'suit', bot: o.bot || 'tech', extra: o.extra ? [o.extra] : [], visor: !!o.visor, ink: { ...o.ink } }; }
// Which outfit each piece comes with. The ones that come with none, or with a free one, are everybody's.
const FROM = { hat: {}, top: {}, bot: {}, extra: {} };
for (const [id, o] of Object.entries(OUTFITS)) { const p = parts(id); for (const k of ['hat', 'top', 'bot']) if (p[k]) (FROM[k][p[k]] ||= []).push(id); for (const e of p.extra) (FROM.extra[e] ||= []).push(id); }

// owned: is this outfit yours. outfit: the one you have on. changed: you look different now. paint(look, angle, canvas): draws you.
export function createLook(store, { owned, outfit, changed, paint, soft, choose, wardrobe }) {
  const body = document.getElementById('lookBody'), pic = document.getElementById('lookPic'), sheet = document.getElementById('lookS'), raw = store.get('look', {}) || {};
  const mend = m => { if (!m || typeof m !== 'object') return null; const base = parts('float'), ink = { ...base.ink }; for (const k in m.ink || {}) if (colour(m.ink[k])) ink[k] = m.ink[k]; return { hat: known(HATS, m.hat, ''), style: known(STYLES, m.style, null), top: known(TOPS, m.top, 'suit'), bot: known(BOTS, m.bot, 'tech'), extra: (Array.isArray(m.extra) ? m.extra : []).filter(e => e in EXTRAS), visor: !!m.visor, ink }; };
  const self = y => ({ skin: colour(y?.skin), hair: colour(y?.hair), style: known(STYLES, y?.style, null) });
  let you = self(raw.you), mix = mend(raw.mix), slots = [0, 1, 2].map(i => { const s = raw.slots?.[i], w = s && mend(s.mix); return w ? { you: self(s.you), mix: w, outfit: s.outfit in OUTFITS ? s.outfit : 'float' } : null; }), turn = .5, spin = true, held = null, rest = 0;
  const keep = () => store.set('look', { you, mix, slots }), now = () => mix || parts(outfit()), mine = (kind, id) => !FROM[kind][id] || FROM[kind][id].some(owned);
  // Put together for figure() in js/people.js.
  function fit(id) {
    const c = id && id !== outfit() ? parts(id) : now(), head = c.hat || you.style || c.style || 'crop', shut = c.hat === 'helmet'; let extra = c.extra;
    if (shut) extra = extra.filter(e => !['phones', 'shades', 'mask', 'beard', 'band'].includes(e)); if (c.hat) extra = extra.filter(e => e !== 'band' && !(c.hat === 'hood' && e === 'phones'));
    return { head, top: c.top, bot: c.bot, extra, visor: c.visor || shut, ink: { ...c.ink, skin: you.skin || c.ink.skin, hair: you.hair || c.ink.hair } };
  }
  const edit = () => mix ||= parts(outfit());
  function done(sel) { keep(); changed(); write(); if (sel) body.querySelector(sel)?.focus({ preventScroll: true }); }
  const dots = (data, set, sel, first = '') => `<div class="dots">${first}${Object.entries(set).map(([n, c]) => `<button ${data}="${c}" aria-label="${n}" title="${n}" aria-pressed="${sel === c}" style="--c:${c}"></button>`).join('')}</div>`;
  const chip = (data, name, on, off, note = '') => `<button ${data} aria-pressed="${on}" ${off ? 'disabled' : ''}>${name}${note ? `<small>${note}</small>` : ''}</button>`;
  function write() {
    const c = now(), ink = c.ink, skins = Object.fromEntries(SKINS.map((s, i) => [i === 9 ? 'Moon blue' : `Skin tone ${i + 1} of 9`, s])), skin = you.skin || ink.skin, hat = c.hat;
    const lock = (kind, id) => mine(kind, id) ? '' : 'With ' + OUTFITS[FROM[kind][id][0]].name;
    body.innerHTML = `<h3>Outfit</h3><p>Start from one of yours, then change what you like.</p><div class="chips">${wardrobe().map(o => chip(`data-start="${o.id}"`, o.name, !mix && outfit() === o.id)).join('')}</div>` +
      `<h3>You</h3><h4>Skin</h4>${dots('data-skin', skins, skin)}<h4>Hair${hat && hat !== 'halo' ? ' <small>under the hat</small>' : ''}</h4><div class="chips">${Object.entries(STYLES).map(([id, n]) => chip(`data-style="${id}"`, n, (you.style || c.style || 'crop') === id)).join('')}</div>${dots('data-hair', HAIRS, you.hair || ink.hair)}` +
      `<h3>Clothes</h3><p>An outfit you buy brings its pieces along.</p>${PIECES.map(([kind, name, set]) => `<h4>${name}</h4><div class="chips">${kind === 'hat' ? chip('data-hat=""', 'None', !hat) : ''}${Object.entries(set).map(([id, n]) => chip(`data-${kind}="${id}"`, n, kind === 'extra' ? c.extra.includes(id) : c[kind] === id, !mine(kind, id), lock(kind, id))).join('')}${kind === 'extra' ? chip('data-visor', 'Visor', c.visor || hat === 'helmet', hat === 'helmet') : ''}</div>`).join('')}` +
      `<h3>Colours</h3>${INKS.map(([k, n]) => `<h4>${n}</h4>${dots(`data-ink="${k}" data-c`, DYES, ink[k] || (k === 'glass' ? '#ff8a2a' : ''))}`).join('')}` +
      `<h3>Saved looks</h3><div class="slots">${slots.map((s, i) => `<div><b>Look ${i + 1}</b><button data-wear="${i}" ${s ? '' : 'disabled'}>${s ? 'Wear' : 'Empty'}</button><button data-save="${i}">Save</button></div>`).join('')}</div>`;
  }
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; rest = 0;
    if (d.start !== undefined) { mix = null; choose(d.start); return done(`[data-start="${d.start}"]`); }
    if (d.skin) { you.skin = d.skin; return done(`[data-skin="${d.skin}"]`); }
    if (d.hair) { you.hair = d.hair; return done(`[data-hair="${d.hair}"]`); }
    if (d.style) { you.style = d.style; if (now().hat && HIDES[now().hat]) edit().hat = ''; return done(`[data-style="${d.style}"]`); }
    if (d.wear) { const s = slots[d.wear]; if (!s) return; you = { ...s.you }; choose(s.outfit); mix = structuredClone(s.mix); return done(`[data-wear="${d.wear}"]`); }
    if (d.save) { slots[d.save] = { you: { ...you }, mix: structuredClone(now()), outfit: outfit() }; return done(`[data-save="${d.save}"]`); }
    const m = edit();
    if (d.hat !== undefined) { m.hat = d.hat; return done(`[data-hat="${d.hat}"]`); }
    if (d.top) { m.top = d.top; return done(`[data-top="${d.top}"]`); }
    if (d.bot) { m.bot = d.bot; return done(`[data-bot="${d.bot}"]`); }
    if (d.visor !== undefined) { m.visor = !m.visor; if (m.visor) m.extra = m.extra.filter(x => x !== 'shades'); return done('[data-visor]'); }
    if (d.extra) { if (m.extra.includes(d.extra)) m.extra = m.extra.filter(x => x !== d.extra); else { m.extra = m.extra.filter(x => !EITHER.some(p => p.includes(x) && p.includes(d.extra))); m.extra.push(d.extra); if (d.extra === 'shades') m.visor = false; } return done(`[data-extra="${d.extra}"]`); }
    if (d.ink) { m.ink = { ...m.ink, [d.ink]: d.c, own: '#ffffff' }; if (d.ink === 'trim') m.ink.glow = d.c; return done(`[data-ink="${d.ink}"][data-c="${d.c}"]`); }
  });
  pic.addEventListener('pointerdown', e => { held = e.clientX; pic.setPointerCapture(e.pointerId); }); pic.addEventListener('pointermove', e => { if (held !== null) { turn += (e.clientX - held) * .012; held = e.clientX; rest = 0; } }); for (const n of ['pointerup', 'pointercancel']) pic.addEventListener(n, () => { held = null; spin = true; });
  let next = 0;
  return {
    fit, write, get mix() { return mix; }, get you() { return you; }, get slots() { return slots; },
    // Another outfit was put on somewhere else.
    preset() { mix = null; keep(); },
    // Turns you round while the page is open. It waits a moment after you touch anything, and with reduced effects it only turns by hand.
    tick(dt) { if (sheet.hidden) return; rest += dt; if (held === null && rest > 1.6 && !soft()) turn += dt * .55; if ((next -= dt) > 0) return; next = .045; paint(turn, pic); }
  };
}
const HIDES = { hood: 1, helmet: 1 }; // no hair to be seen under these
