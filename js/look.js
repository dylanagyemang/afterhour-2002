// Your look: skin, hair, and what you wear, piece by piece. An outfit is where you start. Whatever you change on top of it is kept here, and an
// outfit you own lends its pieces to all the others. Three looks can be put away and worn again.
import { OUTFITS, together, LIDS } from './people.js';
import { BODIES, BODY, FACE, FACES, TALL, TUNES, mended } from './shape.js';

const HATS = { cap: 'Cap', back: 'Cap, backwards', bucket: 'Bucket hat', beanie: 'Beanie', straw: 'Straw hat', hood: 'Hood', flatcap: 'Flat cap', headwrap: 'Headwrap', veil: 'Headscarf', helmet: 'Glitch\u2019s helmet', modular: 'Modular helmet', bandit: 'Carbon helmet', lacquer: 'Round helmet', halo: 'Halo' };
const STYLES = { bald: 'Bald', crop: 'Short', bob: 'Bob', long: 'Long', pony: 'Ponytail', buns: 'Buns', locs: 'Locs', afro: 'Afro', spikes: 'Spikes', blaze: 'Swept up', swept: 'Feathered, one side', shag: 'Choppy layers', mane: 'Long and wild', twins: 'Curled twin tails', buzz: 'Buzz cut', parted: 'Side parting', loose: 'Loose, shoulder length', knots: 'Two rolled buns', mohawk: 'Mohawk', puffs: 'Two puffs', braids: 'Two braids' }, HEADS = { vale: 'Vale', orin: 'Orin', cass: 'Cass', wren: 'Wren', juno: 'Juno', sol: 'Sol', moss: 'Moss' };
const TOPS = { suit: 'Float jacket', tee: 'T-shirt', hoodie: 'Hoodie', puffer: 'Puffer', crop: 'Crop top', track: 'Track top', open: 'Open shirt', coat: 'Long coat', harness: 'Harness', gi: 'Gi', plate: 'Armour', guard: 'Cropped jacket', wrap: 'Split tunic' };
const BOTS = { tech: 'Knee pads', baggy: 'Jeans', cargo: 'Cargo', track: 'Track bottoms', skirt: 'Skirt', shorts: 'Shorts', fluffy: 'Shorts and fluffies', gi: 'Gi trousers', boot: 'Slim, knee boots' };
const EXTRAS = { marks1: 'GOONZ red mask', skull: 'Bone half mask', piping: 'Jersey piping', gas: 'Gas mask and helmet', vest: 'Collector vest', marks2: 'GOONZ cross mask', marks3: 'GOONZ skull mask', colours: 'GOONZ colours', phones: 'Headphones', shades: 'Shades', chain: 'Chain', beads: 'Beads', bangles: 'Bangles', band: 'Headband', beard: 'Beard', mask: 'Mask', apron: 'Apron', guard: 'Shoulder guard', cape: 'Waist cape', rig: 'Pouch and straps', glasses: 'Glasses', scarf: 'Scarf', hoops: 'Hoop earrings', watch: 'Watch', pouch: 'Belt bag', tie: 'Tie', lanyard: 'Pass on a cord', camera: 'Camera' };
const SKINS = ['#3a2318', '#4c2f20', '#6b432c', '#8a5a3c', '#a9714b', '#c58f6b', '#d9a581', '#e6b795', '#f2cdb0', '#7f8fa8'];
export const DYES = { Black: '#15171a', Charcoal: '#3a4046', Silver: '#b9c3c9', White: '#f4f7f8', Cream: '#fff0d2', Sand: '#a8936b', Brown: '#5a3a24', Red: '#d8231c', Orange: '#ff6410', Gold: '#ffc21a', Lime: '#c0ea2a', Green: '#1f8a4c', Teal: '#1fae9e', Cyan: '#22c8ff', Blue: '#0b63c8', Navy: '#1b2f52', Violet: '#6845ff', Pink: '#ff4fb0' };
const HAIRS = { Black: '#15110f', 'Dark brown': '#3a2416', Brown: '#6b4a2c', Copper: '#a8481e', Blonde: '#c9a463', Platinum: '#f0e6cc', Silver: '#d4dae2', Grey: '#8a8f94', Rose: '#e59ab0', Pink: '#ff4fa0', Blue: '#2f9fff', Green: '#8dff2a', Violet: '#7a4dff', Red: '#e0261c' };
const EYES = { 'Dark brown': '#4a2c18', Brown: '#7a4a22', Hazel: '#8a7a34', Amber: '#c98a1e', Green: '#3f8f4a', Blue: '#2f7fd0', Grey: '#8496a2', Violet: '#8a55e0' };
const PIECES = [['hat', 'Hat', HATS], ['top', 'Top', TOPS], ['bot', 'Bottom', BOTS], ['extra', 'Extras', EXTRAS]], INKS = [['top', 'Top'], ['bot', 'Bottom'], ['shoe', 'Shoes'], ['trim', 'Details'], ['glass', 'Visor']];
const EITHER = [['phones', 'band']]; // only one of these fits, besides what goes in the same place
const known = (o, v, or) => typeof v === 'string' && v in o ? v : or, colour = v => /^#[0-9a-f]{6}$/i.test(v) ? v : null;

// What an outfit is made of.
function parts(id) { const o = OUTFITS[id] || OUTFITS.float, hat = o.head in HATS ? o.head : ''; return { hat, style: hat ? null : o.head, top: o.top || 'suit', bot: o.bot || 'tech', extra: [].concat(o.extra || []), visor: !!o.visor, ink: { ...o.ink } }; }
// Which outfit each piece comes with. The ones that come with none, or with a free one, are everybody's.
const FROM = { hat: {}, top: {}, bot: {}, extra: {} };
for (const [id, o] of Object.entries(OUTFITS)) { const p = parts(id); for (const k of ['hat', 'top', 'bot']) if (p[k]) (FROM[k][p[k]] ||= []).push(id); for (const e of p.extra) (FROM.extra[e] ||= []).push(id); }

// sold(hat): what you still have to do for a hat that is sold by itself, or nothing when it is yours. owned: is this outfit yours. outfit: the one you have on. changed: you look different now. paint(look, angle, canvas): draws you.
export function createLook(store, { owned, outfit, changed, paint, snap, soft, choose, wardrobe, lamp, sold }) {
  const body = document.getElementById('lookBody'), pic = document.getElementById('lookPic'), sheet = document.getElementById('lookS'), raw = store.get('look', {}) || {};
  const mend = m => { if (!m || typeof m !== 'object') return null; const base = parts('float'), ink = { ...base.ink }; for (const k in m.ink || {}) if (colour(m.ink[k])) ink[k] = m.ink[k]; return { hat: known(HATS, m.hat, ''), style: known(STYLES, m.style, null), top: known(TOPS, m.top, 'suit'), bot: known(BOTS, m.bot, 'tech'), extra: (Array.isArray(m.extra) ? m.extra : []).filter(e => e in EXTRAS), visor: !!m.visor, ink }; };
  const self = y => ({ skin: colour(y?.skin), hair: colour(y?.hair), style: known(STYLES, y?.style, null), eye: colour(y?.eye), head: known(HEADS, y?.head, 'vale'), tall: Number.isFinite(y?.tall) ? Math.max(TALL[0], Math.min(TALL[1], y.tall)) : TALL[2], form: Object.fromEntries(TUNES.map(k => [k, mended(y?.form, k)])) });
  let you = self(raw.you), mix = mend(raw.mix), slots = [0, 1, 2].map(i => { const s = raw.slots?.[i], w = s && mend(s.mix); return w ? { you: self(s.you), mix: w, outfit: s.outfit in OUTFITS ? s.outfit : 'float' } : null; }), turn = .5, spin = true, held = null, rest = 0, stir = 0, close = 0, near = 0, comb = false; // comb: you are choosing hair, so the picture shows it from all sides. stir: a slider is moving. close: look at the face
  const keep = () => store.set('look', { you, mix, slots }), now = () => mix || parts(outfit()), mine = (kind, id) => kind === 'hat' && sold?.(id) ? false : !FROM[kind][id] || FROM[kind][id].some(owned);
  // Put together for figure() in js/people.js.
  function fit(id, bare = false, hair = false) { // bare: nothing in front of the face, hair: nothing on top of it either
    let c = id && id !== outfit() ? parts(id) : now(); if (bare) c = { ...c, hat: LIDS.includes(c.hat) ? '' : c.hat, visor: false, extra: c.extra.filter(e => !COVERS.includes(e) && !(hair && ['phones', 'band'].includes(e))) }; if (c.hat && sold?.(c.hat)) c = { ...c, hat: 'lacquer' }; /* a look from before it was for sale */ const head = c.hat || you.style || c.style || 'crop', shut = LIDS.includes(c.hat); let extra = c.extra;
    if (shut) extra = extra.filter(e => !['phones', 'shades', 'mask', 'beard', 'band', 'glasses', 'hoops'].includes(e)); if (c.hat) extra = extra.filter(e => e !== 'band' && !(c.hat === 'hood' && e === 'phones'));
    return { head, top: c.top, bot: c.bot, extra, visor: c.visor || shut, ink: { ...c.ink, skin: you.skin || c.ink.skin, hair: you.hair || c.ink.hair, eye: you.eye, lamp: lamp?.() }, form: you.form, face: you.head };
  }
  const edit = () => mix ||= parts(outfit());
  // A small picture of you on every hairstyle's button. They are taken one at a time, only those in sight, and again when your head changes.
  const cuts = Object.fromEntries(Object.keys(STYLES).map(id => [id, { pic: Object.assign(document.createElement('canvas'), { width: 96, height: 96 }), key: '' }])); let snapIn = 0, warm = false; // the very first picture is taken twice, while the graphics card gets ready
  const hang = () => { for (const id in cuts) body.querySelector(`[data-style="${id}"]`)?.prepend(cuts[id].pic); };
  function develop(dt) {
    if ((snapIn -= dt) > 0 || !snap || stir || held !== null) return; snapIn = .07; const look = { ...fit(null, true, true), visor: false, extra: [] }, key = JSON.stringify([look.face, look.form, look.top, look.ink]), box = sheet.getBoundingClientRect();
    for (const id in cuts) { const c = cuts[id]; if (c.key === key) continue; const r = c.pic.getBoundingClientRect(); if (!r.width || r.bottom < box.top || r.top > box.bottom) continue; if (snap({ ...look, head: id }, c.pic)) { if (warm) c.key = key; warm = true; } else snapIn = .3; return; }
  }
  function done(sel) { keep(); changed(); write(); if (sel) body.querySelector(sel)?.focus({ preventScroll: true }); }
  const dots = (data, set, sel, first = '') => `<div class="dots">${first}${Object.entries(set).map(([n, c]) => `<button ${data}="${c}" aria-label="${n}" title="${n}" aria-pressed="${sel === c}" style="--c:${c}"></button>`).join('')}</div>`;
  const slider = (data, name, min, max, v, less, more) => `<label class="slide"><b>${name}</b><small>${less}</small><input type="range" ${data} min="${min}" max="${max}" value="${v}"><small>${more}</small></label>`, tunes = set => Object.entries(set).map(([k, [name, less, more]]) => slider(`data-tune="${k}"`, name, -10, 10, Math.round(you.form[k] * 10), less, more)).join('');
  const same = (set, a) => Object.keys(set).every((k, i) => Math.abs(you.form[k] - a[i]) < .01), starts = (data, all, set) => `<div class="chips">${Object.entries(all).map(([n, a]) => chip(`${data}="${n}"`, n, same(set, a))).join('')}</div>`;
  const chip = (data, name, on, off, note = '') => `<button ${data} aria-pressed="${on}" ${off ? 'disabled' : ''}>${name}${note ? `<small>${note}</small>` : ''}</button>`;
  // Full mesh presets use the same fitted clothing, face and joint controls as custom builds.
  const models = {
    Male: [.18, .55, .72, -.28, .52, .22, -.14, .1, 0, -.12, .2],
    Female: [-.44, -.12, -.52, .86, -.5, -.28, .48, -.15, .26, .25, -.25],
    Androgynous: [-.22, .16, .04, .19, -.15, .12, .22, -.1, .1, .1, .05]
  };
  function write() {
    const c = now(), ink = c.ink, skins = Object.fromEntries(SKINS.map((s, i) => [i === 9 ? 'Moon blue' : `Skin tone ${i + 1} of 9`, s])), skin = you.skin || ink.skin, hat = c.hat;
    const lock = (kind, id) => mine(kind, id) ? '' : kind === 'hat' && sold?.(id) || 'With ' + OUTFITS[FROM[kind][id][0]].name;
    body.innerHTML = `<h3>Outfit</h3><p>Start from one of yours, then change what you like.</p><div class="chips">${wardrobe().map(o => chip(`data-start="${o.id}"`, o.name, !mix && outfit() === o.id)).join('')}</div>` +
      `<h3>You</h3><h4>Skin</h4>${dots('data-skin', skins, skin)}<h4>Hair${hat && hat !== 'halo' ? ' <small>choosing one takes the hat off</small>' : ''}</h4><div class="chips cuts">${Object.entries(STYLES).map(([id, n]) => chip(`data-style="${id}"`, `<span>${n}</span>`, (you.style || c.style || 'crop') === id)).join('')}</div>${dots('data-hair', HAIRS, you.hair || ink.hair)}` +
      `<h3>Character model</h3><div class="chips">${Object.entries(models).map(([id, values]) => chip(`data-model="${id}"`, id, TUNES.every((k,i) => you.form[k] === values[i]))).join('')}</div><h3>Body</h3>${starts('data-body', BODIES, BODY)}${slider('data-tall', 'Height', ...TALL.slice(0, 2), you.tall, '', you.tall + ' cm')}${tunes(BODY)}` +
      `<h3>Face</h3>${c.visor || LIDS.includes(hat) || c.extra.some(e => COVERS.includes(e)) ? '<p>Whatever covers your face comes off in the picture while you choose.</p>' : ''}<h4>Head</h4><div class="chips">${Object.entries(HEADS).map(([id, n]) => chip(`data-skull="${id}"`, n, you.head === id)).join('')}</div>${starts('data-face', FACES, FACE)}${tunes(FACE)}<h4>Eye colour</h4>${dots('data-eye', EYES, you.eye || EYES['Dark brown'])}` +
      `<h3>Clothes</h3><p>An outfit you buy brings its pieces along.</p>${PIECES.map(([kind, name, set]) => `<h4>${name}</h4><div class="chips">${kind === 'hat' ? chip('data-hat=""', 'None', !hat) : ''}${Object.entries(set).map(([id, n]) => chip(`data-${kind}="${id}"`, n, kind === 'extra' ? c.extra.includes(id) : c[kind] === id, !mine(kind, id), lock(kind, id))).join('')}${kind === 'extra' ? chip('data-visor', 'Visor', c.visor || LIDS.includes(hat), LIDS.includes(hat)) : ''}</div>`).join('')}` +
      `<h3>Colours</h3>${INKS.map(([k, n]) => `<h4>${n}</h4>${dots(`data-ink="${k}" data-c`, DYES, ink[k] || (k === 'glass' ? '#ff8a2a' : ''))}`).join('')}` +
      `<h3>Saved looks</h3><div class="slots">${slots.map((s, i) => `<div><b>Look ${i + 1}</b><button data-wear="${i}" ${s ? '' : 'disabled'}>${s ? 'Wear' : 'Empty'}</button><button data-save="${i}">Save</button></div>`).join('')}</div>`;
    hang();
    body.dispatchEvent(new Event('lookrefresh'));
  }
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; rest = 0; close = d.face || d.eye || d.skull ? 1 : d.style || d.hair ? .84 : 0; comb = !!(d.style || d.hair);
    if (d.start !== undefined) { mix = null; choose(d.start); return done(`[data-start="${d.start}"]`); }
    if (d.skin) { you.skin = d.skin; return done(`[data-skin="${d.skin}"]`); }
    if (d.hair) { you.hair = d.hair; return done(`[data-hair="${d.hair}"]`); }
    if (d.eye) { you.eye = d.eye; return done(`[data-eye="${d.eye}"]`); }
    if (d.skull) { you.head = d.skull; return done(`[data-skull="${d.skull}"]`); }
    if (d.model) {
      TUNES.forEach((k,i) => { you.form[k] = models[d.model][i]; });
      return done(`[data-model="${d.model}"]`);
    }
    if (d.body) { Object.keys(BODY).forEach((k, i) => { you.form[k] = BODIES[d.body][i]; }); return done(`[data-body="${d.body}"]`); }
    if (d.face) { Object.keys(FACE).forEach((k, i) => { you.form[k] = FACES[d.face][i]; }); return done(`[data-face="${d.face}"]`); }
    if (d.style) { you.style = d.style; if (now().hat && now().hat !== 'halo') edit().hat = ''; return done(`[data-style="${d.style}"]`); }
    if (d.wear) { const s = slots[d.wear]; if (!s) return; you = structuredClone(s.you); choose(s.outfit); mix = structuredClone(s.mix); return done(`[data-wear="${d.wear}"]`); }
    if (d.save) { slots[d.save] = { you: structuredClone(you), mix: structuredClone(now()), outfit: outfit() }; return done(`[data-save="${d.save}"]`); }
    const m = edit();
    if (d.hat !== undefined) { if (d.hat && !mine('hat', d.hat)) return; m.hat = d.hat; return done(`[data-hat="${d.hat}"]`); }
    if (d.top) { m.top = d.top; return done(`[data-top="${d.top}"]`); }
    if (d.bot) { m.bot = d.bot; return done(`[data-bot="${d.bot}"]`); }
    if (d.visor !== undefined) { m.visor = !m.visor; if (m.visor) m.extra = m.extra.filter(x => x !== 'shades' && x !== 'glasses'); return done('[data-visor]'); }
    if (d.extra) { if (m.extra.includes(d.extra)) m.extra = m.extra.filter(x => x !== d.extra); else { m.extra = m.extra.filter(x => together(x, d.extra) && !EITHER.some(p => p.includes(x) && p.includes(d.extra))); m.extra.push(d.extra); if (d.extra === 'shades' || d.extra === 'glasses') m.visor = false; } return done(`[data-extra="${d.extra}"]`); }
    if (d.ink) { m.ink = { ...m.ink, [d.ink]: d.c, own: '#ffffff' }; if (d.ink === 'trim') m.ink.glow = d.c; return done(`[data-ink="${d.ink}"][data-c="${d.c}"]`); }
  });
  // Sliders: you change while they move, and it is kept when they are let go.
  body.addEventListener('input', e => {
    const d = e.target.dataset, x = +e.target.value; if (d.tall !== undefined) { you.tall = x; e.target.nextElementSibling.textContent = x + ' cm'; close = 0; } else if (d.tune) { you.form[d.tune] = x / 10; close = d.tune in FACE ? 1 : 0; comb = false; } else return; rest = 0; stir = 1;
    for (const b of body.querySelectorAll('[data-model]')) b.setAttribute('aria-pressed', TUNES.every((k,i) => you.form[k] === models[b.dataset.model][i]));
    for (const b of body.querySelectorAll('[data-body],[data-face]')) b.setAttribute('aria-pressed', b.dataset.body ? same(BODY, BODIES[b.dataset.body]) : same(FACE, FACES[b.dataset.face]));
  });
  body.addEventListener('change', e => { if (e.target.dataset.tune || e.target.dataset.tall !== undefined) { stir = 0; keep(); changed(); } });
  pic.addEventListener('pointerdown', e => { held = e.clientX; pic.setPointerCapture(e.pointerId); }); pic.addEventListener('pointermove', e => { if (held !== null) { turn += (e.clientX - held) * .012; held = e.clientX; rest = 0; } }); for (const n of ['pointerup', 'pointercancel']) pic.addEventListener(n, () => { held = null; spin = true; });
  let next = 0, wait = 0;
  return {
    fit, write, posed: () => fit(null, close > 0, close > 0 && comb), // as you are in the picture
    get mix() { return mix; }, get you() { return you; }, get tall() { return you.tall / TALL[2]; }, get slots() { return slots; },
    // Another outfit was put on somewhere else.
    preset() { mix = null; keep(); }, hat(id) { edit().hat = id; keep(); changed(); },
    // Turns you round while the page is open. It waits a moment after you touch anything, and with reduced effects it only turns by hand.
    tick(dt) { if (sheet.hidden) return; rest += dt; if (stir && (wait -= dt) <= 0) { stir = 0; wait = .1; changed(); } near = soft() ? close : near + (close - near) * Math.min(1, dt * 7);
      if (close) { if (held === null && comb && rest > 1.4 && !soft()) turn += dt * .6; else if (held === null && rest < 1.6) { turn = Math.atan2(Math.sin(turn), Math.cos(turn)); turn += (.42 - turn) * Math.min(1, dt * 6); } if (rest > (comb ? 13 : 9)) { close = 0; changed(); } } else if (held === null && rest > 1.6 && !soft()) turn += dt * .55;
      if ((next -= dt) > 0) return; next = .045; paint(turn, pic, near); develop(.045); }
  };
}
const COVERS = ['shades', 'mask'];
