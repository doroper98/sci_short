// node --test episodes/quantum-jump/model.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from './model.mjs';

test('에너지 값과 파장', () => {
  assert.ok(Math.abs(M.GAP21 - 10.2) < 0.01); assert.ok(Math.abs(M.GAP32 - 1.889) < 0.002);
  assert.ok(Math.abs(1239.84 / M.GAP21 - M.NM21) < 0.3);        // 13.6 으로 반올림한 값이라 0.3 nm 안
  for (const b of M.BALMER) assert.ok(Math.abs(M.bohrNm(b.n) - b.nm) / b.nm < 5e-4, `n=${b.n}`);   // 보어의 식 = 관측(공기·진공 차이 0.03%)
  assert.ok(Math.abs(M.levelY(1) - 1118.4) < 0.01 && Math.abs(M.levelY(2) - 669.6) < 0.01);
});
test('점 구름: 순수 상태의 평균 짙기는 1, 크기는 정확한 값과 같다', () => {
  const r = w => { let s = 0, n = 0; for (let i = 0; i < M.NDOT; i++) { s += w[i]; n++; } return s / n; };
  for (const [c, name] of [[[1, 0, 0], '1s'], [[0, 1, 0], '2p'], [[0, 0, 1], '3d']]) {
    const w = M.weights(c); assert.ok(Math.abs(r(w) - 1) < 0.08, `${name} 평균 ${r(w)}`);
  }
  // ⟨z²⟩: 1s = 1, 2p_z = 18, 3d_z² = 66 (a0²) — 표본 어림이라 12% 안
  const z2 = w => { let s = 0, n = 0; for (let i = 0; i < M.NDOT; i++) { s += w[i] * M.DZ[i] ** 2; n += w[i]; } return s / n; };
  assert.ok(Math.abs(z2(M.weights([1, 0, 0])) - 1) < 0.15);
  assert.ok(Math.abs(z2(M.weights([0, 1, 0])) - 18) / 18 < 0.12);
  assert.ok(Math.abs(z2(M.weights([0, 0, 1])) - 66) / 66 < 0.12);
});
test('섞인 상태: 구름의 무게 중심이 위아래로 흔들린다(1s+2p 최대 0.745 a0)', () => {
  const s = Math.SQRT1_2;
  const up = M.meanZ(M.weights([s, s, 0], 0)), dn = M.meanZ(M.weights([s, s, 0], Math.PI)), mid = M.meanZ(M.weights([s, s, 0], Math.PI / 2));
  assert.ok(Math.abs(up - 0.745) < 0.12, `up ${up}`); assert.ok(Math.abs(dn + 0.745) < 0.12, `dn ${dn}`); assert.ok(Math.abs(mid) < 0.1);
  const w = M.weights([s, s, 0], 0); for (let i = 0; i < M.NDOT; i++) assert.ok(w[i] >= -1e-6);
  const u2 = M.meanZ(M.weights([0, s, s], Math.PI / 2, 0)); assert.ok(Math.abs(u2) > 1.5, `2p+3d ${u2}`);
});
test('빛의 파동: 같은 빠르기, 실제 파장 비율', () => {
  assert.ok(Math.abs(M.LAM.red / M.LAM.uv - M.NM32 / M.NM21) < 1e-9);
  assert.ok(Math.abs(M.FREQ.uv * M.LAM.uv - M.C_PX) < 1e-9 && Math.abs(M.FREQ.red * M.LAM.red - M.C_PX) < 1e-9);
});
