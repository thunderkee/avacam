// The Character Lab's own characters in the camera app. A character's design and the lab's builder load
// the first time it's picked (its picture in the picker is icons/cast/<id>.webp). Each is posed by the lab's rig (lab/rig.js), which reads the same numbers as the other 3D characters.
import * as THREE from 'three';
import { NEAR } from './performance.js';

export const LAB_CAST = [
  ['og-unicorn', 'Sherbet', '#E3D6FB'], ['og-cat', 'Miso', '#BFE3DF'], ['og-dog', 'Biscuit', '#CFE3F5'], ['og-hamster', 'Nugget', '#FCE3BE'],
  ['og-rabbit', 'Clover', '#D9EBCB'], ['og-corgi', 'Waffle', '#CBDDF6'], ['og-bear', 'Bramble', '#D3E6D3'], ['og-panda', 'Dumpling', '#F8D3CB'],
  ['og-hero', 'Zest', '#FFE6A8'], ['og-astronaut', 'Orbit', '#C9D3EE'], ['og-pirate', 'Captain Brine', '#CBE6EE'], ['og-vampire', 'Count Plum', '#E6CBDA'],
  ['og-wizard', 'Wick', '#D5D6F5'], ['og-robot', 'Tock', '#C5E6E6'], ['og-alien', 'Zib', '#C6ECDF'], ['og-monster', 'Grumble', '#F6D3DF'],
  ['og-peep', 'Peep', '#DCD2F7'], ['pp-cappy', 'Cappy', '#D3E3DE'], ['pp-bizdude', 'Biz Dude', '#CFDCE8'], ['pp-robert', 'Robert', '#C9EEEE'],
  ['pp-turtle', 'Turtle', '#F4EBBB'], ['pp-frog', 'Frog', '#CFF0C6'],
].map(([id, name, bg]) => {
  let rig = null, ready = null;
  const get = () => (rig ||= emptyRig(), ready ||= load(id, rig).catch((e) => { ready = null; throw e; }), rig);
  return { id, name, bg, kind: 'toy', build: get, ready: () => (get(), ready) };
});

function emptyRig() {
  const root = new THREE.Group();
  return { root, pose() {} };
}

// The frame (ToyStage's camera): 4.74 units tall and 2.67 wide, its middle at y = -0.35.
const BOTTOM = -2.72, TOP = 1.75, WIDE = 2.62;
const LEAN_AT = 0.1; // leaning in grows a character about this height, near its face

/** the lab's modules (fetched once; a failed fetch can be tried again) */
const lab = () => Promise.all([import('../lab/bases.js'), import('../lab/blocks.js'), import('../lab/rig.js'), import('../lab/fur.js')]);
export const warmLab = () => lab().catch(() => {});

async function load(id, rig) {
  const [{ BASES }, { buildModel }, { applyPose, NEUTRAL }, { furDetail, thinFur }] = await lab();
  furDetail.shells = 0.62; // (tracking a face needs the graphics chip too)
  const design = BASES.find((b) => b.id === id);
  const model = buildModel(design.blueprint(), design.palette);
  applyPose(model, NEUTRAL, 0, {});
  model.root.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(model.root), head = new THREE.Box3().setFromObject(model.parts.head);
  // The waist sits below the frame, so swaying never shows the cut; a whole little body (sitting: full) stands in it.
  const floor = design.full ? BOTTOM + 0.3 : BOTTOM - 0.3;
  const k = Math.min((TOP - floor) / all.max.y, WIDE / (head.max.x - head.min.x), 6);
  const lean = new THREE.Group(), stand = new THREE.Group();
  stand.scale.setScalar(k);
  stand.position.y = floor - LEAN_AT;
  stand.add(model.root);
  lean.position.y = LEAN_AT;
  lean.add(stand);
  // the lab lights its characters from all round; make up for that here
  rig.root.add(lean, new THREE.HemisphereLight('#ffffff', '#efe6f2', 1.1));
  const face = {};
  let last = 0, slow = 0, thinned = 0;
  rig.pose = (p, t) => {
    const { amp, min, max } = NEAR.body;
    const near = Math.min(max, Math.max(min, 1 + ((p.nearBody ?? 1) - 1) * amp));
    lean.scale.setScalar(near);
    lean.position.y = LEAN_AT - Math.max(0, 1 - near) * (LEAN_AT - floor); // leaning back, the waist stays below the frame
    // A phone that can't keep up (under about 24 frames a second for a while) gets a thinner coat of fur.
    const now = performance.now(), gap = now - last; last = now;
    slow = gap > 42 && gap < 250 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && thinned < 3) { thinFur(model.root, 0.65); thinned++; slow = 0; }
    applyPose(model, { ...p, headScale: 1 }, t, face);
  };
}
