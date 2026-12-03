// 79 뇌의 용량과 시냅스 — 시냅스 모형(치수·배치·전달 사건·입자 경로·전압 곡선). PLAN.md 2~4절.
// 순수 ES 모듈: Node(2D 계기·소리·캐시 키)와 브라우저(scene3d.js)가 같은 파일을 읽는다. Node API·DOM·Math.random·Date.now 금지.
// 단위: 길이 nm, 시간 ms(모형 시간 tau). +Y 위(보내는 쪽), 틈 한가운데 y = 0, 회전축 = Y축, 카메라는 +Z 쪽.
// 모든 상태는 (tau, fires, grow, phase) 의 순수 함수다 — 프레임 사이에 기억하는 것이 없다.

// ---------------------------------------------------------------- 보조
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 정수 → [0,1) 해시(위치마다 고정된 '무작위' 값). */
export function hash01(...k) {
  let x = 0x811C9DC5;
  for (const v of k) { x ^= (v * 2654435761) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x2C1B3C6D); x = Math.imul(x ^ (x >>> 12), 0x297A2D39); x ^= x >>> 15; }
  return (x >>> 0) / 4294967296;
}
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = q => { q = clamp(q); return q * q * (3 - 2 * q); };
const easeOut = q => { q = clamp(q); return 1 - (1 - q) ** 3; };
const lerp = (a, b, q) => a + (b - a) * q;
const lerp3 = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q)];

// ---------------------------------------------------------------- 3절 치수
export const G = {
  CLEFT: 20, MEM: 6, PRE_Y: 10, POST_Y: -10,
  VES_R: 20, VES_SHELL: 5, VES_IN_R: 15, VES_SPACING: 43, N_VES: 170, N_DOCKED: 7, DOCK_Y: 36,
  // 옆모습 윤곽(바깥면) 조절점 [y, r]. 처음 두 점 사이(평평한 원판)는 직선.
  PRE_PROFILE: [[10, 0], [10, 150], [12, 190], [22, 235], [45, 290], [90, 345], [160, 385], [250, 400], [340, 392], [430, 365], [520, 318], [600, 255], [670, 185], [730, 130], [790, 105], [860, 100], [1700, 100]],
  POST_PROFILE: [[-10, 0], [-10, 150], [-12, 185], [-24, 225], [-55, 262], [-110, 280], [-190, 270], [-270, 235], [-340, 180], [-400, 120], [-450, 85], [-520, 72], [-700, 72], [-780, 90], [-830, 140], [-870, 230], [-900, 420],
  ],
  // 목의 나팔(y < −840)은 셰이더가 가지돌기 몸통의 윗면으로 내려 붙인다(DEND_BLEND — 몸통이 앞뒤로 둥글어 회전체 그대로는 앞쪽이 떠 보인다)
  PROFILE_SAMPLES: 90,
  DEND: {y: -1330, r: 450, len: 4000, holeR: 190, blendR: [120, 270], blendSink: 15},
  GROW_K: 0.28, GROW_Y: [-420, -300],
  HERO: [{x: -62}, {x: 48}, {x: 118}], HERO_Y: 36, HERO_FUSED_Y: 24, REFILL_Y: 95,
  SLICED: [{x: -150, y: 120}, {x: 20, y: 150}, {x: 170, y: 205}],
  NT_PER_VES: 34, NT_IN_R: 12, NT_R: 2.0, ION_R: 1.6,   // 입자는 보이도록 크게(시안에서 1.6·1.3 → 2.0·1.6)
  NT_JITTER: 1.2, VES_JITTER: 0.6,
  CA_X: [-120, -90, -34, 20, 76, 146], CA_Z: -14, CA_Y: 13, CA_BLOB: [3.2, 5.5, 3.2], CA_D: [3.0, 4.3], CA_PER: 6,
  REC_Y: -7, REC_BLOB: [3.4, 10.5, 3.4], REC_D: [3.6, 5.2], REC_TOP: 3.5, REC_BIND_Y: 2.5, ION_PER: 10,
  REC_FRONT_Z: -9, REC_FRONT_X: [-70, -22, 30, 82], REC_EXTRA_FRONT_X: [-118, 134], N_REC_BASE: 12, N_REC_EXTRA: 12,
  BIND_R: 110,
  MITO: {c: [-120, 470, -170], r: 78, len: 300, tilt: 25},   // len = 끝에서 끝(둥근 끝 포함) — 막을 뚫지 않는 읽기
  CUT_FAR: 460,
  // ---- v2-2 속의 자세한 것(모두 무광, z ≤ 0 쪽, 이름표 없음). 배치는 layout() 의 scaffold·filaments·tubules·struts.
  SCAFFOLD: {n: 220, r: [5, 9], y: [-18, -50], rmax: 150, zmax: -6, near: 26, seed: 80221},   // 받는 막 아래 단백질 층(수용체 밑이 더 빽빽)
  FILAMENTS: {n: 22, nNeck: 12, r: 2.8, zmax: -8, seed: 80222},                              // 받는 쪽 속의 뼈대 섬유(일부는 목으로). 시안에서 28·3.2 → 22·2.8(머리카락처럼 어수선해서)
  TUBULES: {n: 5, r: 6, y: [1700, 520], seed: 80223},                                         // 축삭 속의 긴 대롱
  STRUTS: {n: 16, r: 1.3, rr: [150, 185], zmax: -4, seed: 80224},                            // 틈을 가로지르는 가는 기둥
  VES_VAR: {r: 0.07, br: 0.06},                                                                // 주머니의 고르지 않음(반지름 ±7%, 밝기 ±6%)
};

export const T = {
  CA_OPEN: [0.05, 0.50], FUSE: 0.25, FUSE_STAGGER: 0.06, PORE: 0.08, FLATTEN: [0.45, 1.0], BIND: 0.14, OPEN_END: 1.6,
  CLEAR: [0.9, 2.4], REFILL: [3.0, 5.0], EPSP_RISE: 0.25, EPSP_DECAY: 2.2,
  // 아래는 PLAN 4.2 표의 나머지 값
  SWEEP: 0.03, PRE_DECAY: 0.35, CA_GONE: 0.6, NT_EXIT: [0.02, 0.10], BIND_PER_NM: 0.0008, REC_RAMP: 0.06, REC_CLOSE: 0.08,
  UNBIND: [1.3, 1.9], CLEAR_TAU: 0.25,
};

// ---------------------------------------------------------------- 윤곽
/** Catmull-Rom(중심) 으로 조절점을 매끈하게 잇는다. 처음 두 점(평평한 원판)은 직선. → [[y, r], …] 약 n 점 */
export function sampleProfile(ctrl, n = G.PROFILE_SAMPLES) {
  const P = ctrl, out = [];
  const flatN = 6;
  for (let i = 0; i < flatN; i++) out.push([P[0][0], lerp(P[0][1], P[1][1], i / flatN)]);
  // 곡선 구간(1 .. end): 호의 길이에 비례해 나눈다
  const seg = [];
  let total = 0;
  for (let i = 1; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(L); total += L; }
  const rest = n - flatN;
  for (let i = 1; i < P.length - 1; i++) {
    const p0 = P[i === 1 ? 0 : i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const k = Math.max(2, Math.round(rest * seg[i - 1] / total));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = c => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
      out.push([f(0), Math.max(0, f(1))]);
    }
  }
  out.push(P[P.length - 1].slice());
  return out;
}
/** 바깥면에서 2D 법선 안쪽으로 d 만큼 옮긴 윤곽. side +1 = 보내는 쪽(바깥 법선 (−tr, ty)), −1 = 받는 쪽. 축 위 점은 r = 0 에 둔다. */
export function offsetProfile(pts, d, side) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let ty = b[0] - a[0], tr = b[1] - a[1]; const L = Math.hypot(ty, tr) || 1; ty /= L; tr /= L;
    const ny = side > 0 ? -tr : tr, nr = side > 0 ? ty : -ty;   // 바깥 법선
    return [p[0] - d * ny, Math.max(0, p[1] - d * nr), ny, nr];
  });
}
let PROF = null;
export function profiles() {
  if (!PROF) {
    const pre = sampleProfile(G.PRE_PROFILE), post = sampleProfile(G.POST_PROFILE);
    PROF = {pre, post, preIn: offsetProfile(pre, G.MEM, 1), postIn: offsetProfile(post, G.MEM, -1), preN: offsetProfile(pre, 0, 1), postN: offsetProfile(post, 0, -1)};
  }
  return PROF;
}
/** 보내는 쪽 바깥면의 반지름 r(y) (y ≥ 10). */
export function preR(y) {
  const P = profiles().pre;
  if (y <= P[0][0]) return P[P.length > 6 ? 6 : 1][1];
  for (let i = 1; i < P.length; i++) if (P[i][0] >= y) { const a = P[i - 1], b = P[i]; return lerp(a[1], b[1], (y - a[0]) / Math.max(1e-6, b[0] - a[0])); }
  return P[P.length - 1][1];
}

// ---------------------------------------------------------------- 3.1 강화
export const growF = (y, grow) => 1 + G.GROW_K * grow * smoothstep(G.GROW_Y[0], G.GROW_Y[1], y);
/** 받는 쪽 머리의 강화(grow 0..1)로 옮긴 자리. 셰이더의 식과 같다. */
export function growXZ(x, y, z, grow) { const f = growF(y, grow); return [x * f, y, z * f]; }

// ---------------------------------------------------------------- 배치(결정적)
function segDist(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}
export function mitoAxis() {
  const m = G.MITO, h = m.len / 2 - m.r, a = m.tilt * Math.PI / 180, d = [Math.cos(a), Math.sin(a), 0];
  return [[m.c[0] - d[0] * h, m.c[1] - d[1] * h, m.c[2]], [m.c[0] + d[0] * h, m.c[1] + d[1] * h, m.c[2]]];
}
let LAYOUT = null;
/** {vesicles:[{x,y,z,docked,ao}], hero:[{x,y,z}], sliced:[{x,y,z}], caChannels:[{x,z}], receptors:[{x,z,extra,order,front}], mito, ntLocal:[[x,y,z]…]} */
export function layout() {
  if (LAYOUT) return LAYOUT;
  const rnd = mulberry32(76019);
  const hero = G.HERO.map(h => ({x: h.x, y: G.HERO_Y, z: 0}));
  const sliced = G.SLICED.map(s => ({x: s.x, y: s.y, z: 0}));
  const fixed = [...hero, ...sliced, ...G.HERO.map(h => ({x: h.x, y: G.REFILL_Y, z: 0}))];
  const ves = [];
  const [ma, mb] = mitoAxis();
  const okAt = (p, sp) => { for (const q of fixed) if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < sp) return false;
    for (const q of ves) if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < sp) return false;
    return segDist([p.x, p.y, p.z], ma, mb) > G.MITO.r + G.VES_R + 4; };
  // 바닥에 붙은 7개
  for (let k = 0; k < 20000 && ves.length < G.N_DOCKED; k++) {
    const a = Math.PI + rnd() * Math.PI, rr = 140 * Math.sqrt(rnd()), p = {x: rr * Math.cos(a), y: G.DOCK_Y, z: rr * Math.sin(a), docked: true};
    if (p.z > -30) continue;
    if (okAt(p, G.VES_SPACING)) ves.push(p);
  }
  for (let k = 0; k < 400000 && ves.length < G.N_VES; k++) {
    const y = 40 + rnd() * 390, R = 400, x = (rnd() * 2 - 1) * R, z = -24 - rnd() * (R - 24);
    if (Math.hypot(x, z) > preR(y) - G.MEM - 24) continue;
    if (rnd() > Math.exp(-(y - 40) / 170)) continue;
    const p = {x, y, z, docked: false};
    if (okAt(p, G.VES_SPACING)) ves.push(p);
  }
  // 무리 속 깊이(이웃 수)로 ao 0.6 ~ 1.0
  for (const v of ves) {
    let n = 0; for (const q of ves) if (q !== v && Math.hypot(v.x - q.x, v.y - q.y, v.z - q.z) < 95) n++;
    v.ao = 1 - 0.4 * clamp(n / 7);
  }
  // 수용체: 앞줄 + 흩어진 것. 흩어진 것은 주인공 자리 H0·H1 에서 BIND_R − 5 안(기본 전달 [1,0] 에서 모두 열리게 — 계획서에 더한 조건)
  const sites = [G.HERO[0].x, G.HERO[1].x];
  const near = (x, z, f) => sites.some(s => Math.hypot(x / f - s, z / f) <= G.BIND_R - 5);
  const receptors = [];
  for (const x of G.REC_FRONT_X) receptors.push({x, z: G.REC_FRONT_Z, extra: false, front: true});
  const scatter = (n, rmax, extra) => {
    let got = 0;
    for (let k = 0; k < 50000 && got < n; k++) {
      const x = (rnd() * 2 - 1) * rmax, z = -30 - rnd() * 110;
      if (Math.hypot(x, z) >= rmax || z < -140) continue;
      if (!near(x, z, 1)) continue;
      if (receptors.some(r => Math.hypot(r.x - x, r.z - z) < 26)) continue;
      receptors.push({x, z, extra, front: false}); got++;
    }
  };
  scatter(8, 140, false);
  const base = receptors.length;
  for (const x of G.REC_EXTRA_FRONT_X) receptors.push({x, z: G.REC_FRONT_Z, extra: true, front: true});
  scatter(10, 180, true);
  // 더해지는 것의 차례: 축에서 가까운 것부터(가장자리에서 미끄러져 들어온다)
  const extras = receptors.slice(base).map((r, i) => ({r, i})).sort((a, b) => Math.hypot(a.r.x, a.r.z) - Math.hypot(b.r.x, b.r.z));
  extras.forEach((e, k) => { e.r.order = k; });
  receptors.slice(0, base).forEach((r, k) => { r.order = -1; });
  // 주머니 속 신경전달물질 34개(z < 0 반구, 중심에서 ≤ 12)
  const ntLocal = [];
  for (let k = 0; k < 20000 && ntLocal.length < G.NT_PER_VES; k++) {
    const p = [(rnd() * 2 - 1) * 12, (rnd() * 2 - 1) * 12, -rnd() * 12];
    if (Math.hypot(...p) > G.NT_IN_R || p[2] > -G.NT_R - 0.2) continue;
    if (ntLocal.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 3.6)) continue;
    ntLocal.push(p);
  }
  // v2-2: 주머니마다 반지름·밝기의 작은 편차(위치마다 고정된 해시 — 위의 추출 순서를 바꾸지 않는다)
  ves.forEach((v, i) => { v.rs = 1 + G.VES_VAR.r * (2 * hash01(4101, i) - 1); v.br = 1 + G.VES_VAR.br * (2 * hash01(4102, i) - 1); });
  LAYOUT = {vesicles: ves, hero, sliced, caChannels: G.CA_X.map(x => ({x, z: G.CA_Z})), receptors, nBase: base, mito: {...G.MITO, axis: [ma, mb]}, ntLocal};
  Object.assign(LAYOUT, detailLayout(receptors));
  return LAYOUT;
}

// ---------------------------------------------------------------- v2-2 속의 자세한 것(배치, 결정적 — 무리마다 따로 시드)
/** 윤곽 [[y, r], …](y 가 한쪽으로만 변함)에서 높이 y 의 반지름. */
function radiusAt(prof, y) {
  for (let i = 1; i < prof.length; i++) {
    const a = prof[i - 1], b = prof[i];
    if ((y - a[0]) * (y - b[0]) <= 0 && a[0] !== b[0]) return lerp(a[1], b[1], (y - a[0]) / (b[0] - a[0]));
  }
  return prof[prof.length - 1][1];
}
/** 받는 쪽 안쪽면의 반지름(강화 전) — y ≤ −16. */
export const postInR = y => radiusAt(profiles().postIn.slice(6), Math.min(-16, y));
/** 보내는 쪽 안쪽면의 반지름 — y ≥ 16. */
export const preInR = y => radiusAt(profiles().preIn.slice(6), Math.max(16, y));

function detailLayout(receptors) {
  // 단백질 층: 받는 막 안쪽면(y −16) 바로 아래, 위 끝이 막 속(−12)을 넘지 않게. 수용체(기본 자리) 밑은 늘 받고, 그 밖은 0.4 의 확률.
  const S = G.SCAFFOLD, rs = mulberry32(S.seed), scaffold = [];
  for (let k = 0; k < 200000 && scaffold.length < S.n; k++) {
    const r = lerp(S.r[0], S.r[1], rs() ** 1.4), sx = 0.8 + 0.45 * rs(), sy = 0.62 + 0.3 * rs(), sz = 0.8 + 0.45 * rs();
    const x = (rs() * 2 - 1) * S.rmax, z = -rs() * S.rmax, yTop = -12 - r * sy;
    const y = lerp(Math.min(yTop, S.y[0]), S.y[1], rs() ** 1.6);   // 막 쪽에 몰림
    if (Math.hypot(x, z) > S.rmax || z > S.zmax || z + r * Math.max(sx, sz) > -1) continue;   // 잘린 면에 걸치지 않게
    if (Math.hypot(x, z) + r > postInR(y) - 2) continue;
    const under = receptors.some(q => Math.hypot(q.x - x, q.z - z) < S.near);
    if (!under && rs() > 0.4) continue;
    const rx = r * Math.max(sx, sz);
    if (scaffold.some(q => Math.hypot(q.x - x, (q.y - y) * 1.5, q.z - z) < 0.72 * (rx + q.rx))) continue;
    scaffold.push({x, y, z, r, sx, sy, sz, rx, rot: [(rs() - 0.5) * 0.6, rs() * 6.283, (rs() - 0.5) * 0.6], br: 0.9 + 0.2 * rs()});
  }
  // 뼈대 섬유: 단백질 층 아래에서 시작. 앞의 nNeck 가닥은 목(y −560 ~ −720)으로 모여 내려가고, 나머지는 머리 속에서 끝난다.
  const F = G.FILAMENTS, rf = mulberry32(F.seed), filaments = [];
  const inside = (p, m) => { const R = postInR(p[1]) - m - F.r, d = Math.hypot(p[0], p[2]); if (d > R) { p[0] *= R / d; p[2] *= R / d; } p[2] = Math.min(F.zmax - F.r, p[2]); return p; };
  for (let i = 0; i < F.n; i++) {
    const neck = i < F.nNeck;
    const a = Math.PI + (i + 0.5 + 0.6 * (rf() - 0.5)) / F.n * Math.PI, rho0 = 30 + 110 * Math.sqrt(rf());
    const p0 = [rho0 * Math.cos(a), -46 - 10 * rf(), Math.min(F.zmax - F.r, rho0 * Math.sin(a))];
    let p3;
    if (neck) { const b = Math.PI + rf() * Math.PI, rr = 14 + 40 * Math.sqrt(rf()); p3 = [rr * Math.cos(b), -640 - 200 * rf(), Math.min(F.zmax - F.r - 2, rr * Math.sin(b))]; }
    else { const b = a + (rf() - 0.5) * 1.2, y = -90 - 170 * rf(), rr = postInR(y) - F.r - 3; p3 = [rr * Math.cos(b), y, Math.min(F.zmax - F.r - 2, rr * Math.sin(b))]; }   // 머리 속 섬유는 벽에 가 닿는다
    const pts = [p0];
    const nMid = neck ? 4 : 2;
    for (let j = 1; j <= nMid; j++) {
      const q = j / (nMid + 1), e = neck ? q ** 0.8 : q;
      const p = [lerp(p0[0], p3[0], e) + (rf() * 2 - 1) * 26 * Math.sin(Math.PI * q), lerp(p0[1], p3[1], q), lerp(p0[2], p3[2], e) + (rf() * 2 - 1) * 20 * Math.sin(Math.PI * q)];
      pts.push(inside(p, 4));
    }
    pts.push(inside(p3, 2));
    filaments.push({pts, neck, r: F.r * (0.85 + 0.3 * rf())});
  }
  // 축삭 속의 긴 대롱: 곧게, 아래 끝은 조금씩 다른 높이
  const Tb = G.TUBULES, rt = mulberry32(Tb.seed), tubules = [];
  const tubXZ = [[-42, -28], [6, -58], [46, -24], [-18, -78], [30, -76]];
  for (let i = 0; i < Tb.n; i++) {
    const [x, z] = tubXZ[i % tubXZ.length];
    tubules.push({x: x + (rt() * 2 - 1) * 4, z: z + (rt() * 2 - 1) * 4, y0: Tb.y[1] + 90 * rt(), y1: Tb.y[0], r: Tb.r});
  }
  // 틈을 가로지르는 기둥: 축 거리 150~185, 뒤쪽 반원(z ≤ −4)에 고르게(조금 흩어지게). 위아래 끝은 두 막의 바깥면 속까지.
  const St = G.STRUTS, rq = mulberry32(St.seed), struts = [];
  const preY = r => r <= 150 ? 10 : lerp(10, 12, (r - 150) / 40), postY = r => r <= 150 ? -10 : lerp(-10, -12, (r - 150) / 35);
  for (let i = 0; i < St.n; i++) {
    const a = Math.PI + (i + 0.5 + 0.5 * (rq() - 0.5)) / St.n * Math.PI, rho = lerp(St.rr[0], St.rr[1], rq());
    const x = rho * Math.cos(a), z = Math.min(St.zmax - St.r, rho * Math.sin(a));
    struts.push({x, z, y0: postY(rho) - 1.5, y1: preY(rho) + 1.5, r: St.r * (0.85 + 0.3 * rq())});
  }
  return {scaffold, filaments, tubules, struts};
}

// ---------------------------------------------------------------- 4.2 사건
/** 강화 정도에 따른 수용체 k 의 크기(기본 12개 = 1, 더해지는 k번째 = (k+0.5)/12 를 지날 때 0 → 1). */
export function recScaleOf(r, grow) {
  if (!r.extra) return 1;
  const g0 = (r.order + 0.5) / G.N_REC_EXTRA;
  return smoothstep(g0 - 0.035, g0 + 0.035, grow);
}
/** 수용체의 자리(강화로 넓어진 곳, 더해지는 것은 가장자리에서 미끄러져 들어옴). */
export function recPos(r, grow) {
  const s = recScaleOf(r, grow);
  let [x, , z] = growXZ(r.x, G.REC_Y, r.z, grow);
  if (r.extra && s < 1) { const d = Math.hypot(x, z) || 1, k = 1 + (1 - s) * (60 / d); x *= k; z = Math.min(-2, z * k); }
  return [x, z, s];
}
/** fires → 융합 목록 [{fire, k, slot, tf, t0}] (자리가 아직 다시 채워지지 않았으면 그 자리는 건너뛴다) */
export function fusions(fires = []) {
  const list = [], last = {};
  const fs = fires.map((f, i) => ({...f, i})).sort((a, b) => a.t0 - b.t0);
  for (const f of fs) {
    (f.slots || []).forEach((slot, k) => {
      const tf = f.t0 + T.FUSE + T.FUSE_STAGGER * k;
      if (last[slot] !== undefined && tf < last[slot] + T.REFILL[1]) return;
      last[slot] = tf;
      list.push({fire: f.i, k, slot, tf, t0: f.t0});
    });
  }
  return list;
}
/** 한 전달(fire)에서 붙는 수용체: [{ri, fu(융합 색인), tb, dist}] — 먼저 융합한 자리가 차지한다. */
function bindings(fus, fireIdx, grow, L) {
  const mine = fus.map((f, i) => ({...f, i})).filter(f => f.fire === fireIdx).sort((a, b) => a.tf - b.tf);
  const out = [], taken = new Set();
  for (const f of mine) {
    const sx = G.HERO[f.slot].x;
    L.receptors.forEach((r, ri) => {
      if (taken.has(ri)) return;
      const s = recScaleOf(r, grow);
      if (s < 0.5) return;
      if (Math.hypot(r.x - sx, r.z) > G.BIND_R) return;                 // 자격: 기본 자리(강화 전 좌표)에서 잰 거리
      const [x, z] = recPos(r, grow), dist = Math.hypot(x - sx, z);        // 시각: 실제(넓어진) 자리까지의 거리
      taken.add(ri);
      out.push({ri, fu: f.i, tb: f.tf + T.BIND + T.BIND_PER_NM * dist, dist, s});
    });
  }
  return out;
}

const EPSP_NORM = (() => { const a = T.EPSP_DECAY, b = T.EPSP_RISE, x = Math.log(a / b) * a * b / (a - b); return 1 / (Math.exp(-x / a) - Math.exp(-x / b)); })();
/** 받는 세포의 전압 변화(모형 단위). 기본 12개 모두 열린 한 번의 꼭대기 = 1.0, 24개 = 2.0. */
export function epsp(tau, fires = [], grow = 0) {
  const L = layout(), fus = fusions(fires);
  let v = 0;
  fires.forEach((f, fi) => {
    const b = bindings(fus, fi, grow, L);
    if (!b.length) return;
    const t1 = Math.min(...b.map(q => q.tb)) + T.REC_RAMP * 0.5, x = tau - t1;
    if (x <= 0) return;
    const n = b.reduce((s, q) => s + q.s, 0);
    v += n / G.N_REC_BASE * (Math.exp(-x / T.EPSP_DECAY) - Math.exp(-x / T.EPSP_RISE)) * EPSP_NORM;
  });
  return v;
}

/** 쉬는 주인공 주머니의 떨림. 융합 직전 0.08 ms 동안 잦아들고, 다시 채워진 뒤 0.1 ms 동안 되살아난다(이어 붙는 곳에서 튀지 않게). */
function heroJitter(slot, tau, fus, phase) {
  let k = 1;
  for (const f of fus) {
    if (f.slot !== slot) continue;
    if (f.tf >= tau) k = Math.min(k, smoothstep(0, 0.08, f.tf - tau));
    else if (tau - f.tf < T.REFILL[1]) k = 0;
    else k = Math.min(k, smoothstep(T.REFILL[1], T.REFILL[1] + 0.1, tau - f.tf));
  }
  const w = wob(300 + slot, phase, G.VES_JITTER);
  return [w[0] * k, w[1] * k, 0];
}
// 틈 안에 머무는 입자의 한계: |y| ≤ 10 − 반지름(막에 묻히지 않게), z ≤ −(반지름 + 0.2)(자르는 면 z = 0 뒤)
const YC = G.CLEFT / 2 - G.NT_R, ZC = G.NT_R + 0.2;
// 작은 결정적 떨림(phase 초)
const wob = (seed, phase, amp) => {
  if (!amp) return [0, 0, 0];
  const a = hash01(seed, 1) * 6.283, b = hash01(seed, 2) * 6.283, c = hash01(seed, 3) * 6.283, w = 1.3 + hash01(seed, 4);
  return [amp * 0.6 * (Math.sin(phase * w * 2.1 + a) + 0.5 * Math.sin(phase * w * 3.7 + b)) / 1.5,
    amp * 0.6 * (Math.sin(phase * w * 1.7 + b) + 0.5 * Math.sin(phase * w * 4.3 + c)) / 1.5,
    amp * 0.6 * (Math.sin(phase * w * 2.5 + c) + 0.5 * Math.sin(phase * w * 3.1 + a)) / 1.5];
};
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** 두 점 사이를 옆으로 조금 휘어 가는 길(확산처럼). y 는 틈 안([−8.4, 8.4])에 묶는다. */
function wander(a, b, q, seed, amp) {
  const e = ease(q), p = lerp3(a, b, e), s = Math.sin(Math.PI * clamp(q));
  const d = [hash01(seed, 11) * 2 - 1, hash01(seed, 12) * 2 - 1, hash01(seed, 13) * 2 - 1];
  return [p[0] + d[0] * amp * s, clamp(p[1] + d[1] * amp * 0.25 * s, -YC, YC), Math.min(-ZC, p[2] + d[2] * amp * 0.6 * s)];
}
/** 틈 안에서 가쪽으로 퍼지며 사라짐: p0 에서 시작(시각 ts), 끝 tEnd 에 크기 0. */
function clearPath(p0, ts, tEnd, tau, seed) {
  const x = Math.max(0, tau - ts), rho0 = Math.abs(p0[0]);
  const rhoMax = Math.max(rho0 + 25, 40 + 150 * hash01(seed, 21));
  const rho = rho0 + (rhoMax - rho0) * (1 - Math.exp(-x / T.CLEAR_TAU));
  const sx = p0[0] === 0 ? (hash01(seed, 22) < 0.5 ? -1 : 1) : Math.sign(p0[0]);   // 처음 자리에서 이어서 출발(순간 이동 없음)
  const zt = -2 - 68 * hash01(seed, 23);
  const pz = Math.min(-ZC, lerp(p0[2], zt, 1 - Math.exp(-x / 0.4)));   // 깊은 곳(수용체 z ≥ −140)에서 떨어져도 이어서 −70 ~ −2 쪽으로
  const py = clamp(p0[1] + (hash01(seed, 24) * 2 - 1) * 4 * (1 - Math.exp(-x / 0.3)), -YC, YC);
  const s = 1 - smoothstep(ts + (tEnd - ts) * 0.35, tEnd, tau);
  return {p: [sx * rho, py, pz], s};
}

/**
 * 한 시각의 모든 상태. tau(ms), fires [{t0, slots:[…]}], grow 0..1, phase(초, 떨림용).
 * → {tau, grow, preGlow, preFront, postGlow, caOpen[6], recOpen[24], recScale[24], rec:[{x,z,s,open}], pores:[{x,z,r}],
 *    hero:[{slot,x,y,z,squash,spread,visible,ntIn}], nt:[{x,y,z,s}], ca:[…], ions:[…], events:[{name,tau,…}], epsp}
 */
export function state(tau, fires = [], grow = 0, phase = 0) {
  const L = layout(), fus = fusions(fires);
  const st = {tau, grow, phase, preGlow: 0, preFront: -100, postGlow: 0, caOpen: G.CA_X.map(() => 0), recOpen: L.receptors.map(() => 0),
    recScale: L.receptors.map(r => recScaleOf(r, grow)), rec: [], pores: [], hero: [], nt: [], ca: [], ions: [], events: []};
  // --- 전기 신호가 끝에 닿음(막 빛), 칼슘 통로
  fires.forEach((f, fi) => {
    const x = tau - f.t0;
    st.events.push({name: 'arrive', tau: f.t0, fire: fi}, {name: 'caOpen', tau: f.t0 + T.CA_OPEN[0], fire: fi}, {name: 'clear', tau: f.t0 + T.CLEAR[0], fire: fi},
      {name: 'close', tau: f.t0 + T.OPEN_END, fire: fi});
    if (x >= 0) {
      const amp = x < T.SWEEP ? 1 : Math.exp(-(x - T.SWEEP) / T.PRE_DECAY), front = x < T.SWEEP ? lerp(1000, -40, x / T.SWEEP) : -100;
      if (amp > st.preGlow) { st.preGlow = amp; st.preFront = front; }
    }
    const o = smoothstep(T.CA_OPEN[0], T.CA_OPEN[0] + 0.05, x) * (1 - smoothstep(T.CA_OPEN[1] - 0.05, T.CA_OPEN[1], x));
    for (let i = 0; i < st.caOpen.length; i++) st.caOpen[i] = Math.max(st.caOpen[i], o);
    // 칼슘: 통로마다 6개, 틈 → 통로 → 가까운 주인공 주머니와 막이 닿은 곳
    if (x > 0 && x < T.CA_GONE + 0.05) {
      L.caChannels.forEach((c, ci) => {
        let best = G.HERO[0].x; for (const h of G.HERO) if (Math.abs(h.x - c.x) < Math.abs(best - c.x)) best = h.x;
        for (let k = 0; k < G.CA_PER; k++) {
          const sd = 1000 + fi * 97 + ci * 13 + k, ts = T.CA_OPEN[0] + 0.012 + 0.036 * k + 0.012 * hash01(sd, 1);
          const q = x - ts; if (q < -0.02) continue;
          const a = [c.x + (hash01(sd, 2) * 2 - 1) * 7, 1.5 + 2 * hash01(sd, 3), c.z + (hash01(sd, 4) * 2 - 1) * 5];
          // 목표: 주머니가 막에 닿은 곳(주머니 바로 아래)의 옆 — 주머니 껍질 밖, 막 안쪽면 바로 위
          const side = c.x < best ? -1 : 1, tgt = [best + side * (11 + 6 * hash01(sd, 5)), 17.5 + 1.5 * hash01(sd, 6), -2.5 - 6 * hash01(sd, 8)];
          const m = [c.x, G.CA_Y, c.z];
          const p = q < 0.08 ? lerp3(a, m, ease(q / 0.08)) : lerp3(m, tgt, easeOut((q - 0.08) / 0.14));
          const tEnd = Math.min(T.CA_GONE, ts + 0.36);
          const s = smoothstep(-0.02, 0.0, q) * (1 - smoothstep(ts + 0.2, tEnd, x));
          if (s > 0.01) st.ca.push({id: `c${fi}:${ci}:${k}`, x: p[0], y: p[1], z: p[2], s});
        }
      });
    }
  });
  // --- 주인공 자리(융합)
  const fusedBy = G.HERO.map(() => null);
  fus.forEach((f, i) => { if (f.tf <= tau && (!fusedBy[f.slot] || fus[fusedBy[f.slot]].tf < f.tf)) fusedBy[f.slot] = i; });
  fus.forEach(f => st.events.push({name: 'fuse', tau: f.tf, slot: f.slot, fire: f.fire}, {name: 'release', tau: f.tf + T.NT_EXIT[0], slot: f.slot, fire: f.fire},
    {name: 'refill', tau: f.tf + T.REFILL[0], slot: f.slot, fire: f.fire}, {name: 'refilled', tau: f.tf + T.REFILL[1], slot: f.slot, fire: f.fire}));
  G.HERO.forEach((h, slot) => {
    const fi = fusedBy[slot], seed = 300 + slot;
    let y = G.HERO_Y, squash = 1, spread = 1, visible = true, scale = 1, ntIn = true, x = tau, poreK = 1;
    if (fi !== null) {
      const f = fus[fi]; x = tau - f.tf;
      if (x < T.PORE) y = G.HERO_Y - (G.HERO_Y - G.HERO_FUSED_Y) * ease(x / T.PORE);
      else if (x < T.FLATTEN[0]) y = G.HERO_FUSED_Y;
      else if (x < T.FLATTEN[1]) { const q = ease((x - T.FLATTEN[0]) / (T.FLATTEN[1] - T.FLATTEN[0])); y = lerp(G.HERO_FUSED_Y, 13, q); squash = 1 - 0.85 * q; spread = 1 + 0.25 * q; poreK = 1 - q; }
      else if (x < T.REFILL[0]) visible = false;
      else if (x < T.REFILL[1]) { const q = (x - T.REFILL[0]) / (T.REFILL[1] - T.REFILL[0]); y = lerp(G.REFILL_Y, G.HERO_Y, easeOut(q)); scale = smoothstep(0, 0.12, q); }
      ntIn = x >= T.REFILL[0];                                    // 다시 채워진 주머니는 새 물질을 가득 담고 온다
      if (x >= 0 && x < T.FLATTEN[1]) {
        const r = poreK * 20 * spread * Math.sqrt(Math.max(0, 1 - ((13 - y) / (20 * squash)) ** 2));   // 납작해지며 구멍이 닫힌다
        if (r > 0.05) st.pores.push({x: h.x, z: 0, r});
      }
    }
    const j = heroJitter(slot, tau, fus, phase);
    st.hero.push({slot, x: h.x + j[0], y: y + j[1], z: 0, squash, spread, scale, visible, ntIn});
  });
  // 쉬는(또는 다시 채워지는) 주머니 속 물질
  st.hero.forEach((h, slot) => {
    const fi = fusedBy[slot];
    if (!h.visible || (fi !== null && !h.ntIn)) return;
    const gen = fus.filter(f => f.slot === slot && f.tf <= tau).length;   // 몇 번째 주머니인가(다시 채워질 때마다 +1)
    L.ntLocal.forEach((p, j) => { const w = wob(5000 + slot * 64 + j, phase, G.NT_JITTER);
      st.nt.push({id: `v${slot}:${gen}:${j}`, x: h.x + (p[0] + w[0]) * h.scale, y: h.y + (p[1] + w[1]) * h.scale, z: Math.min(-ZC, (p[2] + w[2]) * h.scale), s: h.scale, inside: slot}); });
  });
  // --- 쏟아짐, 붙음, 열림, 이온, 치워짐
  const recClose = L.receptors.map(() => null);
  fires.forEach((f, fi) => {
    const b = bindings(fus, fi, grow, L);
    if (b.length) { const tb0 = Math.min(...b.map(q => q.tb)); st.events.push({name: 'bind', tau: tb0, fire: fi}, {name: 'open', tau: tb0 + T.REC_RAMP, fire: fi}); }
    const byFu = new Map();
    for (const q of b) { if (!byFu.has(q.fu)) byFu.set(q.fu, []); byFu.get(q.fu).push(q); }
    // 수용체 열림
    for (const q of b) {
      const tu = f.t0 + T.UNBIND[0] + (T.UNBIND[1] - T.UNBIND[0]) * hash01(700 + fi, q.ri), cl = Math.min(tu, f.t0 + T.OPEN_END);
      q.tu = tu; q.cl = cl;
      const o = smoothstep(q.tb, q.tb + T.REC_RAMP, tau) * (1 - smoothstep(cl, cl + T.REC_CLOSE, tau));
      st.recOpen[q.ri] = Math.max(st.recOpen[q.ri], o);
      // 이온 10개
      const [rx, rz] = recPos(L.receptors[q.ri], grow), span = Math.max(0.2, cl - q.tb - 0.1);
      for (let i = 0; i < G.ION_PER; i++) {
        const sd = 9000 + fi * 1000 + q.ri * 16 + i, ts = q.tb + 0.03 + span * (i + 0.3 * hash01(sd, 1)) / G.ION_PER, u = tau - ts;
        if (u < -0.03 || u > 0.75) continue;
        const a = [rx + (hash01(sd, 2) * 2 - 1) * 6, 6 + 2 * hash01(sd, 3), Math.min(-2, rz + (hash01(sd, 4) * 2 - 1) * 5)];
        const m = [rx, G.REC_Y - 2, rz];
        const dx = (hash01(sd, 5) * 2 - 1) * 70, dz = (hash01(sd, 6) * 2 - 1) * 50, dy = -30 - 90 * hash01(sd, 7);
        const e = [rx + dx * growF(dy, grow), dy, clamp(rz + dz, -150, -2)];
        const p = u < 0.1 ? lerp3(a, m, ease(u / 0.1)) : lerp3(m, e, easeOut((u - 0.1) / 0.45));
        const s = smoothstep(-0.03, 0, u) * (1 - smoothstep(0.3, 0.7, u));
        if (s > 0.01) st.ions.push({id: `i${fi}:${q.ri}:${i}`, x: p[0], y: p[1], z: p[2], s});
      }
    }
    // 신경전달물질: 융합한 주머니마다 34개
    fus.forEach((fu, fui) => {
      const gen = fus.filter(f => f.slot === fu.slot && f.tf < fu.tf).length;
      if (fu.fire !== fi) return;
      const xf = tau - fu.tf; if (xf < 0 || xf > T.CLEAR[1] + 0.2 + (fu.tf - f.t0)) return;
      const h = st.hero[fu.slot], hx = G.HERO[fu.slot].x;
      const mineB = byFu.get(fui) || [];
      // 붙을 점: 0,2,4,… 번 자리(가까운 수용체부터 둘씩)
      const sorted = mineB.slice().sort((a, b) => a.dist - b.dist), dest = new Map();
      let slotIdx = 0;
      for (const q of sorted) for (let d = 0; d < 2; d++) { const j = slotIdx < 17 ? slotIdx * 2 : (slotIdx - 17) * 2 + 1; if (j < G.NT_PER_VES) dest.set(j, {q, d}); slotIdx++; }
      // 융합 중의 주머니 모양(물질이 나가기 전)
      const yc = (() => { if (xf < T.PORE) return G.HERO_Y - (G.HERO_Y - G.HERO_FUSED_Y) * ease(xf / T.PORE); if (xf < T.FLATTEN[0]) return G.HERO_FUSED_Y; return G.HERO_FUSED_Y; })();
      L.ntLocal.forEach((lp, j) => {
        const sd = 20000 + fui * 64 + j, te = fu.tf + T.NT_EXIT[0] + (T.NT_EXIT[1] - T.NT_EXIT[0]) * j / (G.NT_PER_VES - 1);
        const w = wob(5000 + fu.slot * 64 + j, phase, G.NT_JITTER);
        const inside = [hx + lp[0] + w[0], yc + lp[1] + w[1], Math.min(-ZC, lp[2] + w[2])];
        const pr = st.pores.find(p => p.x === hx), prr = pr ? pr.r : 12;
        const pore = [hx + (hash01(sd, 1) * 2 - 1) * prr * 0.5, 7.5, -ZC - hash01(sd, 2) * prr * 0.55];
        let p, s = 1;
        if (tau < te - 0.02) p = inside;
        else if (tau < te) p = lerp3(inside, pore, ease((tau - (te - 0.02)) / 0.02));
        else {
          const D = dest.get(j);
          if (D) {
            const {q, d} = D, [rx, rz] = recPos(L.receptors[q.ri], grow);
            const tb = q.tb + 0.006 * d, top = [rx + (d ? 1.3 : -1.3), G.REC_BIND_Y, Math.min(-ZC, rz + (d ? -0.8 : 0.8))];
            if (tau < tb) p = wander(pore, top, (tau - te) / (tb - te), sd, 14);
            else if (tau < q.tu) p = add3(top, wob(sd, phase, 0.3 * Math.sin(Math.PI * clamp((tau - tb) / Math.max(1e-3, q.tu - tb)))));
            else { const c = clearPath(top, q.tu, Math.min(f.t0 + T.CLEAR[1], q.tu + 0.55), tau, sd); p = c.p; s = c.s; }
          } else {
            const wpt = [hx + (hash01(sd, 3) * 2 - 1) * 70, (hash01(sd, 4) * 2 - 1) * 7, -2 - 60 * hash01(sd, 5)];
            const tw = te + 0.12, tc = f.t0 + T.CLEAR[0] + 0.25 * hash01(sd, 6);
            if (tau < tw) p = wander(pore, wpt, (tau - te) / (tw - te), sd, 10);
            else if (tau < tc) p = add3(wpt, wob(sd, phase * 3, 1.2 * Math.sin(Math.PI * clamp((tau - tw) / Math.max(1e-3, tc - tw)))));   // 양 끝에서 0 — 이어 붙는 곳에서 튀지 않게
            else { const c = clearPath(wpt, tc, f.t0 + T.CLEAR[1] - 0.25 * hash01(sd, 7), tau, sd); p = c.p; s = c.s; }
          }
        }
        if (s > 0.01) st.nt.push({id: `v${fu.slot}:${gen}:${j}`, x: p[0], y: p[1], z: p[2], s});
      });
    });
  });
  st.rec = L.receptors.map((r, i) => { const [x, z, s] = recPos(r, grow); return {x, z, s, open: st.recOpen[i]}; });
  st.epsp = epsp(tau, fires, grow);
  st.postGlow = st.epsp;
  st.events.sort((a, b) => a.tau - b.tau);
  return st;
}

// ---------------------------------------------------------------- 화면 자리의 이름(스테이지가 이름표·지시선·자를 그린다)
/**
 * 이름 → 세계 좌표 [x, y, z]. 이름: hero0..2(주인공 주머니 중심), site0..2(방출 자리 = 막 바깥면의 구멍 자리), cleft(틈 가운데, 방출 자리 사이),
 * receptor<i>(수용체 꼭대기, 넓어진 자리), caChannel<i>(칼슘 통로 가운데), preTop(보내는 끝의 왼쪽 위 겉면, z = 0), pre(보내는 끝의 가운데),
 * postHead(받는 쪽 머리의 왼쪽 겉면, 가장 넓은 높이), post(머리 가운데), neck(목), dend(가지돌기 몸통 꼭대기), mito, ves<i>(보통 주머니),
 * preMem / postMem(틈 쪽 막 바깥면, 축 위), [x,y,z] 배열은 그대로.
 * v2 에서 더한 것: scaffold(받는 막 아래 단백질 층의 가운데), filament(목으로 가는 뼈대 섬유의 한 점), tubule<i>(축삭 속 대롱, y 1100), strut<i>(틈을 가로지르는 기둥).
 */
export function anchor(name, st = null) {
  if (Array.isArray(name)) return name;
  const L = layout(), grow = st ? st.grow : 0;
  let m;
  if ((m = /^hero(\d)$/.exec(name))) { const h = st ? st.hero[+m[1]] : null; return h ? [h.x, h.y, 0] : [G.HERO[+m[1]].x, G.HERO_Y, 0]; }
  if ((m = /^site(\d)$/.exec(name))) return [G.HERO[+m[1]].x, G.PRE_Y, 0];
  if ((m = /^receptor(\d+)$/.exec(name))) { const r = L.receptors[+m[1]]; if (!r) return null; const [x, z] = recPos(r, grow); return [x, G.REC_Y + G.REC_BLOB[1] / 2 + 2, z]; }
  if ((m = /^caChannel(\d)$/.exec(name))) { const c = L.caChannels[+m[1]]; return c ? [c.x, G.CA_Y, c.z] : null; }
  if ((m = /^ves(\d+)$/.exec(name))) { const v = L.vesicles[+m[1]]; return v ? [v.x, v.y, v.z] : null; }
  // v2: 속의 자세한 것(강화로 넓어진 자리)
  if ((m = /^strut(\d+)$/.exec(name))) { const s = L.struts[+m[1]]; return s ? [s.x, 0, s.z] : null; }
  if ((m = /^tubule(\d)$/.exec(name))) { const s = L.tubules[+m[1]]; return s ? [s.x, 1100, s.z] : null; }
  if (name === 'scaffold') return growXZ(10, -30, -40, grow);
  if (name === 'filament') { const fl = L.filaments.find(q => q.neck), p = fl.pts[2]; return growXZ(p[0], p[1], p[2], grow); }
  const f = growF(-110, grow);
  switch (name) {
    case 'cleft': return [(G.HERO[0].x + G.HERO[1].x) / 2, 0, -8];
    case 'preMem': return [0, G.PRE_Y, 0];
    case 'postMem': return [0, G.POST_Y, 0];
    case 'preTop': return [-preR(340), 340, 0];
    case 'pre': return [0, 300, 0];
    case 'postHead': return [-280 * f, -110, 0];
    case 'post': return [0, -150, 0];
    case 'neck': return [0, -600, 0];
    case 'dend': return [0, G.DEND.y + G.DEND.r, 0];
    case 'mito': return G.MITO.c.slice();
  }
  return null;
}
