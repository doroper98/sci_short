// 81 세차운동 — 세차 보조 수학(순수 ES 모듈, Node API 없음). model.mjs(80번에서 그대로 복사)의 poleAt 위에 얹는다.
//
// 모형: 천구의 북극이 황도의 북극 K 둘레를 일정한 빠르기로 돈다(주기 25,772년, 기울기 23.44° 고정, J2000 의 극에서 출발).
//   years = J2000(서기 2000년)에서 몇 년 뒤인가(음수 = 전). 화면의 '지금'은 years 0 으로 둔다(26년 차이는 이 편의 눈금에서 보이지 않는다).
// 좌표: J2000 적도 직교 좌표(+x 춘분점, +z 천구 북극). 황도 좌표는 x 축이 같고 z 축이 K.
// 방향 약속(검산은 prec.test.mjs):
//   · 춘분점은 해마다 약 50.29″ 서쪽(황경이 줄어드는 쪽)으로 간다 → 별의 '그 해의 황경'은 해마다 그만큼 늘어난다.
//   · 하늘의 북극은 황도의 북극에서 보아 시계 방향으로 돈다(지구의 자전과 반대).
//   · 하루 회전: 지구는 서 → 동으로 돌므로 별은 그 해의 극 둘레를 동 → 서로 돈다. 하늘을 안쪽에서 본 그림(model.proj — 북쪽 위, 동쪽 왼쪽)에서
//     북쪽 하늘의 별은 극 둘레를 반시계 방향으로 돈다.
import * as M from './model.mjs';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };

export const K = M.ECLIPTIC_POLE;                       // 황도의 북극(J2000 단위 벡터) — 적경 18h, 적위 66.56°
export const PERIOD_YR = M.PRECESSION_PERIOD_YR;        // 25,772년
export const OBLIQUITY_DEG = M.OBLIQUITY_DEG;           // 23.44°
export const RATE_DEG_PER_YR = 360 / PERIOD_YR;         // 0.013969°/yr = 50.29″/yr(약 71.6년에 1°)
export const SIDEREAL_DAY_HR = 23.9344696;              // 별이 한 바퀴 도는 시간(항성일). 화면의 하루 자는 24시간으로 어림해도 된다.

const EX = [1, 0, 0], EY = cross(K, EX);                // 황도 좌표의 x(춘분점 J2000), y

/** 축 axis(단위 벡터) 둘레로 deg 도(오른손 법칙) 돌린 벡터 — 로드리게스 */
export function rotAbout(u, axis, deg) {
  const th = deg * D2R, c = Math.cos(th), s = Math.sin(th), kd = dot(axis, u), kx = cross(axis, u);
  return [0, 1, 2].map(i => u[i] * c + kx[i] * s + axis[i] * kd * (1 - c));
}
/** J2000 황도 좌표(황경 lon, 황위 lat — 도) → 단위 벡터 */
export function eclToUnit(lonDeg, latDeg = 0) {
  const l = lonDeg * D2R, b = latDeg * D2R, cb = Math.cos(b);
  return [0, 1, 2].map(i => cb * Math.cos(l) * EX[i] + cb * Math.sin(l) * EY[i] + Math.sin(b) * K[i]);
}
/** 단위 벡터 → J2000 황도 좌표 {lon(0~360), lat} 도 */
export function eclOf(u) {
  let lon = Math.atan2(dot(u, EY), dot(u, EX)) * R2D; if (lon < 0) lon += 360;
  return {lon, lat: Math.asin(Math.max(-1, Math.min(1, dot(u, K)))) * R2D};
}
/** years 년 뒤 하늘의 북극 — {unit, ra, dec}(J2000 좌표). model.poleAt 그대로. */
export const poleAt = years => M.poleAt(years);
/** years 년 뒤의 춘분점(which = 'vernal') 또는 추분점('autumnal') 방향(J2000 단위 벡터) — 그 해의 적도와 황도가 만나는 점 */
export function equinoxAt(years, which = 'vernal') {
  const v = unit(cross(M.poleAt(years).unit, K));
  return which === 'autumnal' ? v.map(x => -x) : v;
}
/** years 년 동안 춘분점이 서쪽으로 밀린 각(도, 양수 = 서쪽으로). 2천 년에 약 27.9° */
export const shiftDeg = years => years * RATE_DEG_PER_YR;
/** 별(또는 단위 벡터)의 '그 해의 황경'(그 해 춘분점에서 동쪽으로 잰 각, 0~360) */
export function lonOfDate(unitVec, years) {
  return ((eclOf(unitVec).lon + shiftDeg(years)) % 360 + 360) % 360;
}
/** 그 해의 천구 적도 위의 점: 그 해 춘분점에서 적도를 따라 동쪽으로 deg 도 */
export function equatorPoint(years, deg) {
  const p = M.poleAt(years).unit, e1 = unit(cross(p, K)), e2 = cross(p, e1), a = deg * D2R;
  return [0, 1, 2].map(i => Math.cos(a) * e1[i] + Math.sin(a) * e2[i]);
}
/** 하루 회전: 그 해의 극 둘레로 hours 시간 뒤의 자리(별은 동 → 서. 24 항성시에 한 바퀴) */
export function dailySky(unitVec, years, hours) {
  return rotAbout(unitVec, M.poleAt(years).unit, -360 * hours / SIDEREAL_DAY_HR);
}
/** 하늘의 북극에서 별까지의 각(도). star 는 model.load 의 별 객체. 고유 운동 포함. */
export function poleSep(star, years) {
  return M.sep(M.poleAt(years).unit, M.at(star, years).unit);
}
/** [y0, y1] 에서 별이 극에 가장 가까운 해와 그 각 — {years, sep} */
export function closest(star, y0 = -14000, y1 = 26000, step = 10) {
  let best = {years: y0, sep: Infinity};
  for (let y = y0; y <= y1; y += step) { const d = poleSep(star, y); if (d < best.sep) best = {years: y, sep: d}; }
  return best;
}
/** 세차의 길(하늘의 북극이 그리는 원) 위의 점들 — years 를 y0 → y1 로 n 등분 */
export function polePath(y0 = 0, y1 = PERIOD_YR, n = 180) {
  const out = []; for (let i = 0; i <= n; i++) out.push(M.poleAt(y0 + (y1 - y0) * i / n).unit); return out;
}
