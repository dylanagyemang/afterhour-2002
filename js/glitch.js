// Glitch. Now and then, out in the street, what you see goes bad like an old video tape. Then a tear opens in front of you, with the same lines in it, and he comes
// through on a ship or on a bike, stops, and asks you to do something: in 1982, here in 2002, or in 2602. This is the frame for that. What he wants is the list
// MISSIONS, and each mission is a row of STEPS, so more of both can be added without touching the rest. His helmet is for sale once you have done one (js/deeds.js).
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { figure } from './people.js';
import { Jet } from './jets.js';
import { RIDES, ride } from './rides.js';
import { opened } from './deeds.js';

const V = THREE.Vector3, TAU = Math.PI * 2, FIRST = 100, EVERY = 420, MORE = 300, STAY = 45; // seconds: until he first comes, from then on, and how long he waits for an answer
const TAPE = 3.4, TEAR = 2.3, COME = 2.5, HOP = .75, LAST = 420; // the bad picture, when the tear begins in it, the way out of it, down from the ship, and how long a mission holds
const YEAR = { '-1': '1982', 0: '2002', 1: '2602' }, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// What he wears. lamp: the light of the helmet.
const DRESS = { head: 'helmet', top: 'tee', bot: 'cargo', extra: ['cyber'], visor: true, pack: false, ink: { top: '#1d2126', bot: '#1a1d21', shoe: '#0d0f12', trim: '#3a4047', glow: '#ff1c34', skin: '#e9dcd2', hair: '#0d0d10', lamp: [1, .035, .09] } };
// era: where it takes you. They come round in this order, one after the other. pays: credits.
export const MISSIONS = [
  { id: 'now', era: 0, pays: 150, says: 'Your 2002 is coming off the reel. Three pieces are loose already. Get them before something else does.', does: 'Collect the pieces', steps: [{ do: 'collect', n: 3, what: 'Pieces' }, { do: 'fight', waves: [{ mite: 4 }, { skitter: 4, mite: 2 }, { stalker: 1, skitter: 3 }], name: 'What came after them' }], ends: 'It holds. For now. Keep looking over your shoulder.' },
  { id: 'past', era: -1, pays: 200, says: 'Somebody\u2019s taping over 1982. Help me get those three reels back.', does: 'Go to 1982', steps: [{ do: 'collect', n: 3, what: 'Reels' }, { do: 'fight', waves: [{ skitter: 4 }, { stalker: 1, mite: 4 }, { stalker: 2, spitter: 1 }], name: 'Whoever holds the tape' }], ends: '1982\u2019s back on tape. You and I are the only ones who\u2019ll remember the cut.' },
  { id: 'later', era: 1, pays: 250, says: 'They\u2019re still playing our tape in 2602. Something\u2019s chewing it up. I know what.', does: 'Go to 2602', steps: [{ do: 'fight', waves: [{ mite: 6 }, { skitter: 4, spitter: 1 }], name: 'The first of them' }, { do: 'collect', n: 4, what: 'Pieces' }, { do: 'fight', waves: [{ ram: 1, skitter: 4 }, { ram: 1, stalker: 2, spitter: 2 }], name: 'The last of them' }], ends: 'Six hundred years, and it still plays. You did that.' }
];
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';
const flat = 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

// eyes(on): you look through your own eyes as long as it lasts, true if you did not do so before. travel(era): off to another year, says whether you are on your way. open: see update.
export function createGlitch(scene, pl, store, { hint, snd, xeno, ready, pay, keys, soft, eyes, travel }) {
  const panel = document.getElementById('callout'), tape = document.getElementById('tape'), bar = document.getElementById('signal'), line = bar.querySelector('span'), code = tape.querySelector('span'), q = new V(), q2 = new V(), m4 = new THREE.Matrix4();
  let now = null, job = null, done = Math.max(0, +store.get('glitch', 0) || 0), on = store.get('visits', true), wait = done ? EVERY + Math.random() * MORE : FIRST + Math.random() * 60, asking = false, W = null, era = 0, free = false, clock = 0, vhs = 0, jet = null, last = '', wrote = '';
  const machines = {};

  /* ---- the tear ---- */
  // A picture that has come apart into lines: every one of them is pushed aside by itself. Inside it there is nothing but tape.
  const rip = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: flat, fragmentShader: `uniform float t,k;varying vec2 u;${NOISE}void main(){
    float row=floor(u.y*26.),off=(n(vec2(row*.37,t*.5))-.5)*.34+(h(vec2(row,2.))-.5)*.14,w=k*.72*pow(max(0.,1.-u.y*u.y*1.15),.5)*(.72+.28*n(vec2(row*.6+9.,t*.3))),x=u.x-off*k,d=abs(x)-w;
    float in_=step(d,0.),edge=smoothstep(.1,0.,abs(d))*step(.001,w),halo=smoothstep(.34,0.,d)*step(.001,w)*(1.-in_);
    float scan=.72+.28*sin(u.y*150.),grain=n(vec2(x*9.+row*7.,u.y*60.-t*1.6)),roll=smoothstep(.16,0.,abs(fract(u.y*.5+.5-t*.06)-.5));
    vec3 c=mix(vec3(.015,.012,.03),vec3(.16,.19,.27),grain*grain*scan)+roll*vec3(.09,.1,.14);
    vec3 rim=x<0.?vec3(1.,.08,.42):vec3(.1,.85,1.);c=mix(c,rim*1.25,edge*in_*.85);c=mix(rim*(.35+.65*halo),c,in_);
    float a=max(in_*.97,halo*halo*.7)*smoothstep(1.,.9,abs(u.x));gl_FragColor=vec4(c,a);}` })), pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){gl_FragColor=vec4(mix(vec3(1.,.1,.45),vec3(.15,.75,1.),.5+.5*u.x),a*pow(max(0.,1.-length(u)),1.7)*.6);}' }));
  rip.frustumCulled = false; rip.renderOrder = 4; rip.visible = pool.visible = false; scene.add(rip, pool);
  // The wall of light a bike draws behind it, and the loose pieces you look for: the same lines, in something the size of a hand, under a thin beam.
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: flat, fragmentShader: 'uniform float a;varying vec2 u;void main(){float e=smoothstep(.82,1.,abs(u.y));gl_FragColor=vec4(vec3(1.,.06,.14)*(.28+e*.9)*a*smoothstep(-1.,-.3,u.x),1.);}' })); wake.visible = false; wake.frustumCulled = false; scene.add(wake);
  const bitM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: rip.material.uniforms.t }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;${NOISE}void main(){float row=floor(u.y*9.),x=u.x+(n(vec2(row,t*.8))-.5)*.5,a=step(abs(x),.72)*step(abs(u.y),.8);vec3 c=mix(vec3(1.,.1,.42),vec3(.15,.85,1.),smoothstep(-.6,.6,x))*(.75+.35*sin(u.y*40.));gl_FragColor=vec4(c*1.3,a*.95);}` }), beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: flat, fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(vec3(.5,.35,.85)*pow(1.-abs(u.x),2.)*(.5-.5*u.y)*.8,1.);}' }), boxG = new THREE.BoxGeometry(.62, .4, .12), flatG = new THREE.PlaneGeometry(2, 2), bits = [];
  function bit(i) { if (bits[i]) return bits[i]; const g = new THREE.Group(), a = new THREE.Mesh(boxG, bitM), b = new THREE.Mesh(flatG, beamM); b.scale.set(.32, 11, 1); b.position.y = 11; g.add(a, b); scene.add(g); return bits[i] = { g, a, b }; }

  /* ---- where ---- */
  const ground = (x, z) => W.floor(x, z, W.base(x, z, -20) + 1);
  // Flat, with nothing standing on it and nothing overhead, for so many metres round.
  function clear(x, y, z, r, high = 7) { for (let i = 0; i < 9; i++) { const X = x + (i ? Math.sin(i * TAU / 8) * r : 0), Z = z + (i ? Math.cos(i * TAU / 8) * r : 0), f = W.floor(X, Z, y + 1); if (Math.abs(f - y) > .55 || W.solid(X, f + .9, Z) || W.solid(X, f + 2.4, Z) || W.ceil(X, Z, f + 1.5) < f + high) return false; } return true; }
  // A tear 15 to 19 metres off and a place to stop between there and you, as near as can be to where you are looking.
  function stage(kind) {
    const r = machines[kind], y = pl.p.y; for (let i = 0; i < 24; i++) { const a = pl.yaw + Math.PI + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * TAU / 24, sx = Math.sin(a), sz = Math.cos(a); for (const far of [19, 15.5]) {
      const near = r.r + 2.6; let ok = clear(pl.p.x + sx * near, y, pl.p.z + sz * near, r.r * .8) && clear(pl.p.x + sx * far, y, pl.p.z + sz * far, r.r * .6); for (let d = near + 2; ok && d < far; d += 2) ok = clear(pl.p.x + sx * d, y, pl.p.z + sz * d, r.r * .55); if (!ok) continue;
      const at = new V(pl.p.x + sx * near, 0, pl.p.z + sz * near), gate = new V(pl.p.x + sx * far, 0, pl.p.z + sz * far); at.y = W.floor(at.x, at.z, y + 1); gate.y = W.floor(gate.x, gate.z, y + 1); return { at, gate, a }; } } return null;
  }
  const inTown = (x, z) => Math.abs(x) < 270 && Math.abs(z) < 235;
  // So many places out in the streets, each some way from the last and from you.
  function scatter(n) { const l = []; for (let k = 0; k < 500 && l.length < n; k++) { const w = Math.random() * TAU, d = 35 + Math.random() * (60 + k * .2), x = pl.p.x + Math.sin(w) * d, z = pl.p.z + Math.cos(w) * d; if (!inTown(x, z)) continue; const y = ground(x, z); if (y < -.5 || y > 5 || !clear(x, y, z, 2.4, 20) || l.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue; l.push(new V(x, y, z)); } return l; }

  /* ---- he comes, asks and goes ---- */
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  function come(kind, m) {
    if (now || !W) return false; kind ||= RIDES.filter(k => k !== last)[Math.random() * (RIDES.length - 1) | 0] || RIDES[0]; if (!machines[kind]) { machines[kind] = ride(kind); machines[kind].g.visible = false; scene.add(machines[kind].g); } let s = stage(kind); if (!s && kind !== 'bike') return come('bike', m); if (!s) return false;
    if (!jet) { jet = new Jet(0); jet.wear(figure(DRESS)); } last = kind; now = { st: 'tape', t: 0, kind, r: machines[kind], ...s, face: s.a + Math.PI, out: s.a + Math.PI + (Math.random() < .5 ? -1 : 1) * (kind === 'bike' ? 1.25 : .75), m: m || MISSIONS[done % MISSIONS.length], k: 0, x: 0, lean: 0 };
    ready(); now.aside = eyes(true) ? .34 : .12; /* so that you do not stand in front of him */ snd.noise?.('bandpass', 2600, 700, TAPE * .8, soft() ? .02 : .045, .5); return true;
  }
  const film = () => !!now && (now.st === 'tape' || now.st === 'come');
  function filmEnds() { eyes(false); tape.hidden = true; }
  function skip() { if (!film()) return; now.st = 'come'; now.t = COME; vhs = Math.min(vhs, .2); now.k = 1; }
  function ask(v) {
    asking = v; panel.hidden = !v; if (!v) return; const [a, b] = panel.querySelectorAll('button'), [y, n] = keys(), k = s => s ? `<kbd>${s}</kbd>` : ''; panel.querySelector('b').textContent = 'Glitch'; panel.querySelector('p').textContent = `\u201c${now.m.says}\u201d`; a.innerHTML = now.m.king ? `${k(y)}Accept King mission` : `${k(y)}${now.m.does}, ${now.m.pays} credits`; b.innerHTML = `${k(n)}Not now`; snd.warn?.();
  }
  function choose(yes) {
    if (!asking || !now) return; const m = now.m;
    if (m.king) {
      ask(false); leave();
      if (!yes) return hint('Summon Glitch again when you are ready for the King mission.', 5);
      store.set('kingQuest', 1);
      return hint('Equip the GOONZ Gun in Gear (3,000 credits). In 1982, open Fights and choose King challenge.', 8);
    }
    if (yes && m.era !== era && !travel(m.era)) return; ask(false); leave(); if (!yes) return hint('\u201cAnother time, then. I\u2019ll find you.\u201d', 4);
    job = { m, i: -1, left: LAST, step: null }; hint(m.era === era ? '\u201cGood. Look for the light.\u201d' : `\u201cHold on. ${YEAR[m.era]} is not far.\u201d`, 5);
  }
  function leave() { if (!now || now.st === 'go') return; ask(false); now.st = 'go'; now.t = 0; }
  function gone() { if (!now) return; if (film()) filmEnds(); ask(false); now.r.g.visible = false; jet.hide(); rip.visible = pool.visible = wake.visible = false; now = null; vhs = 0; tape.hidden = true; }
  panel.addEventListener('click', e => { const k = e.target.closest('[data-plea]')?.dataset.plea; if (k) choose(k === 'yes'); }); bar.querySelector('button').addEventListener('click', () => drop('You let it go. The signal fades.'));

  /* ---- what he sends you to do ---- */
  // Each kind of step: begin gets it ready and says false when there is no room here yet, tick says true when it is done, says is the line in the corner, goal where to go.
  const STEPS = {
    collect: {
      begin(s, o) { const l = scatter(s.n); if (l.length < s.n) return false; o.list = l; o.got = 0; l.forEach((p, i) => { const b = bit(i); b.g.position.copy(p); b.g.visible = true; }); return true; },
      tick(s, o, dt) { o.list = o.list.filter(p => { const i = bits.findIndex(b => b.g.visible && b.g.position.x === p.x && b.g.position.z === p.z); if (Math.hypot(p.x - pl.p.x, p.z - pl.p.z) > 2.8 || Math.abs(pl.p.y - p.y) > 4) return true; if (bits[i]) bits[i].g.visible = false; o.got++; vhs = Math.max(vhs, .5); snd.chime?.(); hint(o.got < s.n ? `${s.n - o.got} to go.` : 'That is all of them.', 2.5); return false; }); return !o.list.length; },
      says: (s, o) => `${s.what} ${o.got} / ${s.n}`, goal: (s, o) => near(o.list), all: (s, o) => o.list, end() { for (const b of bits) b.g.visible = false; }
    },
    fight: {
      begin(s, o) { const p = scatter(1)[0]; if (!p) return false; o.at = p; const b = bit(0); b.g.position.copy(p); b.g.visible = true; return true; },
      tick(s, o, dt) {
        if (o.won) return true; if ((o.rest = (o.rest || 0) - dt) > 0 || xeno.active || !free || Math.hypot(o.at.x - pl.p.x, o.at.z - pl.p.z) > 17 || Math.abs(pl.p.y - o.at.y) > 20) return false;
        ready(); vhs = Math.max(vhs, .6); bit(0).g.visible = false; snd.shriek?.(); hint(`${s.name}. Here they come.`, 4); xeno.launch('glitch', 2, { mute: true, at: o.at, waves: s.waves, wages: s.waves.map(() => 10), label: () => `${s.name} ${clamp(xeno.wave + 1, 1, s.waves.length)} / ${s.waves.length}`, stay: 'A little further and you leave it to them.', left: 'You leave it to them, for now.' }); return false;
      },
      says: s => s.name, goal: (s, o) => xeno.active ? null : o.at, all: (s, o) => xeno.active ? [] : [o.at], end() { for (const b of bits) b.g.visible = false; }
    }
  };
  const near = l => { let b = null, d = 1e9; for (const p of l) { const e = Math.hypot(p.x - pl.p.x, p.z - pl.p.z); if (e < d) { d = e; b = p; } } return b; }, here = () => job && job.step && era === job.m.era;
  function drop(why) { if (!job) return; const s = job.step; if (s) STEPS[s.do].end(); job = null; if (xeno.active && xeno.kind === 'glitch') xeno.stop(''); bar.hidden = true; wait = EVERY * .6 + Math.random() * MORE; if (why) hint(why, 4); }
  function work(dt) {
    const o = job; if (!o) return; if (!xeno.active) o.left -= dt; if (o.left <= 0) return drop('Too late. The signal is gone. Glitch will be back.');
    if (era !== o.m.era) { if (o.step) { STEPS[o.step.do].end(); o.step = null; o.i--; } o.gone = (o.gone || 0) + dt; if (o.gone > 40 && era !== null) return drop('That was another year. Glitch will be back.'); return; } o.gone = 0;
    if (!o.step) { if (!free || (o.look = (o.look || 0) - dt) > 0) return; const s = o.m.steps[o.i + 1], g = {}; if (!STEPS[s.do].begin(s, g)) { o.look = 2; return; } o.i++; o.step = s; o.g = g; return; }
    if (!STEPS[o.step.do].tick(o.step, o.g, dt) || job !== o) return; STEPS[o.step.do].end(); o.step = null; if (o.i + 1 < o.m.steps.length) return;
    job = null; bar.hidden = true; store.set('glitch', ++done); pay(o.m.pays); snd.chime?.(); vhs = Math.max(vhs, .6); wait = EVERY + Math.random() * MORE; hint(`\u201c${o.m.ends}\u201d ${o.m.pays} credits.${opened(store, 'glitch')}`, 10);
  }

  /* ---- how he sits, stands and talks ---- */
  const P = (o, g) => { g.fill(0); for (const k in o) g[k] = o[k]; }; // by number, as in js/core.js: arms 0 to 5, legs 6 to 9, 10 up, 11 lean, 12 turn, 16 nod, 17 look, 20 and 21 fists
  function posture(g, t) {
    const b = Math.sin(t * 1.6) * .02, o = now; if (o.kind === 'bike') { const k = o.sit; P({ 0: lerp(-1.3, -.55, k), 1: .2, 2: lerp(-.3, -1.35, k), 3: lerp(-1.3, -1.2, k), 4: -.2, 5: lerp(-.3, -.45, k), 6: -1.15, 7: 1.5, 8: lerp(-1.15, -.75, k), 9: lerp(1.5, .75, k), 14: .34, 15: lerp(-.34, -.5, k), 11: lerp(.62, .2, k) + b, 16: lerp(-.45, -.1, k), 17: o.look || 0, 20: 1, 21: 1 }, g); return; }
    if (o.hop <= 0) return P({ 0: -.85, 1: .15, 2: -.7, 3: -.85, 4: -.15, 5: -.7, 6: -1.5, 7: .25, 8: -1.5, 9: .25, 14: .06, 15: -.06, 11: .05, 17: o.look || 0, 20: 1, 21: 1 }, g);
    if (o.hop < 1) { const u = Math.sin(o.hop * Math.PI); return P({ 0: -.6 * u, 1: .7 * u, 2: -.5, 3: -.6 * u, 4: -.7 * u, 5: -.5, 6: -1.1 * u, 7: 1.3 * u + .1, 8: -.5 * u, 9: 1 * u + .1, 11: .25 * u }, g); }
    const talk = o.st === 'ask' ? ease(Math.sin(o.t * .9) * 1.4) : 0; P({ 0: lerp(.05, -.75, talk), 1: .16, 2: lerp(-.2, -1.1 + Math.sin(t * 3.1) * .16, talk), 3: .02, 4: -.14, 5: -.22, 6: -.05, 7: .06, 8: .07, 9: .12, 14: .1, 15: -.1, 10: -.01 + b * .4, 11: .02, 12: .12, 16: talk * .06, 17: o.look || 0 }, g);
  }

  const api = {
    get now() { return now; }, get job() { return job; }, get done() { return done; }, get asking() { return asking; }, get film() { return film(); }, get vhs() { return vhs; }, get rip() { return rip; }, get wait() { return wait; }, set wait(v) { wait = v; }, machines, get him() { return jet?.p; }, get himFace() { return jet?.face; }, scatter, choose, gone, skip, leave, drop,
    come(kind, m, w) { W = w || W; if (job) return false; const calls = store.get('kingCalls', 0);
      const queen = !m && store.get('goonRank', 0) === 4 && !store.get('kingQuest', 0);
      const mission = queen && calls >= 2 ? { king: true, says: 'Ready for the crown, Queen? Bring the GOONZ Gun. The crown\u2019s waiting in 1982. Three shots from the GOONZ Gun drop a shield. You\u2019ve got six seconds to hurt that guard.' } : MISSIONS.find(q => q.id === m);
      if (!come(kind, mission)) return false;
      if (queen && calls < 3) store.set('kingCalls', calls + 1);
      return true; },
    get on() { return on; }, set on(v) { on = v; store.set('visits', v); if (!v) { gone(); drop(); } },
    ended(how) { if (!job?.step || job.step.do !== 'fight') return; if (how === 'won') job.g.won = true; else { job.g.rest = 6; bit(0).g.visible = true; if (how === 'down') hint('They have you down. Get up and go back, the light is still there.', 5); } },
    goal() { if (!here()) return null; const p = STEPS[job.step.do].goal(job.step, job.g); return p ? { p: q2.copy(p).setY(p.y + 1.2), name: job.step.do === 'fight' ? 'SIGNAL' : 'PIECE' } : null; },
    dots() { const l = now && now.st !== 'tape' ? [{ p: now.r.g.position, col: '#ff2a55' }] : []; if (here()) for (const p of STEPS[job.step.do].all(job.step, job.g)) l.push({ p, col: '#ff5ad0' }); return l; },
    // open: out in the street with nothing else going on. still: on the ground. free: a fight may begin here. shown: you are where he can be seen at all.
    update(dt, { W: w, era: e, open, still, free: f, shown }) {
      W = w; era = e; free = f; work(dt); const o = now; if (!o) { if (on && !job && open && still && (wait -= dt) <= 0) { wait = 8; if (come()) wait = EVERY + Math.random() * MORE; } return; } if (!shown) return gone(); o.t += dt;
      if (o.st === 'tape') { pl.yaw = turn(pl.yaw, o.a - Math.PI, 1 - Math.exp(-dt * 1.7)); pl.pitch += (.03 - pl.pitch) * (1 - Math.exp(-dt * 2)); if (o.t > TEAR && !o.torn) { o.torn = true; snd.noise?.('lowpass', 300, 1800, 1, .22); snd.zap?.(); } if (o.t > TAPE) { o.st = 'come'; o.t = 0; snd.boom?.(.5); snd.noise?.('lowpass', 1400, 160, 2.2, .3); } return; }
      if (o.st === 'come') { pl.yaw = turn(pl.yaw, o.a - Math.PI + o.aside, 1 - Math.exp(-dt * 3)); if (o.t >= COME) { o.t = 0; filmEnds(); o.st = o.kind === 'bike' ? 'ask' : 'down'; if (o.st === 'ask') ask(true); } return; }
      if (o.st === 'down') { if (o.t > HOP + .15) { o.st = 'ask'; o.t = 0; ask(true); } return; }
      if (o.st === 'ask') { const d = Math.hypot(pl.p.x - o.at.x, pl.p.z - o.at.z); if (!open && !document.querySelector('.sheet:not([hidden])')) o.shut = (o.shut || 0) + dt; else o.shut = 0; if (d > 24 || Math.abs(pl.p.y - o.at.y) > 14 || o.t > STAY || o.shut > 1) { leave(); hint('He shrugs and turns back to the tear.', 3); } return; }
      if (o.t > (o.kind === 'bike' ? 0 : HOP) + 3.2) gone();
    },
    draw(dt, t, cam, shown) {
      clock += dt; rip.material.uniforms.t.value = clock % 900; const want = !now ? 0 : now.st === 'tape' ? ease(now.t / .9) * (now.t > TEAR ? lerp(1, .55, ease((now.t - TEAR) / 1.1)) : 1) : now.st === 'come' ? lerp(.55, .12, ease(now.t / COME)) : now.st === 'go' ? .1 : 0; vhs += (want - vhs) * (1 - Math.exp(-dt * (want > vhs ? 6 : 2.2))); if (vhs < .004 && !want) vhs = 0;
      const showTape = film(); if (tape.hidden === showTape) tape.hidden = !showTape; if (showTape) { const s = `${YEAR[era] || 2002}  0:0${Math.floor(now.t + (now.st === 'come' ? TAPE : 0))}:${String(Math.floor(now.t * 24) % 24).padStart(2, '0')}`; if (s !== wrote) code.textContent = wrote = s; }
      { const show = !!job && shown; if (bar.hidden === show) bar.hidden = !show; if (show) { const s = !job.step ? job.m.era !== era ? `On the way to ${YEAR[job.m.era]}` : 'Looking for the signal' : STEPS[job.step.do].says(job.step, job.g), l = Math.max(0, Math.ceil(job.left)), w = `${s}  \u00b7  ${l / 60 | 0}:${String(l % 60).padStart(2, '0')}`; if (line.textContent !== w) line.textContent = w; } }
      for (const b of bits) if (b.g.visible) { b.a.position.y = 1.35 + Math.sin(clock * 1.5 + b.g.position.x) * .12; b.a.rotation.y = clock * .8; b.b.rotation.y = Math.atan2(cam.position.x - b.g.position.x, cam.position.z - b.g.position.z); }
      const o = now; if (!o) return; const r = o.r, g = r.g, bike = o.kind === 'bike', back = o.st === 'go', wantK = o.st === 'tape' ? ease((o.t - TEAR) / 1.1) : back && o.t > (bike ? 0 : HOP) + 2 ? 0 : 1; o.k += (wantK - o.k) * (1 - Math.exp(-dt * (wantK ? 6 : 4)));
      const [w, h, y] = r.rift; rip.visible = pool.visible = o.k > .01; rip.position.copy(o.gate); rip.position.y += y; rip.scale.set(w * 1.4, h, 1); rip.rotation.y = o.a + Math.PI; rip.material.uniforms.k.value = o.k; pool.position.copy(o.gate); pool.position.y += .05; pool.scale.setScalar(w * 1.9); pool.material.uniforms.a.value = o.k;
      // along the way: u from the tear (0) to where he stops (1)
      let u = o.st === 'tape' ? 0 : o.st === 'come' ? 1 - (1 - clamp(o.t / (COME - .25), 0, 1)) ** 2.6 : 1, hdg = lerp(o.face, o.out, ease((u - .45) / .55)); if (back) { const b = clamp((o.t - (bike ? .1 : HOP + .1)) / 2.1, 0, 1); hdg = turn(o.out, o.a, ease(b / .45)); u = 1 - ease((b - .3) / .7) ** 1.3; if (b >= 1) u = 0; }
      const was = o.x; q.lerpVectors(o.gate, o.at, u); o.x = q.distanceTo(o.gate); const sp = dt > 0 ? (o.x - was) / dt : 0; r.roll(Math.abs(o.x - was)); g.visible = o.st === 'tape' || !(back && u <= .02) && u > .002; g.scale.setScalar(o.st === 'tape' ? .001 : clamp(u * 9, .05, 1)); /* a speck while the tape runs, so the graphics card has it ready */ g.position.copy(q); g.position.y += r.lift + (bike ? 0 : .35 * (1 - ease(u)) + Math.sin(t * 1.3) * .035); { const l = bike ? clamp(sp / 14, 0, 1) * Math.sign(Math.sin(o.out - o.face)) * -.5 * ease((u - .4) / .3) * (1 - ease((u - .93) / .07)) + (1 - clamp(sp / 3, 0, 1)) * .09 * u : clamp(sp / 16, -1, 1) * Math.sign(Math.sin(o.out - o.face)) * -.28 * ease((u - .3) / .4); o.lean += (l - o.lean) * (1 - Math.exp(-dt * 8)); } g.rotation.set(0, hdg, o.lean); g.updateMatrixWorld();
      { const a = bike && g.visible ? clamp(Math.abs(sp) / 8, 0, 1) : 0; wake.userData.a = Math.max(a, (wake.userData.a || 0) - dt * .9); wake.visible = bike && wake.userData.a > .01 && u > .05; if (wake.visible) { q2.copy(o.gate); wake.position.lerpVectors(q2, q, .5); wake.position.y += .55; wake.scale.set(Math.max(.01, o.x / 2), .42, 1); wake.rotation.y = Math.atan2(-(q.z - q2.z), q.x - q2.x); wake.material.uniforms.a.value = wake.userData.a; } }
      // him
      o.hop = bike ? 0 : o.st === 'down' ? clamp(o.t / HOP, 0, 1) : o.st === 'ask' ? 1 : back ? 1 - clamp(o.t / HOP, 0, 1) : 0; o.sit = o.st === 'ask' ? ease(o.t / .7) : back ? 1 - ease(o.t / .5) : 0; q2.set(...r.seat).applyMatrix4(g.matrixWorld); q2.y -= .95; let face = hdg, roll = o.lean;
      if (o.hop > 0) { const side = Math.sin(o.a + Math.PI - o.out) > 0 ? 1 : -1, p = q.set(side * r.off[0], 0, r.off[1]).applyMatrix4(g.matrixWorld); p.y = W ? W.floor(p.x, p.z, o.at.y + 1) : o.at.y; const e = o.hop; q2.lerp(p, e); q2.y += Math.sin(e * Math.PI) * .9; face = turn(hdg, Math.atan2(pl.p.x - q2.x, pl.p.z - q2.z), ease(e)); roll *= 1 - e; }
      const head = Math.atan2(pl.p.x - q2.x, pl.p.z - q2.z) - face; o.look = lerp(o.look || 0, back ? 0 : clamp(Math.atan2(Math.sin(head), Math.cos(head)), -1.1, 1.1), 1 - Math.exp(-dt * 5)); jet.face = face; posture(jet.goal, t); jet.p.copy(q2); if (g.visible) { jet.show(dt, scene, null, 0, roll); jet.group.scale.setScalar(g.scale.x); } else jet.hide();
    }
  };
  return api;
}
