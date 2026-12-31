// How strong somebody is, from 0 (last on the list of the Pit, a patrol robot) to 1 (first on the list, a boss). It decides how often they see a blow coming,
// how soon they know your grabs, how quickly they are on their feet after a stagger, and whether they come straight back at you after a throw.
import { clamp } from './core.js';

const KIND = { rifle: .1, outlaw: .1, gunner: .15, hornet: .1, drifter: .15, ray: .2, brood: .1, skitter: .05, spitter: .1, shield: .3, blade: .35, stalker: .45, captain: .6, soldier: .8, ram: .45, hulk: .6, warden: .7, elder: .85, colossus: .9 };
export function might(a) {
  const m = a.man ? a.who.might ?? clamp((a.who.hp - 150) / 650, 0, 1) : KIND[a.kind] || 0;
  return clamp(Math.max(m, a.boss ? .85 : 0) + (a.called || !a.man && a.d.hard && !KIND[a.kind] ? .15 : 0) + (a.lit > 0 ? .15 : 0) + (a.second ? .1 : 0), 0, 1);
}
export const HARDER = [.8, 1, 1.25]; // Normal, Hard and Brutal
// They forget: a grab after ten seconds, a stagger after twelve, and they are sore for a few seconds only.
export function forget(a, dt) { if (a.knows > 0) a.knows = Math.max(0, a.knows - dt / 10); if (a.reels > 0) a.reels = Math.max(0, a.reels - dt / 12); if (a.sore > 0) a.sore = Math.max(0, a.sore - dt * .15); }
