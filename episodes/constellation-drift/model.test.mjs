// node --test episodes/constellation-drift/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as M from './model.mjs';

const S = M.load(JSON.parse(readFileSync(new URL('./stars.json', import.meta.url), 'utf8')));
const star = hip => { const s = S.byHip.get(hip); assert.ok(s, `hip ${hip}`); return s; };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

test('t = 0 에서 원래 좌표·거리·등급', () => {
  for (const s of S.all) {
    const p = M.at(s, 0);
    near(p.dec, s.dec, 1e-9, `dec ${s.hip}`);
    const dra = ((p.ra - s.ra + 540) % 360) - 180;
    near(dra * Math.cos(s.dec * Math.PI / 180), 0, 1e-9, `ra ${s.hip}`);
    near(p.dist_pc, s.d0, 1e-9, `dist ${s.hip}`);
    near(p.mag, s.mag, 1e-12, `mag ${s.hip}`);
  }
});

test('짧은 시간의 움직임이 고유 운동과 같다(단위 점검)', () => {
  for (const hip of [87937, 69673, 32349, 54061]) {
    const s = star(hip), t = 100;
    const moved = M.sep(M.at(s, 0).unit, M.at(s, t).unit) * 3600 / t;   // ″/yr
    near(moved, M.pm(s).total, M.pm(s).total * 0.01, `pm ${hip}`);
  }
});

test('고유 운동: 바너드별 ≈ 10.4″/yr, 아르크투루스 ≈ 2.28″/yr, 시리우스 ≈ 1.34″/yr', () => {
  near(M.pm(star(87937)).total, 10.36, 0.08, 'Barnard');
  near(M.pm(star(69673)).total, 2.28, 0.02, 'Arcturus');
  near(M.pm(star(32349)).total, 1.34, 0.02, 'Sirius');
  // 바너드별이 목록에서 고유 운동이 가장 크다
  const max = S.all.reduce((a, s) => M.pm(s).total > M.pm(a).total ? s : a);
  assert.equal(max.hip, 87937);
});

test('북두칠성: 가운데 다섯 별은 같은 무리(속도 벡터가 비슷), 두베·알카이드는 다르다', () => {
  const core = [53910, 58001, 59774, 62956, 65378].map(star);   // 메라크·페크다·메그레즈·알리오트·미자르
  const mean = [0, 1, 2].map(i => core.reduce((a, s) => a + s.v[i], 0) / core.length);
  const off = s => Math.hypot(...s.v.map((x, i) => x - mean[i]));
  for (const s of core) assert.ok(off(s) < 3, `core ${s.hip} off ${off(s).toFixed(2)} km/s`);
  for (const hip of [54061, 67301]) assert.ok(off(star(hip)) > 10, `outlier ${hip} off ${off(star(hip)).toFixed(2)} km/s`);
});

test('세차: 지금 북극성은 극에서 1° 안, 베가는 약 1만 2천 년 뒤 극 근처, 투반은 기원전 3천 년 무렵', () => {
  near(M.sep(M.poleAt(26).unit, M.at(star(11767), 26).unit), 0.7, 0.15, 'Polaris now');
  let best = [1e9, 0];
  for (let t = 8000; t <= 16000; t += 20) { const d = M.sep(M.poleAt(t).unit, M.at(star(91262), t).unit); if (d < best[0]) best = [d, t]; }
  near(best[1] + 2000, 13700, 700, 'Vega year'); near(best[0], 4.5, 1.5, 'Vega distance');
  best = [1e9, 0];
  for (let t = -7000; t <= -3000; t += 10) { const d = M.sep(M.poleAt(t).unit, M.at(star(68756), t).unit); if (d < best[0]) best = [d, t]; }
  near(best[1] + 2000, -2830, 300, 'Thuban year');
});

test('투영: 중심은 (0,0), 북쪽 위, 동쪽 왼쪽', () => {
  const c = {ra: 180, dec: 50};
  const o = M.proj(c, M.unitOf(180, 50), {scale: 100});
  near(o.x, 0, 1e-9, 'x'); near(o.y, 0, 1e-9, 'y');
  assert.ok(M.proj(c, M.unitOf(180, 51), {scale: 100}).y < 0, 'north up');
  assert.ok(M.proj(c, M.unitOf(181, 50), {scale: 100}).x < 0, 'east left');
});
