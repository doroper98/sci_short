// One continuous 3D story, sand → packaged chip. The thing each step makes is carried into the next step:
// sand+carbon → silicon lump → (gas, distilled) → polysilicon rod → chunks → melt → ingot → slices → wafer
// → (zoom into one patch) oxide → resist → pattern → etched windows → doped wells → films → stack → copper
// → (zoom out) patterned wafer → tested dies → one die → packaged chip.
// Pure function of time: apply(t) sets every animated property, so frames can render in any order.
import * as THREE from 'three';

// ------------------------------------------------------------------ helpers
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const ss = (t, a, b) => sm((t - a) / (b - a));
const lin = (t, a, b) => cl((t - a) / (b - a));
const L = (a, b, u) => a + (b - a) * u;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const MAT = (color, o = {}) => {
  const m = new THREE.MeshStandardMaterial({color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.ei ?? 1, transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide});
  m.userData.baseT = !!o.transparent; m.userData.baseO = o.opacity ?? 1;
  if (o.additive) m.userData.additive = true;
  return m;
};
const GLOW = (color, opacity = 1) => { const m = new THREE.MeshBasicMaterial({color, transparent: true, opacity}); m.userData.additive = true; m.userData.baseO = opacity; return m; };
function fade(m, a) { m.opacity = m.userData.baseO * a; m.transparent = m.userData.baseT || m.userData.additive || a < 0.999; m.visible = a > 0.003; }
function mesh(geo, mat, parent, pos) { const o = new THREE.Mesh(geo, mat); if (pos) o.position.copy(pos); parent.add(o); return o; }
function rockGeo(r, seed, detail = 1, squash = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail).toNonIndexed(), p = g.attributes.position, R = rng(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    if (!map.has(k)) map.set(k, 0.72 + R() * 0.5);
    const f = map.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f);
  }
  g.computeVertexNormals(); return g;
}
function lathe(profile, seg = 48) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg); }
function tube(points, r, seg = 40, radial = 8) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), seg, r, radial, false); }
function boxAt(parent, mat, x0, x1, y0, y1, z0, z1) {
  const o = mesh(new THREE.BoxGeometry(1, 1, 1), mat, parent); o.userData.b = [x0, x1, y0, y1, z0, z1]; setBox(o, x0, x1, y0, y1, z0, z1); return o;
}
function setBox(o, x0, x1, y0, y1, z0, z1) {
  const h = Math.max(1e-4, y1 - y0); o.scale.set(Math.max(1e-4, x1 - x0), h, Math.max(1e-4, z1 - z0)); o.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); o.visible = y1 - y0 > 1e-3;
}

// ------------------------------------------------------------------ timeline (seconds)
const STEPS_S = [
  {n: 1, name: 'Sand to silicon', t: 2.8, inp: 'Quartz sand + carbon', out: 'Silicon, about 99% pure',
    facts: [['Melted together by electric arcs', 4.4], ['The oxygen leaves as CO gas', 6.6]]},
  {n: 2, name: 'Purification', t: 9.4, out: 'Ultra-pure polysilicon',
    facts: [['Turned into SiHCl₃ and distilled', 10.2], ['Silicon grows back on hot rods', 12.6]]},
  {n: 3, name: 'Crystal growth', t: 16.4, out: 'One single-crystal ingot',
    facts: [['Polysilicon is melted at ~1,420 °C', 16.9], ['Atoms line up behind the seed crystal', 19.4]]},
  {n: 4, name: 'Wafering', t: 23.6, out: 'Polished 300 mm wafer',
    facts: [['A wire saw cuts the ingot into slices', 25.4], ['Each is polished to a mirror, 0.775 mm thick', 28.6]]},
  {n: 5, name: 'Oxidation', t: 31.0, out: 'Wafer with an oxide layer',
    facts: [['Zoom into one tiny patch of the wafer', 31.0], ['A thin glass layer grows at 900–1,200 °C', 32.6]]},
  {n: 6, name: 'Photolithography', t: 36.0, out: 'A resist pattern on the oxide',
    facts: [['A light-sensitive resist is spread on', 36.2], ['Light copies the mask pattern onto it', 38.6]]},
  {n: 7, name: 'Etching', t: 43.0, out: 'Windows cut in the oxide',
    facts: [['Plasma cuts only where resist is gone', 43.3], ['Then the leftover resist is stripped', 46.2]]},
  {n: 8, name: 'Ion implantation', t: 48.4, out: 'Doped regions in the silicon',
    facts: [['Ions are shot in through the windows', 48.7], ['Heat settles them into the crystal', 52.0]]},
  {n: 9, name: 'Deposition', t: 53.8, out: 'New thin films on top',
    facts: [['Films of silicon, insulator or metal', 54.1], ['Some are only a few atoms thick', 57.0]]},
  {n: 10, name: 'Repeat & stack', t: 59.2, out: 'Dozens of stacked layers',
    facts: [['The cycle repeats with new masks', 59.5], ['Billions of transistors take shape', 62.0]]},
  {n: 11, name: 'Metal wiring', t: 64.4, out: 'Wired circuits on every chip',
    facts: [['Copper lines and vias link the transistors', 64.8], ['10+ metal levels, finest at the bottom', 67.4]]},
  {n: 12, name: 'Wafer test', t: 71.2, out: 'Good chips, marked',
    facts: [['Zoom back out: hundreds of chips per wafer', 71.4], ['Every chip is probed and tested', 73.4]]},
  {n: 13, name: 'Packaging', t: 77.0, out: 'A finished, packaged chip',
    facts: [['Cut apart, attached and wired', 77.3], ['Sealed, then tested once more', 81.6]]},
];
STEPS_S.forEach((s, i) => { s.inp = s.inp || STEPS_S[i - 1].out; });
const END_T = 84.0;
const CUT_IN = 31.0, CUT_OUT = 71.2;   // matched cuts between the wafer and the close-up block

// ------------------------------------------------------------------ colours
const COL = {
  sand: [0xd9b98a, 0xc9a576, 0xe6cda3], carbon: 0x232326, brick: 0x3d302b, graphite: 0x2c2e33,
  mgSi: 0x80858e, poly: 0xb4bbc6, glass: 0xa8d4ff, steel: 0x9aa2ad, quartz: 0xe4e1da,
  ingot: 0xa9b0ba, wafer0: 0x666b73, wafer1: 0xd3d9e2, si: 0x9aa3b2, siCut: 0x6f7889,
  oxide: 0x6fb8ff, resist: 0xe9b23a, chrome: 0x1b1e24, film: 0x8d86aa, ild: 0x5fd3c8,
  doped: 0x2fbf86, cu: 0xd98a50, pcb: 0x24533a, mold: 0x141518, solder: 0xc9ccd2, gold: 0xf0c24e,
};

// ------------------------------------------------------------------ build
export function build() {
  const W = {main: new THREE.Scene(), block: new THREE.Scene()};
  const S = W.main, B = W.block;
  const A_block = B;
  const A = {block: B}; // handles

  // === Station A: arc furnace at x=0
  const gA = A.gA = new THREE.Group(); S.add(gA);
  A.bowl = mesh(lathe([[0, 0.42], [2.5, 0.46], [2.62, 2.0], [3.2, 2.0], [3.32, 0.2], [3.05, 0], [0, 0]]), MAT(COL.brick, {rough: 0.92}), gA);
  A.rim = mesh(new THREE.TorusGeometry(2.91, 0.3, 10, 64), MAT(0x4a3b34, {rough: 0.9}), gA, V(0, 2.0, 0)); A.rim.rotation.x = Math.PI / 2;
  const R = rng(7);
  A.grains = [];
  const sandM = COL.sand.map(c => MAT(c, {rough: 0.85})), carbM = MAT(COL.carbon, {rough: 0.7, metal: 0.1});
  A.sandM = sandM; A.carbM = carbM;
  const gGeo = [0, 1, 2, 3, 4, 5].map(i => rockGeo(1, 11 + i, 0, 0.8)), cGeo = [0, 1, 2].map(i => rockGeo(1, 31 + i, 0, 0.7));
  for (let i = 0; i < 700; i++) {
    const carbon = i % 8 === 0, r = Math.sqrt(R()) * 2.25, th = R() * TAU;
    const h = 1.45 * (1 - (r / 2.4) ** 2), y = 0.5 + h * Math.sqrt(R());
    const s = carbon ? 0.12 + R() * 0.07 : 0.085 + R() * 0.06;
    const o = mesh(carbon ? cGeo[i % 3] : gGeo[i % 6], carbon ? carbM : sandM[i % 3], gA, V(Math.cos(th) * r, y, Math.sin(th) * r));
    o.scale.setScalar(s); o.rotation.set(R() * TAU, R() * TAU, R() * TAU);
    o.userData = {p0: o.position.clone(), s, k: (y - 0.5) / 1.45 * 0.7 + R() * 0.3};
    A.grains.push(o);
  }
  A.pool = mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.12, 64), MAT(0x2a1a10, {rough: 0.25, emissive: 0xff7a22}), gA);
  A.poolGlow = mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.02, 64), GLOW(0xff6a1a, 0.5), gA);
  A.elec = [0, 1, 2].map(i => { const th = Math.PI / 2 + i * TAU / 3; const o = mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.6, 32), MAT(COL.graphite, {rough: 0.5, metal: 0.25}), gA); o.userData.xz = [Math.cos(th) * 1.15, Math.sin(th) * 1.15]; return o; });
  A.tipGlow = [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.32, 20, 12), GLOW(0xb9a8ff, 0.35), gA));
  A.arcM = GLOW(0xe8e2ff, 1); A.arcs = [0, 1, 2].map(() => mesh(new THREE.BufferGeometry(), A.arcM, gA));
  A.spots = [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.5, 20, 12), GLOW(0xfff0d0, 0.8), gA));
  A.co = Array.from({length: 16}, (_, i) => { const o = mesh(new THREE.SphereGeometry(0.28, 16, 10), MAT(0x9a9a9a, {rough: 1, transparent: true, opacity: 0.35}), gA); o.userData.r = rng(100 + i); return o; });
  A.lump = mesh(rockGeo(0.95, 77, 2, 0.82), MAT(COL.mgSi, {rough: 0.38, metal: 0.6, emissive: 0xff6a1a, ei: 0}), S);

  // === Station B: purification at x≈16
  const gB = A.gB = new THREE.Group(); S.add(gB);
  const metalM = MAT(COL.steel, {rough: 0.3, metal: 0.85});
  A.hopper = mesh(lathe([[0, 0], [1.0, 0.05], [1.15, 0.45], [1.05, 0.45], [0.9, 0.15], [0, 0.12]]), metalM, gB, V(13.5, 0, 2.2));
  A.column = mesh(new THREE.CylinderGeometry(0.78, 0.78, 6.4, 40, 1, true), MAT(COL.glass, {rough: 0.08, transparent: true, opacity: 0.22, side: THREE.DoubleSide}), gB, V(13.5, 3.2, 0));
  A.columnCap = [0.0, 6.4].map(y => mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.14, 40), metalM, gB, V(13.5, y, 0)));
  for (let k = 1; k <= 6; k++) mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.04, 40), MAT(0x7c858f, {rough: 0.4, metal: 0.7}), gB, V(13.5, k * 0.9, 0));
  mesh(tube([V(13.5, 0.35, 2.0), V(13.5, 0.3, 1.2), V(13.5, 0.35, 0.6)], 0.12), metalM, gB);
  mesh(tube([V(13.0, 3.6, 0), V(12.2, 3.6, 0), V(11.2, 3.3, 0)], 0.12), metalM, gB);
  A.topPipe = [V(13.5, 6.4, 0), V(14.2, 7.4, 0), V(16.5, 7.6, 0), V(18.4, 6.9, 0), V(18.5, 5.4, 0)];
  mesh(tube(A.topPipe, 0.13, 60), metalM, gB);
  A.jarG = new THREE.Group(); gB.add(A.jarG); A.jarG.position.set(18.5, 0, 0);
  const jarM = MAT(COL.glass, {rough: 0.06, transparent: true, opacity: 0.2, side: THREE.DoubleSide}); A.jarM = jarM;
  mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 48, 1, true), jarM, A.jarG, V(0, 1.6 + 0.25, 0));
  mesh(new THREE.SphereGeometry(1.9, 48, 16, 0, TAU, 0, Math.PI / 2), jarM, A.jarG, V(0, 3.45, 0));
  mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.25, 48), MAT(0x3a3f47, {rough: 0.45, metal: 0.6}), gB, V(18.5, 0.12, 0));
  A.rodM = MAT(COL.poly, {rough: 0.42, metal: 0.55, emissive: 0xff5a1a, ei: 0});
  A.rods = [[17.75, 0], [19.25, 0]].map(([x]) => mesh(new THREE.CylinderGeometry(1, 1, 3.1, 28), A.rodM, gB, V(x, 1.8, 0)));
  A.bridge = mesh(new THREE.CylinderGeometry(1, 1, 1.5, 28), A.rodM, gB, V(18.5, 3.35, 0)); A.bridge.rotation.z = Math.PI / 2;
  const pathMain = new THREE.CatmullRomCurve3([V(13.5, 0.55, 2.1), V(13.5, 0.45, 0.9), V(13.5, 0.6, 0), V(13.5, 3.0, 0), V(13.5, 6.2, 0), ...A.topPipe.slice(1), V(18.5, 3.9, 0)]);
  const pathImp = new THREE.CatmullRomCurve3([V(13.5, 0.55, 2.1), V(13.5, 0.45, 0.9), V(13.5, 0.6, 0), V(13.5, 2.4, 0), V(13.2, 3.5, 0), V(12.2, 3.6, 0), V(10.6, 3.2, 0)]);
  A.pathMain = pathMain; A.pathImp = pathImp;
  const pr = rng(55);
  A.parts = Array.from({length: 170}, (_, i) => {
    const imp = i % 6 === 0;
    const o = mesh(new THREE.IcosahedronGeometry(0.075, 1), imp ? MAT(0xff5f57, {rough: 0.5, emissive: 0xff3a30, ei: 0.5}) : MAT(0x8fe9ff, {rough: 0.4, emissive: 0x38c8ff, ei: 0.6}), gB);
    o.userData = {imp, s: 10.0 + (i / 170) * 3.4 + pr() * 0.2, rod: pr() < 0.5 ? 17.75 : 19.25, y: 0.6 + pr() * 2.6, j: [pr() - 0.5, pr() - 0.5, pr() - 0.5]};
    return o;
  });
  A.polyChunks = Array.from({length: 10}, (_, i) => mesh(rockGeo(0.32, 200 + i, 1, 0.9), MAT(COL.poly, {rough: 0.32, metal: 0.75}), S));

  // === Station C: Czochralski puller at x=32
  const gC = A.gC = new THREE.Group(); S.add(gC); gC.position.set(32, 0, 0);
  mesh(lathe([[0, 0.2], [2.25, 0.25], [2.35, 1.5], [2.6, 1.5], [2.6, 0.1], [2.4, 0], [0, 0]]), MAT(COL.graphite, {rough: 0.7, metal: 0.2}), gC);
  A.crucible = mesh(lathe([[0, 0.3], [1.85, 0.35], [1.95, 1.6], [2.12, 1.6], [2.1, 0.22], [1.9, 0.12], [0, 0.12]]), MAT(COL.quartz, {rough: 0.45}), gC);
  A.heater = mesh(new THREE.TorusGeometry(2.75, 0.1, 10, 64), GLOW(0xff7a2a, 0.8), gC, V(0, 0.75, 0)); A.heater.rotation.x = Math.PI / 2;
  A.melt = mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.1, 64), MAT(0x3a2414, {rough: 0.12, metal: 0.3, emissive: 0xffa040, ei: 1.4}), gC);
  A.meltGlow = mesh(new THREE.CircleGeometry(1.86, 64), GLOW(0xff9a3a, 0.45), gC); A.meltGlow.rotation.x = -Math.PI / 2;
  A.cable = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), MAT(0x777d86, {rough: 0.4, metal: 0.8}), gC);
  A.chuck = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.35, 24), MAT(0x5a6068, {rough: 0.35, metal: 0.8}), gC);
  A.seed = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12), MAT(COL.ingot, {rough: 0.25, metal: 0.9}), gC);
  A.ingotM = MAT(COL.ingot, {rough: 0.22, metal: 0.9, emissive: 0xff8a3a, ei: 0});
  A.ingot = mesh(new THREE.BufferGeometry(), A.ingotM, S);
  A.meniscus = mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), GLOW(0xffc070, 0.9), gC); A.meniscus.rotation.x = Math.PI / 2;

  // === Station D: wire saw + wafer at x=48
  const gD = A.gD = new THREE.Group(); S.add(gD);
  A.body = mesh(new THREE.CylinderGeometry(1.35, 1.35, 4.6, 64), A.ingotM, gD); A.body.rotation.z = Math.PI / 2;
  A.crops = [0, 1].map(i => { const o = mesh(lathe(i ? [[0, 0], [1.35, 0], [1.2, 0.6], [0, 0.85]] : [[0, 0], [1.35, 0], [0.9, 0.8], [0.12, 1.2], [0.07, 1.7], [0, 1.7]]), MAT(COL.ingot, {rough: 0.22, metal: 0.9}), gD); return o; });
  A.wireM = MAT(0xdfe5ee, {rough: 0.2, metal: 0.6, emissive: 0x8090a0, ei: 0.6});
  A.wires = Array.from({length: 28}, (_, i) => { const o = mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.6, 6), A.wireM, gD); o.rotation.x = Math.PI / 2; o.userData.x = 48 - 2.2 + i * (4.4 / 27); return o; });
  A.rollers = [-1, 1].map(s => { const o = mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.2, 32), MAT(0x3b4048, {rough: 0.5, metal: 0.4}), gD); o.rotation.z = Math.PI / 2; o.userData.z = s * 2.35; return o; });
  A.sliceM = MAT(COL.ingot, {rough: 0.3, metal: 0.85});
  A.slices = Array.from({length: 25}, (_, i) => { const o = mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.13, 64), A.sliceM, gD); o.rotation.z = Math.PI / 2; o.userData.i = i; return o; });
  // wafer: disc with a notch, face along +z
  const sh = new THREE.Shape(); const RW = 1.35, nA = 0.07;
  sh.absarc(0, 0, RW, -Math.PI / 2 + nA, -Math.PI / 2 - nA + TAU, false); sh.lineTo(0, -RW + 0.08); sh.closePath();
  const wg = new THREE.ExtrudeGeometry(sh, {depth: 0.05, bevelEnabled: false, curveSegments: 96}); wg.translate(0, 0, -0.025);
  A.waferM = MAT(COL.wafer0, {rough: 0.7, metal: 0.3});
  A.wafer = mesh(wg, A.waferM, S);
  A.zoomBox = mesh(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.001)), GLOW(0xffb04a, 1), S);   // replaced below with thin frame
  S.remove(A.zoomBox);
  A.frame = new THREE.Group(); S.add(A.frame);
  const fM = GLOW(0xffb04a, 1); A.frameM = fM;
  const fw = 0.236, fh = 0.157, ft = 0.006;
  for (const [x, y, w, h] of [[0, fh / 2, fw + ft, ft], [0, -fh / 2, fw + ft, ft], [fw / 2, 0, ft, fh], [-fw / 2, 0, ft, fh]]) mesh(new THREE.PlaneGeometry(w, h), fM, A.frame, V(x, y, 0));
  // die grid on the finished wafer (faces +z)
  A.dies = []; A.dieGroup = new THREE.Group(); S.add(A.dieGroup);
  const dS = 0.112, dG = 0.016, dp = dS + dG, dr = rng(9), dieGeo = new THREE.BoxGeometry(dS, dS, 0.012);
  const pal = [0x6c5f8e, 0x5f6a96, 0x7b6488, 0x66709a];
  for (let ix = -12; ix <= 12; ix++) for (let iy = -12; iy <= 12; iy++) {
    const x = ix * dp, y = iy * dp, rr = Math.hypot(Math.abs(x) + dS / 2, Math.abs(y) + dS / 2);
    if (rr > RW - 0.04) continue;
    const m = MAT(pal[(((ix * 7 + iy * 3) % 4) + 4) % 4], {rough: 0.28, metal: 0.55, emissive: 0x000000});
    const o = mesh(dieGeo, m, A.dieGroup, V(x, y, 0.031));
    o.userData = {x, y, bad: dr() < 0.08, ord: (iy + 12) * 25 + (iy % 2 ? 12 - ix : ix + 12), ix, iy};
    if (Math.abs(ix) <= 3 && Math.abs(iy) <= 4 && (!o.userData.bad || (ix === 0 && iy === 0))) mesh(chipGeoXY(dS), A.chipFaceM || (A.chipFaceM = MAT(0xd9cde8, {rough: 0.3, metal: 0.6, emissive: 0x3a2a60, ei: 0.25})), o, V(0, 0, 0.0062));
    A.dies.push(o);
  }
  A.dies.forEach(d => { if (d.userData.ix === 0 && d.userData.iy === 0) d.userData.bad = false; });
  A.dies.sort((a, b) => a.userData.ord - b.userData.ord); A.dies.forEach((d, i) => d.userData.k = i / A.dies.length);
  A.badDots = A.dies.filter(d => d.userData.bad).map(d => { const o = mesh(new THREE.CircleGeometry(0.03, 16), MAT(0xff3b30, {rough: 0.6, emissive: 0xff2010, ei: 0.6}), A.dieGroup, V(d.userData.x, d.userData.y, 0.039)); o.userData.d = d; return o; });
  A.sawM = GLOW(0xffd08a, 0.9);
  A.sawLines = [];
  for (let i = -12; i <= 12; i++) {
    const c = (i + 0.5) * dp; if (Math.abs(c) > RW) continue; const len = 2 * Math.sqrt(RW * RW - c * c);
    const h = mesh(new THREE.PlaneGeometry(len, 0.008), A.sawM, A.dieGroup, V(0, c, 0.04)); h.userData.k = (i + 12) / 25;
    const v = mesh(new THREE.PlaneGeometry(0.008, len), A.sawM, A.dieGroup, V(c, 0, 0.04)); v.userData.k = (i + 12) / 25;
    A.sawLines.push(h, v);
  }
  // probe head
  A.probe = new THREE.Group(); S.add(A.probe);
  mesh(new THREE.BoxGeometry(0.3, 0.3, 0.05), MAT(0x1d3a2b, {rough: 0.6}), A.probe, V(0, 0, 0.32));
  mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 24), MAT(0x9aa2ad, {rough: 0.3, metal: 0.9}), A.probe, V(0, 0, 0.25)).rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; mesh(tube([V(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.22), V(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.1), V(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.0)], 0.005, 8, 5), MAT(0xf0d58a, {rough: 0.25, metal: 1}), A.probe); }
  A.probeGlow = mesh(new THREE.CircleGeometry(0.07, 24), GLOW(0x7dffb0, 0.7), A.probe, V(0, 0, -0.005));
  // package
  A.pkg = new THREE.Group(); S.add(A.pkg);
  A.pkgIn = new THREE.Group(); A.pkg.add(A.pkgIn);
  A.sub = mesh(new THREE.BoxGeometry(1.15, 0.09, 1.15), MAT(COL.pcb, {rough: 0.55, metal: 0.1}), A.pkgIn, V(0, -0.045, 0));
  A.pads = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const t = -0.4 + k * 0.16, o = mesh(new THREE.BoxGeometry(0.06, 0.006, 0.03), MAT(COL.gold, {rough: 0.3, metal: 1}), A.pkgIn); const p = [[t, 0.48], [t, -0.48], [0.48, t], [-0.48, t]][i]; o.position.set(p[0], 0.002, p[1]); if (i > 1) o.rotation.y = Math.PI / 2; A.pads.push(o); }
  A.balls = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) A.balls.push(mesh(new THREE.SphereGeometry(0.045, 14, 10), MAT(COL.solder, {rough: 0.25, metal: 1}), A.pkgIn, V(-0.48 + i * 0.12, -0.11, -0.48 + k * 0.12)));
  A.wireM2 = MAT(COL.gold, {rough: 0.25, metal: 1}); A.bonds = Array.from({length: 24}, () => mesh(new THREE.BufferGeometry(), A.wireM2, A.pkgIn));
  A.mold = mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), MAT(0x2c2e34, {rough: 0.42, metal: 0.1}), A.pkgIn);
  A.moldDot = mesh(new THREE.CircleGeometry(0.035, 20), MAT(0x16171a, {rough: 0.8}), A.pkgIn); A.moldDot.rotation.x = -Math.PI / 2;
  A.die = mesh(new THREE.BoxGeometry(dS, dS, 0.012), MAT(0x6c5f8e, {rough: 0.28, metal: 0.55}), S);
  mesh(chipGeoXY(dS), A.chipFaceM, A.die, V(0, 0, 0.0062));
  A.dS = dS;

  // === Block world (the zoomed-in patch). x: -3..3, z: -2..2, silicon y: -2.4..0
  const XB = [-3, -1.9, -0.8, 0.8, 1.9, 3], ZB = [-2, -0.5, 2.0];
  A.XB = XB; A.ZB = ZB;
  const cells = blockCells();   // the patch of the chip layout inside REGION, tiled into window / non-window rects
  A.cells = cells;
  A.siM = MAT(COL.si, {rough: 0.55, metal: 0.25, emissive: 0xff7a30, ei: 0});
  A.si = boxAt(B, A.siM, -3, 3, -2.4, 0, -2, 2);
  A.siTopM = MAT(COL.wafer1, {rough: 0.08, metal: 0.95});
  A.siTop = mesh(new THREE.PlaneGeometry(6, 4), A.siTopM, B, V(0, 0.001, 0)); A.siTop.rotation.x = -Math.PI / 2;
  A.cutM = MAT(COL.siCut, {rough: 0.75, metal: 0.1, emissive: 0xff7a30, ei: 0});
  A.cut = mesh(new THREE.PlaneGeometry(6, 2.4), A.cutM, B, V(0, -1.2, 2.002));
  A.oxM = MAT(COL.oxide, {rough: 0.18, metal: 0.15}); A.ox = cells.map(c => boxAt(B, A.oxM, c.x0, c.x1, 0, 0, c.z0, c.z1));
  A.resM = MAT(COL.resist, {rough: 0.45}); A.resExpM = MAT(COL.resist, {rough: 0.45, emissive: 0x9a6bff, ei: 0});
  A.res = cells.map(c => boxAt(B, c.win ? A.resExpM : A.resM, c.x0, c.x1, 0, 0, c.z0, c.z1));
  A.maskG = new THREE.Group(); B.add(A.maskG);
  A.maskM = MAT(COL.chrome, {rough: 0.3, metal: 0.7}); A.maskGlassM = MAT(0xcfe6ff, {rough: 0.05, transparent: true, opacity: 0.18});
  cells.forEach(c => { if (!c.win) boxAt(A.maskG, A.maskM, c.x0, c.x1, 0, 0.07, c.z0, c.z1); });
  A.uvM = GLOW(0x9b6bff, 0.55); A.uv = cells.filter(c => c.win).map(c => boxAt(B, A.uvM, c.x0, c.x1, 0, 1, c.z0, c.z1));
  A.uvTopM = GLOW(0xb894ff, 0.2); A.uvTop = boxAt(B, A.uvTopM, -3.2, 3.2, 0, 0.6, -2.2, 2.2);
  A.plasM = GLOW(0xd65cff, 0.18); A.plasma = boxAt(B, A.plasM, -3.1, 3.1, 0, 1.2, -2.1, 2.1);
  const sr = rng(77);
  A.sparks = Array.from({length: 90}, () => { const o = mesh(new THREE.BoxGeometry(0.025, 0.36, 0.025), GLOW(0xf0b8ff, 0.9), B); o.userData = {x: (sr() - 0.5) * 5.8, z: -1.9 + sr() * 3.9, ph: sr(), sp: 0.8 + sr() * 0.6}; return o; });
  A.dopedM = MAT(COL.doped, {rough: 0.6, emissive: 0x1fbf7a, ei: 0.25});
  A.doped = cells.filter(c => c.win).map(c => boxAt(B, A.dopedM, c.x0 + 0.06, c.x1 - 0.06, -0.01, 0, c.z0 + 0.06, c.z1 + 0.004));
  A.filmM = MAT(COL.film, {rough: 0.55, metal: 0.15});
  A.fill = cells.filter(c => c.win).map(c => boxAt(B, A.filmM, c.x0, c.x1, 0, 0, c.z0, c.z1));
  A.film = boxAt(B, A.filmM, -3, 3, 0, 0, -2, 2);
  A.ildM = MAT(COL.ild, {rough: 0.15, transparent: true, opacity: 0.5}); A.ild = boxAt(B, A.ildM, -3, 3, 0, 0, -2, 2);
  A.drops = Array.from({length: 110}, () => { const o = mesh(new THREE.IcosahedronGeometry(0.045, 0), MAT(0xb9b3d6, {rough: 0.5, emissive: 0x6a64a0, ei: 0.4}), B); o.userData = {x: (sr() - 0.5) * 5.8, z: -1.9 + sr() * 3.8, s: sr()}; return o; });
  // repeat stack: 10 patterned layers
  const layerCols = [0x6fb8ff, 0x9a93b8, 0x5fd3c8, 0xc79b5a, 0x6fb8ff, 0x9a93b8, 0x5fd3c8, 0xb0b6c2, 0x6fb8ff, 0x9a93b8];
  A.stack = layerCols.map((c, li) => {
    const g = new THREE.Group(); B.add(g); const lr = rng(300 + li), m = MAT(c, {rough: 0.35, metal: li % 4 === 3 ? 0.6 : 0.1});
    const base = MAT(0x2c3542, {rough: 0.4, transparent: true, opacity: 0.55});
    boxAt(g, base, -3, 3, 0, 0.11, -2, 2);
    const along = li % 2 === 0; let p = -3 + 0.12;
    while (p < 2.88) { const w = 0.18 + lr() * 0.35; if (lr() < 0.62) { const a = p, b = Math.min(2.88, p + w); along ? boxAt(g, m, a, b, 0.005, 0.115, -1.9, 1.9) : boxAt(g, m, -2.9, 2.9, 0.005, 0.115, a * 0.66, b * 0.66); } p += w + 0.1; }
    return g;
  });
  // copper levels
  A.cuM = MAT(COL.cu, {rough: 0.28, metal: 1}); A.viaM = MAT(0xe9a06a, {rough: 0.3, metal: 1});
  A.metal = [0, 1, 2, 3, 4].map(k => {
    const g = new THREE.Group(); B.add(g); const th = 0.13 * (1 + 0.45 * k), w = 0.09 * (1 + 0.7 * k), pitch = 0.32 * (1 + 0.65 * k);
    boxAt(g, MAT(0x34465a, {rough: 0.2, transparent: true, opacity: 0.28}), -3, 3, 0, th, -2, 2);
    const along = k % 2 === 0, lines = [];
    for (let p = -2.8 + pitch / 2; p < 2.8; p += pitch) {
      const q = along ? p * 0.66 : p;
      lines.push(along ? boxAt(g, A.cuM, -2.9, 2.9, th * 0.35, th, q - w / 2, q + w / 2) : boxAt(g, A.cuM, q - w / 2, q + w / 2, th * 0.35, th, -1.9, 1.9));
      for (let v = -2.6 + pitch * 0.7; v < 2.6; v += pitch * 1.9) { const vx = along ? v : q, vz = along ? q : v * 0.66; boxAt(g, A.viaM, vx - w * 0.35, vx + w * 0.35, 0, th * 0.35, vz - w * 0.35, vz + w * 0.35); }
    }
    g.userData = {th}; return g;
  });
  for (const sc of [S, B]) sc.traverse(o => { if (o.isMesh && o.geometry?.type === 'LatheGeometry') o.material.side = THREE.DoubleSide; });
  A.ingotM.side = THREE.DoubleSide; A.crops.forEach(o => o.material.side = THREE.DoubleSide);
  buildLitho(S, A);
  return {W, A};
}

// ------------------------------------------------------------------ camera path (Catmull–Rom through keys)
const KM = [  // main world: [t, pos, target, fov]
  [0.0, [2.3, 3.4, 4.6], [0, 1.15, 0], 30], [2.4, [3.4, 4.8, 7.2], [0, 1.25, 0], 32], [4.6, [5.0, 7.0, 10.2], [0, 1.7, 0], 34],
  [7.2, [4.4, 5.4, 9.4], [0, 1.3, 0], 34], [8.6, [6.5, 5.8, 11], [4, 2.2, 0.4], 36], [10.0, [16.8, 5.6, 13.2], [15.6, 2.9, 0.6], 38],
  [12.2, [17.6, 6.4, 14.0], [16.0, 3.4, 0], 38], [14.2, [19.8, 4.6, 10.6], [18.4, 2.3, 0], 36], [15.4, [21.5, 5.0, 11.4], [20.5, 2.2, 0], 36],
  [16.8, [33.6, 5.4, 9.2], [32, 1.4, 0], 36], [18.6, [34.0, 4.4, 8.3], [32, 1.6, 0], 36], [21.0, [34.6, 4.6, 9.4], [32, 2.7, 0], 36],
  [23.0, [34.8, 5.4, 10.4], [32, 3.1, 0], 36], [24.3, [41, 6.4, 12.4], [41, 4.2, 0], 36], [25.6, [49.6, 5.3, 9.8], [48, 2.9, 0], 36],
  [27.6, [49.2, 4.8, 10.2], [48, 3.0, 0.4], 36], [28.9, [48.4, 3.5, 9.9], [48, 3.2, 3.4], 35], [30.2, [48.06, 3.24, 8.6], [48, 3.2, 3.6], 35],
];
const KB = [  // block world
  [31.0, [0, 18.8, 0.001], [0, 0, 0], 35], [31.25, [0, 18.0, 0.6], [0, 0, 0], 35], [32.4, [5.4, 7.2, 9.8], [0, -0.5, 0], 35], [35.6, [4.6, 7.6, 9.2], [0, -0.2, 0], 35],
  [38.6, [6.0, 9.6, 10.4], [0, 0.8, 0], 35], [41.6, [4.2, 6.8, 8.8], [0, 0, 0.3], 35], [44.2, [-3.6, 6.8, 9.4], [0, -0.1, 0.3], 35],
  [47.6, [-4.6, 6.4, 9.2], [0, -0.2, 0.3], 35], [50.2, [-3.0, 3.8, 9.8], [0, -0.7, 0.5], 35], [53.4, [-1.8, 4.6, 10.4], [0, -0.5, 0.4], 35],
  [56.0, [4.2, 6.2, 10.4], [0, 0.2, 0], 35], [59.0, [5.2, 7.2, 11.4], [0, 0.5, 0], 35], [62.4, [7.4, 9.6, 13.6], [0, 1.2, 0], 35],
  [65.4, [-5.4, 10.2, 13.4], [0, 2.4, 0], 35], [68.6, [5.8, 10.6, 12.8], [0, 3.0, 0], 35], [70.4, [1.2, 17, 3.0], [0, 4.4, 0], 35], [71.2, [0, 23.2, 0.001], [0, 4.6, 0], 35],
];
const KM2 = [
  [71.2, null, null, 35], [72.7, [48, 3.2, 11.9], [48, 3.2, 3.6], 35], [74.6, [50.6, 5.8, 10.8], [48, 3.2, 3.6], 35], [76.8, [48.7, 3.8, 11.1], [48, 3.2, 3.6], 35],
  [78.4, [48.4, 3.5, 10.6], [48, 3.0, 4.2], 35], [79.6, [49.0, 4.4, 10.0], [48, 2.3, 6.0], 35], [81.4, [49.8, 4.0, 9.4], [48, 2.0, 6.0], 34],
  [83.4, [50.2, 3.0, 9.0], [48, 2.0, 6.0], 34], [85.6, [46.0, 3.6, 9.2], [48, 2.0, 6.0], 34], [88.0, [45.4, 3.2, 8.4], [48, 2.0, 6.0], 34],
];
function cr(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
function samplePath(keys, t, ease = true) {
  let i = keys.length - 2; for (let k = 0; k < keys.length - 1; k++) if (t < keys[k + 1][0]) { i = k; break; }
  if (t <= keys[0][0]) i = 0;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  let u = cl((t - k1[0]) / (k2[0] - k1[0]));
  const f = j => [0, 1, 2].map(a => cr(k0[j][a], k1[j][a], k2[j][a], k3[j][a], u));
  return {pos: f(1), tgt: f(2), fov: L(k1[3], k2[3], u)};
}

function pullBack(P, k, fov) { for (let a = 0; a < 3; a++) P.pos[a] = P.tgt[a] + (P.pos[a] - P.tgt[a]) * k; P.fov = fov; }
export const WAFER_C = V(48, 3.2, 3.6), PKG_C = V(48, 2.0, 6.0);
const ZOOM_Q = V(48 + 0.25, 3.2 + 0.15, 3.6 + 0.03);
const DIE_Q = V(48 + 0.0, 3.2 + 0.0, 3.6 + 0.04);

function cameraS(t, cam) {
  let world = 'main', P;
  if (t < CUT_IN) {
    P = samplePath(KM, t); pullBack(P, t < 29.0 ? 1.7 * (1 + 0.22 * ss(t, 19.5, 21.5) * (1 - ss(t, 23.6, 24.6))) : L(1.7, 1, ss(t, 29.0, 30.2)), t < 29.0 ? 44 : L(44, 35, ss(t, 29.0, 30.2)));
    if (t > 30.2) { // dive onto the highlighted patch (exponential approach so the frame keeps a steady zoom speed)
      const u = sm(lin(t, 30.2, CUT_IN)), d0 = 8.6 - 3.6, d1 = 0.74, d = d0 * Math.pow(d1 / d0, u);
      const tg = WAFER_C.clone().lerp(ZOOM_Q, sm(lin(t, 30.2, 30.7)));
      P = {pos: [tg.x, tg.y + 0.04 * (1 - u), tg.z + d], tgt: [tg.x, tg.y, tg.z], fov: 35};
    }
    cam.up.set(0, 1, 0);
  } else if (t < CUT_OUT) {
    world = 'block'; P = samplePath(KB, t);
    if (t < 31.25) { const u = lin(t, CUT_IN, 31.25); P.pos = [0, L(18.8, 18.0, u), L(0.001, 0.6, u)]; }
    pullBack(P, L(1, 1.9, ss(t, 31.1, 32.6)) * L(1, 1 / 1.9, ss(t, 69.6, 70.9)), 35);
    const ub = ss(t, 31.1, 32.4) * (1 - ss(t, 70.0, 71.0)); cam.up.set(0, ub, -(1 - ub)).normalize();
  } else {
    if (t < 72.7) { const u = sm(lin(t, CUT_OUT, 72.7)), d0 = regionD(0.112), d1 = 8.3, d = d0 * Math.pow(d1 / d0, u); const tg = regionQ(0.112).lerp(WAFER_C, sm(lin(t, 71.6, 72.6)));
      P = {pos: [tg.x, tg.y, tg.z + d], tgt: [tg.x, tg.y, tg.z], fov: 35};
    } else { P = samplePath(KM2.slice(1), t); const u = ss(t, 72.7, 74.0); pullBack(P, L(1, 1.25, u), L(35, 40, u)); }
    cam.up.set(0, 1, 0);
  }
  cam.fov = P.fov; cam.setViewOffset(1080, 1920, 0, 170, 1080, 1920); cam.position.set(...P.pos); cam.lookAt(V(...P.tgt)); cam.updateProjectionMatrix();
  return world;
}

// ------------------------------------------------------------------ ingot lathe profile (grown length g, finish f)
function ingotGeo(g, tail) {
  const pts = [], RB = 1.35, neck = 0.5, sh = 1.0;
  // y=0 at seed bottom, growing downward
  const prof = y => { // radius at depth y (0..g)
    if (y < neck) return 0.1;
    if (y < neck + sh) { const u = (y - neck) / sh; return 0.1 + (RB - 0.1) * Math.sin(u * Math.PI / 2); }
    return RB;
  };
  const n = 26; pts.push([0, -g - tail * 0.7]);
  // tail cone
  if (tail > 0) { for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([RB * Math.sqrt(u) * (0.15 + 0.85 * u) + (u === 0 ? 0.001 : 0), -g - tail * 0.7 * (1 - u)]); } }
  for (let i = 0; i <= n; i++) { const y = g * (1 - i / n); pts.push([Math.max(0.001, prof(y)), -y]); }
  pts.push([0.001, 0.0]);
  return lathe(pts.map(([x, y]) => [x, y]), 56);
}

// ------------------------------------------------------------------ apply(t)
function applyS(t, A, ctx) {
  const labels = [];
  const L3 = (text, p, o = {}) => labels.push({text, p: p.clone ? p : V(...p), ...o});
  for (const g of [A.gA, A.gB, A.gC, A.gD, A.lump, A.ingot, A.wafer, A.frame, A.dieGroup, A.probe, A.pkg, A.die, A.lit, A.frameD, A.frameR, ...A.polyChunks]) g.visible = false;

  // ===== A: furnace (0 – 10)
  if (t < 10.2) {
    A.gA.visible = true;
    const heat = ss(t, 4.4, 6.4), cool = ss(t, 7.6, 9.2), arcOn = ss(t, 3.9, 4.3) * (1 - ss(t, 7.2, 7.8));
    A.elec.forEach((o, i) => { const y = L(8.6, 4.65, ss(t, 2.9, 4.1)) + 4.2 * ss(t, 7.4, 8.8); o.position.set(o.userData.xz[0], y, o.userData.xz[1]);
      const tip = V(o.userData.xz[0], y - 2.3, o.userData.xz[1]); A.tipGlow[i].position.copy(tip); fade(A.tipGlow[i].material, arcOn * (0.7 + 0.3 * Math.sin(t * 40 + i * 2)));
      // jagged arc from tip to the charge
      const r = rng(Math.floor(t * 24) * 3 + i), pts = []; const end = V(tip.x * 0.8, 2.0 - 0.75 * ss(t, 5.4, 7.0), tip.z * 0.8);
      for (let k = 0; k <= 7; k++) { const u = k / 7, p = tip.clone().lerp(end, u); if (k > 0 && k < 7) p.add(V((r() - 0.5) * 0.35, (r() - 0.5) * 0.1, (r() - 0.5) * 0.35)); pts.push(p); }
      A.arcs[i].geometry.dispose(); A.spots[i].position.copy(end); A.spots[i].scale.setScalar(0.7 + 0.3 * Math.sin(t * 31 + i)); fade(A.spots[i].material, 0.8 * arcOn); A.arcs[i].geometry = arcOn > 0.01 ? tube(pts, 0.09, 28, 6) : new THREE.BufferGeometry(); A.arcs[i].visible = arcOn > 0.01;
    });
    fade(A.arcM, arcOn);
    A.sandM.forEach((m, i) => { m.emissive.setRGB(1, 0.42, 0.12); m.emissiveIntensity = 1.6 * heat; m.color.setHex(COL.sand[i]).lerp(new THREE.Color(0x6a3a1c), heat * 0.6); });
    A.carbM.emissive.setRGB(1, 0.35, 0.1); A.carbM.emissiveIntensity = 1.2 * heat;
    const poolY = L(0.35, 1.05, ss(t, 5.4, 7.4)) - 0.6 * ss(t, 7.8, 9.0);
    A.grains.forEach(o => { const d = o.userData, u = ss(t, 5.3 + d.k * 1.4, 6.2 + d.k * 1.5); o.position.set(d.p0.x * (1 - 0.15 * u), Math.max(d.p0.y - u * (d.p0.y - poolY + 0.2), 0), d.p0.z * (1 - 0.15 * u)); o.scale.setScalar(d.s * (1 - u)); o.visible = u < 0.995; });
    A.pool.visible = A.poolGlow.visible = t > 5.3; A.pool.position.y = poolY; A.poolGlow.position.y = poolY + 0.07;
    A.pool.material.emissiveIntensity = 1.6 * (1 - cool); fade(A.poolGlow.material, ss(t, 5.4, 6.4) * (1 - cool));
    A.co.forEach((o, i) => { const r = o.userData.r; const s0 = 5.6 + i * 0.16, u = lin(t, s0, s0 + 1.8); o.visible = u > 0 && u < 1;
      o.position.set((r() - 0.5) * 3 * (1 + 0), 1.2 + u * 3.2, (r() - 0.5) * 3); r(); o.userData.r = rng(100 + i); o.scale.setScalar(0.6 + u * 1.6); fade(o.material, Math.sin(u * Math.PI) * 0.9); });
    if (t > 5.4) L3('Electric arcs ~2,000 °C', V(0, 3.6, 0), {dx: 230, dy: -90, a: ss(t, 4.6, 5.0) * (1 - ss(t, 7.3, 7.6))});
    if (t < 4.2) { L3('Quartz sand (SiO₂)', V(-0.6, 1.6, 0.8), {dx: -150, dy: 160, a: ss(t, 3.0, 3.4) * (1 - ss(t, 4.1, 4.4))}); L3('Carbon', V(0.9, 1.6, 0.6), {dx: 180, dy: 120, a: ss(t, 3.2, 3.6) * (1 - ss(t, 4.1, 4.4))}); }
    if (t > 6.6 && t < 8.6) L3('CO', V(0.6, 3.6, 0.4), {dx: -160, dy: -40, a: ss(t, 6.6, 6.9) * (1 - ss(t, 8.2, 8.5))});
  }
  // the lump: rises from the pool, flies to the purifier, is eaten by HCl
  if (t > 7.1 && t < 11.0) {
    A.lump.visible = true; const rise = ss(t, 7.1, 8.1), fly = ss(t, 8.4, 9.7);
    const p0 = V(0, L(0.4, 1.9, rise), 0), p1 = V(13.5, 0.75, 2.2), p = p0.clone().lerp(p1, fly); p.y += Math.sin(fly * Math.PI) * 2.8;
    A.lump.position.copy(p); A.lump.rotation.set(t * 0.5, t * 0.8, 0);
    const eat = ss(t, 9.9, 10.9); A.lump.scale.setScalar(L(0.3, 1, rise) * (1 - eat) + 1e-3);
    A.lump.material.emissiveIntensity = 1.4 * (1 - ss(t, 7.4, 9.0));
    if (t > 7.9 && t < 9.4) L3('Silicon ~99%', p, {dx: 0, dy: -170, a: ss(t, 7.9, 8.2) * (1 - ss(t, 9.1, 9.4))});
    if (t > 9.8) L3('+ HCl', V(13.5, 1.0, 2.2), {dx: -200, dy: -40, a: ss(t, 9.8, 10.1) * (1 - ss(t, 10.8, 11.0))});
  }

  // ===== B: purification (8.6 – 17)
  if (t > 8.4 && t < 17.4) {
    A.gB.visible = true;
    A.parts.forEach(o => { const d = o.userData, u = lin(t, d.s, d.s + (d.imp ? 1.5 : 1.9)); o.visible = u > 0 && u < 1 && t < 14.9;
      if (!o.visible) return;
      let p; if (d.imp) { p = A.pathImp.getPointAt(u); fade(o.material, 1 - ss(u, 0.8, 1)); }
      else { if (u < 0.86) p = A.pathMain.getPointAt(u / 0.86); else { const v = (u - 0.86) / 0.14; p = A.pathMain.getPointAt(1).lerp(V(d.rod + 0.35 * Math.sign(18.5 - d.rod), d.y, 0.25 * d.j[2]), v); } fade(o.material, 1); }
      o.position.copy(p).add(V(d.j[0] * 0.25, d.j[1] * 0.15, d.j[2] * 0.25).multiplyScalar(Math.sin(u * Math.PI)));
    });
    const grow = ss(t, 11.6, 14.8), hot = ss(t, 11.2, 11.8) * (1 - ss(t, 14.8, 15.4));
    const rr = L(0.08, 0.36, grow);
    A.rods.forEach(o => { o.scale.set(rr, 1, rr); o.visible = t < 15.6; }); A.bridge.scale.set(rr, 1, rr); A.bridge.visible = t < 15.6;
    A.rodM.emissiveIntensity = 1.3 * hot;
    A.jarG.position.y = 6.5 * ss(t, 14.9, 15.7); fade(A.jarM, 1 - ss(t, 15.0, 15.7));
    if (t > 10.4 && t < 12.6) { L3('Distilled', V(13.5, 5.0, 0.8), {dx: -210, dy: 0, a: ss(t, 10.4, 10.7) * (1 - ss(t, 12.3, 12.6))}); L3('Impurities out', V(11.0, 3.3, 0), {dx: -40, dy: 120, a: ss(t, 10.9, 11.2) * (1 - ss(t, 12.3, 12.6))}); }
    if (t > 12.4 && t < 15.2) L3('Hot rods ~1,100 °C', V(19.25, 2.6, 0.4), {dx: 170, dy: -120, a: ss(t, 12.4, 12.7) * (1 - ss(t, 14.9, 15.2))});
  }
  // polysilicon chunks: break off the rods, fly into the crucible, melt
  if (t > 15.5 && t < 18.6) {
    A.polyChunks.forEach((o, i) => { o.visible = true; const leg = i < 5 ? 17.75 : 19.25, y0 = 0.6 + (i % 5) * 0.62, fly = ss(t, 15.9 + i * 0.05, 16.9 + i * 0.05);
      const p0 = V(leg, y0, 0), p1 = V(32 + ((i % 5) - 2) * 0.55, 1.2 + (i >= 5 ? 0.3 : 0), (i >= 5 ? 0.4 : -0.4)); const p = p0.lerp(p1, fly); p.y += Math.sin(fly * Math.PI) * 3.2;
      o.position.copy(p); o.rotation.set(i + t, i * 2 + t * 0.7, 0);
      const melt = ss(t, 17.2 + (i % 3) * 0.15, 18.3); o.scale.set(1 - melt * 0.98, 1 - melt, 1 - melt * 0.98); o.position.y -= melt * 0.3; });
    if (t > 15.6 && t < 16.9) L3('Polysilicon 9–11 nines pure', V(18.5, 3.0, 0), {dx: 0, dy: -190, a: ss(t, 15.6, 15.9) * (1 - ss(t, 16.6, 16.9))});
  }

  // ===== C: crystal puller (15.6 – 24.8)
  const growStart = 19.0, growEnd = 23.0;
  if (t > 15.6 && t < 25.0) {
    A.gC.visible = true;
    const meltLvl = ss(t, 17.2, 18.4), used = ss(t, growStart, growEnd + 0.2);
    const my = L(0.3, 1.15, meltLvl) - 0.55 * used;
    A.melt.visible = A.meltGlow.visible = meltLvl > 0.01 && used < 0.995; A.melt.position.y = my; A.meltGlow.position.y = my + 0.055;
    A.melt.scale.set(1, 1, 1); fade(A.meltGlow.material, meltLvl * 0.9);
    fade(A.heater.material, ss(t, 16.6, 17.2) * (1 - ss(t, 23.2, 24.0)) * (0.8 + 0.1 * Math.sin(t * 6)));
    const seedY = L(9.5, my + 0.04, ss(t, 17.8, 18.9));
    const g = Math.max(0, L(0, 5.6, lin(t, growStart, growEnd))), tail = ss(t, growEnd - 0.4, growEnd + 0.3);
    const top = t < growStart ? seedY : my + g + 0.04 + tail * 0.42;   // seed bottom height
    A.seed.position.set(0, top + 0.25, 0); A.chuck.position.set(0, top + 0.67, 0);
    A.cable.position.set(0, (top + 0.84 + 13) / 2, 0); A.cable.scale.set(1, 13 - (top + 0.84), 1);
    A.seed.visible = A.chuck.visible = A.cable.visible = t < 23.9;
    if (t >= growStart - 0.05 && t < 23.9) {
      A.ingot.visible = true; A.ingot.geometry.dispose(); A.ingot.geometry = ingotGeo(Math.max(0.02, g), tail);
      A.ingot.position.set(32, top, 0); A.ingot.rotation.set(0, t * 1.4, 0);
      A.ingotM.emissiveIntensity = 0;
      A.meniscus.visible = tail < 0.9; const mr = g < 0.5 ? 0.1 : g < 1.5 ? 0.1 + 1.25 * Math.sin((g - 0.5) * Math.PI / 2) : 1.35;
      A.meniscus.scale.set(mr + 0.05, mr + 0.05, 1); A.meniscus.position.y = my + 0.06; fade(A.meniscus.material, 0.9 * (1 - tail));
    } else A.meniscus.visible = false;
    if (t > 17.0 && t < 19.0) L3('Molten silicon ~1,420 °C', V(32 + 1.2, 1.2, 0.8), {dx: 120, dy: 170, a: ss(t, 17.4, 17.7) * (1 - ss(t, 18.7, 19.0))});
    if (t > 18.2 && t < 20.4) L3('Seed crystal, rotated and pulled', V(32, top + 0.4, 0), {dx: 40, dy: -150, a: ss(t, 18.3, 18.6) * (1 - ss(t, 20.1, 20.4))});
    if (t > 21.0 && t < 23.6) L3('Ingot ~300 mm wide, up to ~2 m long', V(32 + 1.35, my + 3.0, 0), {dx: 50, dy: -260, a: ss(t, 21.0, 21.3) * (1 - ss(t, 23.3, 23.6))});
  }
  // carry ingot to the saw: swing horizontal, crop ends
  if (t >= 23.9 && t < 25.3) {
    A.ingot.visible = true; const u = ss(t, 23.9, 25.2);
    A.ingot.geometry.dispose(); A.ingot.geometry = ingotGeo(5.6, 1);
    const c0 = V(32, 0.6 + 5.6 + 0.46, 0), c1 = V(48 + 3.3, 2.8, 0);   // ingot pivot (top of ingot)
    const p = c0.lerp(c1, u); p.y += Math.sin(u * Math.PI) * 1.5;
    A.ingot.position.copy(p); A.ingot.rotation.set(0, 0, -Math.PI / 2 * u);
  }

  // ===== D: wire saw & wafer (24.8 – 31)
  if (t >= 25.3 && t < 31.1) {
    A.gD.visible = true;
    const crop = ss(t, 25.4, 26.2);
    A.body.visible = t < 27.2; A.body.position.set(48, 2.8, 0);
    A.crops.forEach((o, i) => { o.visible = crop < 0.99; const s = i ? 1 : -1;   // i=0 seed end (+x side after swing), i=1 tail end
      o.position.set(48 + (i ? -2.3 : 2.3) + (i ? -1 : 1) * crop * 0.8, 2.8 - crop * 1.8, 0); o.rotation.set(0, 0, i ? Math.PI / 2 : -Math.PI / 2); fade(o.material, 1 - crop); });
    const wy = L(4.7, 0.9, ss(t, 26.0, 27.3)); A.wires.forEach(o => { o.position.set(o.userData.x, wy, 0); o.visible = t < 27.9; });
    A.rollers.forEach(o => { o.position.set(48, wy + 0.42, o.userData.z); o.visible = t < 27.9; });
    const spread = ss(t, 27.2, 28.0), out = ss(t, 27.9, 29.0), away = ss(t, 28.2, 29.2);
    A.slices.forEach(o => { const i = o.userData.i; o.visible = t >= 27.2 && i !== 12; o.position.set(48 + (i - 12) * (0.176 + 0.22 * spread) + (i - 12) * away * 0.8, 2.8, -away * 2); });
    fade(A.sliceM, 1 - away);
    if (t >= 27.2) {
      A.wafer.visible = true; const p = V(48, 2.8, 0).lerp(WAFER_C, out);
      A.wafer.position.copy(p); A.wafer.rotation.set(0, (Math.PI / 2) * (1 - out) + 0.25 * Math.sin(lin(t, 29, 30.2) * Math.PI) * 0.3, 0);
      const pol = ss(t, 28.9, 30.1); A.waferM.roughness = L(0.7, 0.07, pol); A.waferM.metalness = L(0.3, 0.95, pol); A.waferM.color.setHex(COL.wafer0).lerp(new THREE.Color(COL.wafer1), pol);
    }
    if (t > 26.0 && t < 27.6) L3('Diamond-coated wire saw', V(48 + 2.2, wy, 2.3), {dx: 60, dy: -150, a: ss(t, 26.0, 26.3) * (1 - ss(t, 27.3, 27.6))});
    if (t > 27.4 && t < 28.6) L3('Slices ~0.8 mm', V(48 - 1.5, 2.8 + 1.3, 0), {dx: -60, dy: -170, a: ss(t, 27.4, 27.7) * (1 - ss(t, 28.3, 28.6))});
    if (t > 29.0 && t < 30.3) L3('300 mm wafer', V(48 + 1.0, 3.2 - 1.0, 3.6), {dx: 150, dy: 160, a: ss(t, 29.0, 29.3) * (1 - ss(t, 30.0, 30.3))});
    // zoom frame
    if (t > 29.9) { A.frame.visible = true; A.frame.position.copy(ZOOM_Q).add(V(0, 0, 0.005)); fade(A.frameM, ss(t, 29.9, 30.3)); }
  }
  // ===== Block world (31 – 71.2)
  if (t >= CUT_IN && t < CUT_OUT) blockApply(t, A, L3);

  // ===== back on the wafer: dies, test, packaging (71.2 – 88)
  if (t >= CUT_OUT) {
    A.wafer.visible = true; A.dieGroup.visible = true;
    if (t < 72.6) { A.frameR.visible = true; A.frameR.position.copy(regionQ(0.112)).add(V(0, 0, 0.0005)); A.frameR.rotation.set(0, 0, 0); A.frameR.scale.setScalar(0.112 / DS); fade(A.frameRM, 1 - ss(t, 71.6, 72.2));
      A.frameD.visible = true; A.frameD.position.copy(WAFER_C).add(V(0, 0, 0.0385)); A.frameD.rotation.set(0, 0, 0); A.frameD.scale.setScalar(0.112 / DS); fade(A.frameDM, ss(t, 71.5, 71.8) * (1 - ss(t, 72.3, 72.7))); }
    const back = ss(t, 78.8, 79.6);
    A.wafer.position.copy(WAFER_C).add(V(0, 0.6 * back, -6 * back)); A.wafer.rotation.set(0, 0, 0);
    A.waferM.roughness = 0.07; A.waferM.metalness = 0.95; A.waferM.color.setHex(COL.wafer1); fade(A.waferM, 1 - ss(t, 79.0, 79.6));
    A.dieGroup.position.copy(A.wafer.position); A.dieGroup.visible = t < 79.5;
    const sweep = lin(t, 73.4, 76.4), cut = ss(t, 77.3, 78.2), sep = ss(t, 77.9, 78.5);
    const pick = A.pick || (A.pick = A.dies.filter(d => !d.userData.bad).sort((a, b) => Math.hypot(a.userData.x, a.userData.y) - Math.hypot(b.userData.x, b.userData.y))[0]);
    A.dies.forEach(d => { const u = d.userData; const tested = sweep > u.k;
      d.position.set(u.x * (1 + 0.05 * sep), u.y * (1 + 0.05 * sep), 0.031);
      d.material.emissive.setHex(tested ? (u.bad ? 0xff2a1a : 0x2bd46a) : 0x000000); d.material.emissiveIntensity = tested ? (u.bad ? 0.5 : 0.22) * (1 - 0.7 * ss(t, 76.8, 77.6)) : 0;
      d.visible = d !== pick || t < 78.6; fade(d.material, 1 - (u.bad ? ss(t, 78.2, 78.9) : 0) - back * 0.0); });
    A.badDots.forEach(o => { o.visible = sweep > o.userData.d.userData.k && t < 78.9; o.position.set(o.userData.d.position.x, o.userData.d.position.y, 0.039); });
    A.sawLines.forEach(o => { o.visible = cut > o.userData.k * 0.9 && t < 78.9; fade(A.sawM, 0.9 * (1 - ss(t, 78.4, 78.9))); });
    // probe head: steps across dies during the sweep
    if (t > 72.8 && t < 77.0) {
      A.probe.visible = true; const cur = A.dies[Math.min(A.dies.length - 1, Math.floor(sweep * A.dies.length))].userData;
      const hop = Math.abs(Math.sin(sweep * A.dies.length * Math.PI)) * 0.03;
      const enter = 1 - ss(t, 72.8, 73.4) + ss(t, 76.4, 77.0);
      A.probe.position.set(WAFER_C.x + cur.x, WAFER_C.y + cur.y, WAFER_C.z + 0.045 + hop + enter * 1.5); fade(A.probeGlow.material, 0.7 * (1 - enter));
    }
    if (t > 73.6 && t < 76.8) L3('Probe needles touch each chip', V(WAFER_C.x, WAFER_C.y + 0.6, WAFER_C.z + 0.3), {dx: 0, dy: -330, a: ss(t, 73.6, 73.9) * (1 - ss(t, 76.5, 76.8))});
    if (t > 75.0 && t < 78.4) { const bd = A.badDots[3]?.userData.d.userData || {x: 0, y: 0}; L3('Bad chips marked', V(WAFER_C.x + bd.x, WAFER_C.y + bd.y, WAFER_C.z), {dx: 180, dy: 260, a: ss(t, 75.0, 75.3) * (1 - ss(t, 78.1, 78.4))}); }
    // the picked die → package
    if (t >= 78.6) {
      const lift = ss(t, 78.6, 79.6), land = ss(t, 79.6, 80.3), size = L(1, 5.6, ss(t, 78.8, 80.0));
      const p0 = WAFER_C.clone().add(V(pick.userData.x, pick.userData.y, 0.04)), p1 = PKG_C.clone().add(V(0, 0.9, 0)), p2 = PKG_C.clone().add(V(0, 0.034 * 1, 0));
      const p = lift < 1 ? p0.lerp(p1, lift) : p1.lerp(p2, land);
      A.die.visible = t < 81.9; A.die.position.copy(p); A.die.scale.set(size, size, size); A.die.rotation.set(-Math.PI / 2 * lift, 0, 0);
      A.pkg.visible = t > 79.4; A.pkg.position.copy(PKG_C);
      const subIn = ss(t, 79.4, 80.0); A.sub.scale.set(1, 1, 1); fade(A.sub.material, subIn); A.pads.forEach(o => { o.visible = subIn > 0.5; });
      const flip = ss(t, 82.6, 83.8), spin = t > 83.8 ? (t - 83.8) * 0.5 : 0;
      A.pkgIn.rotation.set(Math.PI * flip, spin, 0); A.pkgIn.position.y = 0.35 * Math.sin(flip * Math.PI);
      if (t > 80.9) { // die rides with the package once it flips
        A.die.position.set(0, 0.034, 0); A.pkgIn.add(A.die); A.die.rotation.set(-Math.PI / 2, 0, 0); A.die.visible = true;
      } else if (A.die.parent !== null && A.die.parent !== undefined && A.die.parent !== A.pkgIn) {}
      // bond wires grow
      const bw = ss(t, 80.3, 81.3);
      A.bonds.forEach((o, i) => { const pd = A.pads[i]; o.visible = bw > 0.02 && t < 82.3 + 0.1; if (!o.visible) return;
        const half = 0.112 * 5.6 / 2 - 0.03; const from = V(cl(pd.position.x, -half, half), 0.07, cl(pd.position.z, -half, half)), to = V(pd.position.x, 0.006, pd.position.z);
        const mid = from.clone().lerp(to, 0.4).add(V(0, 0.16, 0)); const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
        const pts = curve.getPoints(16).slice(0, Math.max(2, Math.ceil(17 * bw))); o.geometry.dispose(); o.geometry = tube(pts, 0.006, 16, 5); });
      const mold = ss(t, 81.5, 82.3); A.mold.visible = mold > 0.01; A.mold.scale.set(1, mold, 1); A.mold.position.y = 0.15 * mold;
      A.moldDot.visible = mold > 0.99; A.moldDot.position.set(-0.36, 0.302, -0.36);
      A.balls.forEach(o => { o.visible = t > 82.4; });
      if (t > 80.4 && t < 81.6) L3('Wires connect the chip to its base', V(PKG_C.x + 0.45, PKG_C.y + 0.1, PKG_C.z + 0.45), {dx: 120, dy: 190, a: ss(t, 80.4, 80.7) * (1 - ss(t, 81.3, 81.6))});
      if (t > 81.8 && t < 83.0) L3('Sealed in a hard case', V(PKG_C.x, PKG_C.y + 0.3, PKG_C.z), {dx: 0, dy: -260, a: ss(t, 81.8, 82.1) * (1 - ss(t, 82.7, 83.0))});
      if (t > 83.2 && t < END_T + 0.2) L3('Solder balls connect it to a board', V(PKG_C.x + 0.3, PKG_C.y + 0.3, PKG_C.z + 0.3), {dx: 120, dy: -230, a: ss(t, 83.2, 83.5) * (1 - ss(t, END_T - 0.1, END_T + 0.2))});
    }
  }
  if (t < 80.9 && A.die.parent === A.pkgIn) { A.pkgIn.remove(A.die); ctx.main.add(A.die); }
  return labels;
}

function blockApply(t, A, L3) {
  const OX = 0.34, RS = 0.26;
  const oxG = ss(t, 32.2, 35.0) * OX;
  const resG = ss(t, 36.3, 37.4) * RS;
  const develop = ss(t, 40.6, 41.6), etch = ss(t, 43.9, 45.7), strip = ss(t, 46.4, 47.4);
  A.cells.forEach((c, i) => {
    const oxTop = c.win ? oxG * (1 - etch) : oxG;
    setBox(A.ox[i], c.x0, c.x1, 0, oxTop, c.z0, c.z1);
    const rTop = c.win ? resG * (1 - develop) : resG;
    setBox(A.res[i], c.x0, c.x1, oxG, oxG + rTop * (1 - strip) + 1e-4, c.z0, c.z1); A.res[i].position.y += strip * 0.4; A.res[i].visible = rTop > 1e-3 && strip < 0.99;
  });
  fade(A.resM, 0.92 * (1 - strip)); fade(A.resExpM, 0.92 * (1 - strip));
  // oxygen rain (reuse drops)
  const rain = t > 31.6 && t < 35.2, dep = t > 54.0 && t < 57.6;
  A.drops.forEach((o, i) => { const d = o.userData; if (!(rain || dep)) { o.visible = false; return; }
    const t0 = rain ? 31.6 : 54.0, per = 0.9, ph = ((t - t0) / per + d.s) % 1; const y = L(3.2, rain ? oxG : 0.34 + 0.1, ph);
    o.visible = true; o.position.set(d.x, y, d.z); o.material.color.setHex(rain ? 0xbfe2ff : 0xbab3d8); o.material.emissive.setHex(rain ? 0x3a8cff : 0x6a64a0); o.material.emissiveIntensity = 0.5; fade(o.material, ss(ph, 0, 0.15) * (1 - ss(ph, 0.85, 1)) * (rain ? 1 - ss(t, 34.6, 35.2) : 1 - ss(t, 57.0, 57.6))); });
  if (t > 32.0 && t < 35.6) { L3('O₂ / H₂O', V(-1.5, 2.2, 0.5), {dx: -120, dy: -120, a: ss(t, 32.0, 32.3) * (1 - ss(t, 35.3, 35.6))}); L3('SiO₂', V(2.6, oxG, 1.9), {dx: 90, dy: 130, a: ss(t, 33.6, 33.9) * (1 - ss(t, 35.3, 35.6))}); }
  // mask + UV
  const mIn = ss(t, 37.3, 38.4), mOut = ss(t, 41.0, 41.9);
  A.maskG.visible = mIn > 0.01 && mOut < 0.99; A.maskG.position.y = L(6.5, 2.4, mIn) + 5 * mOut;
  const uv = ss(t, 38.7, 39.0) * (1 - ss(t, 40.3, 40.6)), flick = 0.85 + 0.15 * Math.sin(t * 50);
  A.uv.forEach(o => { o.visible = uv > 0.01; const b = o.userData.b; setBox(o, b[0], b[1], oxG + resG * (1 - develop), 2.4, b[4], b[5]); });
  fade(A.uvM, 0.45 * uv * flick);
  A.uvTop.visible = uv > 0.01; setBox(A.uvTop, -3.0, 3.0, 2.55, 2.9, -2.0, 2.0); fade(A.uvTopM, 0.3 * uv * flick);
  A.resExpM.emissiveIntensity = 1.1 * ss(t, 38.8, 40.0) * (1 - develop);
  if (t > 37.6 && t < 40.6) L3('Mask (the pattern)', V(3.0, 2.5, -1.0), {dx: 60, dy: -150, a: ss(t, 37.8, 38.1) * (1 - ss(t, 40.3, 40.6))});
  if (t > 38.8 && t < 40.6) L3('UV light 193 nm · EUV 13.5 nm', V(-1.35, 1.4, 1.2), {dx: -60, dy: -330, a: ss(t, 38.9, 39.2) * (1 - ss(t, 40.3, 40.6))});
  if (t > 36.6 && t < 38.0) L3('Resist', V(2.6, oxG + resG, 1.9), {dx: 110, dy: 120, a: ss(t, 36.6, 36.9) * (1 - ss(t, 37.7, 38.0))});
  if (t > 40.9 && t < 42.8) L3('Exposed resist washes away', V(-1.35, oxG, 1.5), {dx: -40, dy: 200, a: ss(t, 41.0, 41.3) * (1 - ss(t, 42.5, 42.8))});
  // plasma etch
  const pl = ss(t, 43.3, 43.8) * (1 - ss(t, 45.9, 46.4));
  A.plasma.visible = pl > 0.01; setBox(A.plasma, -3.1, 3.1, oxG + resG + 0.05, oxG + resG + 1.4, -2.1, 2.1); fade(A.plasM, 0.16 * pl * (0.85 + 0.15 * Math.sin(t * 17)));
  A.sparks.forEach(o => { const d = o.userData, ph = ((t * d.sp) + d.ph) % 1; o.visible = pl > 0.01; if (!o.visible) return;
    const inWin = A.cells.some(c => c.win && d.x > c.x0 && d.x < c.x1 && d.z > c.z0 && d.z < c.z1); const floor = inWin ? oxG * (1 - etch) : oxG + resG;
    o.position.set(d.x, L(oxG + resG + 1.4, floor + 0.18, ph), d.z); fade(o.material, 0.9 * pl * (1 - ss(ph, 0.85, 1))); });
  if (t > 43.6 && t < 46.2) L3('Plasma (reactive ions)', V(2.4, oxG + resG + 1.2, 0), {dx: 90, dy: -170, a: ss(t, 43.6, 43.9) * (1 - ss(t, 45.9, 46.2))});
  // implant: reuse sparks as ion streaks (different colour), doped wells grow
  const imp = ss(t, 48.7, 49.0) * (1 - ss(t, 51.6, 52.0));
  if (imp > 0.01) A.sparks.forEach(o => { const d = o.userData, ph = ((t * d.sp * 1.6) + d.ph) % 1; o.visible = true;
    const inWin = A.cells.some(c => c.win && d.x > c.x0 && d.x < c.x1 && d.z > c.z0 && d.z < c.z1);
    o.position.set(d.x, L(3.4, inWin ? 0.15 : oxG + 0.18, ph), d.z); o.material.color.setHex(0xff8a7a); fade(o.material, imp * (1 - ss(ph, 0.85, 1))); });
  else A.sparks.forEach(o => o.material.color.setHex(0xf0b8ff));
  const dz = ss(t, 49.2, 51.8), anneal = ss(t, 52.0, 52.6) * (1 - ss(t, 53.0, 53.7));
  A.doped.forEach(o => { const b = o.userData.b; const depth = 0.72 * dz + 0.12 * ss(t, 52.2, 53.4); setBox(o, b[0] - 0.05 * ss(t, 52.2, 53.4), b[1] + 0.05 * ss(t, 52.2, 53.4), -depth, 0.003, b[4], b[5]); o.visible = depth > 0.01; });
  A.siM.emissiveIntensity = 0.35 * anneal; A.cutM.emissiveIntensity = 0.35 * anneal; A.dopedM.emissiveIntensity = 0.25 + 0.4 * anneal;
  if (t > 48.9 && t < 51.8) L3('Ions: boron · phosphorus · arsenic', V(0, 2.6, 0), {dx: 0, dy: -200, a: ss(t, 48.9, 49.2) * (1 - ss(t, 51.5, 51.8))});
  if (t > 50.4 && t < 53.6) L3('Doped regions', V(1.35, -0.5, 2.0), {dx: 150, dy: 190, a: ss(t, 50.4, 50.7) * (1 - ss(t, 53.3, 53.6))});
  // deposition
  const f1 = ss(t, 54.4, 56.6), f2 = ss(t, 57.0, 58.6);
  A.fill.forEach(o => { const b = o.userData.b; setBox(o, b[0], b[1], 0, OX * f1, b[4], b[5]); });
  setBox(A.film, -3, 3, OX, OX + 0.16 * ss(t, 55.6, 56.8), -2, 2);
  setBox(A.ild, -3, 3, OX + 0.16, OX + 0.16 + 0.22 * f2, -2, 2);
  if (t > 55.0 && t < 57.6) L3('Film: CVD · ALD · PVD', V(-2.6, OX + 0.16, 1.9), {dx: -80, dy: 160, a: ss(t, 55.0, 55.3) * (1 - ss(t, 57.3, 57.6))});
  if (t > 57.6 && t < 59.4) L3('Insulator layer', V(2.6, OX + 0.38, 1.9), {dx: 90, dy: 150, a: ss(t, 57.6, 57.9) * (1 - ss(t, 59.1, 59.4))});
  // repeat & stack
  const base = OX + 0.38;
  A.stack.forEach((g, i) => { const s0 = 59.6 + i * 0.42, u = ss(t, s0, s0 + 0.35); g.visible = u > 0.01; g.position.y = base + i * 0.12 + (1 - u) * 1.2; g.traverse(o => { if (o.material) fade(o.material, u); }); });
  // copper levels
  let y = base + A.stack.length * 0.12;
  A.metal.forEach((g, k) => { const s0 = 65.0 + k * 0.7, u = ss(t, s0, s0 + 0.55); g.visible = u > 0.01; g.position.y = y + (1 - u) * 1.4; y += g.userData.th + 0.02;
    g.traverse(o => { if (o.material && o.material !== A.cuM && o.material !== A.viaM) fade(o.material, u); }); });
  fade(A.cuM, 1); fade(A.viaM, 1);
  // labels on stack & metal
  if (t > 60.2 && t < 64.2) L3('New mask, new layer, again and again', V(2.8, base + 0.8, 1.9), {dx: 60, dy: 230, a: ss(t, 60.2, 60.5) * (1 - ss(t, 63.9, 64.2))});
  if (t > 65.6 && t < 70.0) L3('Copper lines + vias', V(2.6, base + 1.2 + 0.5, 1.6), {dx: 40, dy: -260, a: ss(t, 65.6, 65.9) * (1 - ss(t, 69.7, 70.0))});
  if (t > 66.0 && t < 70.0) L3('Transistors', V(-1.35, -0.2, 2.0), {dx: -90, dy: 190, a: ss(t, 66.0, 66.3) * (1 - ss(t, 69.7, 70.0))});
}

// ======================================================================================
// Lithography in detail (inserted after oxidation). Video time τ:
//   [0, IN0)            story time t = τ
//   [IN0, IN0 + D)      this sequence, local time u = τ − IN0
//   [IN0 + D, …)        story time t = τ − SHIFT (resumes at RES = 43.0, the start of etching)
// Sequence: zoom out of the oxidised patch → resist spin-coat → scanner light path (ArF laser → illuminator slit →
// reticle → projection lens, image shrunk 4× and inverted) → reticle and wafer scan in opposite directions →
// step to the next fields → dive back into one field → patterned light exposes the resist → develop.
const IN0 = 35.8, D = 33.0, RES = 43.0, BK = 3.0,   // BK: the block close-up starts BK s later than first drafted
      SHIFT = IN0 + D - RES;
const vt = t => t >= RES ? t + SHIFT : t;
export const FP = V(48, 1.83, 3.6);                    // optical axis meets the wafer surface here
const FX = 0.297, FZ = 0.234, RED = 4;                 // field on the wafer (26 × 33 mm on a 300 mm wafer, to scale)
const RX = FX * RED, RZ = FZ * RED, SLIT = 0.288;      // reticle field and slit width (at the reticle)
const Y_RET = 5.45, Y_LAS = 6.75;                      // heights above FP
// ---- one chip layout, used everywhere: reticle (4×, inverted), latent image, the block close-up, finished dies.
// Normalised die coords: a → +x, b → +z on the flat wafer (top of screen is −z, so b runs down the screen).
const CHIP = (() => {
  const R = [], add = (a0, a1, b0, b1, big = true) => R.push([a0, a1, b0, b1, big]);
  for (let i = 0; i < 12; i++) { const a = 0.085 + i * 0.075; add(a - 0.022, a + 0.022, 0.025, 0.06, false); add(a - 0.022, a + 0.022, 0.94, 0.975, false); }   // bond pads
  for (let i = 0; i < 10; i++) { const b = 0.11 + i * 0.0866; add(0.025, 0.06, b - 0.022, b + 0.022, false); add(0.94, 0.975, b - 0.022, b + 0.022, false); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {   // 4 CPU cores
    const a0 = 0.1 + i * 0.19, b0 = 0.1 + k * 0.255;
    for (let j = 0; j < 4; j++) add(a0 + 0.015 + j * 0.04, a0 + 0.037 + j * 0.04, b0 + 0.015, b0 + 0.14);
    add(a0 + 0.015, a0 + 0.155, b0 + 0.155, b0 + 0.172);
    for (const q of [0.015, 0.075, 0.12]) add(a0 + q, a0 + q + 0.035, b0 + 0.19, b0 + 0.225);
  }
  for (let j = 0; j < 6; j++) add(0.1, 0.46, 0.64 + j * 0.045, 0.664 + j * 0.045);            // cache
  for (let c = 0; c < 4; c++) for (let r = 0; r < 5; r++) add(0.52 + c * 0.095, 0.595 + c * 0.095, 0.1 + r * 0.09, 0.17 + r * 0.09);   // GPU array
  for (let j = 0; j < 3; j++) add(0.52 + j * 0.12, 0.59 + j * 0.12, 0.64, 0.9);                // I/O blocks
  for (let j = 0; j < 4; j++) add(0.86, 0.9, 0.64 + j * 0.07, 0.68 + j * 0.07);
  add(0.477, 0.497, 0.1, 0.9); add(0.1, 0.477, 0.603, 0.618); add(0.497, 0.9, 0.603, 0.618);  // bus
  return R;
})();
const REGION = [0.103, 0.283, 0.21, 0.33];   // the patch that becomes the block close-up (aspect 1.5, like the block)
const DS = 0.105;                             // die size on the wafer in the scanner scene (4 dies per field)
const DIE_C = [[-FX / 4, -FZ / 4], [FX / 4, -FZ / 4], [-FX / 4, FZ / 4], [FX / 4, FZ / 4]];
const DIVE_DIE = 0;                           // the die the camera dives into
function blockCells() {   // CHIP ∩ REGION mapped onto the block (x −3..3, z −2..2), tiled into rects
  const [ra0, ra1, rb0, rb1] = REGION, mx = a => -3 + (a - ra0) / (ra1 - ra0) * 6, mz = b => -2 + (b - rb0) / (rb1 - rb0) * 4;
  const wins = [];
  for (const [a0, a1, b0, b1] of CHIP) { const x0 = mx(Math.max(a0, ra0)), x1 = mx(Math.min(a1, ra1)), z0 = mz(Math.max(b0, rb0)), z1 = mz(Math.min(b1, rb1));
    if (x1 - x0 > 0.15 && z1 - z0 > 0.15) wins.push([x0, x1, z0, z1]); }
  const xs = [...new Set([-3, 3, ...wins.flatMap(w => [w[0], w[1]])])].sort((a, b) => a - b), zs = [...new Set([-2, 2, ...wins.flatMap(w => [w[2], w[3]])])].sort((a, b) => a - b);
  const cells = [];
  for (let j = 0; j < zs.length - 1; j++) { let run = null;
    for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2, win = wins.some(w => cx > w[0] && cx < w[1] && cz > w[2] && cz < w[3]);
      if (run && run.win === win) run.x1 = xs[i + 1]; else { run = {x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1], win}; cells.push(run); } } }
  return cells;
}
function rectGeo(rects, plane) {   // merged quads; plane 'xz' (normal +y) or 'xy' (normal +z)
  const pos = [];
  for (const [x0, x1, c0, c1] of rects) { const q = plane === 'xz' ? [[x0, 0, c0], [x1, 0, c0], [x1, 0, c1], [x0, 0, c1]] : [[x0, c0, 0], [x1, c0, 0], [x1, c1, 0], [x0, c1, 0]];
    for (const k of plane === 'xz' ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }   // front faces +y / +z
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function chipGeoXY(size) { return rectGeo(CHIP.map(([a0, a1, b0, b1]) => [(a0 - 0.5) * size, (a1 - 0.5) * size, -(b1 - 0.5) * size, -(b0 - 0.5) * size]), 'xy'); }   // die face +z, b down = −y
function regionQ(size) { const [a0, a1, b0, b1] = REGION; return WAFER_C.clone().add(V(((a0 + a1) / 2 - 0.5) * size, -((b0 + b1) / 2 - 0.5) * size, 0.0385)); }
function regionD(size, fov = 35) { return (REGION[1] - REGION[0]) * size / (0.9 * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 1080 / 1920); }
function frameGroup(parent, w, h, t, mat) { const g = new THREE.Group(); parent.add(g);
  for (const [x, y, fw, fh] of [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [w / 2, 0, t, h], [-w / 2, 0, t, h]]) mesh(new THREE.PlaneGeometry(fw, fh), mat, g, V(x, y, 0)); return g; }
// reticle windows: for each of the 4 dies in the field, each chip rect → wafer rect → reticle rect (× −4)
const WIN = [];
DIE_C.forEach(([cx, cz], di) => CHIP.forEach(([a0, a1, b0, b1, big]) => {
  const wx0 = cx + (a0 - 0.5) * DS, wx1 = cx + (a1 - 0.5) * DS, wz0 = cz + (b0 - 0.5) * DS, wz1 = cz + (b1 - 0.5) * DS;
  WIN.push([-wx1 * RED, -wx0 * RED, -wz1 * RED, -wz0 * RED, big, di]);
}));
function frustum(mat, parent) { const g = new THREE.BoxGeometry(1, 1, 1); g.userData.orig = g.attributes.position.array.slice(); return mesh(g, mat, parent); }
function setFrustum(o, yT, t, yB, b) {   // t, b = [x0, x1, z0, z1] world rects at heights yT (top) and yB (bottom)
  const p = o.geometry.attributes.position, O = o.geometry.userData.orig;
  for (let i = 0; i < p.count; i++) { const top = O[i * 3 + 1] > 0, r = top ? t : b, sx = O[i * 3] > 0, sz = O[i * 3 + 2] > 0;
    p.setXYZ(i, sx ? r[1] : r[0], top ? yT : yB, sz ? r[3] : r[2]); }
  p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere(); o.visible = true;
}

function buildLitho(S, A) {
  const g = A.lit = new THREE.Group(); S.add(g);
  const metal = MAT(0x8d949e, {rough: 0.35, metal: 0.85}), dark = MAT(0x2a2d33, {rough: 0.5, metal: 0.4});
  // spin coater
  A.chuck = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 40), dark, g);
  A.cupM = MAT(0x3a3f47, {rough: 0.3, metal: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide});
  A.cup = mesh(lathe([[1.6, 0], [1.75, 0.05], [1.8, 0.55], [1.55, 0.7], [1.5, 0.66], [1.68, 0.52], [1.62, 0.08], [0.6, 0.05]]), A.cupM, g);
  A.nozzle = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 16), metal, g);
  A.resM = MAT(0xe9b23a, {rough: 0.3, metal: 0.05, emissive: 0x9a6bff, ei: 0});
  A.resDisc = mesh(new THREE.CylinderGeometry(1, 1, 0.014, 96), A.resM, g);
  A.drop = mesh(new THREE.SphereGeometry(0.12, 20, 14), MAT(0xf0bb40, {rough: 0.2}), g);
  const r = rng(404); A.fling = Array.from({length: 26}, () => { const o = mesh(new THREE.SphereGeometry(0.03, 10, 8), MAT(0xf0bb40, {rough: 0.2}), g); o.userData = {a: r() * TAU, ph: r()}; return o; });
  // scanner: stage, projection lens (cut away), reticle, illuminator, laser
  A.stage = mesh(new THREE.BoxGeometry(3.6, 0.35, 3.0), MAT(0x30343b, {rough: 0.4, metal: 0.5}), g);
  A.stageTop = mesh(new THREE.BoxGeometry(3.0, 0.04, 2.6), MAT(0x4a5059, {rough: 0.25, metal: 0.7}), g);
  A.optics = new THREE.Group(); g.add(A.optics);
  const glassM = MAT(0xcfe3ff, {rough: 0.05, metal: 0.1, transparent: true, opacity: 0.11}); A.glassM = glassM;
  const barrelM = MAT(0x7a828d, {rough: 0.35, metal: 0.8, side: THREE.DoubleSide}); A.barrelM = barrelM;
  mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.6, 48, 1, true, Math.PI * 0.5, Math.PI), barrelM, A.optics, V(0, 2.75, 0));     // back half only
  for (const y of [0.95, 4.55]) { const o = mesh(new THREE.TorusGeometry(1.15, y < 1 ? 0.035 : 0.07, 10, 48), metal, A.optics, V(0, y, 0)); o.rotation.x = Math.PI / 2; }
  [[1.05, 1.2, 0.95], [1.6, 0.9, 0.8], [2.25, 0.75, 0.6], [3.0, 1.0, 0.85], [3.75, 1.05, 1.0]].forEach(([y, rr, th]) => {
    const o = mesh(new THREE.SphereGeometry(1, 40, 14), glassM, A.optics, V(0, y, 0)); o.scale.set(rr * 0.98, 0.13 * th, rr * 0.98); });
  A.retG = new THREE.Group(); A.optics.add(A.retG);
  A.retPlate = mesh(new THREE.BoxGeometry(RX + 0.5, 0.07, RZ + 0.45), MAT(0xdde8f5, {rough: 0.05, transparent: true, opacity: 0.3}), A.retG, V(0, Y_RET, 0));
  A.chrome = mesh(new THREE.BoxGeometry(RX, 0.012, RZ), MAT(0x1d2026, {rough: 0.25, metal: 0.8}), A.retG, V(0, Y_RET + 0.041, 0));
  A.winOff = MAT(0xd8e6f6, {rough: 0.1}); A.winOn = MAT(0xeadcff, {rough: 0.1, emissive: 0xb48cff, ei: 1.4});
  A.wins = WIN.map(([x0, x1, z0, z1]) => mesh(new THREE.BoxGeometry(x1 - x0, 0.006, z1 - z0), A.winOff, A.retG, V((x0 + x1) / 2, Y_RET + 0.05, (z0 + z1) / 2)));
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.16, 0.12, RZ + 0.7), metal, A.optics, V(s * (RX / 2 + 0.55), Y_RET, 0));   // reticle stage rails
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.6, 32, 1, true, Math.PI * 0.5, Math.PI), barrelM, A.optics, V(0, 6.2, 0));           // illuminator
  for (const y of [6.0, 6.35]) { const o = mesh(new THREE.SphereGeometry(1, 28, 10), glassM, A.optics, V(0, y, 0)); o.scale.set(0.5, 0.07, 0.5); }
  A.mirror = mesh(new THREE.BoxGeometry(0.5, 0.03, 0.5), MAT(0xe8eef6, {rough: 0.03, metal: 1}), A.optics, V(0, Y_LAS, 0)); A.mirror.rotation.z = Math.PI / 4;
  A.laser = mesh(new THREE.BoxGeometry(1.6, 0.7, 0.8), MAT(0x23262c, {rough: 0.45, metal: 0.3}), A.optics, V(3.4, Y_LAS, 0));
  mesh(new THREE.BoxGeometry(0.06, 0.3, 0.3), MAT(0x9b6bff, {rough: 0.3, emissive: 0x9b6bff, ei: 1.2}), A.optics, V(2.58, Y_LAS, 0));
  // light
  A.beamM = GLOW(0xa47bff, 0.55); A.beamIn = mesh(new THREE.BoxGeometry(1, 1, 1), A.beamM, A.optics);
  A.slitM = GLOW(0xa47bff, 0.4); A.slit = frustum(A.slitM, A.optics);
  A.coneM = GLOW(0x9b6bff, 0.14); A.cone = frustum(A.coneM, A.optics);
  A.rayM = GLOW(0xc4a6ff, 0.3); A.rays = WIN.map(w => w[4] ? frustum(A.rayM, A.optics) : null);
  A.spotM = GLOW(0xd9c6ff, 0.9);
  // latent image on the wafer: the centre field's windows, then other fields
  A.latG = new THREE.Group(); g.add(A.latG);
  A.latM = GLOW(0x9a60ff, 0.8);
  // latent image: one merged mesh per reticle column band, so the scan can reveal it band by band
  A.latBands = [];
  const NB = 24;
  for (let k = 0; k < NB; k++) {
    const f0 = -RX / 2 + k * RX / NB, f1 = f0 + RX / NB;   // band in reticle x
    const rects = WIN.filter(w => { const c = (w[0] + w[1]) / 2; return c >= f0 && c < f1; }).map(([x0, x1, z0, z1]) => [-x1 / RED, -x0 / RED, -z1 / RED, -z0 / RED]);
    const o = mesh(rectGeo(rects, 'xz'), A.latM, A.latG); o.userData.f = (f0 + f1) / 2; A.latBands.push(o);
  }
  A.fields = [];
  const fM = GLOW(0xa070ff, 0.5); A.fieldM = fM;
  const rows = [];
  for (let k = -6; k <= 6; k++) { const row = []; for (let i = -5; i <= 5; i++) { const x = i * FX, z = k * FZ;
    if (Math.hypot(Math.abs(x) + FX / 2, Math.abs(z) + FZ / 2) > 1.33 || (i === 0 && k === 0)) continue; row.push([x, z]); } rows.push(k % 2 ? row.reverse() : row); }
  const fieldGeo = rectGeo(DIE_C.map(([cx, cz]) => [cx - DS / 2, cx + DS / 2, cz - DS / 2, cz + DS / 2]), 'xz');
  rows.flat().forEach(([x, z], n, arr) => { const o = mesh(fieldGeo, fM, A.latG, V(x, 0, z)); o.userData = {x, z, k: n / arr.length}; A.fields.push(o); });
  // frames: one die, and the patch that becomes the block (flat on the wafer; reused upright on the finished wafer)
  A.frameDM = GLOW(0xffb04a, 1); A.frameD = frameGroup(S, DS, DS, DS * 0.012, A.frameDM);
  const [ra0, ra1, rb0, rb1] = REGION; A.frameRM = GLOW(0xffb04a, 1); A.frameR = frameGroup(S, (ra1 - ra0) * DS, (rb1 - rb0) * DS, DS * 0.004, A.frameRM);
  // close-up: developer puddle and aerial image
  A.devM = MAT(0x5fd3c8, {rough: 0.05, transparent: true, opacity: 0.45});
  A.dev = boxAt(A.block, A.devM, -3, 3, 0, 0.1, -2, 2);
  A.hideL = [A.frameD, A.frameR];
}

function hideAll(A) { for (const g of [A.gA, A.gB, A.gC, A.gD, A.lump, A.ingot, A.wafer, A.frame, A.dieGroup, A.probe, A.pkg, A.die, A.lit, A.frameD, A.frameR, ...A.polyChunks]) g.visible = false; }

// ---- camera for the inserted sequence
const KL = [   // main world, offsets from FP
  [7.4, [3.4, 5.6, 9.2], [0, 0.1, 0], 40], [9.0, [9.4, 7.4, 29.5], [1.4, 4.9, 0], 40], [10.9, [7.6, 7.8, 28.0], [1.4, 5.0, 0], 40],
  [12.7, [2.8, 7.8, 7.6], [0.2, 5.0, 0], 40], [14.7, [11.6, 3.8, 4.6], [0, 3.0, 0], 40], [16.8, [3.8, 2.0, 5.8], [0, 0.6, 0], 40],
  [19.0, [-5.0, 3.4, 7.4], [0, 0.3, 0], 40], [21.4, [1.4, 5.8, 6.8], [0, 0, 0], 40],
];
function camLitho(u, cam) {
  const W2 = (p) => [FP.x + p[0], FP.y + p[1], FP.z + p[2]];
  let P, world = 'main';
  if (u < 1.0) {   // block: from the 3/4 view to straight down
    world = 'block'; const A0 = samplePath(KB, IN0); pullBack(A0, 1.9, 35); const k = sm(u / 1.0);
    const top = [0, 18.8, 0.001];
    P = {pos: A0.pos.map((v, i) => L(v, top[i], k)), tgt: A0.tgt.map(v => L(v, 0, k)), fov: 35};
    const ub = 1 - ss(u, 0.2, 0.95); cam.up.set(0, ub, -(1 - ub)).normalize();
  } else if (u < 2.2) {   // wafer face-on, zooming out
    const k = sm(lin(u, 1.0, 2.2)), d = 0.784 * Math.pow(8.3 / 0.784, k), tg = ZOOM_Q.clone().lerp(WAFER_C, sm(lin(u, 1.2, 2.1)));
    P = {pos: [tg.x, tg.y, tg.z + d], tgt: [tg.x, tg.y, tg.z], fov: 35}; cam.up.set(0, 1, 0);
  } else if (u < 7.4) {
    const k = sm(lin(u, 2.2, 3.6)), a = (u - 3.6) * 0.12;
    const p1 = W2([3.4, 5.6, 9.2]), t1 = W2([0, 0.1, 0]);
    const p0 = [WAFER_C.x, WAFER_C.y, WAFER_C.z + 8.3], t0 = [WAFER_C.x, WAFER_C.y, WAFER_C.z];
    const rot = (p) => { const dx = p[0] - FP.x, dz = p[2] - FP.z, c = Math.cos(a * 0.6), s = Math.sin(a * 0.6); return [FP.x + dx * c + dz * s, p[1], FP.z - dx * s + dz * c]; };
    const p1r = u > 3.6 ? rot(p1) : p1;
    P = {pos: p0.map((v, i) => L(v, p1r[i], k)), tgt: t0.map((v, i) => L(v, t1[i], k)), fov: L(35, 40, k)}; cam.up.set(0, 1, 0);
  } else if (u < 21.6) {
    const keys = KL.map(([t, p, q, f]) => [t, W2(p), W2(q), f]);
    if (u < 9.0) { // start key = where the spin-coat orbit ended
      const a = (7.4 - 3.6) * 0.12 * 0.6, c = Math.cos(a), s = Math.sin(a); keys[0][1] = [FP.x + 3.4 * c + 9.2 * s, FP.y + 5.6, FP.z - 3.4 * s + 9.2 * c];
    }
    P = samplePath(keys, u); cam.up.set(0, 1, 0);
  } else if (u < 23.4 + BK) {   // straight down: the field (4 chips) → one chip → the patch that becomes the block
    const [dx, dz] = DIE_C[DIVE_DIE], [ra0, ra1, rb0, rb1] = REGION;
    const rq = [dx + ((ra0 + ra1) / 2 - 0.5) * DS, dz + ((rb0 + rb1) / 2 - 0.5) * DS];
    const dF = 1.45, dDie = 0.52, dReg = regionD(DS);
    const kD = sm(lin(u, 23.4, 24.3)), kR = lin(u, 25.4, 26.4);
    let d = dF, cx = 0, cz = 0;
    if (u > 23.4) { d = dF * Math.pow(dDie / dF, kD); cx = dx * kD; cz = dz * kD; }
    if (u > 25.4) { const e = sm(kR); d = dDie * Math.pow(dReg / dDie, e); cx = L(dx, rq[0], sm(lin(u, 25.4, 26.1))); cz = L(dz, rq[1], sm(lin(u, 25.4, 26.1))); }
    const to = [FP.x + cx, FP.y + d, FP.z + cz + 0.0001], from = [FP.x + 1.4, FP.y + 5.8, FP.z + 6.8], kk = sm(lin(u, 21.6, 22.8));
    P = {pos: u < 22.8 ? from.map((v, i) => L(v, to[i], kk)) : to, tgt: [FP.x + cx, FP.y, FP.z + cz], fov: L(40, 35, sm(lin(u, 21.6, 22.8)))};
    const ub = 1 - ss(u, 21.8, 22.8); cam.up.set(0, ub, -(1 - ub)).normalize();
  } else {   // block: top-down → 3/4, ending where the etch section's camera starts
    const v = u - BK;
    world = 'block'; const k = sm(lin(v, 23.45, 24.9));
    const E = samplePath(KB, RES); pullBack(E, 1.9, 35);
    const top = [0, 18.8, 0.001];
    P = {pos: top.map((q, i) => L(q, E.pos[i], k)), tgt: [0, 0, 0].map((q, i) => L(q, E.tgt[i], k)), fov: 35};
    if (v < 23.45) P.pos = top;
    const ub = ss(v, 23.5, 24.8); cam.up.set(0, ub, -(1 - ub)).normalize();
  }
  cam.fov = P.fov; cam.setViewOffset(1080, 1920, 0, 170, 1080, 1920); cam.position.set(...P.pos); cam.lookAt(V(...P.tgt)); cam.updateProjectionMatrix();
  return world;
}

function blockLitho(u, A, labels, L3) {   // close-up on the block: patterned light, then developer
  const win = (a, b, d = 0.3) => ss(u, a, a + d) * (1 - ss(u, b - d, b));
  blockApply(RES - 0.05, A, () => {});
  const OX = 0.34, RS = 0.26, exp = ss(u, 25.0, 26.6), dev = ss(u, 27.6, 28.8);
  A.cells.forEach((c, i) => { const top = c.win ? RS * (1 - dev) : RS; setBox(A.res[i], c.x0, c.x1, OX, OX + top + 1e-4, c.z0, c.z1); A.res[i].visible = top > 1e-3; });
  A.resExpM.emissiveIntensity = 1.1 * exp * (1 - dev);
  const beam = ss(u, 24.6, 25.1) * (1 - ss(u, 26.8, 27.3)), fl = 0.88 + 0.12 * Math.sin(u * 47);
  A.uv.forEach(o => { const b = o.userData.b; o.visible = beam > 0.01; setBox(o, b[0], b[1], OX + RS, 4.5, b[4], b[5]); });
  fade(A.uvM, 0.5 * beam * fl);
  A.uvTop.visible = false; A.maskG.visible = false;
  const pd = ss(u, 27.1, 27.6) * (1 - ss(u, 28.7, 29.3));
  A.dev.visible = pd > 0.01; setBox(A.dev, -3, 3, OX, OX + RS + 0.12, -2, 2); fade(A.devM, pd);
  L3('Patterned light reaches the resist', V(-1.35, OX + RS + 2.2, 0.8), {dx: -40, dy: -200, a: win(24.8, 27.0)});
  L3('Exposed resist turns soluble', V(1.35, OX + RS, 1.6), {dx: 120, dy: 190, a: win(25.8, 27.4)});
  L3('Developer', V(2.4, OX + RS + 0.12, 1.9), {dx: 110, dy: 150, a: win(27.3, 28.9)});
  L3('Resist pattern = the reticle pattern, ¼ size', V(-1.35, OX, 1.4), {dx: -30, dy: 210, a: win(28.9, 30.2)});
  return labels;
}

// ---- state for the inserted sequence
function applyLitho(u, A, ctx) {
  const labels = [], L3 = (text, p, o = {}) => labels.push({text, p, ...o});
  const nop = () => {};
  hideAll(A);
  const win = (a, b, d = 0.3) => ss(u, a, a + d) * (1 - ss(u, b - d, b));
  if (u < 1.0) { blockApply(IN0 - 0.01, A, nop); A.dev.visible = false; return labels; }
  if (u >= 23.4 + BK) return blockLitho(u - BK, A, labels, L3);
  A.dev.visible = false;
  // ---- main world
  const lit = A.lit; lit.visible = true; A.wafer.visible = true;
  const flat = ss(u, 2.2, 3.4), spin = ss(u, 3.4, 4.2) * (1 - ss(u, 7.0, 7.6));
  const spinA = (u - 3.4) * 9 * spin;   // radians, looks fast without strobing too much
  // wafer pose
  const wPos = WAFER_C.clone().lerp(V(FP.x, FP.y - 0.025 + 0.0, FP.z), flat);
  // stage motion (scan and step), relative offsets on the wafer plane
  const rOff = L(-(RX / 2 + SLIT / 2), RX / 2 + SLIT / 2, sm(lin(u, 11.2, 19.0)));    // reticle offset along x
  let wx = 0, wz = 0;
  if (u > 9.0 && u < 19.4) wx = -rOff / RED * ss(u, 9.0, 11.2) * (1 - ss(u, 19.0, 19.4));
  const stepK = lin(u, 19.4, 21.2); let curField = null;
  if (u >= 19.4 && u < 21.6) { const n = A.fields.length, idx = Math.min(n - 1, Math.floor(stepK * n)); curField = A.fields[idx].userData;
    const back = ss(u, 21.2, 21.6); wx = -curField.x * (1 - back); wz = -curField.z * (1 - back); }
  wPos.x += wx; wPos.z += wz;
  A.wafer.position.copy(wPos);
  A.wafer.rotation.set(-Math.PI / 2 * flat, spinA, 0, 'YXZ');
  const tint = new THREE.Color(0x4d68c9);
  A.waferM.color.setHex(COL.wafer1).lerp(tint, 0.75); A.waferM.roughness = 0.08; A.waferM.metalness = 0.6; fade(A.waferM, 1);
  if (u < 2.2) { A.frame.visible = true; A.frame.position.copy(ZOOM_Q).add(V(0, 0, 0.012)); A.frame.rotation.set(0, 0, 0); fade(A.frameM, 1 - ss(u, 1.5, 2.1)); }
  // spin coater
  const coat = ss(u, 2.8, 3.3) * (1 - ss(u, 7.4, 8.2));
  A.chuck.visible = flat > 0.2; A.chuck.position.set(FP.x + wx, FP.y - 0.2 - (1 - flat) * 0.4, FP.z + wz); A.chuck.rotation.y = spinA;
  A.cup.visible = coat > 0.01; A.cup.position.set(FP.x, FP.y - 0.45 - 1.2 * (1 - coat), FP.z); fade(A.cupM, coat);
  const nz = ss(u, 3.2, 3.8) * (1 - ss(u, 4.9, 5.5)); A.nozzle.visible = nz > 0.01; A.nozzle.position.set(FP.x, FP.y + 0.9 + 1.2 + 2.6 * (1 - nz), FP.z);
  const dropK = lin(u, 3.9, 4.4); A.drop.visible = u > 3.9 && u < 4.6; A.drop.position.set(FP.x, FP.y + 0.9 - 0.85 * dropK * dropK, FP.z); A.drop.scale.set(1, 1 + 0.4 * dropK, 1);
  const rr = L(0.15, 1.35, ss(u, 4.35, 6.2));
  A.resDisc.visible = u > 4.35; A.resDisc.scale.set(rr, 1, rr); A.resDisc.position.set(wPos.x, FP.y + 0.003, wPos.z);
  A.resM.emissiveIntensity = 0;
  A.fling.forEach(o => { const d = o.userData, ph = (u * 1.6 + d.ph) % 1, on = u > 4.8 && u < 7.0; o.visible = on && rr > 1.2;
    const rad = 1.35 + ph * 0.5, a = d.a + spinA * 0.2; o.position.set(FP.x + Math.cos(a) * rad, FP.y + 0.04 + ph * 0.25 - ph * ph * 0.5, FP.z + Math.sin(a) * rad); });
  L3('Resist drop', V(FP.x, FP.y + 0.9, FP.z), {dx: 180, dy: -150, a: win(3.8, 5.0)});
  L3('Spinning fast spreads a thin, even film', V(FP.x + 1.0, FP.y + 0.02, FP.z + 0.8), {dx: 60, dy: 190, a: win(5.2, 7.4)});
  // scanner
  const sc = ss(u, 7.4, 8.8) * (1 - ss(u, 21.4, 22.3));
  A.stage.visible = A.stageTop.visible = ss(u, 7.0, 7.8) > 0.01;
  A.stage.position.set(FP.x + wx, FP.y - 0.42 - (1 - ss(u, 7.0, 7.8)) * 3, FP.z + wz); A.stageTop.position.set(A.stage.position.x, A.stage.position.y + 0.19, A.stage.position.z);
  A.optics.visible = sc > 0.01; A.optics.position.set(FP.x, FP.y + 7 * (1 - ss(u, 7.4, 8.8)) + 8 * ss(u, 21.4, 22.3), FP.z);
  fade(A.glassM, sc); fade(A.barrelM, sc);
  A.retG.position.x = rOff;
  const light = ss(u, 9.0, 9.6) * (1 - ss(u, 19.0, 19.3)), fl = 0.9 + 0.1 * Math.sin(u * 53);
  const oy = A.optics.position.y - FP.y;   // optics y offset
  // laser → mirror → illuminator → slit
  A.beamIn.visible = light > 0.01; A.beamIn.scale.set(lin(u, 9.0, 9.6) * 2.55 + 1e-3, 0.18, 0.18); A.beamIn.position.set(2.58 - A.beamIn.scale.x / 2, Y_LAS, 0); fade(A.beamM, light * fl);
  const down = ss(u, 9.5, 10.3);
  if (down > 0.01 && light > 0.01) setFrustum(A.slit, Y_LAS, [-0.09, 0.09, -0.09, 0.09], L(Y_LAS, Y_RET + 0.06, down), [-SLIT / 2, SLIT / 2, -RZ / 2, RZ / 2]); else A.slit.visible = false;
  fade(A.slitM, light * fl * 0.9);
  // through the reticle: only the clear windows inside the slit pass light; the lens inverts and shrinks the image 4×
  const below = ss(u, 10.2, 11.2) * light, yB = 0.004 - oy;   // wafer surface in optics-local y
  let any = false;
  WIN.forEach(([x0, x1, z0, z1], i) => {
    const a0 = Math.max(x0 + rOff, -SLIT / 2), a1 = Math.min(x1 + rOff, SLIT / 2), on = a1 > a0 && below > 0.01;
    A.wins[i].material = on ? A.winOn : A.winOff;
    if (!A.rays[i]) return;
    if (!on) { A.rays[i].visible = false; return; } any = true;
    const yE = L(Y_RET, yB, below);
    const bot = [-a1 / RED, -a0 / RED, -z1 / RED, -z0 / RED];
    const k = below; const tb = [L(a0, bot[0], 0), L(a1, bot[1], 0), z0, z1];
    // grow downward: interpolate bottom rect along the ray
    const s = (Y_RET - yE) / (Y_RET - yB); const mid = [L(a0, -a0 / RED, s), L(a1, -a1 / RED, s), L(z0, -z0 / RED, s), L(z1, -z1 / RED, s)];
    setFrustum(A.rays[i], Y_RET - 0.01, [a0, a1, z0, z1], yE, [Math.min(mid[0], mid[1]), Math.max(mid[0], mid[1]), Math.min(mid[2], mid[3]), Math.max(mid[2], mid[3])]);
  });
  fade(A.rayM, fl * 0.9);
  if (below > 0.01) setFrustum(A.cone, Y_RET - 0.02, [-SLIT / 2, SLIT / 2, -RZ / 2, RZ / 2], L(Y_RET, yB, below), [-SLIT / 2 / RED, SLIT / 2 / RED, -RZ / 2 / RED, RZ / 2 / RED]); else A.cone.visible = false;
  fade(A.coneM, light);
  // latent image
  A.latG.visible = u > 10.5; A.latG.position.set(wPos.x, FP.y + 0.012, wPos.z);
  A.latBands.forEach(o => { const f = o.userData.f; o.visible = (rOff + f) > -SLIT / 2 && u > 11.0; });
  fade(A.latM, 1 - 0.3 * ss(u, 19.4, 20.0));
  A.fields.forEach(o => { o.visible = u >= 19.4 && stepK >= o.userData.k; });
  fade(A.fieldM, 0.5);
  if (curField && u < 21.2) {   // flash for each stepped field
    setFrustum(A.cone, Y_RET - 0.02, [-RX / 2, RX / 2, -RZ / 2, RZ / 2], yB, [-FX / 2, FX / 2, -FZ / 2, FZ / 2]); fade(A.coneM, 0.9 + 0.6 * Math.sin(u * 140));
  }
  // dive frame
  const [ddx, ddz] = DIE_C[DIVE_DIE], [ra0, ra1, rb0, rb1] = REGION;
  const rqx = ddx + ((ra0 + ra1) / 2 - 0.5) * DS, rqz = ddz + ((rb0 + rb1) / 2 - 0.5) * DS;
  if (u > 23.2 && u < 25.9) { A.frameD.visible = true; A.frameD.position.set(FP.x + ddx, FP.y + 0.0125, FP.z + ddz); A.frameD.rotation.set(-Math.PI / 2, 0, 0); A.frameD.scale.setScalar(1); fade(A.frameDM, ss(u, 23.2, 23.5) * (1 - ss(u, 25.4, 25.9))); }
  if (u > 24.9) { A.frameR.visible = true; A.frameR.position.set(FP.x + rqx, FP.y + 0.013, FP.z + rqz); A.frameR.rotation.set(-Math.PI / 2, 0, 0); A.frameR.scale.setScalar(1); fade(A.frameRM, ss(u, 24.9, 25.3)); }
  L3('Each exposure field holds 4 chips', V(FP.x + FX / 2, FP.y, FP.z - FZ / 2), {dx: 90, dy: -150, a: win(22.8, 23.7)});
  L3('One chip: the reticle pattern at ¼ size', V(FP.x + ddx + DS / 2, FP.y, FP.z + ddz + DS / 2), {dx: 40, dy: 240, a: win(24.0, 25.3)});
  L3('CPU core', V(FP.x + ddx + (0.19 - 0.5) * DS, FP.y, FP.z + ddz + (0.1 - 0.5) * DS), {dx: -80, dy: -180, a: win(24.1, 25.2)});
  L3('GPU', V(FP.x + ddx + (0.71 - 0.5) * DS, FP.y, FP.z + ddz + (0.1 - 0.5) * DS), {dx: 60, dy: -180, a: win(24.1, 25.2)});
  L3('Cache', V(FP.x + ddx + (0.28 - 0.5) * DS, FP.y, FP.z + ddz + (0.9 - 0.5) * DS), {dx: -60, dy: 170, a: win(24.1, 25.2)});
  // labels
  const OP = (x, y, z) => V(FP.x + x, A.optics.position.y + y, FP.z + z);
  L3('ArF laser · deep UV, 193 nm', OP(3.4, Y_LAS + 0.35, 0), {dx: 60, dy: -90, a: win(9.2, 11.6)});
  L3('Illuminator: even light in a narrow slit', OP(0.5, 6.2, 0), {dx: -200, dy: 70, a: win(9.9, 12.0)});
  L3('Reticle: the pattern at 4× size', OP(RX / 2 + rOff, Y_RET, RZ / 2), {dx: 170, dy: 120, a: win(10.6, 12.6)});
  L3('Projection lens: image shrunk 4×', OP(1.1, 2.4, 0.3), {dx: 150, dy: 60, a: win(12.0, 15.2)});
  L3('Patterned light lands on the resist', V(FP.x, FP.y + 0.02, FP.z), {dx: -180, dy: 200, a: win(14.6, 17.0)});
  L3('Reticle slides through the slit…', OP(-RX / 2 + rOff, Y_RET, RZ / 2), {dx: -150, dy: 150, a: win(12.8, 14.6)});
  L3('…while the wafer moves ¼ as far, the other way', V(FP.x + wx, FP.y, FP.z + 1.3), {dx: 120, dy: 200, a: win(16.6, 19.0)});
  L3('EUV, 13.5 nm: mirrors instead of lenses', V(wPos.x - 0.8, FP.y, wPos.z + 0.6), {dx: 60, dy: 230, a: win(19.6, 21.4)});
  return labels;
}

// ---- public API in video time
export function camera(tau, cam) { return tau < IN0 ? cameraS(tau, cam) : tau < IN0 + D ? camLitho(tau - IN0, cam) : cameraS(tau - SHIFT, cam); }
export function apply(tau, A, ctx) {
  if (tau >= IN0 && tau < IN0 + D) return applyLitho(tau - IN0, A, ctx);
  A.dev.visible = false; A.frame.rotation.set(0, 0, 0);
  return applyS(tau < IN0 ? tau : tau - SHIFT, A, ctx);
}
export const END_T_V = vt(END_T), DURATION = vt(END_T) + 4.0;
export const CUTS = [CUT_IN, IN0 + 1.0, IN0 + 23.4 + BK, vt(CUT_OUT)];
const S6 = {n: 6, name: 'Photolithography', t: IN0 + 0.2, out: 'A resist pattern on the oxide', outAt: IN0 + 28.6 + BK,
  facts: [['A light-sensitive resist is spun on', IN0 + 3.6], ['A scanner projects the reticle pattern', IN0 + 9.2], ['The lens shrinks the image 4× as it lands', IN0 + 12.4],
    ['Field after field, across the whole wafer', IN0 + 19.2], ['Each field holds 4 copies of the chip', IN0 + 22.8], ['Exposed resist dissolves in developer', IN0 + 25.2 + BK]]};
export const STEPS = STEPS_S.map(s => s.n === 6 ? {...S6, inp: s.inp} : {...s, t: vt(s.t), facts: s.facts.map(([a, b]) => [a, vt(b)])});
STEPS.forEach((s, i) => { s.end = i < STEPS.length - 1 ? STEPS[i + 1].t : END_T_V; });
