// Which key, mouse button or controller button does what. The rest of the game only knows the original keys: whatever the
// player presses is turned into one of those here, and names for prompts come from here too. controls.js is the page to change it.

// id, words, section, the code the game uses, key, controller button, where the key counts, where the button counts.
// all: everywhere. city: outside fights. fight: in one. kit: in fights and chases.
export const ACTIONS = [
  ['forward', 'Forward', 'Moving', 'KeyW', 'KeyW', null, 'all', ''],
  ['back', 'Back', 'Moving', 'KeyS', 'KeyS', null, 'all', ''],
  ['left', 'Left', 'Moving', 'KeyA', 'KeyA', null, 'all', ''],
  ['right', 'Right', 'Moving', 'KeyD', 'KeyD', null, 'all', ''],
  ['run', 'Tap to dash, hold to sprint or boost, tap then hold for Mach', 'Moving', 'ShiftLeft', 'ShiftLeft', 7, 'all', 'all'],
  ['up', 'Jump, or rise', 'Moving', 'Space', 'Space', 0, 'all', 'all'],
  ['down', 'Sink, slide, or roll as you land (hold on foot: jobs, dance battle)', 'Moving', 'KeyC', 'KeyC', 6, 'all', 'all'],
  ['fly', 'Fly, or get off a train', 'Moving', 'KeyF', 'KeyF', 3, 'all', 'city'],
  ['spin', 'Quick turn (on foot)', 'Moving', 'spin', 'Digit9', null, 'all', ''],
  ['focus', 'Slow or fast time', 'Moving', 'KeyX', 'KeyX', 10, 'all', 'all'],
  ['view', 'First or third person', 'Moving', 'KeyV', 'KeyV', 1, 'all', 'city'],
  ['punch', 'Punch (with Kick: grab; hold: warp, once you own it)', 'Fighting', 'KeyE', 'KeyE', 2, 'fight', 'fight'],
  ['kick', 'Kick (with Punch: grab)', 'Fighting', 'KeyG', 'KeyG', 3, 'fight', 'fight'],
  ['dash', 'Dash (twice: at the target)', 'Fighting', 'KeyQ', 'KeyQ', 1, 'fight', 'fight'],
  ['shock', 'Shockwave', 'Fighting', 'KeyR', 'KeyR', null, 'fight', 'fight'],
  ['rubble', 'Throw rubble', 'Fighting', 'KeyT', 'KeyT', 5, 'fight', 'fight'],
  ['blast', 'Blast (hold for a beam, twice and hold: power up)', 'Fighting', 'KeyB', 'KeyB', 4, 'fight', 'fight'],
  ['tower', 'Throw a tower', 'Fighting', 'KeyY', 'KeyY', 11, 'fight', 'fight'],
  ['style', 'Change fighting style', 'Fighting', 'KeyZ', 'KeyZ', 13, 'fight', 'fight'],
  ['target', 'Change target (hold: camera follows or not)', 'Fighting', 'target', 'Digit4', null, 'fight', 'fight'],
  ['taunt', 'Taunt: call something stronger', 'Fighting', 'KeyU', 'KeyU', null, 'fight', 'fight'],
  ['crew', 'Call your friends', 'Fighting', 'crew', 'Digit5', null, 'fight', 'fight'],
  ['nova', 'Explosion (also Kick while you hold Blast)', 'Fighting', 'nova', 'Digit6', null, 'fight', 'fight'],
  ['leave', 'Leave the fight', 'Fighting', 'Leave', 'Enter', 8, 'fight', 'fight'],
  ['gel', 'Medi-gel', 'Fighting', 'gel', 'Digit1', 14, 'kit', 'kit'],
  ['rush', 'Adrenaline', 'Fighting', 'rush', 'Digit2', 12, 'kit', 'kit'],
  ['flare', 'Smoke flare', 'Fighting', 'flare', 'Digit3', 15, 'kit', 'kit'],
  ['use', 'Dance, use, ride or say yes', 'In the city', 'KeyE', 'KeyE', 2, 'city', 'city'],
  ['sit', 'Sit or stand up (while you sprint: quick turn)', 'In the city', 'KeyZ', 'KeyZ', 11, 'city', 'city'],
  ['era', 'Super time lapse', 'In the city', 'KeyB', 'KeyB', null, 'city', 'city'],
  ['sky', 'Next sky (hold: super time lapse)', 'In the city', 'KeyT', 'KeyT', 12, 'city', 'city'],
  ['jobs', 'Dance battle, heists and deliveries', 'In the city', 'Enter', 'Enter', null, 'city', 'city'],
  ['modes', 'Games of this year (hold on foot)', 'In the city', 'modes', 'Backquote', 4, 'city', 'city'],
  ['race', 'Jetpack race', 'In the city', 'KeyJ', 'KeyJ', null, 'city', 'city'],
  ['tag', 'Game of tag', 'In the city', 'KeyY', 'KeyY', null, 'city', 'city'],
  ['conga', 'Conga line', 'In the city', 'KeyK', 'KeyK', null, 'city', 'city'],
  ['sewer', 'Sewer run', 'In the city', 'KeyU', 'KeyU', null, 'city', 'city'],
  ['endless', 'Endless sewer run', 'In the city', 'KeyL', 'KeyL', null, 'city', 'city'],
  ['wheel', 'Ferris wheel view', 'In the city', 'KeyI', 'KeyI', null, 'city', 'city'],
  ['drift', 'Drift camera', 'In the city', 'KeyP', 'KeyP', 13, 'city', 'city'],
  ['prevStation', 'Previous station, or say no (while you sprint: quick turn)', 'Music and menus', 'KeyQ', 'KeyQ', null, 'city', 'city'],
  ['nextStation', 'Next station', 'Music and menus', 'KeyR', 'KeyR', 5, 'city', 'city'],
  ['prevSong', 'Previous song', 'Music and menus', 'BracketLeft', 'BracketLeft', 14, 'city', 'city'],
  ['nextSong', 'Next song', 'Music and menus', 'BracketRight', 'BracketRight', 15, 'city', 'city'],
  ['mute', 'Mute', 'Music and menus', 'KeyN', 'KeyN', null, 'all', 'city'],
  ['map', 'Map', 'Music and menus', 'KeyM', 'KeyM', 8, 'all', 'city'],
  ['menu', 'Menu', 'Music and menus', 'KeyH', 'KeyH', 9, 'all', 'all'],
  ['display', 'Hide or show the display', 'Music and menus', 'KeyO', 'KeyO', null, 'all', 'city'],
  ['picture', 'Picture quality', 'Music and menus', 'KeyG', 'KeyG', null, 'city', 'city']
].map(([id, words, section, code, key, pad, keyIn, padIn]) => ({ id, words, section, code, key, pad, keyIn, padIn }));
const byId = Object.fromEntries(ACTIONS.map(a => [a.id, a]));

// Mouse buttons. The left one also turns the view, so it only takes fighting moves.
export const MOUSE = [['Left button', 'punch', 'left click'], ['Wheel button', 'kick', 'the wheel button'], ['Right button', 'blast', 'right click'], ['Back button', 'spin', 'the back button'], ['Forward button', '', 'the forward button']];
export const mouseTakes = b => ACTIONS.filter(a => a.keyIn === 'fight' && a.id !== 'leave' || b && ['run', 'up', 'down', 'fly', 'spin', 'focus', 'view'].includes(a.id));

const HERE = { city: ['all', 'city'], hunt: ['kit', 'all', 'city'], fight: ['all', 'fight', 'kit'] };
const clash = (p, q) => !!p && !!q && (p === q || p === 'all' || q === 'all' || p !== 'city' && q !== 'city');
// Keys that also do the job of another as long as nothing else is on them.
const ALSO = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', Comma: 'prevSong', Period: 'nextSong' };
const twin = c => c === 'ShiftRight' ? 'ShiftLeft' : c === 'NumpadEnter' ? 'Enter' : /^Numpad\d$/.test(c) ? 'Digit' + c[6] : null;

const defaults = () => ({ key: Object.fromEntries(ACTIONS.map(a => [a.id, a.key])), pad: Object.fromEntries(ACTIONS.filter(a => a.padIn).map(a => [a.id, a.pad])), mouse: MOUSE.map(m => m[1]) });
let now = defaults(), tables = {}, keep = () => { }, padLabel = i => 'Button ' + (i + 1), layout = null; const heard = new Set();

function rebuild() {
  tables = {};
  for (const dev of ['key', 'pad']) for (const place in HERE) { const t = tables[dev + place] = {}; for (const scope of HERE[place]) for (const a of ACTIONS) if (a[dev + 'In'] === scope && now[dev][a.id] !== null) t[now[dev][a.id]] ??= a; }
}
const tell = () => { rebuild(); for (const f of heard) f(); };
rebuild();

// Saved choices are checked: anything unknown or taken twice falls back, so an old save can never lock anybody out.
export function loadBinds(store, padName) {
  padLabel = padName; keep = () => store.set('binds', now); const saved = store.get('binds', null), base = defaults();
  if (saved && typeof saved === 'object') {
    for (const [dev, fine] of [['key', v => typeof v === 'string' && !refuse(v)], ['pad', v => v === null || Number.isInteger(v) && v >= 0 && v < 32]]) {
      const out = {}, mine = Object(saved[dev]), free = (a, v) => v === null || !ACTIONS.some(b => out[b.id] === v && clash(a[dev + 'In'], b[dev + 'In'])), all = ACTIONS.filter(a => a.id in base[dev]);
      for (const a of all) if (a.id in mine && fine(mine[a.id]) && free(a, mine[a.id])) out[a.id] = mine[a.id];
      for (const a of all) if (!(a.id in out)) out[a.id] = free(a, base[dev][a.id]) ? base[dev][a.id] : null;
      if (out.menu !== null) now[dev] = out;
    }
    if (Array.isArray(saved.mouse)) now.mouse = MOUSE.map((m, b) => saved.mouse[b] === '' || mouseTakes(b).some(a => a.id === saved.mouse[b]) ? saved.mouse[b] : m[1]);
  }
  rebuild(); navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; tell(); }).catch(() => { }); // the letters printed on this keyboard
}
export const onBinds = f => { heard.add(f); };

/* ---------- looking things up ---------- */
// The code the game knows for a key, in the city, in a chase ('hunt') or in a fight. '' if the key does nothing there.
export function codeFor(code, place) {
  const t = tables['key' + place], a = t[code] || t[twin(code)] || byId[ALSO[code]]; if (a) return a.code;
  return code === 'Escape' || /^(Digit|Numpad)\d$/.test(code) ? code : '';
}
export const padFor = (i, place) => tables['pad' + place][i];
export const padOf = id => now.pad[id] ?? -1;
export const keyOf = id => now.key[id];
export const mouseFor = (b, place) => { const a = byId[now.mouse[b]]; return a && HERE[place].includes(a.keyIn) ? a.code : ''; };
export const mouseOf = b => now.mouse[b];

/* ---------- names ---------- */
const NAMES = { ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Space: 'Space', Enter: 'Enter', NumpadEnter: 'Num Enter', BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Semicolon: ';', Quote: '\'', Slash: '/', Backslash: '\\', IntlBackslash: '<', Minus: '-', Equal: '=', Backquote: '`', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', PageUp: 'Page Up', PageDown: 'Page Down' };
export const keyName = c => { if (!c) return '\u2013'; const own = /^(Key|Bracket|Comma|Period|Semicolon|Quote|Slash|Backslash|IntlB|Minus|Equal|Backquote)/.test(c) && layout?.get(c); return own && own.trim() ? own.toUpperCase() : NAMES[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); };
export const key = id => keyName(now.key[id]);
// With the mouse: "E or left click".
export const keys = id => [key(id), ...MOUSE.filter((m, b) => now.mouse[b] === id).map(m => m[2])].join(' or ');
export const moveKeys = () => ['forward', 'left', 'back', 'right'].map(key).join(' ');
export const btn = (id, short) => now.pad[id] == null ? '' : padLabel(now.pad[id], short);
export const btnAt = i => padLabel(i);

/* ---------- changing them ---------- */
// Why a key cannot be used, or ''.
export function refuse(code) {
  if (!code || code === 'Unidentified') return 'This browser does not say which key that is. Try another.';
  if (code === 'Escape') return 'Esc always closes and cancels.';
  if (/^(Control|Alt|Meta|OS|Tab|CapsLock|F\d+$|ContextMenu|PrintScreen|ScrollLock|Pause|NumLock|Fn)/.test(code)) return 'The browser or your system needs that key. Try another.';
  return '';
}
// If something else is on it already the two trade places, along the whole chain, so no key ever does two things at once.
// Returns what else changed, or null if it would leave the menu without a button.
export function bind(dev, id, value) {
  const map = now[dev], old = map[id]; if (old === value) return []; const scope = dev + 'In', out = new Set([byId[id]]);
  for (const a of out) { const next = a === byId[id] ? value : map[a.id] === value ? old : value; if (next !== null) for (const b of ACTIONS) if (b.id in map && !out.has(b) && map[b.id] === next && clash(a[scope], b[scope])) out.add(b); }
  const to = { ...map }; for (const a of out) to[a.id] = a.id === id ? value : map[a.id] === value ? old : value; if (to.menu === null) return null;
  now = { ...now, [dev]: to }; keep(); tell(); return [...out].filter(a => a.id !== id);
}
export const bindMouse = (b, id) => { now = { ...now, mouse: now.mouse.map((v, i) => i === b ? id : v) }; keep(); tell(); };
export const snapshot = () => now;
export const restore = (was = defaults()) => { now = was; keep(); tell(); };
export const changed = () => JSON.stringify(now) !== JSON.stringify(defaults());
