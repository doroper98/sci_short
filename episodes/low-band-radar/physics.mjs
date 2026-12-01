// 61 저주파 레이더 — 물리 계산(교과서 수준). 화면의 메아리 세기·산란 무늬·전류·칠의 반사·빔 폭은 모두 여기서 나온다.
//  1) 가는 금속 막대(부품 모형)의 산란: 할렌 적분 방정식, 펄스 기저 + 점 맞춤, 축소 핵(얇은 막대 근사).
//     ∫ I(z') G(z,z') dz' = C1 cos kz + C2 sin kz − j E0 e^{jkz cosθ} / (η k sinθ),   G = e^{−jkR}/(4πR), R = √((z−z')² + a²)
//     미지수: 펄스 전류 N 개 + C1, C2. 맞춤점: 펄스 가운데 N 곳 + 두 끝(끝에서 전류 0 과 같은 뜻).
//     반사 단면적(쌍정적) σ(θs) = (kη)² sin²θs |∫ I e^{jkz cosθs} dz|² / (4π |E0|²).  θ 는 막대 축에서 잰 각.
//     점검(이 파일의 selfTest): 길이 0.48λ 막대를 옆에서 비추면 σ ≈ 0.74 λ²(반파장 공진), 0.2λ 이면 σ ≈ 3e-4 λ².
//  2) 4분의 1 파장 흡수막(솔즈베리 막): 377 Ω 저항막을 금속에서 d 만큼 띄움. Γ = (Z − η)/(Z + η), Z = R ∥ jη tan(kd).
//  3) 균일한 직선 개구(폭 D)의 빔: |sinc(πD sinθ / λ)|², 반치폭은 수치로 구한다.
export const C = 299792458;
export const ETA = 376.730313668;
const TAU = Math.PI * 2;

// ---------- 복소수 도우미(배열 [re, im])
const cexp = th => [Math.cos(th), Math.sin(th)];

/** 복소 선형 방정식 A x = b 를 부분 피벗 가우스 소거로(여러 b). A: N×N re/im Float64Array 둘, B: list of [re[], im[]] */
function luSolve(N, Ar, Ai, Bs) {
  const piv = new Int32Array(N);
  for (let k = 0; k < N; k++) {
    let p = k, best = -1;
    for (let i = k; i < N; i++) { const m = Ar[i * N + k] ** 2 + Ai[i * N + k] ** 2; if (m > best) { best = m; p = i; } }
    piv[k] = p;
    if (p !== k) for (let j = 0; j < N; j++) { let t = Ar[k * N + j]; Ar[k * N + j] = Ar[p * N + j]; Ar[p * N + j] = t; t = Ai[k * N + j]; Ai[k * N + j] = Ai[p * N + j]; Ai[p * N + j] = t; }
    const dr = Ar[k * N + k], di = Ai[k * N + k], dd = dr * dr + di * di;
    for (let i = k + 1; i < N; i++) {
      const nr = Ar[i * N + k], ni = Ai[i * N + k];
      const fr = (nr * dr + ni * di) / dd, fi = (ni * dr - nr * di) / dd;
      Ar[i * N + k] = fr; Ai[i * N + k] = fi;
      for (let j = k + 1; j < N; j++) {
        const ar = Ar[k * N + j], ai = Ai[k * N + j];
        Ar[i * N + j] -= fr * ar - fi * ai; Ai[i * N + j] -= fr * ai + fi * ar;
      }
    }
  }
  return Bs.map(([br0, bi0]) => {
    const br = Float64Array.from(br0), bi = Float64Array.from(bi0);
    for (let k = 0; k < N; k++) { const p = piv[k]; if (p !== k) { let t = br[k]; br[k] = br[p]; br[p] = t; t = bi[k]; bi[k] = bi[p]; bi[p] = t; } }
    for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const lr = Ar[i * N + j], li = Ai[i * N + j]; br[i] -= lr * br[j] - li * bi[j]; bi[i] -= lr * bi[j] + li * br[j]; }
    for (let i = N - 1; i >= 0; i--) {
      for (let j = i + 1; j < N; j++) { const ur = Ar[i * N + j], ui = Ai[i * N + j]; br[i] -= ur * br[j] - ui * bi[j]; bi[i] -= ur * bi[j] + ui * br[j]; }
      const dr = Ar[i * N + i], di = Ai[i * N + i], dd = dr * dr + di * di, xr = br[i], xi = bi[i];
      br[i] = (xr * dr + xi * di) / dd; bi[i] = (xi * dr - xr * di) / dd;
    }
    return [br, bi];
  });
}

const GL8 = (() => { // 8점 가우스-르장드르
  const x = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498, 0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363];
  const w = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620, 0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
  return {x, w};
})();

/**
 * 막대 하나를 여러 입사각으로 푼다(Z 는 파장마다 한 번).
 * @param L 길이(m), lam 파장(m), a 반지름(m), thIncs 입사 방향의 막대 축과의 각(rad) 목록
 * @returns {zc, d, k, I: [[re[], im[]], …]}  E0 = 1 V/m
 */
export function solveRod(L, lam, a, thIncs) {
  const k = TAU / lam;
  let N = Math.max(41, Math.ceil(12 * L / lam)); if (N % 2 === 0) N++;
  const d = L / N, M = N + 2;
  const zc = Float64Array.from({length: N}, (_, i) => -L / 2 + d * (i + 0.5));
  const zm = [...zc, -L / 2, L / 2];
  const Ar = new Float64Array(M * M), Ai = new Float64Array(M * M);
  for (let n = 0; n < N; n++) {
    const z1 = zc[n] - d / 2, z2 = zc[n] + d / 2;
    for (let m = 0; m < M; m++) {
      const zz = zm[m];
      let sr = 0, si = 0;
      for (let q = 0; q < 8; q++) {
        const zp = 0.5 * (z1 + z2) + 0.5 * d * GL8.x[q], R = Math.sqrt((zz - zp) ** 2 + a * a);
        const w = GL8.w[q] * 0.5 * d / (4 * Math.PI * R);
        sr += w * (Math.cos(k * R) - 1); si += w * (-Math.sin(k * R));
      }
      const sing = (Math.asinh((z2 - zz) / a) - Math.asinh((z1 - zz) / a)) / (4 * Math.PI);
      Ar[m * M + n] = sing + sr; Ai[m * M + n] = si;
    }
  }
  for (let m = 0; m < M; m++) { Ar[m * M + N] = -Math.cos(k * zm[m]); Ar[m * M + N + 1] = -Math.sin(k * zm[m]); }
  const Bs = thIncs.map(th => {
    const st = Math.sin(th), ct = Math.cos(th), s = 1 / (ETA * k * st);
    const br = new Float64Array(M), bi = new Float64Array(M);
    // −j s e^{jkz ct} = s (sin(kz ct) − j cos(kz ct))
    for (let m = 0; m < M; m++) { const ph = k * zm[m] * ct; br[m] = s * Math.sin(ph); bi[m] = -s * Math.cos(ph); }
    return [br, bi];
  });
  const X = luSolve(M, Ar, Ai, Bs);
  return {zc, d, k, N, I: X.map(([xr, xi]) => [xr.slice(0, N), xi.slice(0, N)])};
}

/** 쌍정적 반사 단면적(m²): 풀이 sol, 전류 번호 j, 관측 방향의 막대 축과의 각 thObs(rad) */
export function sigmaAt(sol, j, thObs) {
  const {zc, d, k, I} = sol, [ir, ii] = I[j], ct = Math.cos(thObs);
  let fr = 0, fi = 0;
  for (let n = 0; n < zc.length; n++) { const [cr, ci] = cexp(k * zc[n] * ct); fr += ir[n] * cr - ii[n] * ci; fi += ir[n] * ci + ii[n] * cr; }
  fr *= d; fi *= d;
  return (k * ETA) ** 2 * Math.sin(thObs) ** 2 * (fr * fr + fi * fi) / (4 * Math.PI);
}

/** 솔즈베리 막: 반사 세기 |Γ|² (설계 간격 d, 파장 lam, 막 저항 R = η) */
export function salisbury(lam, d, R = ETA) {
  const X = ETA * Math.tan(TAU / lam * d);            // 금속 앞 간격 d 의 입력 임피던스 = jX
  const dd = R * R + X * X, Zr = R * X * X / dd, Zi = R * R * X / dd;   // Z = R ∥ jX
  const ar = Zr - ETA, br = Zr + ETA;
  return (ar * ar + Zi * Zi) / (br * br + Zi * Zi);
}

/** 균일한 직선 개구의 세기 무늬(0..1) */
export function aperture(theta, D, lam) { const u = Math.PI * D * Math.sin(theta) / lam; return u === 0 ? 1 : (Math.sin(u) / u) ** 2; }
/** 반치폭(rad, 전체) — 이분법 */
export function hpbw(D, lam) {
  if (D / lam < 0.45) return Math.PI;                 // 개구가 파장보다 작으면 반치점이 없다(사방)
  let lo = 0, hi = Math.min(Math.PI / 2, Math.asin(Math.min(1, lam / D)));
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (aperture(m, D, lam) > 0.5) lo = m; else hi = m; }
  return 2 * (lo + hi) / 2;
}

export function selfTest() {
  const a = 0.001, s1 = solveRod(0.48, 1, a, [Math.PI / 2]), s2 = solveRod(0.2, 1, a, [Math.PI / 2]);
  return {resonant: sigmaAt(s1, 0, Math.PI / 2), short: sigmaAt(s2, 0, Math.PI / 2), sal3: salisbury(0.03, 0.0075), sal200: salisbury(2, 0.0075)};
}
