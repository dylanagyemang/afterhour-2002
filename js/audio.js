// Track catalogue and mixer. Recordings load from audio/. Tracks with stems are synthesised here:
// each is rendered once into looping stems, then arranged live.
import { SONGS } from './tempo.js';

const SR = 32000, hz = m => 440 * 2 ** ((m - 69) / 12);

function kit(c, bus) {
  const noise = c.createBuffer(1, SR * 2, SR), nd = noise.getChannelData(0); let s = 12345; for (let i = 0; i < nd.length; i++) { s = (s * 16807) % 2147483647; nd[i] = s / 1073741823.5 - 1; }
  const K = { c, bus, noise };
  const G = (v, d) => { const g = c.createGain(); g.gain.value = v; g.connect(d || bus); return g; };
  const F = (type, f, q, d) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(d || bus); return b; };
  const O = (type, f, t, dur, d) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, Math.max(0, t)); o.connect(d); o.start(Math.max(0, t)); o.stop(t + dur); return o; };
  const N = (t, dur, d, r = 1) => { const b = c.createBufferSource(); b.buffer = noise; b.loop = true; b.playbackRate.value = r; b.connect(d); b.start(Math.max(0, t), (t * 7.13) % 1.7); b.stop(t + dur); return b; };
  const env = (g, t, a, peak, dec, end = .0001) => { const p = g.gain; p.setValueAtTime(.0001, Math.max(0, t)); p.linearRampToValueAtTime(peak, t + a); p.exponentialRampToValueAtTime(end, t + a + dec); };
  const shape = (k, d) => { const w = c.createWaveShaper(), a = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = a; w.connect(d || bus); return w; };
  const pan = (v, d) => { const p = c.createStereoPanner(); p.pan.value = v; p.connect(d || bus); return p; };
  const verb = (len, wet, bright = 5000) => { const n = SR * len | 0, b = c.createBuffer(2, n, SR); let q = 777; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { q = (q * 48271) % 2147483647; const x = q / 1073741823.5 - 1, k = Math.min(1, bright / SR * 4 * (1 - i / n * .8)); lp += (x - lp) * k; d[i] = lp * (1 - i / n) ** 2.6; } } const v = c.createConvolver(); v.buffer = b; v.connect(G(wet)); return v; };
  const echo = (time, fb, wet, lp = 3000) => { const inp = G(1, c.createGain()), d = c.createDelay(2); d.delayTime.value = time; const f = F('lowpass', lp, .5, d), g = G(fb, f); inp.disconnect(); inp.connect(f); d.connect(g); d.connect(G(wet)); return inp; };
  Object.assign(K, { G, F, O, N, env, shape, pan, verb, echo });
  K.kick = (t, { v = 1, f0 = 160, f1 = 48, dec = .32, click = .4, d } = {}) => { const g = G(0, d); env(g, t, .002, v, dec); const o = O('sine', f0, t, dec + .1, g); o.frequency.exponentialRampToValueAtTime(f1, t + .07); const k = G(0, F('highpass', 1800, .5, d)); env(k, t, .001, v * click, .012); N(t, .04, k); };
  K.snare = (t, { v = 1, tone = 190, dec = .14, hp = 900, d } = {}) => { const g = G(0, F('highpass', hp, .7, d)); env(g, t, .001, v * .75, dec); N(t, dec + .1, g); const h = G(0, d); env(h, t, .001, v * .6, dec * .55); const o = O('triangle', tone * 1.6, t, .2, h); o.frequency.exponentialRampToValueAtTime(tone, t + .02); };
  K.clap = (t, { v = 1, dec = .18, d } = {}) => { const b = F('bandpass', 1500, .9, d); for (const [o, k] of [[0, .6], [.011, .6], [.023, 1]]) { const g = G(0, b); env(g, t + o, .001, v * k * 1.4, k < 1 ? .012 : dec); N(t + o, dec + .1, g, 1.1); } };
  K.hat = (t, { v = .4, dec = .035, hp = 7500, d } = {}) => { const g = G(0, F('highpass', hp, 1.2, d)); env(g, t, .001, v, dec); N(t, dec + .06, g, 1.6); };
  K.rim = (t, { v = .5, f = 1700, d } = {}) => { const g = G(0, d); env(g, t, .001, v, .03); O('triangle', f, t, .06, g); O('square', f * .53, t, .02, g); };
  K.sub = (t, dur, m, { v = .9, slide = 0, d, type = 'sine', lp = 220 } = {}) => { const g = G(0, F('lowpass', lp, .8, d)), p = g.gain; p.setValueAtTime(0, Math.max(0, t)); p.linearRampToValueAtTime(v, t + .008); p.setValueAtTime(v, t + dur * .75); p.linearRampToValueAtTime(0, t + dur); const o = O(type, hz(m + slide), t, dur + .02, g); if (slide) o.frequency.exponentialRampToValueAtTime(hz(m), t + Math.min(.11, dur * .5)); };
  K.organ = (t, dur, m, { v = .3, d, h = [1, .6, .35, .25] } = {}) => { const g = G(0, d); env(g, t, .004, v, dur); h.forEach((a, i) => { const k = G(a, g); O('sine', hz(m) * (i + 1), t, dur + .05, k); }); };
  K.keys = (t, dur, m, { v = .25, d, idx = 1.4 } = {}) => { const g = G(0, d); env(g, t, .004, v, dur); const o = O('sine', hz(m), t, dur + .05, g), mg = G(0, o.frequency); mg.gain.setValueAtTime(hz(m) * idx, Math.max(0, t)); mg.gain.exponentialRampToValueAtTime(hz(m) * .05, t + dur * .6); O('sine', hz(m) * 2.001, t, dur + .05, mg); const b = G(0, g); env(b, t, .002, .22, .06); O('sine', hz(m) * 7, t, .1, b); };
  K.saws = (t, dur, notes, { v = .08, d, det = [-14, -6, 1, 8, 15], a = .01, r = .12, lp = 4000, lp1, wide = .7 } = {}) => { const f = F('lowpass', lp, .6, d); if (lp1) { f.frequency.setValueAtTime(lp, Math.max(0, t)); f.frequency.exponentialRampToValueAtTime(lp1, t + dur); } const g = G(0, f), p = g.gain; p.setValueAtTime(0, Math.max(0, t)); p.linearRampToValueAtTime(v, t + a); p.setValueAtTime(v, Math.max(t + a, t + dur - .01)); p.linearRampToValueAtTime(0, t + dur + r); det.forEach((ct, i) => { const q = pan((i / (det.length - 1 || 1) - .5) * 2 * wide, g); notes.forEach(m => { const o = O('sawtooth', hz(m), t, dur + r + .02, q); o.detune.value = ct; }); }); };
  K.acid = (t, dur, m, { v = .3, cut = 900, q = 13, acc = 0, slide, d } = {}) => { const g = G(0, d), f = F('lowpass', cut, q, g); f.frequency.setValueAtTime(cut * (acc ? 4.5 : 2.6), Math.max(0, t)); f.frequency.exponentialRampToValueAtTime(cut * .5, t + dur * .9); env(g, t, .003, v * (acc ? 1.3 : 1), dur * 1.1); const o = O('sawtooth', hz(m), t, dur * 1.3, f); if (slide != null) o.frequency.exponentialRampToValueAtTime(hz(slide), t + dur * .8); };
  // a sung-sounding chop: buzz through moving vowel formants
  const V = { a: [820, 1200, 2700], o: [460, 860, 2600], e: [420, 1950, 2700], i: [310, 2250, 3000], u: [340, 760, 2400] };
  K.vox = (t, dur, m, { v = .5, from = 'a', to = from, bend = 0, d } = {}) => { const g = G(0, d), p = g.gain; p.setValueAtTime(0, Math.max(0, t)); p.linearRampToValueAtTime(v, t + .018); p.setValueAtTime(v, t + dur * .7); p.linearRampToValueAtTime(0, t + dur); const src = G(1, G(0, g)); [1, .55, .28].forEach((k, i) => { const f = F('bandpass', V[from][i], 7 + i * 3, G(k * 2.4, g)); f.frequency.setValueAtTime(V[from][i], Math.max(0, t)); f.frequency.linearRampToValueAtTime(V[to][i], t + dur * .6); src.connect(f); }); for (const dt of [-7, 6]) { const o = O('sawtooth', hz(m + bend), t, dur + .02, src); o.detune.value = dt; if (bend) o.frequency.exponentialRampToValueAtTime(hz(m), t + .07); const lf = G(hz(m) * .008, o.frequency); O('sine', 5.6, t, dur, lf); } };
  K.duck = (g, times, depth = .7, rel = .2) => { g.gain.setValueAtTime(1, 0); for (const t of times) { g.gain.setValueAtTime(1 - depth, t); g.gain.linearRampToValueAtTime(1, t + rel); } };
  return K;
}
const seq = (str, fn) => [...str.replace(/[ |]/g, '')].forEach((ch, i) => ch !== '.' && fn(i, ch));
const lvl = ch => ch === 'X' ? 1 : ch === 'x' ? .7 : ch === 'o' ? .4 : .2;

/* Each track: bpm, swing, stems [name, channels, bars, gain, write(kit, at)], where at(bar,step) gives seconds,
   and form: eight-bar sections naming which stems play. */
// Elevchyt's seamless loops. Tempo estimates drive the light show.
const jungle = (title, bpm, file) => ({
  title, bpm, file, genre: 'Jungle / DnB', artist: 'elevchyt', form: ['dbml'], stream: true
});
export const TRACKS = {
  ether: { title: 'Ether Trails', artist: 'Gwamm Music', genre: 'Synthwave',
    bpm: 90, form: ['dbml'], file: 'ether-trails.mp3', stream: true },
  celestia: { title: 'Celestia', artist: 'Gwamm Music', genre: 'Synthwave',
    bpm: 92, form: ['dbml'], file: 'celestia.mp3', stream: true },
  neon: { title: 'Neon Solitude', artist: 'Gwamm Music', genre: 'Synthwave',
    bpm: 88, form: ['dbml'], file: 'neon-solitude.mp3', stream: true },
  never: { title: 'Never Let Go', artist: 'Gwamm Music', genre: 'Liquid DnB',
    bpm: 174, form: ['dbml'], file: 'never-let-go.mp3', stream: true },
  falling: { title: 'Falling Deeper', artist: 'Gwamm Music', genre: 'Liquid DnB',
    bpm: 174, form: ['dbml'], file: 'falling-deeper.mp3', stream: true },
  orbit: { title: 'Fading Orbit', artist: 'Gwamm Music', genre: 'Melodic techno',
    bpm: 123, form: ['dbml'], file: 'fading-orbit.mp3', stream: true },
  gravity: { title: 'Shape of Gravity', artist: 'Gwamm Music', genre: 'Melodic techno',
    bpm: 123, form: ['dbml'], file: 'shape-of-gravity.mp3', stream: true },
  tides: { title: 'Tides of Existence', artist: 'Gwamm Music', genre: 'Melodic techno',
    bpm: 125, form: ['dbml'], file: 'tides-of-existence.mp3', stream: true },
  quiet: { title: 'Quiet Singularity', artist: 'Gwamm Music', genre: 'Melodic techno',
    bpm: 125, form: ['dbml'], file: 'quiet-singularity.mp3', stream: true },
  fragments: { title: 'Fragments of Light', artist: 'Gwamm Music', genre: 'Melodic techno',
    bpm: 123, form: ['dbml'], file: 'fragments-of-light.mp3', stream: true },
  liquid: { title: 'By Your Side', artist: 'Gwamm Music', genre: 'Liquid DnB',
    bpm: 174, form: ['dbml'], file: 'by-your-side.mp3', stream: true, cue: 62 },
  // Channel 02. Four-bar sections let the breaks land early even on a boosted run.
  channel: { title: 'Spillway', genre: 'Atmospheric jungle', bpm: 172, swing: .06,
    sectionBeats: 16, form: ['m','dm','dbm','dbml','dbl','dbml','bm','dbml','dm','dbml','dbm','dbml'],
    stems: {
      d: [1, 8, .94, (K,at,S) => {
        const kit = K.F('lowpass', 10300, .55, K.shape(1.25));
        for (let b=0; b<8; b++) {
          const half = b===6;
          seq(['X.....x..o....x.','X..o......X..o..','X.....x....x....','X..x.....x...o..'][b%4],
            (i,c)=>K.kick(at(b,i),{v:lvl(c),f0:174,f1:54,dec:.19,d:kit}));
          seq(half ? '...o....X.....o.' : b%2 ? '....X.o..o..X..o' : '..o.X..o...oX...',
            (i,c)=>K.snare(at(b,i),{v:lvl(c)*.84,tone:c==='X'?202:252,dec:c==='X'?.135:.057,d:kit}));
          seq(half ? 'x...o.x...x...xo' : 'x.oxX.xox.oxX.xo',
            (i,c)=>K.hat(at(b,i),{v:lvl(c)*.31,hp:6100,dec:i%4===2?.092:.025,d:kit}));
          if (b%4===3) for (let j=0;j<5;j++)
            K.snare(at(b,13)+j*S/2,{v:.14+j*.066,tone:276-j*19,dec:.045,d:kit});
        }
      }],
      b: [1, 16, .93, (K,at,S) => {
        const roots=[32,28,35,30,32,28,25,30];
        roots.forEach((root,i)=>{
          for (const [step,len,offset] of [[0,9,0],[10,5,7],[16,6,0],[23,4,12],[28,3,0]]) {
            K.sub(at(i*2,step),S*len,root+offset,{slide:step===16?-4:1,lp:185});
          }
        });
      }],
      m: [2, 16, .9, (K,at,S) => {
        const mist=K.verb(2.6,.68,4600);
        const chords=[[56,59,63,70],[52,59,63,66],[54,59,61,66],[54,58,61,68],
          [56,63,66,71],[52,56,63,71],[49,56,59,63],[54,61,64,70]];
        chords.forEach((notes,i)=>{
          K.saws(at(i*2,0),S*29,notes,{a:.38,r:1.1,lp:760,lp1:1830,v:.032,d:mist,det:[-9,0,9]});
          K.keys(at(i*2,3),1.4,notes[3]+12,{v:.10,idx:.55,d:mist});
          K.keys(at(i*2,21),.95,notes[2]+12,{v:.065,idx:.8,d:mist});
        });
        // Filtered air and small pitched droplets behind the pads.
        K.N(0,S*256,K.F('bandpass',2600,.9,K.G(.008)),.72);
        for (const step of [2,5,19,48,90,96,151,184,207,250])
          K.keys(step*S,.23,88+step%9,{idx:.18,v:.045,d:mist});
      }],
      l: [2, 8, .52, (K,at,S) => {
        const delay=K.echo(S*3,.38,.36);
        for(const [b,i,n,len] of [[0,2,63,2],[0,7,66,1],[0,10,63,2],[1,3,59,4],
          [2,6,61,2],[2,9,63,2],[4,0,66,3],[4,6,71,1],[5,2,68,4],[6,11,61,2],[7,5,58,3]]) {
          K.vox(at(b,i),len*S,n,{from:'u',to:'e',bend:-2,v:.17});
          K.vox(at(b,i),len*S,n,{from:'u',to:'e',bend:-2,v:.12,d:delay});
        }
      }]
    }
  },
  activez: jungle('Activez les plaisir', 160, 'activez-les-plaisir.ogg'),
  jargon: jungle('Jungle Jargon', 168, 'jungle-jargon.ogg'),
  midnight: jungle('Midnight Trial', 160, 'midnight-trial.ogg'),
  lift: { title: 'The Lift', artist: 'Kevin MacLeod', genre: 'Trance', bpm: 133,
    file: 'the-lift.mp3', stream: true, form: ['dbml'] },
  mysterioh: { title: "My.$te.Rio.H", artist: 'H.R.$.', genre: 'Underground', bpm: 120,
    file: 'mysterioh.mp3', stream: true, form: ['dbml'] },
  d3m0n3y3zd: { title: "D3M0N3Y3Z'D", artist: 'H.R.$.', genre: 'Underground', bpm: 124,
    file: 'd3m0n3y3zd.mp3', stream: true, form: ['dbml'] },
  convicted: { title: "Convicted", artist: 'H.R.$.', genre: 'Underground', bpm: 137,
    file: 'convicted.mp3', stream: true, form: ['dbml'] },
  manifesto: { title: 'Manifesto', artist: 'H.R.$.', genre: 'Underground', bpm: 89,
    file: 'manifesto.mp3', stream: true, form: ['dbml'] },
  uap: { title: 'UAP', artist: 'H.R.$.', genre: 'Underground', bpm: 137,
    file: 'uap.mp3', stream: true, form: ['dbml'] },
  lostPlot: { title: 'Lost the Plot', artist: 'H.R.$.', genre: 'Underground', bpm: 80,
    file: 'lost-the-plot.mp3', stream: true, form: ['dbml'] },
  offDome: { title: 'Off Ya Dome', artist: 'H.R.$. feat. Carlos the Fifth', genre: 'Underground', bpm: 139,
    file: 'off-ya-dome.mp3', stream: true, form: ['dbml'] },
  discipline: { title: 'Discipline', artist: 'Raheem Lavin', genre: 'Underground', bpm: 140,
    file: 'discipline.mp3', stream: true, form: ['dbml'] },
  hammurabi: { title: 'Hammurabi', artist: 'H.R.$.', genre: 'Underground', bpm: 89,
    file: 'hammurabi.mp3', stream: true, form: ['dbml'] },
  knaliBloom: { title: 'BLOOM', artist: 'KNALI', genre: 'Deep house', bpm: 102,
    file: 'knali-bloom.mp3', stream: true, form: ['dbml'] },
  knaliMovement: { title: 'MOVEMENT TECH', artist: 'KNALI', genre: 'Electronic', bpm: 153,
    file: 'knali-movement-tech.mp3', stream: true, form: ['dbml'] },
  knaliSolid: { title: 'SOLID STATE', artist: 'KNALI', genre: 'Electronic', bpm: 155,
    file: 'knali-solid-state.m4a', stream: true, form: ['dbml'] },
  knaliLevel: { title: 'LEVEL GRIND', artist: 'KNALI', genre: 'Electronic', bpm: 150,
    file: 'knali-level-grind.mp3', stream: true, form: ['dbml'] },
  knaliStory: { title: 'MAIN STORY', artist: 'KNALI', genre: 'Electronic', bpm: 150,
    file: 'knali-main-story.mp3', stream: true, form: ['dbml'] },
  knaliClean: { title: 'CLEAN DISK', artist: 'KNALI', genre: 'Electronic', bpm: 150,
    file: 'knali-clean-disk.mp3', stream: true, form: ['dbml'] },
  knaliRooftop: { title: 'BUSHWICK ROOFTOP', artist: 'KNALI', genre: 'Downtempo', bpm: 140,
    file: 'knali-bushwick-rooftop.mp3', stream: true, form: ['dbml'] },
  knaliSuddenly: { title: 'SUDDENLY', artist: 'KNALI', genre: 'UK garage', bpm: 130,
    file: 'knali-suddenly.mp3', stream: true, form: ['dbml'] },
  knaliRebirth: { title: 'THE REBIRTH', artist: 'KNALI', genre: 'UK garage', bpm: 135,
    file: 'knali-the-rebirth.mp3', stream: true, form: ['dbml'] },
  knaliSin: { title: 'THE SIN', artist: 'KNALI', genre: 'Deep house', bpm: 114,
    file: 'knali-the-sin.mp3', stream: true, form: ['dbml'] },
  knaliZero: { title: '0 (CLUB MIX)', artist: 'KNALI', genre: 'Tech house', bpm: 132,
    file: 'knali-0-club-mix.mp3', stream: true, form: ['dbml'] },
  knaliBaptism: { title: 'THE BAPTISM', artist: 'KNALI', genre: 'Half-time bass', bpm: 140,
    file: 'knali-the-baptism.mp3', stream: true, form: ['dbml'] },
  pool: { title: 'Pool', artist: 'KV', genre: 'French house', bpm: 129,
    file: 'kv-pool.mp3', stream: true, form: ['dbml'] },
  ai: { title: 'AI', artist: 'Diomi ft. Gocat', genre: 'Future house', bpm: 127,
    file: 'diomi-gocat-ai.mp3', stream: true, form: ['dbml'] },
  stride: { title: 'Slow Stride', artist: 'isaiah658', genre: 'Chill-out', bpm: 110,
    file: 'slow-stride.ogg', stream: true, form: ['dbml'] },
  // No clear beat: the tempo only paces the lights and dancing.
  synth421: { title: 'Synthwave 421k', artist: 'The Cynic Project', genre: 'Ambient', bpm: 60,
    file: 'synthwave-421k.mp3', stream: true, form: ['dbml'] },
  feelings: { title: 'techno feelings', artist: 'madmakingmistery', genre: 'Techno', bpm: 110,
    file: 'techno-feelings.mp3', stream: true, form: ['dbml'] },
  emptyroom: { title: 'Empty Room', artist: 'Gwamm Music', genre: 'Deep house', bpm: 120,
    file: 'empty-room.mp3', stream: true, form: ['dbml'] },
  deepmidnight: { title: 'Midnight', artist: 'Gwamm Music', genre: 'Deep house', bpm: 124,
    file: 'midnight.mp3', stream: true, form: ['dbml'] },
  altar: { title: 'Altar Of Sound', artist: 'NCV', genre: 'Hard techno', bpm: 170,
    file: 'altar-of-sound.mp3', stream: true, form: ['dbml'] },
  benediction: { title: 'Benediction Sequence', artist: 'NCV', genre: 'Hard techno', bpm: 175,
    file: 'benediction-sequence.mp3', stream: true, form: ['dbml'] },
  consecrated: { title: 'Consecrated Signals', artist: 'NCV', genre: 'Hard techno', bpm: 156,
    file: 'consecrated-signals.mp3', stream: true, form: ['dbml'] },
  sacred: { title: 'Sacred Loop', artist: 'NCV', genre: 'Hard techno', bpm: 160,
    file: 'sacred-loop.mp3', stream: true, form: ['dbml'] },
  // Counted in half time: at its full 190 BPM the lights would pulse too fast.
  blessing: { title: 'The Final Blessing', artist: 'NCV', genre: 'Hard techno', bpm: 95,
    file: 'the-final-blessing.mp3', stream: true, form: ['dbml'] },
  credits: { title: 'End Credits', artist: 'NCV', genre: 'Drum & bass', bpm: 174,
    file: 'end-credits.mp3', stream: true, form: ['dbml'] },
  muted: { title: 'Muted Colors', artist: 'NCV', genre: 'Chillstep', bpm: 100,
    file: 'muted-colors.mp3', stream: true, form: ['dbml'] },
  gentle: { title: 'Gentle Escape', artist: 'NCV', genre: 'Chillstep', bpm: 95,
    file: 'gentle-escape.mp3', stream: true, form: ['dbml'] },
  basswave: { title: 'Basswave', artist: 'NCV', genre: 'UK garage', bpm: 140,
    file: 'basswave.mp3', stream: true, form: ['dbml'] },
  bassline: { title: 'Bassline Control', artist: 'NCV', genre: 'UK garage', bpm: 137,
    file: 'bassline-control.mp3', stream: true, form: ['dbml'] },
  rinse: { title: 'Rinse & Spin', artist: 'NCV', genre: 'UK garage', bpm: 137,
    file: 'rinse-spin.mp3', stream: true, form: ['dbml'] },
  touch: { title: 'Touch You', artist: 'NCV', genre: 'Speed garage', bpm: 150,
    file: 'touch-you.mp3', stream: true, form: ['dbml'] },
  beyond: { title: 'Beyond the Loop', artist: 'Gwamm Music', genre: 'Melodic techno', bpm: 124,
    file: 'beyond-the-loop.mp3', stream: true, form: ['dbml'] },
  collapsing: { title: 'Collapsing Stars', artist: 'Gwamm Music', genre: 'Melodic techno', bpm: 125,
    file: 'collapsing-stars.mp3', stream: true, form: ['dbml'] },
  divergent: { title: 'Divergent Light', artist: 'Gwamm Music', genre: 'Melodic techno', bpm: 122,
    file: 'divergent-light.mp3', stream: true, form: ['dbml'] },
  waves: { title: 'Waves of Oblivion', artist: 'Gwamm Music', genre: 'Melodic techno', bpm: 126,
    file: 'waves-of-oblivion.mp3', stream: true, form: ['dbml'] },
  sunset: jungle('Sunset Relay', 155, 'sunset-relay.ogg'),
  nightcity:{title:'Afterhour Radio',genre:'Late-night atmospheric breaks',bpm:100,form:['dbml'],file:'street.mp3'},
  nightukg:{title:'Motion FM',genre:'UK garage / 2-step',bpm:132,form:['dbml'],file:'garage.mp3'},
  nightdnb:{title:'Sub:Level',genre:'Atmospheric drum & bass',bpm:174,form:['dbml'],file:'dnb.mp3'},
  nighttrance:{title:'Orbital Signal',genre:'Melodic trance',bpm:138,form:['dbml'],file:'trance.mp3'},
  city: { title: 'City theme', genre: 'Atmospheric jungle', bpm: 164, swing: 0, form: ['m', 'dm', 'dbm', 'dbml', 'dbml', 'ml', 'dbm', 'dbml'], stems: {
    d: [1, 8, 0.95, (K, at, S) => { const d = K.F('lowpass', 9500, .4, K.shape(1.6));
      for (let b = 0; b < 8; b++) { const f = b % 4 === 3;
        seq(f ? 'x..o..x...x.o...' : 'x.o.......x.....', (i, c) => K.kick(at(b, i), { v: lvl(c), f0: 190, f1: 62, dec: .17, d }));
        seq(f ? '....X..o.o..X.oo' : '....X..o.o..X..o', (i, c) => K.snare(at(b, i), { v: lvl(c) * .8, tone: 230, dec: .1, d }));
        seq('x.xox.xox.xox.xo', (i, c) => K.hat(at(b, i), { v: lvl(c) * .42, dec: i % 4 === 2 ? .07 : .028, hp: 6500, d })); } }],
    b: [1, 8, 0.8, (K, at, S) => { [[0, 0, 29, 9], [0, 10, 29, 5], [1, 0, 29, 6], [1, 8, 32, 7], [2, 0, 25, 9], [2, 10, 25, 5], [3, 0, 27, 6], [3, 8, 27, 4], [3, 12, 24, 4], [4, 0, 29, 9], [4, 10, 36, 4], [5, 0, 29, 6], [5, 8, 32, 7], [6, 0, 25, 12], [7, 0, 27, 7], [7, 8, 31, 7]].forEach(([b, s, m, l]) => K.sub(at(b, s), S * l, m + 12 - 12 * (m > 30), { v: .8, slide: 2, lp: 260 })); }],
    m: [2, 16, 1.15, (K, at, S) => { const v = K.verb(3.2, .9, 5200), B = S * 16;for (let o = 0; o < 16; o += 4) [[0, 2, [53, 60, 63, 67, 72]], [2, 1, [49, 56, 60, 63, 68]], [3, 1, [51, 58, 61, 65, 67]]].forEach(([b, n, ch]) => { K.saws(at(b + o, 0), B * n * .95, ch, { v: .03, a: .5, r: 1.2, lp: o % 8 ? 1900 : 800, lp1: o % 8 ? 900 : 2000, d: v }); K.saws(at(b + o, 0), B * n * .95, ch.slice(0, 3), { v: .03, a: .4, r: .9, lp: 900 }); });
      for (let b = 0; b < 16; b++) seq('x.....o...x.....', (i, c) => K.keys(at(b, i), .9, [72, 75, 79, 77, 72, 70, 67, 75][(b * 3 + i) % 8], { v: .16 * lvl(c), d: v })); }],
    l: [2, 16, 1, (K, at, S) => { const e = K.echo(S * 3, .55, .5), v = K.verb(2.4, .5, 6000), d = K.G(.8); d.connect(e); d.connect(v);
      for (const o of [0, 8]) [[0, 0, 79, 6], [0, 8, 77, 3], [0, 12, 75, 4], [1, 4, 72, 10], [2, 0, 75, 5], [2, 6, 77, 5], [3, 0, 72, 12], [4, 0, 82, 6], [4, 8, 79, 4], [5, 0, 77, 10], [6, 4, 75, 5], [6, 12, 72, 5], [7, 4, 72 + (o ? 7 : 0), 12]].forEach(([b, s, m, l]) => K.vox(at(b + o, s), S * l * 1.3, m - 12, { v: .3, from: 'u', to: 'a', bend: -1, d })); }] } },

  ukg: { title: 'Late Licence', genre: 'UK garage', bpm: 132, swing: .34, form: ['dm', 'dbm', 'dbml', 'dbml', 'ml', 'dbl', 'dbml', 'dbm'], stems: {
    d: [1, 8, 1, (K, at) => { const d = K.shape(1.3); for (let b = 0; b < 8; b++) { const f = b % 4 === 3;
        seq(f ? 'X..x......X...x.' : b % 2 ? 'X......x..X.....' : 'X.........X.....', (i, c) => K.kick(at(b, i), { v: lvl(c), f0: 170, f1: 55, dec: .2, d }));
        seq('....X.......X...', (i, c) => { K.snare(at(b, i), { v: .62, tone: 240, dec: .09, hp: 1400, d }); K.clap(at(b, i), { v: .4, dec: .1, d }); });
        seq(f ? '.......-.-...-oo' : '.......o.-.....-', (i, c) => K.rim(at(b, i), { v: lvl(c) * .9, d }));
        seq('..X...X...X...X.', (i) => K.hat(at(b, i), { v: .42, dec: .085, d })); seq('x..xx..xx..xx.ox', (i, c) => K.hat(at(b, i), { v: lvl(c) * .26, dec: .022, hp: 9000, d })); } }],
    b: [1, 8, 0.95, (K, at, S) => { const w = K.shape(1.8), p = [[0, 0, 29, 3, 0], [0, 6, 29, 2, 0], [0, 11, 41, 2, -5], [0, 14, 36, 2, 0], [1, 0, 34, 3, 3], [1, 6, 34, 2, 0], [1, 10, 32, 4, 2], [2, 0, 37, 3, 0], [2, 6, 37, 2, 0], [2, 11, 49, 2, -7], [2, 14, 32, 2, 0], [3, 0, 36, 3, 4], [3, 6, 36, 3, 0], [3, 10, 31, 2, 0], [3, 13, 28, 3, 0]];
        for (const o of [0, 4]) p.forEach(([b, s, m, l, sl]) => { K.sub(at(b + o, s), S * l * .92, m, { v: .75, slide: sl, d: w, lp: 420, type: 'triangle' }); if (s === 11 || s === 14) K.organ(at(b + o, s), .16, m + 24, { v: .22, d: w }); }); }],
    m: [2, 8, 1.1, (K, at, S) => { const v = K.verb(1.3, .32, 6500), d = K.G(1); d.connect(v); [[56, 60, 63, 67], [56, 60, 61, 65], [56, 60, 63, 68], [55, 58, 64, 68]].forEach((ch, i) => { for (const o of [0, 4]) seq(i % 2 ? 'X..x..X...x..x..' : 'X..x..x..X....x.', (s, c) => ch.forEach((m, k) => { const q = K.pan((k - 1.5) * .35, d); K.organ(at(i + o, s), c === 'X' ? .3 : .15, m, { v: .16 * lvl(c), d: q, h: [1, .5, .5, .1, .15] }); K.keys(at(i + o, s), .3, m + 12, { v: .06 * lvl(c), d: q }); })); }); }],
    l: [2, 16, 1.15, (K, at, S) => { const e = K.echo(S * 3, .4, .35, 2600), v = K.verb(1.5, .3), d = K.G(1); d.connect(e); d.connect(v);
        for (const o of [0, 4, 8, 12]) [[0, 2, 72, 2, 'o', 'a', -2], [0, 5, 75, 1, 'a', 'a', 0], [0, 7, 75, 3, 'a', 'e', 0], [1, 2, 72, 1, 'e', 'e', 0], [1, 4, 70, 1, 'e', 'e', 0], [1, 6, 68, 4, 'u', 'a', 2], [2, 2, 72, 2, 'o', 'a', -2], [2, 5, 75, 1, 'a', 'a', 0], [2, 7, 79, 4, 'a', 'i', -2], [3, 0, 77, 2, 'i', 'e', 0], [3, 3, 75, 2, 'a', 'a', 0], [3, 6, 72, 6, 'a', 'u', 1]].forEach(([b, s, m, l, f, g, bd]) => (o % 8 && b > 1 && s < 3) || K.vox(at(b + o, s), S * l * 1.1, m - (o === 12 && b === 3 ? 0 : 0), { v: .4, from: f, to: g, bend: bd, d })); }] } },

  trance: { title: 'Perigee', genre: 'Uplifting trance', bpm: 138, swing: 0, form: ['db', 'dbm', 'dbml', 'dbml', 'm', 'ml', 'dbml', 'dbml'], stems: {
    d: [1, 8, 1, (K, at) => { const d = K.shape(1.5); for (let b = 0; b < 8; b++) for (let i = 0; i < 16; i++) { if (i % 4 === 0) K.kick(at(b, i), { v: 1, f0: 200, f1: 50, dec: .24, click: .6, d }); if (i % 4 === 2) K.hat(at(b, i), { v: .42, dec: .09, hp: 7000, d }); K.hat(at(b, i), { v: i % 2 ? .1 : .16, dec: .02, hp: 9500, d }); if (i % 8 === 4) K.clap(at(b, i), { v: .5, d }); if (b === 7 && i > 11) K.snare(at(b, i), { v: .2 + (i - 11) * .13, d }); } }],
    b: [1, 8, 0.75, (K, at, S) => { const d = K.shape(1.6); [33, 29, 36, 31].forEach((m, k) => { for (let b = k * 2; b < k * 2 + 2; b++) for (let i = 0; i < 16; i++) if (i % 4) { K.sub(at(b, i), S * .9, m, { v: i % 4 === 2 ? .85 : .55, d, lp: 200 }); K.saws(at(b, i), S * .5, [m + 12], { v: .13, det: [-8, 8], lp: 1500, lp1: 250, r: .02, d, wide: 0 }); } }); }],
    m: [2, 16, 1.1, (K, at, S) => { const du = K.G(1), ks = []; for (let b = 0; b < 16; b++) for (let i = 0; i < 16; i += 4) ks.push(at(b, i)); K.duck(du, ks, .55, .2); const v = K.verb(2.6, .55, 6500); v.disconnect(); const vg = K.G(.55, du); v.connect(vg); const e = K.echo(S * 3, .5, .4, 4200);
        [[57, 60, 64, 69], [53, 57, 60, 69], [55, 60, 64, 72], [55, 59, 62, 71]].forEach((c, k) => { for (const o of [0, 8]) { const q = K.G(1, du); q.connect(v); K.saws(at(k * 2 + o, 0), S * 31, c, { v: .032, a: .15, r: .5, lp: 1100, lp1: 2600, d: q });
          for (let b = 0; b < 2; b++) for (let i = 0; i < 16; i++) { const m = c[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12 + (i % 16 > 11 ? 12 : 0), q2 = K.pan(i % 2 ? .4 : -.4, v); q2.connect(e); K.saws(at(k * 2 + o + b, i), S * .35, [m], { v: .07, det: [-7, 7], lp: 3800, lp1: 900, r: .05, d: q2, wide: .2 }); } } }); }],
    l: [2, 16, 1.45, (K, at, S) => { const du = K.G(1), ks = []; for (let b = 0; b < 16; b++) for (let i = 0; i < 16; i += 4) ks.push(at(b, i)); K.duck(du, ks, .35, .15); const v = K.verb(2.4, .4, 7000), e = K.echo(S * 3, .42, .35, 5000), d = K.G(1, du); d.connect(v); d.connect(e);
        const mel = [[0, 0, 76, 3], [0, 3, 74, 3], [0, 6, 72, 2], [0, 8, 76, 6], [0, 14, 77, 2], [1, 0, 76, 3], [1, 3, 74, 3], [1, 6, 72, 2], [1, 8, 69, 8], [2, 0, 72, 3], [2, 3, 74, 3], [2, 6, 76, 2], [2, 8, 77, 6], [2, 14, 76, 2], [3, 0, 72, 6], [3, 8, 74, 8], [4, 0, 79, 3], [4, 3, 76, 3], [4, 6, 74, 2], [4, 8, 76, 6], [4, 14, 74, 2], [5, 0, 72, 6], [5, 8, 76, 8], [6, 0, 74, 3], [6, 3, 71, 3], [6, 6, 74, 2], [6, 8, 79, 6], [6, 14, 78, 2], [7, 0, 74, 8], [7, 8, 71, 8]];
        for (const o of [0, 8]) mel.forEach(([b, s, m, l]) => { const mm = m === 78 ? 77 : m; K.saws(at(b + o, s), S * l * .85, o ? [mm, mm - 12] : [mm], { v: .085, det: [-18, -9, 0, 9, 18], lp: 6500, r: .08, d }); }); }] } },

  techno: { title: 'Blast Door', genre: 'Warehouse techno', bpm: 134, swing: .06, form: ['d', 'db', 'dbm', 'dbm', 'dbml', 'bm', 'dbml', 'dbl'], stems: {
    d: [1, 8, 1.15, (K, at) => { const d = K.shape(2.6); for (let b = 0; b < 8; b++) for (let i = 0; i < 16; i++) { if (i % 4 === 0) K.kick(at(b, i), { v: 1, f0: 150, f1: 46, dec: .3, click: .5, d }); if (i % 4 === 2) K.hat(at(b, i), { v: .36, dec: .07, hp: 6800, d }); if (i % 2) K.hat(at(b, i), { v: .1 + .06 * (i % 3), dec: .018, hp: 9000, d }); if (i % 8 === 4 && b > 1) K.clap(at(b, i), { v: .4, dec: .13, d }); if ((b * 16 + i) % 7 === 3) K.rim(at(b, i), { v: .18, f: 900, d }); if (i % 4 === 0 && b > 3) K.hat(at(b, i), { v: .13, dec: .2, hp: 4800, d }); } }],
    b: [1, 8, 0.9, (K, at, S) => { const d = K.shape(2, K.F('lowpass', 170, .8)); for (let b = 0; b < 8; b++) for (let i = 0; i < 16; i++) if (i % 4) K.sub(at(b, i), S * .95, b % 4 === 3 && i > 11 ? 32 : 29, { v: [0, .45, .8, .6][i % 4], d }); }],
    m: [2, 8, 1, (K, at, S) => { const e = K.echo(S * 3, .68, .7, 1700), v = K.verb(2.8, .4, 2400), d = K.G(.8); d.connect(e); d.connect(v); for (let b = 0; b < 8; b++) seq(b % 2 ? '......x.....o...' : '...X......x.....', (i, c) => K.saws(at(b, i), S * .7, [53, 56, 60, 63].map(m => m + (b % 4 === 3 ? 1 : 0)), { v: .06 * lvl(c), lp: 1700, lp1: 300, det: [-9, 9], r: .06, d })); }],
    l: [2, 9, 0.85, (K, at, S) => { const e = K.echo(S * 5, .5, .45, 3000), d = K.G(1); d.connect(e); let n = 0; for (let i = 0; i < 144; i += 3) { const m = [65, 65, 77, 68, 65, 72][n++ % 6]; const q = K.pan(Math.sin(n) * .6, d); K.acid(at(i >> 4, i & 15), S * 1.1, m, { v: .16, cut: 700 + 500 * Math.sin(i / 144 * 6.283), q: 9, acc: n % 5 === 0, d: q }); } }] } },

  house: { title: 'Glass Floor', genre: 'Filter house', bpm: 125, swing: .16, form: ['dm', 'dbm', 'dbml', 'dbm', 'ml', 'm', 'dbml', 'dbml'], stems: {
    d: [1, 8, 1, (K, at) => { const d = K.shape(1.7); for (let b = 0; b < 8; b++) for (let i = 0; i < 16; i++) { if (i % 4 === 0) K.kick(at(b, i), { v: 1, f0: 150, f1: 52, dec: .26, d }); if (i % 8 === 4) { K.clap(at(b, i), { v: .6, d }); K.snare(at(b, i), { v: .25, d }); } if (i % 4 === 2) K.hat(at(b, i), { v: .45, dec: .11, hp: 6500, d }); K.hat(at(b, i), { v: i % 2 ? .13 : .2, dec: .025, hp: 8800, d }); if ([3, 6, 11].includes(i)) K.rim(at(b, i), { v: .16, f: 620, d }); } }],
    b: [1, 8, 0.9, (K, at, S) => { const d = K.shape(1.6);[[45, 45, 57, 52], [38, 38, 50, 45], [43, 43, 55, 50], [36, 36, 48, 47]].forEach((r, k) => { for (const o of [0, 4]) [[0, 0, 2], [3, 0, 1], [6, 2, 2], [8, 1, 2], [11, 3, 1], [14, 2, 2]].forEach(([s, n, l]) => { K.sub(at(k + o, s), S * l * .85, r[n] - 12 * (r[n] > 50), { v: .75, d, type: 'triangle', lp: 700 }); }); }); }],
    m: [2, 16, 1.5, (K, at, S) => { const du = K.G(1), ks = []; for (let b = 0; b < 16; b++) for (let i = 0; i < 16; i += 4) ks.push(at(b, i)); K.duck(du, ks, .75, .26); const f = K.F('lowpass', 600, 4, du), g = f.frequency; g.setValueAtTime(500, 0); g.exponentialRampToValueAtTime(5200, at(12, 0)); g.exponentialRampToValueAtTime(500, at(16, 0));
        const v = K.verb(1.2, .25, 6000), d = K.G(1, f); d.connect(v); [[57, 60, 64, 67, 71], [54, 57, 60, 64, 69], [55, 59, 62, 66, 69], [52, 55, 59, 64, 67]].forEach((c, k) => { for (const o of [0, 4, 8, 12]) seq('X..x..X..x.xX.x.', (s, ch) => K.saws(at(k + o, s), S * (ch === 'X' ? 1.8 : .8), c, { v: .045 * lvl(ch), det: [-10, 0, 11], lp: 5200, lp1: 1800, r: .05, d })); }); }],
    l: [2, 8, 1, (K, at, S) => { const e = K.echo(S * 3, .4, .35), v = K.verb(1.4, .3), d = K.G(1); d.connect(e); d.connect(v); for (const o of [0, 4]) [[0, 0, 76, 3], [0, 4, 76, 2], [0, 7, 74, 2], [0, 10, 72, 4], [1, 2, 69, 3], [1, 6, 72, 6], [2, 0, 74, 3], [2, 4, 74, 2], [2, 7, 71, 2], [2, 10, 74, 4], [3, 2, 79, 3], [3, 6, 76, 8]].forEach(([b, s, m, l], n) => K.vox(at(b + o, s), S * l, m - 12, { v: .4, from: 'oaei'[n % 4], to: 'aoea'[n % 4], bend: n % 3 ? 0 : -2, d })); }] } },

  chill: { title: 'Pool Level', genre: 'Chill-out', bpm: 88, swing: .22, form: ['m', 'bm', 'dbm', 'dbml', 'dbml', 'ml', 'dbm', 'dbml'], stems: {
    d: [1, 4, 0.7, (K, at) => { const d = K.F('lowpass', 6500, .5, K.shape(1.4)); for (let b = 0; b < 4; b++) { seq(b % 2 ? 'X..o..x...x.....' : 'X......x..x.....', (i, c) => K.kick(at(b, i), { v: lvl(c), f0: 120, f1: 50, dec: .22, click: .2, d })); seq('....x..-....x.-.', (i, c) => K.snare(at(b, i), { v: lvl(c) * .7, tone: 175, dec: .12, d })); seq('x-x-x-xox-x-x-xo', (i, c) => K.hat(at(b, i), { v: lvl(c) * .3, dec: .03, hp: 6500, d })); } }],
    b: [1, 8, 0.85, (K, at, S) => { [[0, 0, 41, 6], [0, 10, 41, 4], [1, 0, 37, 6], [1, 8, 44, 5], [2, 0, 34, 7], [2, 10, 41, 4], [3, 0, 39, 6], [3, 8, 36, 6]].forEach(([b, s, m, l]) => { for (const o of [0, 4]) K.sub(at(b + o, s), S * l, m - 12 * (m > 40), { v: .8, slide: s ? 0 : -2, lp: 240 }); }); }],
    m: [2, 8, 1.3, (K, at, S) => { const v = K.verb(3, .7, 4500), d = K.G(.8); d.connect(v); [[56, 60, 63, 67], [56, 60, 63, 65], [56, 60, 61, 65], [55, 58, 62, 65]].forEach((c, k) => { for (const o of [0, 4]) { K.saws(at(k + o, 0), S * 15, c, { v: .018, a: .6, r: 1, lp: 1100, d: v }); [0, 6, 11].forEach((s, q) => c.forEach((m, n) => K.keys(at(k + o, s) + n * .012, 1.6 - q * .3, m, { v: .13 - q * .025, d: K.pan((n - 1.5) * .4, d) }))); } }); }],
    l: [2, 16, 1.1, (K, at, S) => { const e = K.echo(S * 3, .55, .55, 3500), v = K.verb(3, .6), d = K.G(1); d.connect(e); d.connect(v); [[0, 6, 79], [0, 9, 80], [0, 12, 84], [1, 4, 82], [2, 6, 79], [2, 8, 77], [2, 12, 75], [3, 6, 74], [4, 4, 79], [4, 9, 84], [5, 0, 87], [5, 8, 84], [6, 6, 80], [6, 12, 77], [7, 4, 79]].forEach(([b, s, m]) => { for (const o of [0, 8]) K.keys(at(b + o, s), 1.2, m, { v: .2, idx: .7, d }); }); }] } },
};

// Tone and level per stem type: [low cut, high-shelf start, shelf dB, target loudness]
const MASTER = { d: [28, 3200, 6, .15], b: [30, 900, 2, .15], m: [170, 2400, 4, .085], l: [190, 2600, 3, .062] };
async function renderStem(tr, [ch, bars, trim, write], kind) {
  const S = 15 / tr.bpm, L = Math.round(S * 16 * bars * SR), c = new OfflineAudioContext(ch, L + SR * 3, SR), bus = c.createGain(), M = MASTER[kind], hp = c.createBiquadFilter(), sh = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = M[0]; sh.type = 'highshelf'; sh.frequency.value = M[1]; sh.gain.value = M[2]; bus.connect(hp); hp.connect(sh); sh.connect(c.destination);
  write(kit(c, bus), (b, s) => (b * 16 + s + (s % 2 ? tr.swing : 0)) * S, S);
  const r = await c.startRendering(), o = new AudioBuffer({ length: L, numberOfChannels: ch, sampleRate: SR }); let sq = 1e-9;
  for (let k = 0; k < ch; k++) { const a = r.getChannelData(k), b = o.getChannelData(k); b.set(a.subarray(0, L)); for (let i = L; i < a.length; i++) b[i - L] += a[i]; for (let i = 0; i < L; i++) sq += b[i] * b[i]; }
  for (let k = 0; k < ch; k++) { const b = o.getChannelData(k), g = M[3] * trim / Math.sqrt(sq / L / ch); for (let i = 0; i < L; i++) { const x = b[i] * g; b[i] = Math.abs(x) < .6 ? x : Math.sign(x) * (.6 + .35 * Math.tanh((Math.abs(x) - .6) / .35)); } } return o;
}
export const renderAll = async id => { const o = {}; for (const k in TRACKS[id].stems) o[k] = await renderStem(TRACKS[id], TRACKS[id].stems[k], k); return o; };

const RETRY = [2, 5, 15, 30, 60]; // seconds between attempts after a connection problem
const pause = s => new Promise(r => setTimeout(r, s * 1000));
async function download(file) {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(new URL('../audio/' + file, import.meta.url));
      if (!r.ok) throw Object.assign(Error('HTTP ' + r.status), { final: r.status < 500 });
      return await r.arrayBuffer();
    } catch (e) {
      if (e.final || tries >= RETRY.length) throw e;
      await pause(RETRY[tries]);
    }
  }
}

export class Sound {
  constructor() { this.ready = {}; this.live = {}; this.vol = .8; this.muted = false; this.tempo = 1; this.bins = new Uint8Array(64); this.t0 = 0; }
  async start(onTrack) {
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); c.resume();
    for (const type of ['pointerup', 'keydown']) addEventListener(type, () => this.unblock(), true);
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.vol; const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -12; cmp.ratio.value = 4; cmp.attack.value = .004; cmp.release.value = .16;
    this.an = c.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = .72; const clip = c.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.1; cu[i] = Math.abs(x) < .7 ? x : Math.sign(x) * (.7 + .27 * Math.tanh((Math.abs(x) - .7) / .27)); } clip.curve = cu; const trim = c.createGain(); trim.gain.value = .72; this.deepF = c.createBiquadFilter(); this.deepF.type = 'lowpass'; this.deepF.frequency.value = 20000; this.deepF.Q.value = .4; this.master.connect(this.deepF); this.deepF.connect(cmp); cmp.connect(trim); trim.connect(clip); clip.connect(this.an); this.an.connect(c.destination);
    // sea and wind under everything
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l += (Math.random() * 2 - 1 - l) * .04; d[i] = l * 3 * Math.min(1, i / 9000, (d.length - i) / 9000); }
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 400; this.windG = c.createGain(); this.windG.gain.value = .03; s.connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.master); s.start();
    // B1 metro: rumble, wheels over the joints and brakes, silent until rail() turns them up
    const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), node = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    src.buffer = noise; src.loop = true; this.hiss = noise;
    const R = this.metro = { out: gain(0), far: node('lowpass', 300, .5), pan: c.createStereoPanner(), roar: gain(0), clack: gain(0), brake: gain(0), beat: c.createOscillator(), swing: gain(0) };
    const low = node('lowpass', 130, 1), mid = node('bandpass', 520, 1.4), high = node('bandpass', 2700, 14);
    R.beat.type = 'sawtooth'; R.beat.frequency.value = 2; R.beat.connect(R.swing); R.swing.connect(R.clack.gain);
    for (const [f, g] of [[low, R.roar], [mid, R.clack], [high, R.brake]]) { src.connect(f); f.connect(g); g.connect(R.far); }
    R.far.connect(R.pan); R.pan.connect(R.out); R.out.connect(this.master); src.start(); R.beat.start();
    // Load the original AFTERHOUR recordings in parallel with the supplied daytime score.
    for(const [id,T] of Object.entries(TRACKS)) if(T.file) {
      if (T.stream) {
        this.addStream(id, T);
        continue;
      }
      download(T.file).then(b=>c.decodeAudioData(b)).then(buf=>{this.add(id,{m:buf});onTrack?.(id);}).catch(e=>console.warn('Night audio unavailable; using city score',id,e));
    }
    for (const id of ['city', 'ukg', 'trance', 'house', 'techno', 'chill']) { try { this.add(id, await renderAll(id)); onTrack?.(id); } catch (e) { console.warn('track', id, e); } }
  }
  addStream(id, track) {
    const media = new Audio();
    const type = track.file.endsWith('.mp3') ? 'audio/mpeg'
      : track.file.endsWith('.wav') ? 'audio/wav'
      : track.file.endsWith('.flac') ? 'audio/flac'
      : track.file.endsWith('.m4a') ? 'audio/mp4; codecs="mp4a.40.2"'
      : 'audio/ogg; codecs="vorbis"';
    if (!media.canPlayType(type)) return;
    media.preload = 'none';
    media.loop = true;
    const c = this.c, out = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner();
    out.gain.value = 0;
    const source = c.createMediaElementSource(media);
    source.connect(out).connect(lp).connect(pan).connect(this.master);
    const fail = () => {
      media.pause();
      source.disconnect();
      delete this.live[id];
      console.warn('Unavailable playlist track', track.title);
    };
    // A failed first request reports SRC_NOT_SUPPORTED, so only decode errors are final.
    media.onerror = () => {
      const L = this.live[id];
      if (!L) return;
      if (media.error?.code === 3 || L.tries >= RETRY.length) return fail();
      // Leaving the live list lets the station fall back to another track meanwhile.
      delete this.live[id];
      out.gain.setTargetAtTime(0, c.currentTime, .1);
      const at = media.currentTime;
      setTimeout(() => {
        media.load();
        if (at) media.currentTime = at;
        this.live[id] = L;
      }, RETRY[L.tries++] * 1000);
    };
    media.onplaying = () => { if (this.live[id]) this.live[id].tries = 0; };
    media.src = new URL('../audio/'+track.file, import.meta.url).href;
    this.live[id] = { media, out, lp, pan, g:{}, sec:-1, tries:0, fail };
  }
  play(L) {
    L.pending = L.media.play().catch(err => {
      // Autoplay blocks are temporary: keep the track and wait for the next input.
      if (err.name === 'NotAllowedError') L.blocked = true;
      else if (err.name !== 'AbortError' && !L.media.error) L.fail(); // onerror handles load failures
    }).finally(() => { L.pending = null; });
  }
  // Runs inside a tap or key press, when browsers allow playback to start.
  unblock() {
    for (const L of Object.values(this.live)) {
      if (!L.blocked) continue;
      L.blocked = false;
      if (L.quietSince == null && !L.pending) this.play(L);
    }
  }
  add(id, stems) {
    const c = this.c, T = TRACKS[id], out = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner(); out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 200; out.connect(lp); lp.connect(pan); pan.connect(this.master);
    const L = this.live[id] = { out, lp, pan, sources: [], g: {}, t0: c.currentTime + .08, sec: -1 };
    for (const k in stems) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = stems[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(L.t0); L.sources.push(s); L.g[k] = g; }
  }
  addDisc(buf, name) { const c = this.c; if (this.live.disc) this.live.disc.src.stop(); const out = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner(), s = c.createBufferSource(); lp.type = 'lowpass'; out.gain.value = 0; s.buffer = buf; s.loop = true; s.connect(out); out.connect(lp); lp.connect(pan); pan.connect(this.master); s.start(); TRACKS.disc = { title: name, genre: 'Your disc', bpm: 130, form: [] }; this.live.disc = { out, lp, pan, g: {}, t0: c.currentTime, src: s, sec: 0 }; }
  beat(id) { const T = TRACKS[id], L = this.live[id], [bpm, late] = SONGS[id] || [T.bpm, 0], s = L?.media ? L.media.currentTime : L ? Math.max(0, this.c.currentTime - L.t0) * (L.rate || 1) : performance.now() / 1000; return Math.max(0, s * bpm / 60 - late); }
  // Under water everything above a low hum is lost. The plunge itself is a short burst of noise.
  deep(on) { if (this.c && on !== this.isDeep) { this.isDeep = on; this.deepF.frequency.setTargetAtTime(on ? 520 : 20000, this.c.currentTime, on ? .12 : .2); } }
  splash(loud = .3) { const c = this.c; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), now = c.currentTime; s.buffer = this.hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = .6; f.frequency.setValueAtTime(1900, now); f.frequency.exponentialRampToValueAtTime(240, now + .7); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(loud, now + .02); g.gain.exponentialRampToValueAtTime(.001, now + .9); s.connect(f); f.connect(g); g.connect(this.master); s.start(); s.stop(now + 1); }
  // Thunder: a crack if it was close, then a long low roll that comes and goes.
  thunder(late = 1, loud = 1) {
    const c = this.c; if (!c) return; const at = c.currentTime + late, near = Math.max(0, 1 - late / 2.2), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), long = 4.5 + late * .6; s.buffer = this.hiss; s.loop = true; s.playbackRate.value = .5; f.type = 'lowpass'; f.Q.value = .4;
    f.frequency.setValueAtTime(180 + near * 1500, at); f.frequency.exponentialRampToValueAtTime(120, at + .9); f.frequency.exponentialRampToValueAtTime(60, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * (.3 + near * .15), at + .05 + (1 - near) * .35);
    for (let t = .7; t < long - 1; t += .35 + Math.random() * .5) g.gain.linearRampToValueAtTime(loud * (.1 + Math.random() * .26) * (1 - t / long), at + t); g.gain.linearRampToValueAtTime(0, at + long); s.connect(f); f.connect(g); g.connect(this.master); s.start(at, Math.random()); s.stop(at + long + .1);
  }
  section(id) { const {form,sectionBeats=32} = TRACKS[id]; return form[Math.floor(this.beat(id) / sectionBeats) % form.length] || 'dbml'; }
  // level 0 to 1 by distance, speed 0 to 1, pan -1 to 1
  rail(level, speed = 0, braking = false, pan = 0) {
    const R = this.metro; if (!R) return;
    const now = this.c.currentTime, to = (p, v, k = .12) => p.setTargetAtTime(v, now, k);
    to(R.out.gain, level); to(R.far.frequency, 180 + 5200 * level * level); to(R.pan.pan, pan);
    to(R.roar.gain, 1.9 * speed); to(R.clack.gain, .16 * speed); to(R.swing.gain, .15 * speed); to(R.beat.frequency, .4 + 4.2 * speed); to(R.brake.gain, braking ? .5 * Math.min(1, speed * 3) : 0, .3);
  }
  // A room full of people who liked that. No recording: breath and hands out of filtered noise.
  cheer(k = 1) {
    const c = this.c; if (!c) return; const now = c.currentTime, puff = (at, long, f0, q, loud) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.value = f0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + long * .15); g.gain.exponentialRampToValueAtTime(.0008, at + long); s.connect(f); f.connect(g); g.connect(this.master); s.start(at, Math.random()); s.stop(at + long + .05); };
    for (const f of [620, 1050, 1700]) puff(now + Math.random() * .1, 1.5 + k, f, 2.2, .09 * k);
    for (let i = 0; i < 34 * k; i++) puff(now + .15 + Math.random() * (1.2 + k), .05, 1100 + Math.random() * 1300, 1.4, .1 * k * Math.random());
  }
  // Alarm: three soft falling notes. Zap: a drone has got hold of you.
  notes(list, type, loud) { const c = this.c; if (!c) return; for (const [f, to, d, long] of list) { const at = c.currentTime + d, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .015); g.gain.exponentialRampToValueAtTime(.001, at + long); o.connect(g); g.connect(this.master); o.start(at); o.stop(at + long + .05); } }
  noise(type, from, to, long, loud, q = .8) { const c = this.c; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), now = c.currentTime; s.buffer = this.hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, now); f.frequency.exponentialRampToValueAtTime(to, now + long); g.gain.setValueAtTime(loud, now); g.gain.exponentialRampToValueAtTime(.001, now + long); s.connect(f); f.connect(g); g.connect(this.master); s.start(now, Math.random()); s.stop(now + long + .05); }
  // The fight: a blow, a miss, something heavy, something alive.
  hit(k = .5) { this.notes([[170 - 50 * k, 42, 0, .1 + .12 * k]], 'sine', .22 + .2 * k); this.noise('bandpass', 1500, 260, .08 + .07 * k, .3 + .25 * k); }
  whoosh(big) { this.noise('bandpass', 420, big ? 1500 : 2100, big ? .24 : .13, big ? .16 : .09, 1.4); }
  boom(k = 1) { this.notes([[95, 27, 0, .3 + .4 * k]], 'sine', .45 * k); this.noise('lowpass', 1100, 70, .25 + .4 * k, .5 * k); }
  shriek() { const k = .85 + Math.random() * .4; this.notes([[820 * k, 260 * k, 0, .24], [1230 * k, 380 * k, .03, .2]], 'sawtooth', .022); }
  glass() { this.noise('highpass', 5200, 2400, .45, .3); this.notes([[3100, 2950, 0, .22], [4250, 4050, .05, .26], [2480, 2380, .1, .3], [3600, 3480, .17, .24]], 'sine', .03); }
  tick(on) { this.notes(on ? [[520, 130, 0, .5], [260, 65, .02, .6]] : [[130, 420, 0, .3]], 'sine', .14); } // time slowing down, and coming back
  warn() { this.notes([[1180, 1180, 0, .09], [1480, 1480, .1, .12]], 'triangle', .1); }
  dodge(best) { this.whoosh(true); this.notes(best ? [[880, 880, .02, .12], [1320, 1320, .1, .26]] : [[880, 880, .02, .16]], 'triangle', .1); }
  crack() { this.noise('highpass', 6500, 3200, .16, .22); this.notes([[2700, 2100, 0, .07], [3600, 3000, .05, .06]], 'square', .02); }
  geiger() { this.noise('highpass', 5200, 4200, .012, .16); }
  siren() { this.notes([[430, 690, 0, .7], [690, 430, .7, .7]], 'triangle', .05); }
  alarm() { this.notes([[880, 620, 0, .42], [880, 620, .5, .42], [880, 620, 1, .6]], 'triangle', .1); }
  zap() { this.notes([[420, 70, 0, .3], [640, 90, .03, .22]], 'sawtooth', .07); }
  chime() { // two notes as the doors open
    if (!this.c) return;
    [[740, 0], [587, .32]].forEach(([f, d]) => { const c = this.c, at = c.currentTime + d, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.11, at + .02); g.gain.exponentialRampToValueAtTime(.001, at + .9); o.connect(g); g.connect(this.master); o.start(at); o.stop(at + 1); });
  }
  rate(id) { return this.live[id]?.rate || 1; }
  // Speed of one recording. Pitch goes with it, like a record under your hand.
  setRate(L, rate) {
    const was = L.rate || 1; if (rate === was || (Math.abs(rate - was) < .02 && rate !== this.tempo && rate !== 1)) return; // small steps would only add clicks
    L.rate = rate;
    if (L.media) { L.media.preservesPitch = false; L.media.playbackRate = rate; return; }
    const now = this.c.currentTime; for (const s of L.sources || [L.src]) s.playbackRate.setValueAtTime(rate, now);
    if (now > L.t0) L.t0 = now - (now - L.t0) * was / rate; // the beat carries on from where it was
  }
  // Keeps one recording at pos seconds, for a song you hear together with others (js/jam.js). A little off: a touch faster or slower. Far off: a jump, more rarely if that does not help.
  follow(id, pos = 0) {
    if (this.led !== id) { const old = this.live[this.led]; if (old?.media) old.media.playbackRate = old.rate = 1; this.led = id; if (!id) return; const L = this.live[id]; L.hops = 0; L.rest = this.c.currentTime + 1; if (Math.abs(L.media.currentTime - pos) > .35) L.media.currentTime = pos; }
    const L = this.live[id], m = L?.media, now = this.c?.currentTime; if (!m || m.paused || m.seeking || m.readyState < 3 || this.c.state !== 'running') return; if (m.duration > 0) pos %= m.duration; const off = pos - m.currentTime; let rate = 1;
    if (Math.abs(off) > .35) { if (now < L.rest) return; L.rest = now + Math.min(20, 1.5 * 1.7 ** L.hops++); m.currentTime = pos + .03; } else { L.hops = 0; if (Math.abs(off) > .03) rate = 1 + Math.sign(off) * Math.min(.015, Math.abs(off) * .15); }
    if (rate !== L.rate) { m.preservesPitch = false; m.playbackRate = L.rate = rate; }
  }
  // mix: { id: [gain, cutoff, pan] }
  // Render once on the first descent. A retry keeps the groove running.
  channelMusic(choice) {
    if (this.live[choice]?.media) return choice;
    if (!this.live.channel && !this.channelLoading && !this.channelFailed) {
      if (this.channelBuffers) this.add('channel',this.channelBuffers);
      else {
        this.channelLoading = renderAll('channel').then(buffers => {
          this.channelBuffers = buffers;
        }).catch(error => {
          this.channelFailed = true;
          console.warn('Using DnB radio for Channel 02',error);
        }).finally(() => { this.channelLoading = null; });
      }
    }
    return this.channelFailed ? 'nightdnb' : 'channel';
  }
  update(mix) {
    if (!this.c) return; const now = this.c.currentTime;
    if (this.live.channel && !mix.channel) {
      const loop = this.live.channel;
      loop.out.gain.setTargetAtTime(0, now, .08);
      for (const source of loop.sources) source.stop(now + .5);
      delete this.live.channel;
    }
    for (const id in this.live) { const L = this.live[id], m = mix[id] || [0, 200, 0]; if (id !== this.led) this.setRate(L, mix[id] ? this.tempo : 1);
      if (L.media) {
        if (m[0] > .001) {
          L.quietSince = null;
          if (L.media.paused && !L.pending && !L.blocked) this.play(L);
        } else {
          L.quietSince ??= now;
          if (now - L.quietSince > .7 && !L.media.paused) L.media.pause();
        }
      }
      L.out.gain.setTargetAtTime(m[0], now, .12); L.lp.frequency.setTargetAtTime(m[1], now, .1); L.pan.pan.setTargetAtTime(m[2], now, .1);
      const sc = this.section(id); if (sc !== L.sec && id !== 'disc') { for (const k in L.g) L.g[k].gain.setTargetAtTime(sc.includes(k) ? 1 : 0, now, L.sec === -1 ? .3 : sc.includes('d') ? .01 : .25); L.sec = sc; } }
    this.an.getByteFrequencyData(this.bins);
  }
  setVol(v) { this.vol = v; this.c && this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.c.currentTime, .05); }
  mute(m) { this.muted = m; this.setVol(this.vol); }
}
