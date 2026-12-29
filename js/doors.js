// Train doors: holes in a carriage wall, the leaves that slide across them and the colliders that go with them.
// Everything is in carriage space: x across, z along, side 1 or -1.
import * as THREE from 'three';

// Doors open just after a train stops and shut before it leaves. w is what nextIn() returns: zero or less while a train stands there.
export const mayBoard = (w, stay) => w <= 0 && w > -stay + 1.6;
export const slideTo = (open, go, dt) => open + ((go ? 1 : 0) - open) * Math.min(1, dt * 2.6);
export const PASS = .6; // open this far, you can walk through

// A wall from z0 to z1 and y0 to y1 without its holes [z0, z1, y0, y1], as rectangles.
export function tiles(z0, z1, y0, y1, holes) {
  const cuts = (a, b, i) => [...new Set([a, b, ...holes.flatMap(h => [h[i], h[i + 1]])])].filter(v => v >= a && v <= b).sort((p, q) => p - q), out = [], Z = cuts(z0, z1, 0), Y = cuts(y0, y1, 2);
  for (let j = 1; j < Y.length; j++) for (let i = 1, from = Z[0]; i < Z.length; i++) { // neighbours in a row are joined
    const y = (Y[j] + Y[j - 1]) / 2, hole = k => k < Z.length && holes.some(h => y > h[2] && y < h[3] && (Z[k] + Z[k - 1]) / 2 > h[0] && (Z[k] + Z[k - 1]) / 2 < h[1]);
    if (hole(i)) { from = Z[i]; continue; }
    if (i === Z.length - 1 || hole(i + 1)) out.push([from, Z[i], Y[j - 1], Y[j]]);
  }
  return out;
}

// spots: middle of each door along the car. half: half its width. Returns shut(side, open), which works the colliders.
export function doorWalls(world, { wide, long, high, spots, half, tall }) {
  const doors = [];
  for (const s of [-1, 1]) {
    const x = s * (wide + 1); let from = -long - 1;
    for (const z of [...spots, null]) { const to = z === null ? long + 1 : z - half; world.box(x, (from + to) / 2, 2, to - from, -1, high + 1); from = z + half; }
    for (const z of spots) { world.box(x, z, 2, 2 * half, tall, high + 1); doors.push([s, world.add({ x, z, hx: 1, hz: half, y0: -1, y1: tall })]); }
  }
  return (side, open) => { for (const [s, c] of doors) c.y1 = s === side && open > PASS ? -1 : tall; };
}

// geo(side, way) builds the leaves on one side that slide the same way along the car.
export function slidingLeaves(root, ways, geo, reach) {
  const list = [];
  for (const s of [-1, 1]) for (const way of ways) { const m = new THREE.Mesh(geo(s, way).geo()); m.userData = { s, way }; root.add(m); list.push(m); }
  return { list, set(side, open) { const k = open * open * (3 - 2 * open); for (const m of list) m.position.z = m.userData.s === side ? m.userData.way * reach * k : 0; } };
}
