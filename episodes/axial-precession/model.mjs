// 별의 고유 운동 모형 — 80번 "별자리는 수만 년 뒤 어떻게 변할까".
// 순수 ES 모듈(Node API 없음). 자료는 stars.json(HYG v4.1, DATA.md)을 load() 로 넘긴다.
//
// 좌표계: J2000 적도 직교 좌표. +x = 춘분점(적경 0h), +z = 천구 북극, +y = 적경 6h. 길이 pc, 시간 년.
// 운동: 태양에 대한 각 별의 3차원 직선 운동  r(t) = r0 + v·t.
//   r0 = d·r̂(α, δ)
//   v  = rv·r̂ + 4.74047·d·μα*·α̂ + 4.74047·d·μδ·δ̂     (km/s, μ 는 ″/yr, d 는 pc)
//   r̂ = (cosδcosα, cosδsinα, sinδ),  α̂ = (−sinα, cosα, 0),  δ̂ = (−sinδcosα, −sinδsinα, cosδ)
// 상수:
//   4.740470446 km/s = 1 AU/yr  (그래서 접선 속도 v_t[km/s] = 4.74047 · μ[″/yr] · d[pc])
//   1 km/s = 1.0227121650537077 pc/백만 년 = 1.0227e-6 pc/yr
//   보름달 평균 지름 31.1′ = 1866″ (moonTime 의 기준)
// 직선 근사의 근거: 태양과 이웃 별은 은하 중심을 약 2억 3천만 년에 한 바퀴 돈다(약 230 km/s).
//   ±10만 년은 그 주기의 약 0.04%(호의 각 약 0.16°)라서, 태양과 별이 같은 은하 중력장에서 함께 휘는
//   부분은 서로 거의 상쇄되고, 상대 운동의 휘어짐(조석 차)은 지금 쓰는 고유 운동 오차보다 훨씬 작다.
//   → 태양에 대한 상대 운동을 직선으로 둔다. 쌍성의 궤도 운동, 가까운 만남의 중력은 무시한다.
// 시선 속도(rv)가 목록에 없는 별(rv null)은 rv = 0 으로 계산하고 star.rvKnown = false 로 표시한다.
// 거리가 없는 별(dist_pc null, 시차가 없거나 의심스러움)은 1000 pc 에 둔 것처럼 계산하고
// star.distKnown = false 로 표시한다(하늘에서의 움직임은 고유 운동 그대로, 밝기 변화는 거의 없음).

export const KMS_PER_AUYR = 4.740470446;
export const PC_PER_YR_PER_KMS = 1.0227121650537077e-6;
export const PC_TO_LY = 3.261563777;
export const MOON_ARCSEC = 31.1 * 60;
export const FALLBACK_DIST_PC = 1000;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** 적경·적위(도) → 단위 벡터 */
export function unitOf(raDeg, decDeg) {
  const a = raDeg * D2R, d = decDeg * D2R;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}
/** 단위(또는 임의) 벡터 → {ra, dec} 도, ra 는 0~360 */
export function radecOf(u) {
  const n = norm(u);
  let ra = Math.atan2(u[1], u[0]) * R2D; if (ra < 0) ra += 360;
  return {ra, dec: Math.asin(Math.max(-1, Math.min(1, u[2] / n))) * R2D};
}
/** 두 방향 사이의 각(도) */
export function sep(u1, u2) {
  const c = cross(u1, u2);
  return Math.atan2(norm(c), dot(u1, u2)) * R2D;
}
function basis(raDeg, decDeg) {
  const a = raDeg * D2R, d = decDeg * D2R;
  return {
    r: [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)],
    e: [-Math.sin(a), Math.cos(a), 0],                                        // 동쪽(적경 증가)
    n: [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)],  // 북쪽
  };
}

/** 별 하나를 계산용으로 준비(r0 pc, v km/s). load() 가 부른다. */
export function prepare(s) {
  const distKnown = s.dist_pc != null;
  const rvKnown = s.rv != null;
  const d = distKnown ? s.dist_pc : FALLBACK_DIST_PC;
  const B = basis(s.ra, s.dec);
  const ve = KMS_PER_AUYR * d * (s.pmra / 1000), vn = KMS_PER_AUYR * d * (s.pmdec / 1000), vr = rvKnown ? s.rv : 0;
  const v = [0, 1, 2].map(i => vr * B.r[i] + ve * B.e[i] + vn * B.n[i]);
  return Object.assign(s, {d0: d, r0: B.r.map(x => x * d), v, distKnown, rvKnown});
}

/** stars.json 객체 → {stars, extra, all, byHip, featured, source} */
export function load(json) {
  const stars = json.stars.map(s => prepare({...s}));
  const extra = (json.extra || []).map(s => prepare({...s}));
  const all = stars.concat(extra);
  const byHip = new Map(all.map(s => [s.hip, s]));
  return {stars, extra, all, byHip, featured: json.featured, source: json.source};
}

/** years 년 뒤(음수면 전)의 위치. mag 는 거리 변화만 반영(5·log10(d/d0)). */
export function at(star, years) {
  const k = PC_PER_YR_PER_KMS * years;
  const r = [star.r0[0] + star.v[0] * k, star.r0[1] + star.v[1] * k, star.r0[2] + star.v[2] * k];
  const dist = norm(r);
  const unit = r.map(x => x / dist);
  const {ra, dec} = radecOf(unit);
  return {ra, dec, dist_pc: dist, unit, mag: star.mag + 5 * Math.log10(dist / star.d0)};
}

/** 총 고유 운동(″/yr)과 방향(위치각, 북=0°, 동=90°) */
export function pm(star) {
  const total = Math.hypot(star.pmra, star.pmdec) / 1000;
  let pa = Math.atan2(star.pmra, star.pmdec) * R2D; if (pa < 0) pa += 360;
  return {total, pa, pmra: star.pmra / 1000, pmdec: star.pmdec / 1000};
}

/** 태양에 대한 공간 속도(km/s): 벡터, 크기, 접선·시선 성분 */
export function vspace(star) {
  const vt = KMS_PER_AUYR * star.d0 * pm(star).total;
  return {v: star.v.slice(), speed: norm(star.v), vt, vr: star.rvKnown ? star.rv : null, rvKnown: star.rvKnown, distKnown: star.distKnown};
}

/** 보름달 지름(31.1′)만큼 하늘에서 움직이는 데 걸리는 해(지금의 고유 운동 기준) */
export function moonTime(star) {
  return MOON_ARCSEC / pm(star).total;
}

/** 두 별 사이 공간 속도 벡터 차이의 크기(km/s) */
export function vdiff(s1, s2) {
  return norm([0, 1, 2].map(i => s1.v[i] - s2.v[i]));
}

/**
 * 하늘의 한 점을 중심으로 한 투영. 화면 좌표(x 오른쪽, y 아래), 하늘을 안쪽에서 보는 모습:
 * 북쪽이 위(northUp, 기본), 동쪽이 왼쪽. 기본은 입체 투영(stereographic, 작은 모양을 보존),
 * kind:'ortho' 면 정사 투영. scale = 중심에서 1 라디안당 픽셀(입체 투영은 중심 근처에서 같은 축척).
 * center: {ra, dec}(도). 돌려주는 값: {x, y, front} — front 는 중심 반구에 있는지(정사 투영에서만 의미).
 */
export function proj(center, unit, {scale = 1000, northUp = true, kind = 'stereo', cx = 0, cy = 0, rotate = 0} = {}) {
  const B = basis(center.ra, center.dec);
  const X = dot(unit, B.e), Y = dot(unit, B.n), Z = dot(unit, B.r);
  const k = kind === 'ortho' ? 1 : 2 / (1 + Z);
  let x = -k * X, y = k * Y;                     // 동쪽 왼쪽, 북쪽 위(수학 좌표)
  if (!northUp) { x = -x; y = -y; }
  if (rotate) { const c = Math.cos(rotate * D2R), s = Math.sin(rotate * D2R); [x, y] = [x * c - y * s, x * s + y * c]; }
  return {x: cx + x * scale, y: cy - y * scale, front: Z > 0};
}

// 세차 운동(간단한 모형): 천구의 북극이 황도의 극 둘레를 일정한 빠르기로 돈다.
//   주기 25,772년(일반 세차 약 50.29″/yr), 황도 기울기 23.44° 고정, J2000 의 극에서 출발.
//   황도의 북극(J2000): 적경 18h(270°), 적위 66.56°. 실제로는 기울기가 41,000년 주기로 22.1~24.5° 사이를
//   오가고 세차 빠르기도 조금씩 변하므로 수천 년 뒤의 극 위치는 1° 안팎의 오차가 있다(근사).
export const PRECESSION_PERIOD_YR = 25772;
export const OBLIQUITY_DEG = 23.44;
export const ECLIPTIC_POLE = unitOf(270, 90 - OBLIQUITY_DEG);
/** years 년 뒤 천구 북극의 방향(J2000 좌표의 단위 벡터와 ra/dec) */
export function poleAt(years) {
  const th = -2 * Math.PI * years / PRECESSION_PERIOD_YR;   // 극은 황도의 극 둘레를 서쪽으로(시계 방향으로) 돈다
  const K = ECLIPTIC_POLE, p = [0, 0, 1];
  const c = Math.cos(th), s = Math.sin(th), kd = dot(K, p), kx = cross(K, p);
  const u = [0, 1, 2].map(i => p[i] * c + kx[i] * s + K[i] * kd * (1 - c));   // 로드리게스 회전
  return {unit: u, ...radecOf(u)};
}
