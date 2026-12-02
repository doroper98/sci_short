// 78 물 분자 — 모형(기하·점 구름·시계). scenes.mjs 와 make_sound.mjs 가 같은 값을 쓴다.
// 단위: 피코미터(pm). 분자 좌표: O 핵이 원점, H–O–H 평면 = x·y 평면, y 위쪽, z 시청자 쪽.
// 결합 길이 95.84 pm, 결합각 104.5°(water.lsbu.ac.uk). 정사면체 각 109.47°. 비공유 쌍 사이 각은 '더 넓게 퍼짐'을 보이는 설명값.
// 점 구름은 확률 밀도에서 뽑은 표본(설명 모형) — 모듈을 읽을 때 씨앗 고정 난수로 한 번 만든다(프레임마다 같다).
import {rng, clamp, smooth, easeInOut} from '../../pipeline/render/index.mjs';

export const D2R = Math.PI / 180;
export const R_OH = 95.84;                     // pm
export const ANG_REAL = 104.5, ANG_TET = 109.4712;
export const BETA_REAL = ANG_REAL / 2, BETA_TET = ANG_TET / 2;
export const LAM_REAL = 58.5;                  // 비공유 쌍 반각(설명값: 정사면체 54.7° 보다 넓게)
export const ATOM_R = 60;                      // 산소 원자 반지름 약 60 pm(공유 반지름 66 pm, 계산 반지름 48 pm 사이의 어림)
export const NUC_FM = 3.0;                     // 산소 핵 반지름 약 3 fm(1.2·16^(1/3) ≈ 3.0 fm)
export const RATIO = ATOM_R * 1000 / NUC_FM;   // 2만
export const BALL = {O: 40, H: 28};            // 공-막대 모형의 공 반지름(그림값)

// ---------- 벡터 ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
/** dir 에 수직인 정규 직교 두 벡터 */
export function frame(dir) {
  const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const e1 = norm(cross(dir, ref)), e2 = cross(dir, e1);
  return [e1, e2];
}
/** 결합 반각 beta, 비공유 반각 lam → 네 방향 [b1, b2, l1, l2] */
export function dirs(beta, lam) {
  const b = beta * D2R, l = lam * D2R;
  return [[-Math.sin(b), -Math.cos(b), 0], [Math.sin(b), -Math.cos(b), 0], [0, Math.cos(l), Math.sin(l)], [0, Math.cos(l), -Math.sin(l)]];
}
export const hPos = beta => dirs(beta, 54.7).slice(0, 2).map(d => mul(d, R_OH));

// ---------- 점 구름 ----------
// 무리: 0 안쪽 쌍(산소 핵 곁), 1·2 결합 쌍(H1·H2 쪽), 3·4 비공유 쌍
export const COUNTS = [400, 1500, 1500, 1500, 1500];
const R = rng(780212);
function gauss() { let u = 0; while (u === 0) u = R(); const v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export const NPTS = COUNTS.reduce((a, b) => a + b, 0);
export const G = new Uint8Array(NPTS), N1 = new Float32Array(NPTS), N2 = new Float32Array(NPTS), N3 = new Float32Array(NPTS);
export const U = new Float32Array(NPTS), U2 = new Float32Array(NPTS), BALLOF = new Uint8Array(NPTS);
{
  let i = 0;
  COUNTS.forEach((n, g) => { for (let k = 0; k < n; k++, i++) {
    G[i] = g; N1[i] = gauss(); N2[i] = gauss(); N3[i] = gauss(); U[i] = R(); U2[i] = R();
    BALLOF[i] = g === 1 ? (R() < 0.62 ? 1 : 0) : g === 2 ? (R() < 0.62 ? 2 : 0) : 0;   // 공-막대의 어느 공 겉면에서 나오는가
  } });
}
export const LOBE = {bond: {d: 60, sL: 26, sT: 16.5}, lone: {d: 48, sL: 22, sT: 19.5}, inner: 9};

/**
 * 점 위치를 out(Float32Array 3n)에 쓴다.
 * S = {beta, lam, swell(비공유 쌍 퍼짐 배율), same(비공유 쌍을 결합 쌍 모양으로), wholeB·wholeL·whole(0 네 갈래 → 1 전체 밀도), polar(0..1 결합 구름이 산소 쪽으로), ballQ(0 공-막대 겉면 → 1 구름: 수 또는 함수 i→q)}
 * 무리 중심은 S.centers(5×3)에 쓴다(음영용).
 */
export function positions(S, out, centers) {
  const D = dirs(S.beta, S.lam), F = D.map(frame), H = [mul(D[0], R_OH), mul(D[1], R_OH)];
  const sw = S.swell ?? 1, whB = S.wholeB ?? S.whole ?? 0, whL = S.wholeL ?? S.whole ?? 0, po = S.polar ?? 0, same = S.same ?? 0;
  const bondWhole = 50 - 14 * po, lb = LOBE.bond, ll = LOBE.lone;
  const ballQ = S.ballQ;
  const bc = [[0, 0, 0], H[0], H[1]], br = [BALL.O, BALL.H, BALL.H];
  if (centers) {
    centers[0] = [0, 0, 0];
    for (let k = 0; k < 2; k++) centers[1 + k] = mul(D[k], lb.d * (1 - whB) + bondWhole * whB);
    for (let k = 0; k < 2; k++) centers[3 + k] = mul(D[2 + k], (ll.d + (lb.d - ll.d) * same) * sw * (1 - whL) + 8 * whL);
  }
  for (let i = 0; i < NPTS; i++) {
    const g = G[i], n1 = N1[i], n2 = N2[i], n3 = N3[i];
    let x, y, z;
    if (g === 0) { x = n1 * LOBE.inner; y = n2 * LOBE.inner; z = n3 * LOBE.inner; }
    else {
      const k = g - 1, d = D[k], [e1, e2] = F[k], isB = g <= 2;
      const wh = isB ? whB : whL;
      const Ld = isB ? lb.d : (ll.d + (lb.d - ll.d) * same) * sw, LsL = isB ? lb.sL : (ll.sL + (lb.sL - ll.sL) * same) * sw;
      const dd = Ld, sT = isB ? lb.sT : (ll.sT + (lb.sT - ll.sT) * same) * sw;
      let s = dd + LsL * n1; if (s < 0) s = -s * 0.35;
      const f = 0.42 + 0.58 * Math.min(1, s / dd);
      // 네 갈래(눈물방울 모양 덩어리)
      let lx = d[0] * s + (e1[0] * n2 + e2[0] * n3) * sT * f, ly = d[1] * s + (e1[1] * n2 + e2[1] * n3) * sT * f, lz = d[2] * s + (e1[2] * n2 + e2[2] * n3) * sT * f;
      if (wh > 0) {   // 전체 밀도: 산소 둘레의 둥근 덩어리 + 수소 쪽으로 볼록
        let wx, wy, wz;
        if (isB) { const c = bondWhole, sg = 23; wx = d[0] * c + n1 * sg; wy = d[1] * c + n2 * sg; wz = d[2] * c + n3 * sg; }
        else { const sg = 31; wx = d[0] * 8 + n1 * sg; wy = d[1] * 8 + n2 * sg; wz = d[2] * 8 + n3 * sg; }
        lx += (wx - lx) * wh; ly += (wy - ly) * wh; lz += (wz - lz) * wh;
      }
      x = lx; y = ly; z = lz;
    }
    if (ballQ !== undefined) {
      const q = typeof ballQ === 'function' ? ballQ(i) : ballQ;
      if (q < 1) {
        const b = BALLOF[i], l = Math.hypot(n1, n2, n3) || 1, r = br[b] * (0.82 + 0.18 * U2[i]);
        const sx = bc[b][0] + n1 / l * r, sy = bc[b][1] + n2 / l * r, sz = bc[b][2] + n3 / l * r;
        x = sx + (x - sx) * q; y = sy + (y - sy) * q; z = sz + (z - sz) * q;
      }
    }
    out[3 * i] = x; out[3 * i + 1] = y; out[3 * i + 2] = z;
  }
  return {D, H};
}

// ---------- 측정(구름 장면): 산소 원자 하나의 전자 위치 표본 ----------
// 반지름 분포 ∝ r² e^{-2r/a}(1s 꼴, a = 26 pm → 60 pm 안에 약 84%). 설명 모형.
export const NMEAS = 2600;
export const MEAS = new Float32Array(NMEAS * 3);
{
  const R2 = rng(1978), a = 26;
  for (let i = 0; i < NMEAS; i++) {
    const r = -(a / 2) * Math.log(R2() * R2() * R2() + 1e-12);
    const u = 2 * R2() - 1, ph = 2 * Math.PI * R2(), s = Math.sqrt(1 - u * u);
    MEAS[3 * i] = r * s * Math.cos(ph); MEAS[3 * i + 1] = r * u; MEAS[3 * i + 2] = r * s * Math.sin(ph);
  }
}

// ---------- 시계(장면과 소리가 함께 쓴다) ----------
const w = (tl, s, word, o = 0) => tl.wordStart(s, word) + o;
export function plan(tl) {
  const P = {};
  const s = id => tl.sentence(id);
  // hook: 0초부터 공이 점으로 부서져 네 갈래 구름(결과 먼저) → 되감아 공-막대로
  P.break0 = 0.0; P.break1 = 1.25; P.rw0 = 3.0; P.rw1 = 4.2;
  P.morph = [s('s01').end - 0.25, s('s01').end + 0.55];
  // school
  P.labO = w(tl, 's02', '산소'); P.labH = w(tl, 's02', '수소'); P.stick = w(tl, 's02', '막대로');
  P.solid0 = w(tl, 's03', '단단한'); P.solid1 = w(tl, 's03', '아니고', 0.35);
  P.stickOff0 = w(tl, 's03', '막대도'); P.stickOff1 = P.stickOff0 + 0.7;
  // nucleus
  P.zoomA0 = tl.sentence('s04').start - 0.4; P.zoomA1 = P.zoomA0 + 1.4;
  P.nuc = w(tl, 's04', '핵이'); P.whole = w(tl, 's04', '전체보다'); P.ratio = w(tl, 's04', '수만');
  P.size = w(tl, 's05', '크기를'); P.spread = w(tl, 's05', '둘레에');
  // cloud
  P.orbit0 = w(tl, 's06', '정해진'); P.strike = w(tl, 's06', '아니라', 0.1); P.haze = w(tl, 's06', '퍼져');
  P.meas = [w(tl, 's07', '재면', 0.12), w(tl, 's07', '발견되지만', 0.1), w(tl, 's07', '잴', 0.05), w(tl, 's07', '때마다', 0.35), w(tl, 's07', '그', 0.1), w(tl, 's07', '자리가', 0.3), w(tl, 's07', '달라집니다', 0.35)];
  P.fast0 = w(tl, 's08', '찾아낸'); P.fast1 = w(tl, 's08', '모양이', 0.5);
  P.near = w(tl, 's09', '짙은'); P.far = w(tl, 's09', '그곳에서');
  // pairs
  P.zoomB0 = tl.sentence('s10').start - 0.4; P.zoomB1 = P.zoomB0 + 1.4;
  P.ten = w(tl, 's10', '열'); P.inner = w(tl, 's11', '바짝', -0.3); P.pairUp = w(tl, 's11', '둘씩');
  P.bond0 = w(tl, 's12', '산소와'); P.bond1 = P.bond0 + 1.5; P.bondLab = w(tl, 's12', '결합이');
  P.lone0 = w(tl, 's13', '나머지'); P.lone1 = P.lone0 + 1.5; P.loneLab = w(tl, 's13', '비공유');
  // angle
  P.push = w(tl, 's14', '밀어내고'); P.apart = w(tl, 's14', '되도록');
  P.equal0 = w(tl, 's15', '똑같다면'); P.equal1 = P.equal0 + 1.1; P.tet = w(tl, 's15', '정사면체의'); P.a109 = w(tl, 's15', '백구');   // 2026-12-02 소수점 꼴 '백구 쩜 오도씩'(규정집 decimal_point)
  P.ghost = tl.sentence('s15').end;
  P.hold = tl.sentence('s16').start - 0.4;              // 이때부터 시점 고정(각도가 바뀌는 동안)
  P.swell0 = w(tl, 's16', '넓게'); P.swell1 = P.swell0 + 1.0; P.shove = w(tl, 's16', '결합한');
  P.close0 = w(tl, 's17', '두'); P.close1 = w(tl, 's17', '백사', 0.25);
  P.holdEnd = tl.sentence('s17').end + 0.6;
  // whole
  P.split = w(tl, 's18', '네'); P.whole0 = w(tl, 's19', '그리면'); P.whole1 = P.whole0 + 1.6; P.lump = w(tl, 's19', '한 덩어리');
  // polar
  P.pull = w(tl, 's20', '끌어당겨서'); P.shift0 = w(tl, 's20', '구름이'); P.shift1 = P.shift0 + 1.3;
  P.neg = w(tl, 's21', '음전하를'); P.pos = w(tl, 's21', '양전하를');
  P.nb0 = tl.sentence('s22').start; P.nb1 = w(tl, 's22', '달라붙고', 0.3); P.hb = w(tl, 's22', '달라붙고', 0.3);
  // scale
  P.zoomOut0 = w(tl, 's23', '물'); P.zoomOut1 = w(tl, 's23', '배보다도', -0.1); P.count = w(tl, 's23', '배보다도');
  // ending
  P.end0 = tl.sentence('s24').start - 0.5;
  return P;
}
/** 측정 장면: t 까지 찍힌 점의 수와 i 번째 점이 찍힌 시각 */
export function measTimes(P) {
  const T = new Float32Array(NMEAS), n0 = P.meas.length;
  for (let i = 0; i < n0; i++) T[i] = P.meas[i];
  const span = P.fast1 - P.fast0;
  for (let i = n0; i < NMEAS; i++) {
    const q = (i - n0 + 1) / (NMEAS - n0);          // N(t) = n0 + (NMEAS - n0)·x^2.2  →  x = q^(1/2.2)
    T[i] = P.fast0 + 0.25 + (span - 0.25) * Math.pow(q, 1 / 2.2);
  }
  return T;
}
export {clamp, smooth, easeInOut};
