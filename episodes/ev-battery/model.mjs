// 39 전기차 배터리 — 한 모형(같은 시계). scenes.mjs(그림)와 make_sound.mjs(소리)가 모두 여기서 읽는다.
// 화면의 셀 수·틈 비율·치수·거리·전압·이을 곳의 수는 모두 이 파일이 계산한다(손으로 놓은 값 없음).
// 셀 두 가지(모형 값, brief.md '모형의 값'):
//   원통형: 지름 21 mm, 길이 70 mm, 3.6 V × 5 Ah = 18 Wh            (batterydesign.net 21700 항목 — 규격 이름은 화면에 쓰지 않음)
//   각형:   173 × 45 × 110 mm, 3.65 V × 140 Ah = 511 Wh             (각형 100~280 Ah 가 흔함, 173 mm 폭 — batterydesign.net VDA 항목)
// 팩: 75 kWh(설명용). 셀 수 = 올림(팩 ÷ 셀 하나의 에너지).

export const CYL = {d: 21, h: 70, V: 3.6, Ah: 5};
export const PRI = {w: 173, t: 45, h: 110, V: 3.65, Ah: 140};
export const PACK_WH = 75000;
export const whOf = c => c.V * c.Ah;
export const CYL_WH = whOf(CYL), PRI_WH = whOf(PRI);                 // 18, 511
export const N_CYL = Math.ceil(PACK_WH / CYL_WH), N_PRI = Math.ceil(PACK_WH / PRI_WH);   // 4167, 147
export const RATIO = PRI_WH / CYL_WH;                                // 28.4
export const HEX_FILL = Math.PI / (2 * Math.sqrt(3));                // 0.9069 — 같은 원을 가장 빽빽이(벌집 배열) 놓은 평면의 채움
export const GAP_PCT = (1 - HEX_FILL) * 100;                         // 9.3
export const CYL_CORE = CYL.d / 2, PRI_CORE = PRI.t / 2;             // 가운데 → 가장 가까운 겉면(mm): 10.5, 22.5
export const SV_CYL = 2 / (CYL.d / 2) + 2 / CYL.h;                   // 부피당 겉넓이(/mm)
export const SV_PRI = 2 * (PRI.w * PRI.t + PRI.t * PRI.h + PRI.h * PRI.w) / (PRI.w * PRI.t * PRI.h);
export const SERIES = 96, PACK_V = SERIES * CYL.V;                   // 345.6 V(모형: 흔한 400 V 급의 예)
export const LINKS_PER_CELL = 2;                                     // 셀 하나에 이을 곳(+ 극, − 극)
export const LINKS_CYL = N_CYL * LINKS_PER_CELL, LINKS_PRI = N_PRI * LINKS_PER_CELL;   // 8,334 · 294

// ------------------------------------------------------------------ 팩 틀(위에서 본 모습, mm) — 셀 하나하나의 자리
// 원통형: 벌집 배열, 한 줄에 CYL_COLS 개, 줄 간격 d·√3/2, 홀수 줄은 반지름만큼 비킴. 셀 수 N_CYL 까지(마지막 줄은 덜 참).
export const CYL_COLS = 57;
export const CYL_ROWPITCH = CYL.d * Math.sqrt(3) / 2;
export const CYL_ROWS = Math.ceil(N_CYL / CYL_COLS);
export const cylPos = i => { const r = Math.floor(i / CYL_COLS), c = i % CYL_COLS; return [CYL.d / 2 + c * CYL.d + (r % 2) * CYL.d / 2, CYL.d / 2 + r * CYL_ROWPITCH]; };
export const CYL_TRAY = {w: CYL_COLS * CYL.d + CYL.d / 2, h: (CYL_ROWS - 1) * CYL_ROWPITCH + CYL.d};
// 각형: 두께 방향으로 나란히 세움. 한 줄에 PRI_COLS 개(147 = 7 × 21).
/** 넓이 w × h(mm)의 창을 빈틈없이 덮는 벌집 배열의 원 중심(창 가장자리에 걸치는 원까지) — 확대한 '공간 채움' 창에 쓴다 */
export function hexCover(w, h) {
  const rows = Math.ceil(h / CYL_ROWPITCH) + 2, cols = Math.ceil(w / CYL.d) + 2, out = [];
  for (let r = -1; r < rows; r++) for (let c = -1; c < cols; c++) out.push([c * CYL.d + ((r % 2 + 2) % 2) * CYL.d / 2, r * CYL_ROWPITCH]);
  return out;
}
export const PRI_COLS = 21;
export const PRI_ROWS = Math.ceil(N_PRI / PRI_COLS);
export const priPos = i => { const r = Math.floor(i / PRI_COLS), c = i % PRI_COLS; return [c * PRI.t, r * PRI.w]; };   // 왼쪽 위 모서리
export const PRI_TRAY = {w: PRI_COLS * PRI.t, h: PRI_ROWS * PRI.w};
// 두 틀을 같은 자로 나란히: 화면 px/mm
export const TRAY_GAP = 90;
export const TRAYS = (() => {
  const s = 0.455, totalW = (CYL_TRAY.w + TRAY_GAP + PRI_TRAY.w) * s, x0 = (1080 - totalW) / 2, top = 470;
  return {s, cyl: {x: x0, y: top}, pri: {x: x0 + (CYL_TRAY.w + TRAY_GAP) * s, y: top + (CYL_TRAY.h - PRI_TRAY.h) * s / 2}};
})();
/** 채우는 실행: [t0, t1] 동안 같은 75 kWh 를 양쪽이 함께 채운다(같은 시각에 다 참). 원통은 줄 단위, 각형은 하나씩. */
export function fillCounts(t, t0, t1) {
  const q = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  const rows = q * CYL_ROWS, nc = Math.min(N_CYL, Math.floor(rows) * CYL_COLS + Math.floor((rows % 1) * CYL_COLS));
  return {cyl: q >= 1 ? N_CYL : nc, pri: q >= 1 ? N_PRI : Math.floor(q * N_PRI), q};
}
/** 셀 n 개가 찬 시각(채우는 실행 안에서) — 소리 틱(100개마다)이 같은 시계에서 나온다 */
export function fillTimeCyl(n, t0, t1) { const r = Math.floor((n - 1) / CYL_COLS), c = (n - 1) % CYL_COLS; return t0 + (t1 - t0) * (r + (c + 1) / CYL_COLS) / CYL_ROWS; }
export function fillTimePri(n, t0, t1) { return t0 + (t1 - t0) * n / N_PRI; }
export const TICK_EVERY = 100;   // 셀 100개가 찰 때마다 틱(양쪽 같은 규칙 — 원통 쪽은 잦고 각형 쪽은 한 번)

// ------------------------------------------------------------------ 전지 속 단면(설명 모형 — 크기 과장, px)
// 왼쪽 음극(흑연 층 사이 리튬 자리), 가운데 분리막, 오른쪽 양극(금속 화합물의 빈자리), 위에 도선과 모터(또는 충전기).
export const CELLD = {
  top: 560, bot: 1140, an: [158, 392], sep: [526, 554], ca: [688, 922], cu: [146, 158], al: [922, 934],
  wireY: 492, motor: [540, 492], motorR: 38,
};
const LAYERS = 6, PER = 5;
export const N_SITES = LAYERS * PER;   // 30
const siteY = j => CELLD.top + 56 + j * (CELLD.bot - CELLD.top - 112) / (LAYERS - 1);
export const ANODE_SITES = Array.from({length: N_SITES}, (_, i) => { const j = Math.floor(i / PER), k = i % PER; return [CELLD.an[0] + 26 + k * (CELLD.an[1] - CELLD.an[0] - 52) / (PER - 1), siteY(j)]; });
export const CATH_SITES = Array.from({length: N_SITES}, (_, i) => { const j = Math.floor(i / PER), k = i % PER; return [CELLD.ca[0] + 26 + k * (CELLD.ca[1] - CELLD.ca[0] - 52) / (PER - 1), siteY(j)]; });
export const LAYER_YS = Array.from({length: LAYERS + 1}, (_, j) => siteY(j) - (siteY(1) - siteY(0)) / 2);
// 음극 자리 i → 양극 자리 ORDER[i]: 오른쪽(분리막에 가까운) 자리부터 내보내고, 양극은 분리막에 가까운 자리부터 채운다
export const ORDER_AN = Array.from({length: N_SITES}, (_, i) => i).sort((a, b) => (b % PER) - (a % PER) || a - b);
export const ORDER_CA = Array.from({length: N_SITES}, (_, i) => i).sort((a, b) => (a % PER) - (b % PER) || a - b);
const seg = pts => { const L = []; let s = 0; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(s); } return {pts, L, total: s}; };
export function along(path, q) {
  const d = Math.max(0, Math.min(1, q)) * path.total; let i = 0; while (i < path.L.length - 1 && path.L[i] < d) i++;
  const s0 = i ? path.L[i - 1] : 0, u = (d - s0) / Math.max(1e-9, path.L[i] - s0), a = path.pts[i], b = path.pts[i + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
/** 방전 때 k 번째로 나가는 리튬: 이온의 길(전해질·분리막)과 전자의 길(도선·모터) */
export function pathsDischarge(k) {
  const A = ANODE_SITES[ORDER_AN[k]], C = CATH_SITES[ORDER_CA[k]], C0 = CELLD.cu[0] + 6, A1 = CELLD.al[1] - 6;
  const ion = seg([A, [CELLD.an[1], A[1]], [CELLD.ca[0], C[1]], C]);
  const el = seg([A, [C0, A[1]], [C0, CELLD.wireY], [A1, CELLD.wireY], [A1, C[1]], C]);
  return {ion, el, A, C};
}
export const FLY = 1.6;              // 한 리튬이 나가서 양극에 닿기까지 화면에서 걸리는 시간(초) — 이온·전자 같음(닿는 순간 = 환원)
/** 흐름 실행: t0 부터 PERIOD 마다 하나씩, n 개. 사건 시각(나감·모터·분리막·도착)을 같은 시계로 */
export function flowRun(t0, period, n) {
  return Array.from({length: n}, (_, k) => {
    const p = pathsDischarge(k), t = t0 + k * period;
    const motorQ = (() => { // 전자가 모터 자리(가운데)를 지나는 몫
      let s = 0; const pts = p.el.pts; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (a[1] === CELLD.wireY && b[1] === CELLD.wireY && CELLD.motor[0] >= Math.min(a[0], b[0]) && CELLD.motor[0] <= Math.max(a[0], b[0])) return (s + Math.abs(CELLD.motor[0] - a[0])) / p.el.total; s += l; } return 0.5; })();
    const sepQ = (() => { const L0 = Math.hypot(CELLD.an[1] - p.A[0], 0), L1 = Math.hypot(CELLD.ca[0] - CELLD.an[1], p.C[1] - p.A[1]); return (L0 + L1 * (540 - CELLD.an[1]) / (CELLD.ca[0] - CELLD.an[1])) / p.ion.total; })();
    return {k, t, motor: t + FLY * motorQ, sep: t + FLY * sepQ, arrive: t + FLY, ...p};
  });
}
// 전압(설명용 직선 모형): 충전 상태 0 → 3.0 V, 1 → 4.2 V, 가운데 3.6 V
export const volt = soc => 3.0 + 1.2 * soc;

// ------------------------------------------------------------------ 띠 감기(전극 단면, 설명 모형)
// 띠 = 양극 · 분리막 · 음극 · 분리막(네 겹, 두께 BAND mm). 원통 반지름 10.5 mm 안에 심(반지름 CORE_R)부터 감는다.
export const BAND = 0.36, CORE_R = 2.0;                              // mm(모형 값 — 실제 두께는 제품마다 다름)
export const TURNS = (CYL.d / 2 - 0.3 - CORE_R) / BAND;              // 감은 바퀴 수(약 23.6)
export const BAND_LEN = Math.PI * ((CYL.d / 2 - 0.3) ** 2 - CORE_R ** 2) / BAND;   // 띠 길이(mm) ≈ π(R² − r₀²)/두께
export const DRAW_EVERY = 2;                                         // 그림은 두 바퀴마다 한 바퀴만(감긴 횟수 줄여 그림 — 각주)

// ------------------------------------------------------------------ 열(설명 모형): 열은 셀 속 전체에서 생기고 겉면으로만 나간다
// 알갱이 i 는 생긴 자리에서 가장 가까운 겉면으로 곧게 간다(층을 가로질러 — 느림). 각형에 냉각판을 붙이면 층을 따라 아래로(빠름).
export const HEAT_SPAWN = 0.03;                                      // 알갱이가 생기는 간격(초, 셀마다)
export const V_ACROSS = 9;                                           // 층을 가로지르는 빠르기(mm/s, 화면용 설명 값)
export const V_ALONG = 45;                                           // 층을 따라가는 빠르기(mm/s) — 실제로는 수십 배(출처 7), 화면은 5배로 줄임
const r01 = i => { const a = Math.sin(i * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };
/** 원통 단면(가운데 원점, mm): i 번째 알갱이의 생긴 자리 */
export function heatCyl(i) { const r = CYL.d / 2 * Math.sqrt(r01(i)), a = r01(i + 0.5) * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; }
/** 각형 단면(두께 × 높이, 가운데 원점, mm) */
export function heatPri(i) { return [(r01(i + 0.25) - 0.5) * PRI.t, (r01(i + 0.75) - 0.5) * PRI.h]; }
export function heatExitCyl(p) { const r = Math.hypot(...p), R = CYL.d / 2; return {to: r > 1e-6 ? [p[0] * R / r, p[1] * R / r] : [R, 0], dist: R - r}; }
export function heatExitPri(p, plate) {
  if (plate) return {to: [p[0], PRI.h / 2], dist: PRI.h / 2 - p[1], v: V_ALONG};
  const side = p[0] >= 0 ? 1 : -1; return {to: [side * PRI.t / 2, p[1]], dist: PRI.t / 2 - Math.abs(p[0]), v: V_ACROSS};
}

// ------------------------------------------------------------------ 압력(설명 모형): 평평한 긴 벽은 가운데가 가장 크게 부푼다
// 양 끝을 받친 판에 고른 압력: 처짐 w(x) ∝ x(L³ − 2Lx² + x³) (보 공식), 가운데에서 가장 큼. 둥근 벽은 둘레 전체에 고르게(모양 그대로).
export const bulge = u => { const x = Math.max(0, Math.min(1, u)); return (x * (1 - 2 * x * x + x * x * x)) / (5 / 16); };   // 가운데 = 1

// ------------------------------------------------------------------ 열 폭주(설명 모형 — 온도 숫자·시간 눈금 없음)
// dT/dτ = G0·2^((T−T0)/10) − H·(T − T0): 열을 내는 반응은 10 도마다 두 배로 빨라진다고 둔 어림(설명 모형).
// 냉각이 약하면(H_WEAK) 만나는 점이 없어 온도가 치솟고, 충분하면(H_STRONG) 조금 오르다 멈춘다.
export const LAP_K = 0.2;   // 되먹임 고리의 한 바퀴 = 생긴 열 5 단위(설명용)
export const RW = {T0: 0, G0: 1, H_WEAK: 0.12, H_STRONG: 0.3, Tstart: 2, Tmax: 60, dtau: 0.01};
export const gen = T => RW.G0 * Math.pow(2, (T - RW.T0) / 10);
export function simulate(H, tauMax = 40) {
  const out = []; let T = RW.Tstart, tau = 0, ph = 0;
  while (tau <= tauMax) { out.push({tau, T, g: gen(T), c: H * (T - RW.T0), ph}); const dT = gen(T) - H * (T - RW.T0); T = Math.min(RW.Tmax * 1.2, T + dT * RW.dtau); ph += gen(T) * RW.dtau * LAP_K; tau += RW.dtau; }
  return out;
}
export const RUN_WEAK = simulate(RW.H_WEAK), RUN_STRONG = simulate(RW.H_STRONG);
/** τ 에서의 상태(선형 보간 없이 가장 가까운 칸) */
export const stateAt = (run, tau) => run[Math.max(0, Math.min(run.length - 1, Math.round(tau / RW.dtau)))];
/** 되먹임 고리가 한 바퀴 돈 τ 들(위상 ph 가 정수를 넘을 때) */
export function laps(run, tauEnd) { const out = []; let n = 1; for (const s of run) { if (s.tau > tauEnd || s.T >= RW.Tmax) break; if (s.ph >= n) { out.push(s.tau); n++; } } return out; }
/** 약한 냉각 실행이 '위험' 띠(Tmax)에 닿는 τ */
export const TAU_HOT = (() => { for (const s of RUN_WEAK) if (s.T >= RW.Tmax) return s.tau; return 40; })();

// ------------------------------------------------------------------ 실행 계획(같은 시계)
export function plan(tl) {
  const S = id => tl.sentences.find(s => s.id === id), sc = id => tl.scenes.find(s => s.id === id);
  const word = (id, w, nth = 0) => { const s = S(id), tts = s.tts || s.text; let i = -1; for (let n = 0; n <= nth; n++) i = tts.indexOf(w, i + 1); if (i < 0) throw new Error(`no word ${w} in ${id}`); return s.chars[i].start; };
  const R = {};
  // hook: 결과 먼저 — 0.05~1.70 초에 같은 75 kWh 를 양쪽이 채움 → 2.4~4.2 되감기(빈 틀)
  R.hook = {f0: 0.05, f1: 1.40, rw0: 2.4, rw1: 4.2};
  // origin: 대포 → 라이덴병(단지) → 이어진 줄에 전기가 참 → 셀 줄 → 1991
  R.cannon = sc('origin').start + 0.2; R.jar = word('s02', '프랭클린') - 0.1; R.wire = word('s02', '이은') - 0.1; R.charge = word('s02', '그렇게') - 0.2;
  R.cells = S('s03').start - 0.3; R.year = word('s03', '천구백');
  // essence: 방전 흐름(1.1초마다 하나)
  const nRun = (t0, P, tEnd) => Math.floor((tEnd - FLY - 0.15 - t0) / P) + 1;
  { const t0 = sc('essence').start + 0.6; R.flow = flowRun(t0, 1.1, nRun(t0, 1.1, sc('essence').end)); }
  R.ox = word('s04', '산화') - 0.1; R.red = word('s04', '환원') - 0.1; R.sepHi = word('s05', '분리막') - 0.2; R.wireHi = word('s05', '도선') - 0.2;
  R.ionHi = word('s06', '이온이') - 0.1; R.both = S('s07').start;
  // cell: 충전된 상태 → 방전(전해질·도선) → 충전(바깥 전압이 거꾸로)
  R.full = S('s08').start; R.dis0 = word('s09', '방전할') + 0.2; R.disN = 20; R.disP = 0.22;
  R.dis = flowRun(R.dis0, R.disP, R.disN);
  R.chg0 = word('s10', '거꾸로') - 0.1; R.chgP = 0.18; R.chgN = R.disN;
  R.chg = Array.from({length: R.chgN}, (_, k) => { const d = R.dis[R.disN - 1 - k], t = R.chg0 + k * R.chgP;   // 거꾸로: 같은 길을 반대로
    return {k: d.k, t, arrive: t + FLY, motor: t + (d.arrive - d.motor), sep: t + (d.arrive - d.sep)}; });
  // wind: 감기(원통) → 캔 → 납작하게 감기(각형) → 잘라 쌓기
  R.w0 = word('s11', '둥글게') - 0.3; R.w1 = word('s11', '금속') - 0.1; R.can = word('s11', '캔에') - 0.1;
  R.zoomOut = S('s12').start - 0.3; R.flat0 = word('s12', '납작하게') - 0.1; R.flat1 = word('s12', '잘라') - 0.1; R.stack0 = word('s12', '쌓아') - 0.2; R.box = word('s12', '상자에') - 0.1;
  // pack: 직렬로 하나씩 이음(전압 +3.6 V) → 모듈 → 팩 → 차
  R.link0 = S('s13').start + 0.3; R.link1 = word('s13', '수백') + 0.6;
  R.linkT = Array.from({length: SERIES}, (_, i) => R.link0 + (R.link1 - R.link0) * Math.sqrt((i + 1) / SERIES));   // 처음엔 하나씩 천천히, 점점 빠르게
  R.module = word('s14', '모듈을') - 0.1; R.packT = word('s14', '팩을') - 0.1; R.car = word('s14', '차') - 0.2;
  // compare
  R.cmp0 = sc('compare').start; R.energy = word('s15', '스무'); R.fill0 = word('s16', '원통형은') - 0.1; R.fill1 = word('s16', '백오십') + 0.3;
  R.gap = S('s17').start; R.gapHi = word('s17', '틈이') - 0.1; R.flush = word('s17', '상자는') - 0.1;
  R.heat0 = S('s18').start; R.surf = word('s18', '겉면으로') - 0.1; R.core = word('s19', '가운데가') - 0.1; R.plate = word('s19', '냉각판에') - 0.2;
  R.pres0 = S('s20').start + 0.2; R.bul0 = word('s20', '부풀기') - 0.2; R.frame = word('s20', '틀로') - 0.1;
  R.safe0 = S('s21').start; R.energyHi = word('s21', '에너지가') - 0.1; R.links0 = word('s21', '잇기가') - 0.6; R.links1 = R.links0 + 1.8;
  R.pouch = S('s22').start + 0.2; R.pframe = word('s22', '바깥') - 0.1;
  // runaway: 약한 냉각(되먹임으로 치솟음) → 충분한 냉각(멈춤). 화면 τ = (t − t0) × TAU_RATE
  R.rw0 = sc('runaway').start + 0.6; R.rwHot = word('s23', '치솟는') + 0.3;
  R.tauRate = TAU_HOT / (R.rwHot - R.rw0);
  R.rw1 = S('s24').start + 0.3; R.sensors = word('s24', '온도를') - 0.2;
  R.lapsWeak = laps(RUN_WEAK, (R.rw1 - 0.3 - R.rw0) * R.tauRate).map(x => R.rw0 + x / R.tauRate);
  R.lapsStrong = laps(RUN_STRONG, (sc('runaway').end - R.rw1) * R.tauRate).map(x => R.rw1 + x / R.tauRate);
  // close: 다시 두 길
  { const t0 = sc('close').start + 0.4; R.cflow = flowRun(t0, 1.1, nRun(t0, 1.1, sc('close').end)); }
  return R;
}
