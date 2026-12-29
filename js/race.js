import * as THREE from 'three';
import { key } from './binds.js';

// Stay over the avenue centerlines, above the monorail and below the skyline.
export const route = [
  [42,32,210], [42,32,126], [42,46,0], [42,58,-126], [42,56,-210],
  [126,44,-210], [210,32,-210], [294,30,-210], [294,40,-84],
  [294,55,42], [294,46,126], [294,35,210], [168,32,210], [42,42,210],
  [-84,56,210], [-210,60,210], [-210,48,84], [-210,40,-42],
  [-126,34,-42], [-42,32,-42], [42,40,-42]
].map(p => new THREE.Vector3(...p));
const time = ms => (ms / 1000).toFixed(2) + 's';

export function createRace(scene, pl, store, hint) {
  const hud = document.getElementById('race');
  const button = document.getElementById('raceStart');
  const rings = new THREE.Group();
  const hoop = new THREE.TorusGeometry(10, .25, 8, 64);
  const ticks = new THREE.RingGeometry(10.45, 11.4, 64, 1, 0, Math.PI * .39);
  const gates = route.slice(1).map((point,i) => {
    const gate = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
    gate.add(new THREE.Mesh(hoop, material));
    for (let j=0; j<4; j++) {
      const arc = new THREE.Mesh(ticks, material);
      arc.rotation.z = j * Math.PI / 2;
      gate.add(arc);
    }
    gate.position.copy(point);
    gate.lookAt(route[i]);
    rings.add(gate);
    return gate;
  });
  scene.add(rings);
  rings.visible = false;
  let index, elapsed = 0, best = store.get('skylineBest', 0);
  const delta = new THREE.Vector3();
  function mark() {
    gates.forEach((gate,i) => {
      gate.visible = i === index || i === index+1;
      gate.children[0].material.color.set(i === index ? 0x43ffff : 0xff9950);
    });
  }
  function stop() {
    rings.visible = false;
    hud.hidden = true;
    button.firstChild.textContent = 'Jetpack race';
  }
  function launch() {
    index = 0;
    elapsed = -3000;
    rings.visible = true;
    hud.hidden = false;
    button.firstChild.textContent = 'Quit race';
    pl.p.copy(route[0]);
    pl.v.set(0,0,0);
    pl.yaw = pl.pitch = 0;
    pl.face = Math.PI;
    mark();
    hint('Fly through cyan rings. Orange marks the next gate.', 4);
  }
  // Counts game time, so the clock stops whenever the game does.
  function update(dt) {
    elapsed += dt * 1000;
    let gate = gates[index];
    if (elapsed >= 0 && pl.p.distanceTo(gate.position) <= 10) {
      if (++index === gates.length) {
        const record = !best || elapsed < best;
        if (record) { best = elapsed; store.set('skylineBest', best); }
        stop();
        hint((record ? 'New record! ' : 'Finish  ') + time(elapsed) + '  /  Best ' + time(best) + (matchMedia('(hover:none)').matches ? '' : `  /  ${key('race')} to retry`), 9);
        return;
      }
      mark();
      gate = gates[index];
    }
    delta.subVectors(gate.position,pl.p);
    const angle = Math.atan2(delta.x,-delta.z) + pl.yaw;
    const arrow = ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8];
    const height = Math.abs(delta.y)<5 ? '' : (delta.y>0 ? ' climb ' : ' dive ') + Math.round(Math.abs(delta.y))+'m';
    hud.textContent = elapsed<0 ? 'SKYLINE  /  '+Math.ceil(-elapsed/1000)+'  /  '+(best ? 'Best '+time(best) : 'Get ready')
      : (index+1)+'/20  ·  '+time(elapsed)+'  ·  '+arrow+' '+Math.round(delta.length())+'m'+height;
  }
  return { launch, stop, update, get goal(){return rings.visible ? gates[index].position : null;}, get active(){return rings.visible;},
    get waiting(){return rings.visible && elapsed < 0;} };
}
