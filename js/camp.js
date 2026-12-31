// Who has stayed in one small spot of the Warren for too long. Tag and manhunt use it: arrows lead to whoever stands still, and the computer's
// players head straight for you when you settle down somewhere. a: { p }.
const EVERY = .5, MOST = 26;
// Remembers where somebody was, twice a second.
export function linger(a, dt) { const s = a.stay ||= { at: [], wait: 0 }; if ((s.wait -= dt) > 0) return; s.wait = EVERY; s.at.unshift(a.p.clone()); if (s.at.length > MOST) s.at.pop(); }
export function moved(a) { a.stay = null; }
// Has everything they did in the last so many seconds fitted into a box this wide? Up and down the same few metres counts as staying.
export function stays(a, secs, wide = 10) {
  const at = a.stay?.at, n = Math.min(MOST, Math.round(secs / EVERY)); if (!at || at.length < n) return false;
  let far = 0; for (const k of ['x', 'y', 'z']) { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, at[i][k]); hi = Math.max(hi, at[i][k]); } far += (hi - lo) ** 2; } return far < wide * wide;
}
