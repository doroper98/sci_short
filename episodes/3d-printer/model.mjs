// 59 3D 프린터 — 한 자(mm)로 계산하는 모형. 장면(scenes.mjs)·시각표(plan.mjs)·화면 숫자가 모두 이 파일의 값을 쓴다.
// 물건: 높이 20 mm 체스 말(폰) 꼴 회전체 — 받침 원판, 좁아지는 몸통, 넓은 깃(아랫면이 수평 = 받침이 필요한 곳), 목, 머리(공).
// 층: 두께 h(기본 0.2 mm) — 층 k(1..N)의 단면 반지름은 그 층 가운데 높이의 r(z).
// 선: 노즐 0.4 mm, 선 폭 0.45 mm · 높이 0.2 mm — 단면은 양 끝이 반원인 직사각형(슬라이서 모형, brief 출처 9).
// 시간: 경로 길이 ÷ 속도(작은 층은 최소 층 시간까지 늦춤) + 층마다 덧붙는 시간(이동·높이 바꿈). 수치는 흔한 설정의 어림이며 기종마다 다르다(brief 단순화 메모).

export const HEIGHT = 20;            // mm
export const NOZZLE = 0.4, LINE_W = 0.45, FIL_D = 1.75;
export const LAYER = 0.2;
export const PERIMETERS = 3, INFILL = 0.2, SOLID_LAYERS = 4;
export const SPEED = {wall: 30, infill: 60, solid: 40, support: 50};   // mm/s — 바깥 벽은 느리게(겉면), 속은 빠르게
export const LAYER_OVERHEAD = 2;                                         // s — 층마다 이동·높이 바꿈
export const MIN_LAYER_SEC = 10;                                         // s — 작은 층은 식을 틈을 주려고 늦춘다(슬라이서의 '최소 층 시간')
export const OVERHANG_DEG = 45;

// ---- 모양 r(z), mm --------------------------------------------------------------------------------
const BASE = [0, 1.6, 7.0], CHAMF = [1.6, 2.6], BODY = [2.6, 11.6, 5.6, 2.4];
export const COLLAR = {z0: 11.6, z1: 12.6, r: 4.4};
const NECK = {z0: 12.6, r: 1.9};
export const HEAD = {c: 16.9, R: 3.1};
// 목 → 머리: 머리 공에 접하는 원뿔(기울기 dr/dz = 0.8, 수직에서 약 39°) — 45° 보다 서 있어 받침이 필요 없다.
const CONE_K = 0.8;
const CONE_RT = HEAD.R / Math.sqrt(1 + CONE_K * CONE_K), CONE_ZT = HEAD.c - CONE_K * CONE_RT;
const CONE_Z0 = CONE_ZT - (CONE_RT - NECK.r) / CONE_K;

export function bodyR(z) {
  const u = (z - BODY[0]) / (BODY[1] - BODY[0]);
  return BODY[3] + (BODY[2] - BODY[3]) * Math.pow(Math.max(0, 1 - u), 1.6);
}
export function radius(z) {
  if (z < 0 || z > HEIGHT) return 0;
  if (z < BASE[1]) return BASE[2];
  if (z < CHAMF[1]) return BASE[2] + (BODY[2] - BASE[2]) * (z - CHAMF[0]) / (CHAMF[1] - CHAMF[0]);
  if (z < BODY[1]) return bodyR(z);
  if (z < COLLAR.z1) return COLLAR.r;
  if (z < CONE_Z0) return NECK.r;
  if (z < CONE_ZT) return NECK.r + CONE_K * (z - CONE_Z0);
  const d = z - HEAD.c; return Math.sqrt(Math.max(0, HEAD.R * HEAD.R - d * d));
}
/** 겉면 매끈한 윤곽(그리기용): [[r, z], …] 아래→위 */
export function profile(n = 400) { const o = []; for (let i = 0; i <= n; i++) { const z = HEIGHT * i / n; o.push([radius(Math.min(z, HEIGHT - 1e-6)), z]); } return o; }

// ---- 층 ------------------------------------------------------------------------------------------
export function layers(h = LAYER, scale = 1) {
  const n = Math.round(HEIGHT * scale / h), L = [];
  for (let k = 1; k <= n; k++) { const z = (k - 0.5) * h; L.push({k, z0: (k - 1) * h, z1: k * h, r: radius(z / scale) * scale}); }
  return L;
}
/** 받침(서포트): 층 k 에서 위쪽 물체가 아래층보다 h·tan45° 넘게 튀어나온 곳을 바닥 쪽으로 받친다.
 *  돌려주는 것: 층마다 {rin, rout} — 받침이 차지하는 고리(없으면 null). 깃 아랫면 바로 밑 한 층은 비운다(떼어 내기 쉬운 틈). */
export function supports(L, h = LAYER) {
  const lim = h * Math.tan(OVERHANG_DEG * Math.PI / 180), need = [];
  for (let i = 1; i < L.length; i++) if (L[i].r - L[i - 1].r > lim + 1e-9) need.push({i, rout: L[i].r});
  return L.map((l, j) => {
    let rout = 0;
    for (const nd of need) if (j < nd.i - 1 && l.r < nd.rout) rout = Math.max(rout, nd.rout);
    return rout > l.r ? {rin: l.r, rout} : null;
  });
}

// ---- 층 하나의 경로(위에서 본 평면, mm, 원점 = 축) ----------------------------------------------------
/** 바깥 벽 3바퀴(바깥 → 안) + 속 채움(격자 — ±45° 두 방향, 약 20%). solid 이면 한 방향 촘촘한 줄. */
export function layerPath(r, k, solid = false) {
  const walls = [];
  for (let p = 0; p < PERIMETERS; p++) { const rr = r - LINE_W * (p + 0.5); if (rr > LINE_W * 0.6) walls.push(rr); }
  const rin = r - LINE_W * PERIMETERS, fill = [];
  if (rin > LINE_W) {
    // 격자: 두 방향(±45°)을 한 층에 함께 — 방향마다 줄 간격 2·w/채움률 = 4.5 mm 라 두 방향 합쳐 약 20%. solid 이면 한 방향 촘촘히.
    const gap = solid ? LINE_W : 2 * LINE_W / INFILL;
    const dirs = solid ? [(k % 2 ? 1 : -1) * Math.PI / 4] : [Math.PI / 4, -Math.PI / 4];
    for (const ang of dirs) {
      const ca = Math.cos(ang), sa = Math.sin(ang), off = solid ? 0 : gap / 2;
      for (let s = -Math.floor((rin + off) / gap) * gap + off; s <= rin; s += gap) {
        const half = Math.sqrt(Math.max(0, rin * rin - s * s)); if (half < 0.2) continue;
        fill.push([[s * ca - half * sa, s * sa + half * ca], [s * ca + half * sa, s * sa - half * ca]]);
      }
    }
  }
  const lenWalls = walls.reduce((a, rr) => a + 2 * Math.PI * rr, 0);
  const lenFill = fill.reduce((a, [p, q]) => a + Math.hypot(p[0] - q[0], p[1] - q[1]), 0);
  return {walls, fill, rin, lenWalls, lenFill};
}

// ---- 시간 --------------------------------------------------------------------------------------------
/** 층 하나가 '꽉 채움'인가: 맨 아래 SOLID_LAYERS 층, 위로 드러나는 면(윗면) 아래 SOLID_LAYERS 층의 드러난 고리, 받침 위에 얹히는 면. */
function solidArea(L, j) {
  const l = L[j], n = SOLID_LAYERS;
  if (j < n) return Math.PI * l.r * l.r;
  let rUp = Infinity, rDn = Infinity;
  for (let q = 1; q <= n; q++) { rUp = Math.min(rUp, L[j + q]?.r ?? 0); rDn = Math.min(rDn, L[j - q]?.r ?? 0); }
  const cover = Math.min(l.r, rUp, rDn);
  return Math.PI * (l.r * l.r - cover * cover);
}
export function printTime(h = LAYER, scale = 1) {
  const L = layers(h, scale), S = supports(L, h);
  let t = 0, len = 0, extruded = 0;
  const per = [];
  L.forEach((l, j) => {
    const p = layerPath(l.r, l.k);
    const solid = solidArea(L, j), inner = Math.PI * Math.max(0, p.rin) ** 2;
    const sparse = Math.max(0, inner - Math.min(inner, solid));
    const lenSolid = Math.min(inner, solid) / LINE_W, lenSparse = sparse * INFILL / LINE_W;
    const sp = S[j], lenSup = sp ? Math.PI * (sp.rout ** 2 - sp.rin ** 2) * 0.15 / LINE_W : 0;
    const dt = p.lenWalls / SPEED.wall + lenSolid / SPEED.solid + lenSparse / SPEED.infill + lenSup / SPEED.support;
    const dt2 = Math.max(dt, MIN_LAYER_SEC) + LAYER_OVERHEAD;
    t += dt2; per.push(t);
    const lj = p.lenWalls + lenSolid + lenSparse + lenSup; len += lj;
    extruded += lj * lineArea(h);
  });
  return {seconds: t, minutes: t / 60, layers: L.length, pathMm: len, cumulative: per, filamentMm: extruded / filamentArea()};
}

/** 지난 실제 시간(초)에서 쌓인 층 수(실수) — printTime() 의 층별 누적 시간표를 이진 탐색해 거꾸로 찾는다.
 *  정수 부분 = 다 쌓은 층 수, 소수 부분 = 지금 층의 진행 비율. 화면의 물건·계기·시계가 같은 모형 시간을 쓰게 한다. */
export function layersAt(pt, sec) {
  const c = pt.cumulative, n = c.length;
  if (sec <= 0) return 0;
  if (sec >= c[n - 1]) return n;
  let lo = 0, hi = n - 1;                       // c[lo..hi] 에서 sec < c[k] 인 첫 k
  while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] > sec) hi = m; else lo = m + 1; }
  const t0 = lo ? c[lo - 1] : 0;
  return lo + (sec - t0) / (c[lo] - t0);
}

// ---- 부피 보존 -------------------------------------------------------------------------------------
export const filamentArea = () => Math.PI * (FIL_D / 2) ** 2;                                   // 2.405 mm²
export const lineArea = (h = LAYER, w = LINE_W) => (w - h) * h + Math.PI * (h / 2) ** 2;         // 0.0814 mm²
export const stretch = () => filamentArea() / lineArea();                                       // ≈ 29.5
