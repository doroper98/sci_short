// 95 쌍둥이자리 유성우 — 계산 모형(그림 없음, 순수 함수). 장면·계기·소리가 모두 이 값에서 나온다(같은 시계).
// 이 파일은 제작 세션이 썼다(PLAN.md 2절). 작업자는 고치지 않는다 — 모자란 것은 자기 파일에 두고 보고한다.
//
// 출처(2026-12-09 확인, brief.md 사실 표):
//   파에톤 궤도 요소 — JPL SBDB https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=3200&full-prec=true (역기점 JD 2461200.5, 황도 J2000)
//   행성 궤도 요소 — JPL "Approximate Positions of the Planets" 표 1(1800~2050) https://ssd.jpl.nasa.gov/planets/approx_pos.html
//   유성우 값 — IMO 2026 Meteor Shower Calendar: 극대 12월 14일 14시 UT(태양 황경 262.2°), ZHR 150, V∞ 35 km/s, r 2.6,
//     복사점 α 112° δ +33°, 활동 12월 4~20일, ZHR 100 이상 약 10~12시간
// 모형(관측값 아님): 먼지 알갱이의 흩어짐(dust), 한 시간 수의 곡선 모양(zhrCurve), 별똥별의 목록(meteors).
export const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
export const AU_KM = 149597870.7;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mod360 = x => ((x % 360) + 360) % 360;
/** 결정적 난수(0..1) — 같은 번호는 늘 같은 값. Math.random 을 쓰지 않는다(lit() 는 장면 함수를 두 번 부른다). */
export const rnd = (i, k = 0) => { const a = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453123; return a - Math.floor(a); };

// ---------------------------------------------------------------------------------------------------
// 날짜: 율리우스일(UT). jd(2026, 12, 14, 14) = 2461389.0833…
// ---------------------------------------------------------------------------------------------------
export function jd(y, m, d, h = 0) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + h / 24;
}
/** 율리우스일 → {y, m, d, h(소수 시)} — tz 시간만큼 더한 지역시(KST = 9). */
export function dateOf(J, tz = 0) {
  const Z0 = J + 0.5 + tz / 24, Z = Math.floor(Z0), F = Z0 - Z;
  let A = Z;
  if (Z >= 2299161) { const al = Math.floor((Z - 1867216.25) / 36524.25); A = Z + 1 + al - Math.floor(al / 4); }
  const B = A + 1524, C = Math.floor((B - 122.1) / 365.25), D = Math.floor(365.25 * C), E = Math.floor((B - D) / 30.6001);
  const d = B - D - Math.floor(30.6001 * E), m = E < 14 ? E - 1 : E - 13, y = m > 2 ? C - 4716 : C - 4715;
  return {y, m, d, h: F * 24};
}
export const J2000 = 2451545.0;
export const PEAK_JD = jd(2026, 12, 14, 14);          // IMO: 2026년 극대 12월 14일 14시 UT = 23시 KST
export const PEAK_SOLAR_LON = 262.2;                   // 극대 때 태양 황경(°) — 해마다 같다
export const ACTIVE = {from: jd(2026, 12, 4, 0), to: jd(2026, 12, 20, 24)};   // 활동 기간(IMO)
export const SHOWER = {zhr: 150, vInf: 35, r: 2.6, radiant: {ra: 112, dec: 33}};

// ---------------------------------------------------------------------------------------------------
// 궤도 요소(황도 J2000). a(AU) e i·node·peri(= ω, 근일점 인수)·M0(°) epoch(JD) n(°/일)
// ---------------------------------------------------------------------------------------------------
export const PHAETHON = {
  a: 1.271464620525161, e: 0.8896722828603905, i: 22.31052712003038, node: 265.0988062132335, peri: 322.3001681116274,
  M0: 301.4858241788619, epoch: 2461200.5, period: 523.6665662325995, n: 360 / 523.6665662325995,
  q: 0.1402777890063209, Q: 2.402651452044001, diameterKm: 6.25,
};
// 행성: [a, e, I, L, ϖ(근일점 황경), Ω] 와 세기당 변화율(JPL 표 1). EM Bary = 지구·달 무게중심(그림에서는 지구).
const PL = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  mars: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
};
/** 행성의 그 날 궤도 요소 → {a, e, i, node, peri(ω), M(°)} */
export function planetElements(name, J) {
  const [e0, r] = PL[name], T = (J - J2000) / 36525, v = e0.map((x, k) => x + r[k] * T);
  const [a, e, I, L, lp, node] = v;
  return {a, e, i: I, node, peri: lp - node, M: mod360(L - lp)};
}

/** 케플러 방정식 E − e·sinE = M (라디안). e 0.89 에서도 수렴하도록 뉴턴법 + 이분법 보호. */
export function kepler(M, e) {
  M = ((M + Math.PI) % TAU + TAU) % TAU - Math.PI;            // −π..π
  let E = e < 0.8 ? M + e * Math.sin(M) : (M >= 0 ? Math.PI * 0.9 : -Math.PI * 0.9) * Math.min(1, Math.abs(M) / 0.3 + 0.2);
  let lo = -Math.PI, hi = Math.PI;
  for (let k = 0; k < 60; k++) {
    const f = E - e * Math.sin(E) - M;
    if (Math.abs(f) < 1e-13) break;
    if (f > 0) hi = E; else lo = E;
    let En = E - f / (1 - e * Math.cos(E));
    if (!(En > lo && En < hi)) En = (lo + hi) / 2;
    E = En;
  }
  return E;
}
/** 궤도면 좌표(근일점 방향 x) → 황도 좌표 [x, y, z](AU). */
function toEcliptic(el, xp, yp) {
  const w = el.peri * D2R, O = el.node * D2R, i = el.i * D2R;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  return [
    (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp,
    (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp,
    (sw * si) * xp + (cw * si) * yp,
  ];
}
/** 평균 근점 이각 M(°) 에서의 자리 → [x, y, z](AU, 태양 중심 황도 J2000). */
export function posAtM(el, Mdeg) {
  const E = kepler(Mdeg * D2R, el.e);
  return toEcliptic(el, el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E));
}
/** 진근점 이각 ν(°) 에서의 자리. */
export function posAtNu(el, nuDeg) {
  const nu = nuDeg * D2R, r = el.a * (1 - el.e * el.e) / (1 + el.e * Math.cos(nu));
  return toEcliptic(el, r * Math.cos(nu), r * Math.sin(nu));
}
/** 소천체(파에톤·먼지 알갱이)의 그 날 자리. el = {a, e, i, node, peri, M0, epoch, n} */
export const posSmall = (el, J) => posAtM(el, el.M0 + el.n * (J - el.epoch));
export const phaethonPos = J => posSmall(PHAETHON, J);
export const planetPos = (name, J) => { const el = planetElements(name, J); return posAtM(el, el.M); };
export const earthPos = J => planetPos('earth', J);
/** 궤도 한 바퀴의 점들(이심 이각을 고르게 — 근일점 쪽도 매끈하다). n+1 개(닫힘). */
export function orbitPath(el, n = 240) {
  const out = [];
  for (let k = 0; k <= n; k++) { const E = (k / n) * TAU; out.push(toEcliptic(el, el.a * (Math.cos(E) - el.e), el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E))); }
  return out;
}
export const planetOrbit = (name, n = 180, J = PEAK_JD) => orbitPath(planetElements(name, J), n);
export const lonOf = p => mod360(Math.atan2(p[1], p[0]) * R2D);
export const distOf = p => Math.hypot(p[0], p[1], p[2]);

// 두 길이 스치는 자리: 파에톤 궤도에서 태양 거리가 지구 궤도와 같아지는(≈ 0.984 AU) 두 점 가운데 태양으로 들어오는 쪽
// (진근점 이각 ≈ 214.8° — 원일점을 돌아 들어오는 길, 황도면 위 0.02 AU). 극대 때의 지구 자리와 견준다.
export const CROSS_NU = 214.8;
export const CROSS = posAtNu(PHAETHON, CROSS_NU);       // ≈ [0.130, 0.975, 0.020] — 황경 82.4°
export const EARTH_AT_PEAK = earthPos(PEAK_JD);          // 황경 ≈ 82.2°

// ---------------------------------------------------------------------------------------------------
// 한 시간 수의 곡선(모형). dDays = 극대에서의 날 수(음수 = 전). 극대 150, 중심은 좁고(100 이상 ≈ 11시간) 바탕은 넓다
// (오르는 쪽이 느리고 내리는 쪽이 빠르다 — IMO 설명의 모양). 12월 4일·20일 언저리에서 0 에 가깝다.
// ---------------------------------------------------------------------------------------------------
export function zhrCurve(dDays) {
  const core = 118 * Math.exp(-(dDays * dDays) / (2 * 0.22 * 0.22));
  const base = 32 * Math.exp(-Math.abs(dDays) / (dDays < 0 ? 2.6 : 1.1));
  return core + base;
}
export const zhrAt = J => zhrCurve(J - PEAK_JD);
/** 눈에 보이는 수: 가장 어두운 별이 lm 등급까지 보이는 하늘에서(복사점이 머리 위일 때). ZHR 의 정의식을 뒤집은 것. */
export const visibleRate = (zhr, lm) => zhr * Math.pow(SHOWER.r, lm - 6.5);

// ---------------------------------------------------------------------------------------------------
// 먼지 알갱이(그림용 모형): 파에톤의 요소에 작은 흩어짐을 준 N 개. 궤도 전체에 고르게 퍼져 같은 길을 돈다.
// 흩어짐은 그림에서 띠가 보이게 하려는 값이다(실제 띠의 굵기·밀도가 아님 — brief.md 단순화).
// ---------------------------------------------------------------------------------------------------
export function dust(N = 1400, spread = 1) {
  const g = (i, k) => (rnd(i, k) + rnd(i, k + 1) + rnd(i, k + 2) - 1.5) / 0.5;   // 대략 정규(σ ≈ 1)
  const out = [];
  for (let i = 0; i < N; i++) {
    const a = PHAETHON.a * (1 + 0.006 * spread * g(i, 1));
    out.push({
      a, e: clamp(PHAETHON.e + 0.0035 * spread * g(i, 4), 0.86, 0.91), i: PHAETHON.i + 0.7 * spread * g(i, 7),
      node: PHAETHON.node + 0.9 * spread * g(i, 10), peri: PHAETHON.peri + 0.9 * spread * g(i, 13),
      M0: 360 * rnd(i, 16), epoch: PHAETHON.epoch, n: PHAETHON.n * Math.pow(PHAETHON.a / a, 1.5), size: 0.6 + 0.8 * rnd(i, 19),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------
// 하늘: 적경·적위(°) → 단위 벡터, 그노몬 투영(큰 원이 직선이 된다 — 한 점에서 퍼지는 별똥별이 곧은 선으로 보인다).
// cam = {ra, dec(중심), scale(px/rad), cx, cy, rotate(°, 화면에서 반시계)}. 북쪽이 위, 동쪽이 왼쪽(하늘을 올려다본 모습).
// ---------------------------------------------------------------------------------------------------
export const unitOf = (ra, dec) => { const a = ra * D2R, d = dec * D2R, c = Math.cos(d); return [c * Math.cos(a), c * Math.sin(a), Math.sin(d)]; };
export const RADIANT = unitOf(SHOWER.radiant.ra, SHOWER.radiant.dec);
export function skyXY(u, cam) {
  const a0 = cam.ra * D2R, d0 = cam.dec * D2R;
  const c = [Math.cos(d0) * Math.cos(a0), Math.cos(d0) * Math.sin(a0), Math.sin(d0)];      // 중심
  const e = [-Math.sin(a0), Math.cos(a0), 0];                                                // 동(적경이 느는 쪽)
  const n = [-Math.sin(d0) * Math.cos(a0), -Math.sin(d0) * Math.sin(a0), Math.cos(d0)];      // 북
  const w = u[0] * c[0] + u[1] * c[1] + u[2] * c[2];
  if (w <= 0.05) return {x: 0, y: 0, front: false};
  let x = -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]) / w, y = (u[0] * n[0] + u[1] * n[1] + u[2] * n[2]) / w;   // 동쪽이 왼쪽
  const r = (cam.rotate || 0) * D2R, cr = Math.cos(r), sr = Math.sin(r);
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  return {x: cam.cx + cam.scale * x, y: cam.cy - cam.scale * y, front: true};
}
/** 중심 u0 에서 방위각 pa(°, 북에서 동으로) 쪽으로 각거리 d(°) 떨어진 방향. */
export function offsetDir(u0, paDeg, dDeg) {
  const dec0 = Math.asin(clamp(u0[2], -1, 1)), ra0 = Math.atan2(u0[1], u0[0]);
  const e = [-Math.sin(ra0), Math.cos(ra0), 0], n = [-Math.sin(dec0) * Math.cos(ra0), -Math.sin(dec0) * Math.sin(ra0), Math.cos(dec0)];
  const pa = paDeg * D2R, d = dDeg * D2R, t = [0, 1, 2].map(k => Math.cos(pa) * n[k] + Math.sin(pa) * e[k]);
  return [0, 1, 2].map(k => Math.cos(d) * u0[k] + Math.sin(d) * t[k]);
}

// ---------------------------------------------------------------------------------------------------
// 별똥별 목록(모형): 한 시간치 N 개. 모두 복사점을 지나는 큰 원 위의 짧은 호다(나란한 길을 원근으로 본 모습).
//   pa      복사점에서 본 방위각(°)
//   d0      복사점에서 호의 시작까지의 각거리(°) — 복사점 가까이는 드물고 짧다
//   len     호의 길이(°) = 기본 길이 × sin(d0 + len/2 쯤) — 복사점에 가까울수록 짧게 보인다(원근)
//   mag     밝기 등급: 6.5 등급까지 보이는 하늘에서 r = 2.6 의 분포(m = 6.5 + ln u / ln r). 작을수록 밝다
//   u       나타나는 때(0..1, 한 시간 안의 자리) — 고르게
//   dur     보이는 시간(초, 실제) 0.3~0.9
// ---------------------------------------------------------------------------------------------------
export function meteors(N = 150, seed = 0, {dMin = 6, dMax = 58, baseLen = 17} = {}) {
  const out = [];
  for (let i = 0; i < N; i++) {
    const k = i + seed * 1000;
    const pa = 360 * rnd(k, 1);
    const d0 = dMin + (dMax - dMin) * Math.sqrt(rnd(k, 2));                     // 넓이에 고르게(바깥쪽이 많다)
    const len = baseLen * Math.sin((d0 + 6) * D2R) * (0.55 + 0.9 * rnd(k, 3));
    const mag = Math.max(-3, 6.5 + Math.log(Math.max(1e-6, rnd(k, 4))) / Math.log(SHOWER.r));
    out.push({i, pa, d0, len, mag, u: rnd(k, 5), dur: 0.3 + 0.6 * rnd(k, 6)});
  }
  return out;
}
/** 별똥별 하나의 호 위의 점(진행 q 0..1) → 하늘 방향. */
export const meteorDir = (m, q) => offsetDir(RADIANT, m.pa, m.d0 + m.len * q);

// ---------------------------------------------------------------------------------------------------
// 대기 진입(모형 — entry 장면): 높이 h(km) 에서의 공기 밀도 비(바다 높이 = 1). 눈금 높이 약 7 km(80~120 km 근방의 어림).
// 알갱이는 35 km/s 로 들어와 100 km 쯤에서 달궈지기 시작하고 80 km 쯤에서 다 증발한다(AMS: 대체로 80~120 km 에서 보임).
// ---------------------------------------------------------------------------------------------------
export const ENTRY = {speed: 35, hGlow: 100, hEnd: 80, hTop: 125, hBottom: 68};
export const airDensity = h => Math.exp(-h / 7.0);
/** 높이 h 에서 알갱이가 내는 빛의 세기 0..1(모형: hGlow 위 0 → 약 88 km 에서 가장 밝고 → hEnd 에서 0). */
export function glowAt(h) {
  if (h >= ENTRY.hGlow + 4 || h <= ENTRY.hEnd) return 0;
  const q = clamp((ENTRY.hGlow + 4 - h) / (ENTRY.hGlow + 4 - ENTRY.hEnd));
  return Math.pow(Math.sin(Math.PI * Math.pow(q, 0.8)), 1.2);
}
/** 남은 알갱이의 크기 비 0..1(hGlow 에서 1 → hEnd 에서 0). */
export const grainLeft = h => clamp((h - ENTRY.hEnd) / (ENTRY.hGlow - ENTRY.hEnd));

// ---------------------------------------------------------------------------------------------------
// 땅에서 본 하늘(지평 좌표): 관측지와 시각 → 천정·북·동 방향(적도 좌표의 단위 벡터).
// 복사점을 따라가는 눈(horizonCam): 화면 가운데 = 겨누는 방향, 위 = 천정 쪽. 지평선은 가로 직선(y = cy + scale·tan(고도))이 된다.
// ---------------------------------------------------------------------------------------------------
export const SITE = {lat: 37.57, lon: 126.98, name: '서울'};          // 한국의 가운데쯤 — 그림용 관측지
/** 지방 항성시(°). GMST = 280.46061837 + 360.98564736629·(JD − J2000) — Meeus 12.4 의 1차항(오차 0.01° 안). */
export const lstDeg = (J, lon = SITE.lon) => mod360(280.46061837 + 360.98564736629 * (J - J2000) + lon);
export function localFrame(J, site = SITE) {
  const th = lstDeg(J, site.lon) * D2R, ph = site.lat * D2R;
  return {
    Z: [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)],
    N: [-Math.sin(ph) * Math.cos(th), -Math.sin(ph) * Math.sin(th), Math.cos(ph)],
    E: [-Math.sin(th), Math.cos(th), 0],
  };
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 방향 u(적도 단위 벡터)의 고도·방위각(°, 북 0 · 동 90). */
export function altAz(u, F) {
  const up = dot3(u, F.Z), e = dot3(u, F.E), n = dot3(u, F.N);
  return {alt: Math.asin(clamp(up, -1, 1)) * R2D, az: mod360(Math.atan2(e, n) * R2D)};
}
export const radiantAlt = (J, site = SITE) => altAz(RADIANT, localFrame(J, site)).alt;
/** 겨누는 방향 c 를 화면 (cx, cy) 에 두고 천정 쪽을 위로 하는 눈. scale = px/rad(그노몬). */
export function horizonCam(J, c, {scale = 1000, cx = 540, cy = 860, site = SITE} = {}) {
  const F = localFrame(J, site), zc = dot3(F.Z, c);
  const U = norm3([0, 1, 2].map(k => F.Z[k] - zc * c[k])), R = cross3(c, U);
  return {c, U, R, F, scale, cx, cy, alt: Math.asin(clamp(zc, -1, 1)) * R2D, az: altAz(c, F).az, horizonY: cy + scale * Math.tan(Math.asin(clamp(zc, -1, 1)))};
}
/** 방향 u → 화면 {x, y, front, alt}. */
export function camXY(u, cam) {
  const w = dot3(u, cam.c);
  if (w <= 0.05) return {x: 0, y: 0, front: false, alt: 0};
  return {x: cam.cx + cam.scale * dot3(u, cam.R) / w, y: cam.cy - cam.scale * dot3(u, cam.U) / w, front: true, alt: Math.asin(clamp(dot3(u, cam.F.Z), -1, 1)) * R2D};
}
/** 지평선 위 화면 x 자리의 방위각(°) — 산등성이 그림자가 하늘과 함께 옆으로 흐르게 하는 데 쓴다. */
export const azAtX = (x, cam) => mod360(cam.az + Math.atan((x - cam.cx) * Math.cos(cam.alt * D2R) / cam.scale) * R2D);
/** 땅에서 보이는 한 시간 수(모형): 그 시각의 ZHR × sin(복사점 고도) × 하늘 밝기 보정. 복사점이 지평선 아래면 0. */
export function seenRate(J, lm = 6.5, site = SITE) {
  const h = radiantAlt(J, site);
  return h <= 0 ? 0 : visibleRate(zhrAt(J), lm) * Math.sin(h * D2R);
}

// ---------------------------------------------------------------------------------------------------
// 달(낮은 정밀도 — Meeus 47장의 큰 항 몇 개, 오차 약 1° 안): 지는 때와 밝은 부분의 비율을 어림하는 데만 쓴다.
// ---------------------------------------------------------------------------------------------------
export function moonDir(J) {
  const d = J - J2000;
  const L = 218.316 + 13.176396 * d, Mm = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d, D = 297.850 + 12.190749 * d, Ms = 357.529 + 0.98560028 * d;
  const s = x => Math.sin(x * D2R);
  const lon = L + 6.289 * s(Mm) + 1.274 * s(2 * D - Mm) + 0.658 * s(2 * D) + 0.214 * s(2 * Mm) - 0.186 * s(Ms) - 0.114 * s(2 * F);
  const lat = 5.128 * s(F) + 0.281 * s(Mm + F) + 0.278 * s(Mm - F) + 0.173 * s(2 * D - F);
  const eps = 23.4393 * D2R, l = lon * D2R, b = lat * D2R;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b);
  return {u: [x, y * Math.cos(eps) - z * Math.sin(eps), y * Math.sin(eps) + z * Math.cos(eps)], lon: mod360(lon), lat};
}
export const sunLon = J => mod360(lonOf(earthPos(J)) + 180);
/** 달의 밝은 부분 비율 0..1(해와의 이각에서). */
export function moonLit(J) { const m = moonDir(J), el = Math.acos(clamp(Math.cos((m.lon - sunLon(J)) * D2R) * Math.cos(m.lat * D2R), -1, 1)); return (1 - Math.cos(el)) / 2; }
/** [J0, J1] 에서 fn(J) 가 양 → 음으로 바뀌는 첫 시각(없으면 null). 1분 간격. */
export function firstDown(fn, J0, J1) { let p = fn(J0); for (let J = J0 + 1 / 1440; J <= J1; J += 1 / 1440) { const q = fn(J); if (p > 0 && q <= 0) return J; p = q; } return null; }
export const moonAlt = (J, site = SITE) => altAz(moonDir(J).u, localFrame(J, site)).alt;

// ---------------------------------------------------------------------------------------------------
// 궤도를 보는 눈(정사영): 황도 좌표 [x, y, z](AU) → 화면. az = 눈이 있는 쪽의 황경(°), el = 황도면 위로 올려다본 각(°, 90 = 바로 위).
// 화면 위쪽 = 눈에서 멀어지는 쪽(el 이 작아지면 황도면이 납작한 타원으로 보인다). depth 가 클수록 눈에 가깝다(뒤의 것부터 그린다).
// ---------------------------------------------------------------------------------------------------
export function orbitCam({az = 0, el = 90, scale = 270, cx = 540, cy = 840} = {}) {
  const a = az * D2R, e = el * D2R;
  const R = [-Math.sin(a), Math.cos(a), 0];
  const U = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
  const B = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];      // 눈 쪽
  const proj = p => ({x: cx + scale * dot3(p, R), y: cy - scale * dot3(p, U), depth: dot3(p, B)});
  return {az, el, scale, cx, cy, R, U, B, proj};
}
/** 두 눈 사이(q 0..1): az·el·scale·cx·cy 를 잇는다(az 는 가까운 쪽으로 돈다). */
export function mixCam(c0, c1, q) {
  const L = (u, v) => u + (v - u) * q, d = ((c1.az - c0.az + 540) % 360) - 180;
  return orbitCam({az: c0.az + d * q, el: L(c0.el, c1.el), scale: Math.exp(L(Math.log(c0.scale), Math.log(c1.scale))), cx: L(c0.cx, c1.cx), cy: L(c0.cy, c1.cy)});
}
/** 파에톤 궤도가 황도면을 지나는 두 곳: 올라가는 곳(ν = −ω)과 내려가는 곳(ν = 180° − ω). */
export const NODE_UP = posAtNu(PHAETHON, 360 - PHAETHON.peri);          // 태양에서 약 0.16 AU — 수성의 길 안쪽
export const NODE_DOWN = posAtNu(PHAETHON, 540 - PHAETHON.peri);        // 태양에서 약 0.90 AU — 지구의 길 가까이
export const APHELION = posAtNu(PHAETHON, 180), PERIHELION = posAtNu(PHAETHON, 0);
