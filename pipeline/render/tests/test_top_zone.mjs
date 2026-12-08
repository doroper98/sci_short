// node --test pipeline/render/tests/   (run from repo root or pipeline/render: npm test)
// Top zone. 2026-12-08 user, with three Instagram screenshots of 80 constellation-drift: "인스타에 조금전에 올린 별자리 영상을
// 보면 너무 위로 올라가있어" — the question sat at y 150..290 and the running header at 112..272, under Instagram's back/+ buttons
// and account row, and the profile grid cropped the first line. safe.top went from 200 to 280 and stage.text() now notes every
// text drawn above it (stage.topZone), so the render loop can report it (layout.json) and validate.py can fail it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStage, SAFE_ZONES} from '../stage.mjs';

const REELS_BUTTONS_BOTTOM = 250, GRID_CROP_TOP = 240;   // measured on the 2026-12-08 screenshots (video px)

test('safe.top clears the Reels buttons and the profile-grid crop', () => {
  const {safe} = createStage();
  assert.equal(SAFE_ZONES.top, 280);
  assert.equal(safe.y0, 280);
  assert.ok(safe.top >= REELS_BUTTONS_BOTTOM + 20 && safe.top >= GRID_CROP_TOP + 20);
});

test('text above safe.top is noted once per frame; text below, faint text and the debug overlay are not', () => {
  const st = createStage();
  st.text('위쪽 글', 540, 200, {size: 60, align: 'center'});          // top edge 173
  st.text('위쪽 글', 540, 180, {size: 60});                           // same frame: still one frame, higher top
  st.text('경계 아래', 540, 320, {size: 60});                         // top edge 293
  st.text('흐린 글', 540, 100, {size: 40, alpha: 0.1});               // below TOP_TEXT_MIN_ALPHA
  st.topZone.frame = 1;
  st.text('위쪽 글', 540, 200, {size: 60});
  st.ctx.save(); st.ctx.translate(0, 300); st.text('옮긴 글', 10, 10, {size: 30}); st.ctx.restore();   // device y 296
  st.ctx.save(); st.ctx.translate(0, 100); st.text('옮겨도 위', 10, 10, {size: 30}); st.ctx.restore();  // device y 96
  st.drawSafeZones();
  const rep = st.topZone.report();
  assert.deepEqual(rep.map(h => h.text), ['옮겨도 위', '위쪽 글']);
  const h = rep.find(x => x.text === '위쪽 글');
  assert.equal(h.top, 153); assert.equal(h.frames, 2); assert.equal(h.first_frame, 0);
  assert.ok(!('_last' in h));
  st.topZone.reset();
  assert.equal(st.topZone.report().length, 0);
});

test('baseline option changes where the glyph top is', () => {
  const st = createStage();
  st.text('위', 0, 300, {size: 40, baseline: 'alphabetic'});          // top 268
  st.text('아래', 0, 300, {size: 40, baseline: 'top'});               // top 300
  assert.deepEqual(st.topZone.report().map(h => h.text), ['위']);
});
