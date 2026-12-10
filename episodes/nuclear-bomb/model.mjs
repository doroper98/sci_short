// 83 핵폭탄 — 한 자(one ruler). 화면의 수·비·질량·에너지·자리는 모두 여기서 계산한다(손으로 놓지 않는다).
// 원자 질량·결합 에너지: ame.json (AME2020, IAEA AMDC — 출처는 그 파일의 _source). 나머지 상수의 출처는 brief.md.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const AME = JSON.parse(fs.readFileSync(path.join(HERE, 'ame.json'), 'utf8'));
const M = k => AME.points[k].mass_u;

// ---- 상수 ----
export const C = 299792458;                 // m/s
export const U_MEV = 931.49410242;          // 1 u = 931.494 MeV/c²
export const MEV_J = 1.602176634e-13;
export const KT_J = 4.184e12;               // TNT 1 kt (정의값)
export const T_J = KT_J / 1000;             // TNT 1 t
export const HIRO_KT = 15;                  // 히로시마 원자폭탄 — 약 15 kt(추정 13~16), Wikipedia "Little Boy"
export const COIN_G = 0.729;                // 1원 알루미늄 동전(한국은행)

// ---- 질량 결손: U-235 + n → Ba-141 + Kr-92 + 3n (교과서의 대표 예) ----
export const FISSION = (() => {
  const before = M('U235') + M('n1'), after = M('Ba141') + M('Kr92') + 3 * M('n1');
  const dm = before - after;
  return {before, after, dm, mev: dm * U_MEV, frac: dm / before, protonFrac: dm / 1.007276467, nucleons: 236};
})();
// 쪼개짐 하나의 에너지 — 조각의 붕괴까지 합한 어림 200 MeV(마이트너·프리슈의 셈과 같은 값). 단계 수 어림에 쓴다.
export const MEV_PER_FISSION = 200;

// ---- 핵융합: D + T → He-4 + n ----
export const FUSION = (() => {
  const before = M('H2') + M('H3'), after = M('He4') + M('n1'), dm = before - after;
  return {before, after, dm, mev: dm * U_MEV, frac: dm / before};
})();

// ---- 같은 1 kg 에서 나오는 에너지(MJ/kg) — Wikipedia "Energy density" 표 ----
export const PER_KG = {tnt: 4.184, fission: 8.062e7, fusion: 3.374e8};
export const RATIO_FISSION_TNT = PER_KG.fission / PER_KG.tnt;    // ≈ 1.93e7 → "약 2천만 배"
export const RATIO_FUSION_FISSION = PER_KG.fusion / PER_KG.fission; // ≈ 4.2 → "약 네 배"

// ---- 히로시마: 15 kt → 질량, 칸 수 ----
export const HIRO = (() => {
  const E = HIRO_KT * KT_J, massG = E / C / C * 1000;
  const fissions = E / (MEV_PER_FISSION * MEV_J);
  return {E, massG, tonnes: HIRO_KT * 1000, fissions, gens: Math.log2(fissions)};
})();
// 에너지 격자: 칸 하나 = TNT 1톤. 150 × 100 = 15,000 칸 = 히로시마.
export const GRID = {cols: 150, rows: 100};
if (GRID.cols * GRID.rows !== HIRO.tonnes) throw new Error('GRID 칸 수가 히로시마 톤 수와 다르다');

// ---- 연쇄반응 ----
export const GEN_NS = 10;          // 한 단계 약 10 ns('셰이크'), Wikipedia "Shake (unit)"
export const GENS = 80;            // 2^80 ≈ 1.2e24 — HIRO.fissions(≈2.0e24)와 같은 자릿수(대본 '여든 번쯤')
export const gensCount = g => 2 ** g;
/** 화면 1초에 g 단계를 보일 때 실제보다 몇 배 느린가. */
export const slowdown = secPerGen => secPerGen / (GEN_NS * 1e-9);

// 결정적인 난수
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 덩어리 속 원자핵(2D 도식): 반지름 R 의 원 안에 n 개, 해바라기 배치 + 조금 흔듦. 단위 = px. */
export function lumpNuclei(n, R, seed = 83) {
  const r = rng(seed), out = [], g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const rr = R * Math.sqrt((i + 0.5) / n), a = i * g;
    out.push({x: rr * Math.cos(a) + (r() - 0.5) * 10, y: rr * Math.sin(a) + (r() - 0.5) * 10});
  }
  return out;
}

/** 연쇄반응 나무(모형: 단계마다 두 배). 0 번 원자핵에서 시작해, 쪼개진 원자핵마다 가장 가까운 아직 쪼개지지 않은 원자핵 둘로 중성자를 보낸다. */
export function chainTree(nuclei, gens, start = 0) {
  const used = new Set([start]), out = [{i: start, g: 0, from: -1}];
  let front = [0];
  for (let g = 1; g <= gens; g++) {
    const next = [];
    for (const k of front) {
      const src = nuclei[out[k].i];
      const cand = nuclei.map((q, j) => [j, (q.x - src.x) ** 2 + (q.y - src.y) ** 2]).filter(([j]) => !used.has(j)).sort((a, b) => a[1] - b[1]);
      for (const [j] of cand.slice(0, 2)) { used.add(j); out.push({i: j, g, from: out[k].i}); next.push(out.length - 1); }
    }
    front = next;
  }
  return out;
}

// ---- 임계질량(개념 모형) ----
// 3D 공 속 한 점에서 무작위 방향으로 날아간 중성자가, 평균 자유 행로 λ 의 지수 분포 거리 안에서 원자핵을 맞히면 쪼개짐.
// 쪼개짐마다 중성자 NU 개. 한 단계의 배수 k = NU · P(맞힘 | R/λ). 공 속 출발점은 고르게 둔다(어림).
export const NU = 2.5;
export function pHit(Rlam, n = 40000, seed = 7) {
  const r = rng(seed); let hit = 0;
  for (let i = 0; i < n; i++) {
    let x, y, z; do { x = 2 * r() - 1; y = 2 * r() - 1; z = 2 * r() - 1; } while (x * x + y * y + z * z > 1);
    const u = 2 * r() - 1, ph = 2 * Math.PI * r(), s = Math.sqrt(1 - u * u), dx = s * Math.cos(ph), dy = s * Math.sin(ph), dz = u;
    const b = x * dx + y * dy + z * dz, cc = x * x + y * y + z * z - 1, exit = -b + Math.sqrt(b * b - cc);   // 단위 공 밖까지의 거리
    const d = -Math.log(1 - r()) / Rlam;   // 지수 분포 거리(단위: R)
    if (d < exit) hit++;
  }
  return hit / n;
}
/** k 가 목표값이 되는 R/λ (이분법). */
export function radiusForK(k) {
  let lo = 0.05, hi = 20;
  for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; (NU * pHit(m) < k ? (lo = m) : (hi = m)); }
  return (lo + hi) / 2;
}
// 작은 공 k = 0.75(잦아듦), 큰 공 k = 1.35(늘어남) — 두 공의 반지름 비는 이 계산에서 나온다(화면 반지름의 비).
export const CRIT = (() => {
  const kS = 0.75, kL = 1.35, rS = radiusForK(kS), rL = radiusForK(kL), r1 = radiusForK(1);
  return {kS, kL, rS, rL, r1, ratio: rL / rS, ratio1: r1 / rS};
})();
/** 단계마다의 쪼개짐 수(기댓값): 1 에서 시작. */
export const critSeries = (k, n) => Array.from({length: n + 1}, (_, g) => k ** g);

// ---- 수소폭탄 시험의 위력(히로시마 = 1) ----
export const TESTS = [
  {year: 1952, mt: 10.4},   // 아이비 마이크
  {year: 1961, mt: 50},     // 차르 봄바(소련 자료 50 Mt)
].map(o => ({...o, x: o.mt * 1000 / HIRO_KT}));   // 693, 3333
export const YGRID = {cols: 70, rows: 48};        // 3,360 칸 ≥ 3,334(히로시마 + 차르 봄바)
if (YGRID.cols * YGRID.rows < Math.ceil(TESTS[1].x)) throw new Error('YGRID 가 작다');

// ---- 결합 에너지 곡선(AME2020) ----
export const CURVE = AME.curve.filter(([A]) => A >= 2 && A <= 240).map(([A, ba]) => [A, ba]);
export const BA = k => AME.points[k].BA_MeV;   // H2·H3·He4·Fe56·U235·Ba141·Kr92

// ---- 핵융합 온도 ----
export const FUSION_K = 1e8;   // 대표 온도 약 1억 도(10 keV ≈ 1.16억 K)
