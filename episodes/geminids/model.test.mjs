// node --test episodes/geminids/model.test.mjs — 모형이 출처의 값과 맞는지(brief.md 사실 표).
import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from './model.mjs';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b} (±${tol})`);

test('율리우스일과 날짜', () => {
  near(M.jd(2000, 1, 1, 12), 2451545.0, 1e-9);
  near(M.PEAK_JD, 2461389.0 + 2 / 24, 1e-6);
  const k = M.dateOf(M.PEAK_JD, 9);                       // KST
  assert.deepEqual([k.y, k.m, k.d], [2026, 12, 14]); near(k.h, 23, 1e-6);
  const p = M.dateOf(2461285.616437578);                  // 파에톤 근일점 통과(JPL tp)
  assert.deepEqual([p.y, p.m, p.d], [2026, 9, 2]);
});

test('케플러 방정식(e 0.89 포함)', () => {
  for (const e of [0, 0.0167, 0.3, 0.8897, 0.95]) for (let M0 = -3.1; M0 <= 3.1; M0 += 0.05) {
    const E = M.kepler(M0, e); near(E - e * Math.sin(E), M0, 1e-10, `e ${e} M ${M0}`);
  }
});

test('파에톤: 근일점·원일점 거리와 근일점 통과일', () => {
  near(M.distOf(M.posAtM(M.PHAETHON, 0)), 0.14028, 1e-4, 'q');
  near(M.distOf(M.posAtM(M.PHAETHON, 180)), 2.40265, 1e-4, 'Q');
  near(M.distOf(M.phaethonPos(2461285.616437578)), 0.14028, 1e-4, '근일점 통과일의 거리');
  near(M.distOf(M.phaethonPos(M.PEAK_JD)), 1.77, 0.03, '극대 때 파에톤의 태양 거리');
  near(M.PHAETHON.period, 523.67, 0.01);
});

test('극대 때 지구의 자리: 태양 황경 262.2° ↔ 지구 황경 82.2°', () => {
  near(M.lonOf(M.EARTH_AT_PEAK), M.PEAK_SOLAR_LON - 180, 0.15, '지구 황경');
  near(M.distOf(M.EARTH_AT_PEAK), 0.9843, 0.001, '지구의 태양 거리(12월 중순)');
  near(Math.abs(M.EARTH_AT_PEAK[2]), 0, 1e-4, '황도면');
});

test('두 길이 스치는 자리: 파에톤 궤도가 극대 때의 지구 자리 0.03 AU 안을 지난다', () => {
  near(M.lonOf(M.CROSS), 82.4, 0.3, '황경');
  near(M.distOf(M.CROSS), 0.984, 0.004, '태양 거리');
  const d = Math.hypot(...[0, 1, 2].map(k => M.CROSS[k] - M.EARTH_AT_PEAK[k]));
  assert.ok(d < 0.03, `거리 ${d} AU`);
  // 궤도에서 지구 자리에 가장 가까운 점까지의 거리(MOID 어림 ≈ 0.02 AU)
  let best = 9; for (let nu = 200; nu <= 230; nu += 0.02) { const p = M.posAtNu(M.PHAETHON, nu); best = Math.min(best, Math.hypot(p[0] - M.EARTH_AT_PEAK[0], p[1] - M.EARTH_AT_PEAK[1], p[2] - M.EARTH_AT_PEAK[2])); }
  near(best, 0.02, 0.006, '가장 가까운 거리');
  // 반대쪽 교점(올라가는 쪽)에서는 태양 거리가 지구 궤도와 다르다 — 스치는 자리는 한 곳
  let other = null; for (let nu = 0; nu < 180; nu += 0.01) { const p = M.posAtNu(M.PHAETHON, nu), q = M.posAtNu(M.PHAETHON, nu + 0.01); if (p[2] < 0 !== q[2] < 0) other = M.distOf(p); }
  assert.ok(other !== null && Math.abs(other - 1) > 0.5, `반대쪽 교점의 태양 거리 ${other} AU`);
});

test('수성 안쪽·화성 바깥', () => {
  const mq = M.planetElements('mercury', M.PEAK_JD), ma = M.planetElements('mars', M.PEAK_JD);
  assert.ok(M.PHAETHON.q < mq.a * (1 - mq.e), '수성 근일점보다 안쪽');
  assert.ok(M.PHAETHON.Q > ma.a * (1 + ma.e), '화성 원일점보다 바깥');
});

test('한 시간 수의 곡선(모형)', () => {
  near(M.zhrCurve(0), 150, 0.5, '극대');
  let h = 0; for (let d = -1; d <= 1; d += 1 / 240) if (M.zhrCurve(d) >= 100) h += 0.1;
  assert.ok(h >= 9.5 && h <= 12.5, `ZHR 100 이상 ${h.toFixed(1)}시간`);
  assert.ok(M.zhrAt(M.ACTIVE.from) < 3 && M.zhrAt(M.ACTIVE.to) < 3, '활동 기간의 끝');
  assert.ok(M.zhrCurve(-2) > M.zhrCurve(2), '오르는 쪽이 느리고 내리는 쪽이 빠르다');
  near(M.visibleRate(150, 6.5), 150, 1e-9); near(M.visibleRate(150, 4.0), 13.8, 0.2);
});

test('별똥별 목록: 결정적이고, 밝기 분포가 r = 2.6', () => {
  const a = M.meteors(150), b = M.meteors(150);
  assert.deepEqual(a, b);
  const big = M.meteors(20000, 3), frac = big.filter(m => m.mag <= 4.0).length / big.length;
  near(frac, Math.pow(2.6, -2.5), 0.01, '4등급보다 밝은 비율');
  assert.ok(a.every(m => m.len > 0 && m.d0 >= 6 && m.d0 <= 58));
});

test('그노몬 투영: 복사점을 지나는 큰 원은 직선', () => {
  const cam = {ra: 108, dec: 28, scale: 1000, cx: 540, cy: 800};
  const R = M.skyXY(M.RADIANT, cam), m = M.meteors(1)[0];
  const p = M.skyXY(M.meteorDir(m, 0), cam), q = M.skyXY(M.meteorDir(m, 1), cam);
  const cross = (p.x - R.x) * (q.y - R.y) - (p.y - R.y) * (q.x - R.x);
  near(cross / (Math.hypot(p.x - R.x, p.y - R.y) * Math.hypot(q.x - R.x, q.y - R.y)), 0, 1e-9, '세 점이 한 직선');
  const north = M.skyXY(M.unitOf(108, 38), cam), east = M.skyXY(M.unitOf(118, 28), cam);
  assert.ok(north.y < cam.cy && east.x < cam.cx, '북이 위, 동이 왼쪽');
});

test('먼지: 결정적이고 파에톤의 길 둘레에 있다', () => {
  const d = M.dust(300);
  assert.deepEqual(d, M.dust(300));
  const far = d.map(p => { const x = M.posSmall(p, M.PEAK_JD); return M.distOf(x); });
  assert.ok(Math.max(...far) < 2.6 && Math.min(...far) > 0.1);
});

test('땅에서 본 하늘: 복사점 고도·지평선·달', () => {
  const at = h => M.jd(2026, 12, 14, h - 9);
  assert.ok(Math.abs(M.radiantAlt(at(20.5)) - 19.8) < 0.5);
  assert.ok(Math.abs(M.radiantAlt(at(23)) - 48.0) < 0.5);
  const cam = M.horizonCam(at(20.5), M.RADIANT, {scale: 1000, cx: 540, cy: 860});
  assert.ok(Math.abs(cam.horizonY - 1221) < 3);
  const c = M.camXY(M.RADIANT, cam);
  assert.ok(Math.abs(c.x - 540) < 1e-6 && Math.abs(c.y - 860) < 1e-6);
  // 지평선 위의 점(고도 0)은 어느 방위에서나 y = horizonY
  for (const d of [-20, 0, 25]) { const az = (cam.az + d) * M.D2R, F = cam.F, u = [0, 1, 2].map(k => Math.cos(az) * F.N[k] + Math.sin(az) * F.E[k]); assert.ok(Math.abs(M.camXY(u, cam).y - cam.horizonY) < 1e-6); }
  assert.ok(M.seenRate(at(23)) > 100 && M.seenRate(at(23)) < 125);
  assert.equal(M.seenRate(at(18)), 0);
  const set = M.firstDown(J => M.moonAlt(J), at(18), at(26));
  assert.ok(Math.abs((set - at(0)) * 24 - 21.92) < 0.25);          // 서울 달넘이 약 21:55 KST
  assert.ok(M.moonLit(at(23)) > 0.2 && M.moonLit(at(23)) < 0.3);
  assert.ok(Math.abs(M.visibleRate(150, 4.0) - 13.8) < 0.3);
});

test('궤도를 보는 눈: PLAN 2-3 의 자리', () => {
  const top = M.orbitCam({az: 82, el: 58, scale: 250, cx: 620, cy: 700});
  const P = p => top.proj(p), near = (a, b, tol = 3) => Math.abs(a - b) <= tol;
  assert.ok(near(P([0, 0, 0]).x, 620) && near(P([0, 0, 0]).y, 700));
  assert.ok(near(P(M.CROSS).x, 622) && near(P(M.CROSS).y, 906));
  assert.ok(near(P(M.APHELION).x, 306) && near(P(M.APHELION).y, 1044));
  const e0 = P(M.earthPos(M.PEAK_JD - 5)), e1 = P(M.earthPos(M.PEAK_JD + 5));
  assert.ok(e1.x - e0.x > 35 && Math.abs(e1.y - e0.y) < 6);          // 스치는 자리에서 지구는 왼쪽 → 오른쪽
  assert.ok(Math.abs(M.distOf(M.NODE_UP) - 0.156) < 0.003 && Math.abs(M.distOf(M.NODE_DOWN) - 0.895) < 0.003);
  assert.ok(Math.abs(M.NODE_UP[2]) < 1e-9 && Math.abs(M.NODE_DOWN[2]) < 1e-9);
  const m = M.mixCam(top, M.orbitCam({az: 172, el: 24, scale: 280, cx: 690, cy: 900}), 0.5);
  assert.ok(near(m.az, 127, 0.01) && near(m.el, 41, 0.01));
});
