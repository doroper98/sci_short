// 30 데이터 센터 — 모형(기하·수치·시계). scenes.mjs 와 make_sound.mjs 가 같은 값을 쓴다. 화면의 수·길이·비율은 모두 여기서 계산한다.
// 단위: 미터(m), 초(s), 킬로와트(kW). 세계 좌표: x 오른쪽, y 위(데이터 홀의 바닥 = 0). 화면 좌표로는 cam(·) 이 바꾼다.
// 출처는 brief.md '출처'. 설명 모형(특정 시설 아님) — 공기 온도·PUE 나눔·랙 채움은 모형 값.
import {clamp, smooth, easeInOut, rng} from '../../pipeline/render/index.mjs';

// ---------- 랙(EIA-310) ----------
export const U_M = 0.04445;                 // 1U = 1.75 in = 44.45 mm
export const RACK_U = 42;                   // 흔한 랙 높이 42U
export const RACK_H = RACK_U * U_M;         // 1.867 m
export const RACK_D = 1.07;                 // 랙 깊이(m, 흔한 값)
// 랙 하나의 칸 채우기(위에서 아래로): 맨 위 1U 통신 장비(스위치) + 서버들(1U·2U·4U) — 합이 정확히 42U(빈칸 없음)
export const SLOTS = (() => {
  const sizes = [1, 1, 1, 2, 1, 1, 2, 1, 4, 1, 1, 2, 1, 1, 2, 1, 1, 4, 2, 1, 1, 2, 1, 1, 2, 2, 1];   // 서버(1칸~여러 칸)
  const used = 1 + sizes.reduce((a, b) => a + b, 0);
  if (used !== RACK_U) throw new Error(`rack fill ${used}U ≠ ${RACK_U}U`);
  const out = [{u0: RACK_U - 1, n: 1, kind: 'switch'}];
  let top = RACK_U - 1;
  for (const n of sizes) { top -= n; out.push({u0: top, n, kind: 'server'}); }
  return out;                                 // u0 = 아래쪽 칸 번호(0 = 맨 아래)
})();
export const N_SERVERS = SLOTS.filter(s => s.kind === 'server').length;

// ---------- 데이터 홀 단면(옆에서 본 모습, 설명 모형) ----------
export const FLOOR_D = 0.6;                 // 올린 바닥 아래 공기 길
export const CEIL = 3.0, CEIL_D = 0.6;      // 천장 높이, 천장 위 공기 길
export const HALL = (() => {
  const crah = [0, 0.9], hotA = [0.9, 1.9];
  const r1 = [hotA[1], hotA[1] + RACK_D], cold = [r1[1], r1[1] + 1.2], r2 = [cold[1], cold[1] + RACK_D], hotB = [r2[1], r2[1] + 1.0];
  return {crah, hotA, r1, cold, r2, hotB, x1: hotB[1], crahH: 2.2};
})();
// 랙 두 줄: 앞면(찬 공기를 빨아들이는 쪽)이 '나눔' 배치에서는 찬 통로를 마주 본다. '섞임' 배치(옛 서버실)에서는 둘 다 오른쪽을 본다.
export const ROWS = [{x: HALL.r1, frontSep: +1, frontMix: +1}, {x: HALL.r2, frontSep: -1, frontMix: +1}];

// ---------- 전기 ----------
export const ENIAC_KW = 150;                // 1946, Penn Engineering(스미스소니언은 140 kW)
export const AI_RACK_KW = 120;              // 한 제품에 대해 제조사가 밝힌 랙 전력
export const AVG_RACK_KW = 7.5;             // Uptime 2025 조사 평균(극단값 뺀 것) — '보통 랙은 10 kW 안쪽'
export const KW_MAX = 160;                  // kW 막대의 자(세 막대가 같은 자)

// ---------- 열을 담는 능력(같은 부피를 같은 온도만큼) ----------
export const WATER_VHC = 4.18e6;            // J/(m³·K) = 4.18 J/(g·K) × 1000 kg/m³
export const AIR_VHC = 1.184 * 1006;        // J/(m³·K), 25 °C 공기 1.184 kg/m³ × 1.006 kJ/(kg·K)
export const HEAT_RATIO = WATER_VHC / AIR_VHC;          // ≈ 3,509
export const HEAT_CELLS = Math.round(HEAT_RATIO);       // 격자 칸 수(공기 상자 하나 = 한 칸)
export const HEAT_COLS = 59;                            // 격자 폭(칸) — 줄 수는 계산

// ---------- 공기(설명 모형) ----------
export const T_SUPPLY = 24;                 // 찬 공기 °C(ASHRAE 권장 18~27 °C 안)
export const DT_SERVER = 12;                // 서버를 지나며 오르는 온도(모형)
export const RECIRC_MIX = 0.3;              // '섞임' 배치에서 앞 줄의 뜨거운 바람이 뒤 줄 앞으로 들어가는 몫(모형)
export const BYPASS_MIX = 0.35;             // '섞임' 배치에서 찬 공기가 서버를 거치지 않고 냉각기로 돌아가는 몫(모형)
export function airTemps(mixed) {
  // 나눔: 서버는 찬 공기만 마시고, 냉각기로는 데워진 공기만 돌아간다.
  // 섞임: 서버가 마시는 공기에 더운 바람이 RECIRC_MIX 만큼 섞이고, 냉각기로 가는 공기에는 서버를 거치지 않은 찬 공기가 BYPASS_MIX 만큼 섞인다.
  const r = mixed ? RECIRC_MIX : 0, b = mixed ? BYPASS_MIX : 0;
  const inlet = T_SUPPLY + r * DT_SERVER;                          // 한 번 섞임(모형)
  const exhaust = inlet + DT_SERVER;
  const ret = (1 - b) * exhaust + b * T_SUPPLY;
  return {inlet, exhaust, ret};
}

// ---------- PUE ----------
export const PUE_PARTS = [                   // IT 장비 전력 = 1 일 때(모형 값 · 시설마다 다름) — 합은 조사 평균 1.52(Uptime 2026)
  {key: 'it', name: 'IT 장비(서버·저장·통신)', v: 1.00},
  {key: 'cool', name: '냉각', v: 0.40},
  {key: 'loss', name: '전기 변환 손실·조명', v: 0.12},
];
export const PUE = PUE_PARTS.reduce((a, b) => a + b.v, 0) / PUE_PARTS[0].v;   // 1.52
export const PUE_IDEAL = 1.0;

// ---------- 빛의 왕복 ----------
export const C_KMS = 299792.458, N_FIBER = 1.468;
export const V_FIBER = C_KMS / N_FIBER;                 // ≈ 204,000 km/s
export const DIST_KM = 1000;                            // 편도
export const RTT_S = 2 * DIST_KM / V_FIBER;             // ≈ 0.0098 s

// ---------- 시계: 세계·계기·숫자·소리가 같은 시각을 쓴다(장면 코드와 make_sound.mjs 가 이 plan 하나를 읽는다) ----------
const w = (tl, s, word, o = 0) => tl.wordStart(s, word) + o;
export function plan(tl) {
  const P = {}, s = id => tl.sentence(id);
  // hook — 결과 먼저: 0초부터 전기가 들어와 서버가 데워지고 홀의 공기가 열로 차오른다(냉각을 멈춘 모형) → 되감기
  P.on0 = 0.0; P.on1 = 0.6; P.heat0 = 0.1; P.heat1 = 1.45; P.rw0 = 3.0; P.rw1 = 4.0;
  P.morph = [s('s01').end - 0.25, s('s01').end + 0.55];
  // origin
  P.out0 = s('s02').start - 0.3; P.out1 = P.out0 + 1.6;
  P.server = w(tl, 's02', '서버라는'); P.calc = w(tl, 's02', '계산하고'); P.store = w(tl, 's02', '저장하고'); P.trade = w(tl, 's02', '주고받는');
  P.eniac0 = w(tl, 's03', '에니악은', -0.3); P.eniac1 = P.eniac0 + 1.2; P.room = w(tl, 's03', '방'); P.kw150 = w(tl, 's03', '백오십킬로와트나');
  // heat
  P.zoomC0 = s('s04').start - 0.4; P.zoomC1 = P.zoomC0 + 1.2; P.sw = w(tl, 's04', '스위치가'); P.cur = w(tl, 's04', '전류가'); P.hot = w(tl, 's04', '열이');
  P.sig = w(tl, 's05', '신호로'); P.almost = w(tl, 's05', '거의');
  P.back0 = s('s06').start - 0.2; P.back1 = P.back0 + 1.3; P.compute = w(tl, 's06', '계산하고'); P.vent = w(tl, 's06', '밖으로');
  // rack
  P.zoomR0 = s('s07').start - 0.4; P.zoomR1 = P.zoomR0 + 1.3; P.slot = w(tl, 's07', '높이'); P.fill0 = w(tl, 's07', '층층이', -0.6); P.fill1 = s('s07').end + 0.5;
  P.net = w(tl, 's08', '통신'); P.fiber = w(tl, 's08', '광케이블이'); P.mesh = w(tl, 's08', '망으로');
  P.sub = w(tl, 's09', '변전'); P.volt = w(tl, 's09', '전압을'); P.ups = w(tl, 's09', '배터리를'); P.inn = w(tl, 's09', '들어옵니다');
  P.kwAvg = s('s10').start; P.kwAi = w(tl, 's10', '백이십킬로와트에'); P.kwEn = w(tl, 's10', '에니악에');
  // air
  P.hall0 = s('s11').start - 0.4; P.hall1 = P.hall0 + 1.3; P.fan = w(tl, 's11', '팬이'); P.front = w(tl, 's11', '앞쪽에서'); P.backAir = w(tl, 's11', '뒤로');
  P.flip0 = w(tl, 's12', '마주'); P.flip1 = P.flip0 + 1.4; P.coldA = w(tl, 's12', '찬 통로와'); P.hotA = w(tl, 's12', '뜨거운 통로를');
  P.sep = w(tl, 's13', '섞이지'); P.crah = w(tl, 's13', '냉각기가'); P.less = w(tl, 's13', '적은');
  // liquid
  P.box0 = s('s14').start - 0.1; P.pour0 = w(tl, 's14', '물은'); P.pour1 = w(tl, 's14', '담씀니다', 0.6); P.ratio = w(tl, 's14', '삼천배');
  P.plate0 = s('s15').start - 0.2; P.plate = w(tl, 's15', '금속판을'); P.stick = w(tl, 's15', '붙여'); P.carry = w(tl, 's15', '실어');
  // pue
  P.pue0 = s('s16').start - 0.3; P.total = w(tl, 's16', '전체가'); P.it = w(tl, 's16', '서버가'); P.div = w(tl, 's16', '나눈'); P.name = w(tl, 's16', '피유이라고');
  P.one = w(tl, 's17', '값이'); P.avg = w(tl, 's17', '평균은');
  // place
  P.place0 = s('s18').start - 0.3; P.outside = w(tl, 's18', '바깥'); P.cold = w(tl, 's18', '차고'); P.feed = w(tl, 's18', '전기와');
  P.far0 = s('s19').start - 0.2; P.go = w(tl, 's19', '천킬로미터'); P.late = w(tl, 's19', '멀면');
  // close
  P.end0 = s('s20').start - 0.5;
  return P;
}
/** 빛의 왕복을 보이는 구간 — 실제 RTT_S 를 TRIP_SEC 동안 보이므로 느리게 하는 배율은 계산값 */
export const TRIP_SEC = 3.0, TRIP_GAP = 0.6;
export const SLOWDOWN = TRIP_SEC / RTT_S;

export {clamp, smooth, easeInOut, rng};
