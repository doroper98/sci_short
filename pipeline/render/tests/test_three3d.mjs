// 3D 층(2026-12-14 사용자: "파이프라인에 threejs를 정식으로 추가 하고"). three3d.mjs 는 브라우저 없이 three.js 장면을 그린다.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStage} from '../stage.mjs';
import {THREE, drawThree, mat, glowMat} from '../three3d.mjs';

function setup() {
  const st = createStage(), sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat('#C9B48A')));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 12), glowMat('#FFB060', 2));
  glow.position.set(0, 1.1, 0); sc.add(glow);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(1.5, 1.5, 6); cam.lookAt(0, 0.3, 0);
  st.ctx.fillStyle = '#101010'; st.ctx.fillRect(0, 0, st.W, st.H);
  return {st, sc, cam, glow};
}
const px = (st, x, y) => Array.from(st.ctx.getImageData(x, y, 1, 1).data);

test('draws the mesh over the 2D background and leaves the rest alone', () => {
  const {st, sc, cam} = setup();
  const v = drawThree(st, sc, cam), c = v.project(new THREE.Vector3(0, 0, 0));
  assert.ok(c.ok && c.x > 400 && c.x < 700 && c.y > 800 && c.y < 1200);
  const mid = px(st, Math.round(c.x), Math.round(c.y));
  assert.ok(mid[0] > 80 && mid[0] > mid[2], `box colour ${mid}`);
  assert.deepEqual(px(st, 20, 20), [16, 16, 16, 255]);
});

test('glowing (additive) material marks the HDR gain map; matte does not', () => {
  const {st, sc, cam, glow} = setup();
  const v = drawThree(st, sc, cam), gp = v.project(glow.position), bp = v.project(new THREE.Vector3(0, -0.2, 0.5));
  const g = st.gain, at = p => g.ctx.getImageData(Math.round(p.x * g.scale), Math.round(p.y * g.scale), 1, 1).data[0];
  assert.ok(g.dirty);
  assert.ok(at(gp) > 128, 'glow centre is bright in the gain map');
  assert.equal(at(bp), 0, 'matte box is not in the gain map');
});

test('gain 0 and alpha 0 leave the gain map untouched; alpha 0 draws nothing', () => {
  const {st, sc, cam} = setup();
  drawThree(st, sc, cam, {gain: 0});
  assert.ok(!st.gain || !st.gain.dirty);
  const before = px(st, 540, 1000);
  const st2 = setup().st; drawThree(st2, sc, cam, {alpha: 0});
  assert.deepEqual(px(st2, 540, 1000), [16, 16, 16, 255]);
  assert.notDeepEqual(before, [16, 16, 16, 255]);
});

test('rect draws only that band, with the same pixels as a full draw', () => {
  const a = setup(), b = setup();
  drawThree(a.st, a.sc, a.cam);
  drawThree(b.st, b.sc, b.cam, {rect: [0, 700, 1080, 600]});
  for (const y of [760, 960, 1200]) for (const x of [300, 540, 700]) {
    const p = px(a.st, x, y), q = px(b.st, x, y);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(p[i] - q[i]) <= 2, `(${x},${y}) ${p} vs ${q}`);
  }
  assert.deepEqual(px(b.st, 540, 650), [16, 16, 16, 255]);
  const v = drawThree(b.st, b.sc, b.cam, {rect: [0, 700, 1080, 600]});
  const c = v.project(new THREE.Vector3(0, 0, 0)), c0 = drawThree(a.st, a.sc, a.cam).project(new THREE.Vector3(0, 0, 0));
  assert.ok(Math.abs(c.x - c0.x) < 0.5 && Math.abs(c.y - c0.y) < 0.5, 'project() stays in full-frame pixels');
});

test('deterministic: same scene, same pixels', () => {
  const a = setup(), b = setup();
  drawThree(a.st, a.sc, a.cam); drawThree(b.st, b.sc, b.cam);
  const da = a.st.ctx.getImageData(0, 600, 1080, 800).data, db = b.st.ctx.getImageData(0, 600, 1080, 800).data;
  assert.ok(Buffer.from(da.buffer).equals(Buffer.from(db.buffer)));
});
