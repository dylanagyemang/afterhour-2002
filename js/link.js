// The connection of a room (js/room.js): up to four browsers, each talking straight to the one of whoever opened the room, who passes everything on.
// A free public service, the one of PeerJS, only introduces them to each other: it sees the code of the room and the addresses, never the game.
const BROKER = 'wss://0.peerjs.com/peerjs', PRE = 'afterhour2002-', ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', QUIET = 15000, MAX = 16000;
const any = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => SIGNS[b % SIGNS.length]).join('');
// What somebody typed or pasted: a code, or a whole link with one in it.
export const codeOf = s => { const t = /[?&]room=([^&#\s]+)/i.exec(s)?.[1] || s, c = t.toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 ? c : ''; };
// on: { open(code), ready(), came(peer), left(peer), text(peer, object), bytes(peer, view), fail(why), lost() }. A guest has one peer, the host up to `seats`.
export function createLink(on, seats = 3) {
  let ws = null, id = '', token = '', host = false, code = '', alive = false, beat = 0, tries = 0, wait = 0, broker = BROKER; const peers = new Map();
  const tell = (type, dst, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
  function knock() { // to the service that introduces players
    const s = ws = new WebSocket(`${broker}?key=peerjs&id=${id}&token=${token}&version=1.5.4`); let in2 = false;
    s.onmessage = e => { if (s !== ws || typeof e.data !== 'string' || e.data.length > 60000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.type === 'OPEN') { in2 = true; tries = 0; if (!host && !peers.size) call(); else if (host && !alive) { alive = true; on.open(code); } }
      else if (m.type === 'ID-TAKEN') { if (host && !alive) { s.onclose = null; s.close(); open(); } }
      else if (m.type === 'EXPIRE') { if (!host && !alive) fail('There is no room with that code.'); }
      else if (m.type === 'OFFER' && host) answer(String(m.src), m.payload);
      else if (m.type === 'ANSWER' && !host && m.src === PRE + code) { if (m.payload?.full) return fail('That room is full.'); const p = peers.get('host'); if (p && good(m.payload) && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp: m.payload.sdp.sdp }).catch(() => fail('Could not connect to that room.')); } };
    s.onclose = () => { if (s !== ws) return; ws = null; if (alive && host) { clearTimeout(wait); wait = setTimeout(() => { if (alive && !ws) knock(); }, Math.min(30000, 3000 * 2 ** tries++)); } else if (!alive) fail(in2 ? 'The connection broke off.' : 'The service that connects players cannot be reached.'); };
  }
  const good = p => typeof p?.sdp?.sdp === 'string' && p.sdp.sdp.length < 20000, letter = (pc, id) => ({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, type: 'data', connectionId: id, ...pc.localDescription.type === 'offer' && { label: id, reliable: true, serialization: 'json' } }); // the form PeerJS asks for
  // All ways to reach a browser are gathered first and then sent in one go, so the service is needed for a moment only.
  const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  function peer(key) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), p = { key, pc, up: false, heard: performance.now() }; peers.set(key, p);
    p.talk = pc.createDataChannel('talk', { negotiated: true, id: 0 }); p.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); p.fast.binaryType = 'arraybuffer';
    p.talk.onopen = () => { if (peers.get(key) !== p) return; p.up = true; p.heard = performance.now(); if (!host) { alive = true; const s = ws; ws = null; s?.close(); } on.came(p); };
    p.talk.onmessage = e => { p.heard = performance.now(); if (typeof e.data !== 'string' || e.data.length > MAX) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object' && m.t !== 'beat') on.text(p, m); };
    p.fast.onmessage = e => { p.heard = performance.now(); if (e.data instanceof ArrayBuffer && e.data.byteLength < 400) on.bytes(p, new DataView(e.data)); };
    p.talk.onclose = () => drop(p); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) drop(p); }; return p;
  }
  function drop(p) { if (peers.get(p.key) !== p) return; peers.delete(p.key); const was = p.up; p.up = false; p.talk.onclose = null; p.pc.onconnectionstatechange = null; p.pc.close(); if (host) { if (was) on.left(p); } else if (alive) { shut(); on.lost(); } else fail('Could not connect. One of your networks may block direct connections.'); }
  async function call() { const p = peer('host'); try { await p.pc.setLocalDescription(await p.pc.createOffer()); await gathered(p.pc); } catch { return; } if (peers.get('host') === p) tell('OFFER', PRE + code, letter(p.pc, 'dc_' + any(10))); }
  async function answer(src, offer) {
    if (!good(offer)) return; if (peers.size >= seats && !peers.has(src)) return tell('ANSWER', src, { full: true }); const old = peers.get(src); if (old) drop(old);
    const p = peer(src); setTimeout(() => { if (!p.up) drop(p); }, 20000); try { await p.pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp.sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc); } catch { return drop(p); } if (peers.get(src) === p) tell('ANSWER', src, letter(p.pc, String(offer.connectionId).slice(0, 40)));
  }
  function start() { clearInterval(beat); token = any(10); beat = setInterval(() => { tell('HEARTBEAT'); for (const p of [...peers.values()]) { if (!p.up) continue; if (performance.now() - p.heard > QUIET) drop(p); else text(p, { t: 'beat' }); } }, 3000); knock(); }
  function open() { shut(); host = true; code = any(6); id = PRE + code; start(); }
  function join(c) { shut(); host = false; code = c; id = PRE + 'g' + any(12); start(); clearTimeout(wait); wait = setTimeout(() => { if (!alive) fail('Could not connect. One of your networks may block direct connections.'); }, 20000); }
  function shut() { alive = false; clearInterval(beat); clearTimeout(wait); const s = ws; ws = null; s?.close(); for (const p of [...peers.values()]) { peers.delete(p.key); p.up = false; p.talk.onclose = null; p.pc.onconnectionstatechange = null; p.pc.close(); } }
  function fail(why) { shut(); on.fail(why); }
  function text(p, m) { if (p.up && p.talk.readyState === 'open') try { p.talk.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { } }
  function bytes(p, b) { if (p.up && p.fast.readyState === 'open' && p.fast.bufferedAmount < 20000) try { p.fast.send(b); } catch { } }
  return { open, join, shut, text, bytes, drop, get host() { return host; }, get code() { return code; }, get alive() { return alive; }, get peers() { return [...peers.values()].filter(p => p.up); }, set broker(v) { broker = v; } };
}
