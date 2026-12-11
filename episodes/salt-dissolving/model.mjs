// 76 소금은 물에 어떻게 녹을까 — 한 자(모형). 분자 자리·개수·짙기·빠르기·포화 균형은 모두 여기서 계산한다(손으로 놓지 않는다).
// 장면(scenes.mjs)·시계(plan.mjs)·소리(make_sound.mjs)가 같은 값을 읽는다.
//
// 용해 모형(설명 모형, 씨앗 고정 의사난수 — 같은 입력에 같은 결과):
//   · 무대는 두께가 이온 세 층(8.46 Å)인 얇은 판(단면 모형). x·y 는 그 판의 넓이, z 는 두께.
//   · 결정: 입방 격자 위의 이온(Na⁺·Cl⁻ 이 세 방향으로 번갈아). 자리 (i, j, k) 는 (i + j + k) 가 짝수면 Cl⁻.
//   · 떨어짐: 겉 이온(옆이나 위가 비어 물에 닿은 이온)은 이웃 수 n 에 따라 한 걸음에 P = ν·e^{−β(n−3)} 의 확률로 떨어진다
//     (꼭짓점 3 · 모서리 4 · 면 5 · 안쪽 6 — 이웃이 적을수록 잘 떨어짐). 녹은 Na⁺·Cl⁻ 수가 어긋나면 모자란 쪽이 조금 더 잘 떨어진다(전기적 중성).
//   · 녹은 이온과 물 분자는 무작위로 걷는다(확산). 한 걸음의 시간 DT 와 실제 확산 계수로 걸음 크기를 정한다(아래 SIGMA).
//     겹치는 걸음은 버린다(단단한 공). 물 분자는 가까운 이온 둘레(수화 거리)로 조금 끌린다 — 그래서 껍질이 저절로 생긴다.
//   · 다시 붙음: 녹은 이온이 같은 종류의 빈 결정 자리(이웃 둘 이상)에 닿으면 확률 P_ATT 로 그 자리에 붙는다.
//   · 포화: 떨어짐과 다시 붙음의 빠르기가 같아진 상태. ν 를 실온 포화(36.0 g / 물 100 g = 이온쌍 1 : 물 분자 9.0)에 맞췄다(calibrate.mjs).
//
// 사실 값(출처는 brief.md): 용해도 0 °C 35.65 · 20 °C 35.89 · 25 °C 35.96 · 100 °C 38.99 g / 물 100 g, 몰질량 NaCl 58.44 · H₂O 18.015,
//   확산 계수(25 °C) Na⁺ 1.334 · Cl⁻ 2.032 · 물 2.299 × 10⁻⁹ m²/s, 물의 분자 하나 부피 약 29.9 Å³(밀도 0.997 g/cm³).
import {rng, clamp, lerp, smooth, easeInOut} from '../../pipeline/render/index.mjs';
import {D_NACL} from './molecules.mjs';

export const MW = {NaCl: 58.44, H2O: 18.015};
export const SOL = [[0, 35.65], [20, 35.89], [25, 35.96], [100, 38.99]];   // g / 물 100 g
export const SAT_RATIO = (100 / MW.H2O) / (35.96 / MW.NaCl);             // 물 분자 ÷ 이온쌍 = 9.02
export const gPer100 = (pairs, waters) => waters > 0 ? pairs * MW.NaCl / (waters * MW.H2O) * 100 : 0;
export const V_WATER = 29.9;                                              // Å³
export const D_COEF = {Na: 1.334, Cl: 2.032, W: 2.299};                   // 10⁻⁹ m²/s = 100 Å²/ns
export const DT_PS = 0.2;                                                 // 한 걸음 = 0.2 ps(모형)
export const SIGMA = Object.fromEntries(Object.entries(D_COEF).map(([k, D]) => [k, Math.sqrt(2 * D * 100 * DT_PS / 1000)]));   // Å(축마다)
/** 화면 1초에 s 걸음을 보일 때, 실제보다 몇 배 느린가 */
export const slowFactor = stepsPerSec => 1 / (stepsPerSec * DT_PS * 1e-12);

export const LAYERS = 3, Z0 = D_NACL / 2, ZMAX = LAYERS * D_NACL;        // 판 두께 8.46 Å, 이온 층 z = 1.41 · 4.23 · 7.05
const MIN = {WW: 2.6, NaW: 2.25, ClW: 2.95, II: 2.7, NaNa: 3.3, ClCl: 3.6};
const SHELL = {Na: 2.4, Cl: 3.15};                                        // 수화 거리(이온–산소)

/**
 * cfg: {seed, X, Y, ni, nj, x0, y0, steps, stride, fine(앞의 몇 걸음은 하나하나 기록), nu, beta, pAtt, open(상자 밖으로 나간 이온은 멀리 감),
 *       stir(젓기 흐름 세기, Å/걸음), hot(온도 배율 — 걸음 크기·떨어짐), forceFirst: {i,j,k, step}}
 */
export function simulate(cfg) {
  const R = rng(cfg.seed || 1), gauss = () => { let u = 0; while (u === 0) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
  const {X, Y, ni, nj, x0, y0} = cfg, nk = LAYERS, D = D_NACL;
  const hot = cfg.hot || 1;
  const sig = {Na: SIGMA.Na * Math.sqrt(hot), Cl: SIGMA.Cl * Math.sqrt(hot), W: SIGMA.W * Math.sqrt(hot)};
  // ---- 결정 자리: 처음 결정(ni × nj × 3) 둘레로 MG 칸씩 더(그 자리에도 다시 붙을 수 있다 — 겉면이 자랄 수 있게). 아래는 바닥. ----
  const MG = 2, GI = ni + 2 * MG, GJ = nj + MG;
  const NS = GI * GJ * nk, sid = (i, j, k) => (k * GJ + j) * GI + i;
  const sitePos = new Float32Array(NS * 3), siteType = new Uint8Array(NS);   // 1 = Cl, 0 = Na
  for (let k = 0; k < nk; k++) for (let j = 0; j < GJ; j++) for (let i = 0; i < GI; i++) {
    const s = sid(i, j, k); sitePos[3 * s] = x0 + (i - MG) * D; sitePos[3 * s + 1] = y0 + j * D; sitePos[3 * s + 2] = Z0 + k * D; siteType[s] = (i + j + k) % 2 === 0 ? 1 : 0;
  }
  const occ = new Int32Array(NS).fill(-1);                                   // 자리에 있는 이온 번호
  // ---- 이온(번호는 처음 자리 순서: 처음 결정의 (i, j, k)) ----
  const NI = ni * nj * nk, ip = new Float32Array(NI * 3), itype = new Uint8Array(NI), istate = new Uint8Array(NI), isite = new Int32Array(NI), iage = new Int32Array(NI);
  // istate: 0 결정, 1 녹음, 2 멀리 감(열린 상자)
  const ion0 = (i, j, k) => (k * nj + j) * ni + i;
  for (let k = 0; k < nk; k++) for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
    const n = ion0(i, j, k), s = sid(i + MG, j, k);
    occ[s] = n; itype[n] = siteType[s]; isite[n] = s; ip.set(sitePos.subarray(3 * s, 3 * s + 3), 3 * n);
  }
  const nbr = s => { const k = Math.floor(s / (GI * GJ)), j = Math.floor(s / GI) % GJ, i = s % GI; return [[i, j, k], [[i - 1, j, k], [i + 1, j, k], [i, j - 1, k], [i, j + 1, k], [i, j, k - 1], [i, j, k + 1]]]; };
  const inBlk = (i, j, k) => i >= 0 && i < GI && j >= 0 && j < GJ && k >= 0 && k < nk;
  const nCount = s => { let n = 0; for (const [i, j, k] of nbr(s)[1]) if (inBlk(i, j, k) && occ[sid(i, j, k)] >= 0) n++; return n; };
  /** 물에 닿은 쪽(옆·위 — 아래쪽 j = −1 은 바닥, z 쪽은 판의 벽) */
  const exposedDir = s => {
    const [[i, j, k]] = nbr(s), out = [];
    for (const [di, dj] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (b < 0) continue;                                                   // 바닥
      if (!inBlk(a, b, k) || occ[sid(a, b, k)] < 0) out.push([di, dj]);
    }
    return out;
  };
  // ---- 물 분자: 흔들린 격자(간격 = 분자 하나 부피의 세제곱근) ----
  const a = Math.cbrt(V_WATER), wl = [];
  for (let z = 0.95; z <= ZMAX - 0.95 + 1e-6; z += a) for (let y = 0.9; y < Y - 0.9; y += a) for (let x = 0.9; x < X - 0.9; x += a) {
    const p = [x + (R() - 0.5) * 0.3, y + (R() - 0.5) * 0.3, z + (R() - 0.5) * 0.2];
    if (p[0] > x0 - 2.6 && p[0] < x0 + (ni - 1) * D + 2.6 && p[1] > y0 - 2.6 && p[1] < y0 + (nj - 1) * D + 2.6) continue;   // 결정 자리
    wl.push(p);
  }
  const NW = wl.length, wp = new Float32Array(NW * 3); wl.forEach((p, i) => wp.set(p, 3 * i));
  // ---- 이웃 격자(겹침 검사) ----
  const CS = 3.7, GX = Math.ceil(X / CS) + 2, GY = Math.ceil(Y / CS) + 2, cell = (x, y) => (Math.min(GY - 1, Math.max(0, Math.floor(y / CS) + 1))) * GX + Math.min(GX - 1, Math.max(0, Math.floor(x / CS) + 1));
  let head = new Int32Array(GX * GY), next = new Int32Array(NW + NI);
  const rebuild = () => {
    head.fill(-1);
    for (let w = 0; w < NW; w++) { const c = cell(wp[3 * w], wp[3 * w + 1]); next[w] = head[c]; head[c] = w; }
    for (let i = 0; i < NI; i++) { if (istate[i] === 2) continue; const c = cell(ip[3 * i], ip[3 * i + 1]); next[NW + i] = head[c]; head[c] = NW + i; }
  };
  const minDist = (selfW, selfI, tW, x, y, z) => {   // 겹치면 false. tW: 'W' | 0(Na) | 1(Cl)
    const cx = Math.floor(x / CS) + 1, cy = Math.floor(y / CS) + 1;
    for (let gy = cy - 1; gy <= cy + 1; gy++) { if (gy < 0 || gy >= GY) continue;
      for (let gx = cx - 1; gx <= cx + 1; gx++) { if (gx < 0 || gx >= GX) continue;
        for (let o = head[gy * GX + gx]; o >= 0; o = next[o]) {
          let ox, oy, oz, m;
          if (o < NW) { if (o === selfW) continue; ox = wp[3 * o]; oy = wp[3 * o + 1]; oz = wp[3 * o + 2]; m = tW === 'W' ? MIN.WW : tW === 0 ? MIN.NaW : MIN.ClW; }
          else { const i = o - NW; if (i === selfI || istate[i] === 2) continue; ox = ip[3 * i]; oy = ip[3 * i + 1]; oz = ip[3 * i + 2];
            m = tW === 'W' ? (itype[i] ? MIN.ClW : MIN.NaW) : (itype[i] === tW ? (tW ? MIN.ClCl : MIN.NaNa) : MIN.II); }
          const dx = x - ox, dy = y - oy, dz = z - oz;
          if (dx * dx + dy * dy + dz * dz < m * m) return false;
        } } }
    return true;
  };
  // 물 분자의 수화 끌림: 가장 가까운 녹은 이온(또는 겉 이온) 쪽으로 껍질 거리까지
  const nearestIon = (x, y, z, rmax) => {
    let best = -1, bd = rmax * rmax; const cx = Math.floor(x / CS) + 1, cy = Math.floor(y / CS) + 1;
    for (let gy = cy - 1; gy <= cy + 1; gy++) { if (gy < 0 || gy >= GY) continue;
      for (let gx = cx - 1; gx <= cx + 1; gx++) { if (gx < 0 || gx >= GX) continue;
        for (let o = head[gy * GX + gx]; o >= 0; o = next[o]) { if (o < NW) continue; const i = o - NW; if (istate[i] !== 1) continue;
          const dx = ip[3 * i] - x, dy = ip[3 * i + 1] - y, dz = ip[3 * i + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < bd) { bd = d2; best = i; } } } }
    return best;
  };
  const flow = (x, y) => {   // 젓기: 상자 하나를 도는 흐름(유선 함수 ψ = sin(πx/X)·sin(πy/Y))
    if (!cfg.stir) return [0, 0];
    const u = cfg.stir * Math.sin(Math.PI * x / X) * Math.cos(Math.PI * y / Y), v = -cfg.stir * Math.cos(Math.PI * x / X) * Math.sin(Math.PI * y / Y);
    return [u * (X / Y), v];
  };
  // ---- 기록 ----
  const stride = cfg.stride || 1, fine = cfg.fine || 0, steps = cfg.steps;
  const frames = [], fineFrames = [], events = [], counts = [];
  const snap = () => ({ip: ip.slice(), st: istate.slice(), wp: wp.slice()});
  const nFree = () => { let na = 0, cl = 0; for (let i = 0; i < NI; i++) if (istate[i] === 1) itype[i] ? cl++ : na++; return [na, cl]; };
  let exposedN = 0;
  const record = step => {
    const [na, cl] = nFree(); let cr = 0; exposedN = 0;
    for (let s = 0; s < NS; s++) if (occ[s] >= 0) { cr++; if (exposedDir(s).length) exposedN++; }
    counts.push({step, na, cl, crystal: cr, exposed: exposedN});
  };
  rebuild(); frames.push(snap()); if (fine) fineFrames.push(snap()); record(0);
  const kick = new Float32Array(NI * 2);                                     // 막 떨어진 이온이 결정에서 멀어지는 쪽
  const NU = cfg.nu, BETA = cfg.beta ?? 1.1, PATT = cfg.pAtt ?? 0.05, GAM = 0.5, KICK0 = cfg.kick0 ?? 1.4, AGE = cfg.age ?? 20, BON = cfg.betaOn ?? 0.8, CAPT = cfg.capture ?? 4.0;
  for (let step = 1; step <= steps; step++) {
    // 1) 떨어짐
    const [na, cl] = nFree(), ex = cl - na;
    for (let s = 0; s < NS; s++) {
      const i = occ[s]; if (i < 0) continue;
      const dirs = exposedDir(s); if (!dirs.length) continue;
      const n = nCount(s);
      let P = NU * (cfg.hotOff || 1) * Math.exp(-BETA * (n - 3)) * Math.exp(clamp(itype[i] ? -GAM * ex : GAM * ex, -1.5, 1.5));
      const forced = cfg.forceFirst && step === cfg.forceFirst.step && s === sid(cfg.forceFirst.i + MG, cfg.forceFirst.j, cfg.forceFirst.k);
      if (cfg.forceFirst && step < cfg.forceFirst.step) P = 0;
      if (!forced && R() >= P) continue;
      const [di, dj] = dirs[Math.floor(R() * dirs.length)];
      occ[s] = -1; istate[i] = 1; isite[i] = -1; iage[i] = 0;
      kick[2 * i] = di; kick[2 * i + 1] = dj;
      ip[3 * i] += di * KICK0; ip[3 * i + 1] += dj * KICK0;
      events.push({step, ion: i, type: 'off', n, cl: itype[i] === 1, site: s});
    }
    rebuild();
    // 2) 녹은 이온이 걷는다 / 다시 붙는다
    for (let i = 0; i < NI; i++) {
      if (istate[i] !== 1) continue;
      iage[i]++;
      const t = itype[i], sg = t ? sig.Cl : sig.Na, [fx, fy] = flow(ip[3 * i], ip[3 * i + 1]);
      const kb = iage[i] < 12 ? 0.18 : 0;
      const nx = ip[3 * i] + gauss() * sg + fx + kick[2 * i] * kb, ny = ip[3 * i + 1] + gauss() * sg + fy + kick[2 * i + 1] * kb, nz = clamp(ip[3 * i + 2] + gauss() * sg, 1.2, ZMAX - 1.2);
      if (cfg.open && (nx < 0 || nx > X || ny > Y)) { istate[i] = 2; continue; }
      if (nx < 1 || nx > X - 1 || ny < 1 || ny > Y - 1) continue;
      // 결정 자리와 겹치지 않게
      const ci = Math.round((nx - x0) / D) + MG, cj = Math.round((ny - y0) / D), ck = Math.round((nz - Z0) / D);
      let block = false;
      for (let dj = -1; dj <= 1 && !block; dj++) for (let di = -1; di <= 1 && !block; di++) for (let dk = -1; dk <= 1 && !block; dk++) {
        const a2 = ci + di, b2 = cj + dj, c2 = ck + dk; if (!inBlk(a2, b2, c2) || occ[sid(a2, b2, c2)] < 0) continue;
        const s = sid(a2, b2, c2), dx = sitePos[3 * s] - nx, dy = sitePos[3 * s + 1] - ny, dz = sitePos[3 * s + 2] - nz;
        if (dx * dx + dy * dy + dz * dz < 2.6 * 2.6) block = true;
      }
      if (block || ny < y0 - D / 2 + 0.2 && false) continue;
      if (!minDist(-1, i, t, nx, ny, nz)) continue;
      ip[3 * i] = nx; ip[3 * i + 1] = ny; ip[3 * i + 2] = nz;
    }
    rebuild();
    // 2b) 다시 붙음: 결정 곁의 빈 자리(이웃 둘 이상)마다, 둘레 CAPT 안의 같은 종류 녹은 이온 수에 비례하는 확률로 가장 가까운 것이 붙는다
    for (let s = 0; s < NS; s++) {
      if (occ[s] >= 0) continue;
      const n = nCount(s); if (n < 2) continue;
      const t = siteType[s], sx = sitePos[3 * s], sy = sitePos[3 * s + 1], sz = sitePos[3 * s + 2];
      const cx = Math.floor(sx / CS) + 1, cy = Math.floor(sy / CS) + 1;
      let m = 0, best = -1, bd = CAPT * CAPT;
      for (let gy = cy - 1; gy <= cy + 1; gy++) { if (gy < 0 || gy >= GY) continue;
        for (let gx = cx - 1; gx <= cx + 1; gx++) { if (gx < 0 || gx >= GX) continue;
          for (let o = head[gy * GX + gx]; o >= 0; o = next[o]) { if (o < NW) continue; const i = o - NW; if (istate[i] !== 1 || itype[i] !== t || iage[i] <= AGE) continue;
            const dx = ip[3 * i] - sx, dy = ip[3 * i + 1] - sy, dz = ip[3 * i + 2] - sz, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < CAPT * CAPT) { m++; if (d2 < bd) { bd = d2; best = i; } } } } }
      if (!m || R() >= Math.min(0.9, PATT * (cfg.hotOn || 1) * Math.exp(BON * (n - 3)) * m)) continue;
      const i = best; occ[s] = i; istate[i] = 0; isite[i] = s; ip.set(sitePos.subarray(3 * s, 3 * s + 3), 3 * i);
      events.push({step, ion: i, type: 'on', n, cl: t === 1, site: s});
      // 그 자리의 물 분자는 밀려난다
      for (let w = 0; w < NW; w++) { const dx = wp[3 * w] - sx, dy = wp[3 * w + 1] - sy, dz = wp[3 * w + 2] - sz, d = Math.hypot(dx, dy, dz); if (d < 2.3 && d > 1e-3) { const f = (2.4 - d) / d; wp[3 * w] += dx * f; wp[3 * w + 1] += dy * f; wp[3 * w + 2] = clamp(wp[3 * w + 2] + dz * f, 0.9, ZMAX - 0.9); } }
    }
    rebuild();
    // 3) 물 분자가 걷는다(수화 끌림)
    for (let w = 0; w < NW; w++) {
      const x = wp[3 * w], y = wp[3 * w + 1], z = wp[3 * w + 2], [fx, fy] = flow(x, y);
      let bx = 0, by = 0, bz = 0;
      const j = nearestIon(x, y, z, 5.2);
      if (j >= 0) {
        const dx = ip[3 * j] - x, dy = ip[3 * j + 1] - y, dz = ip[3 * j + 2] - z, d = Math.hypot(dx, dy, dz) || 1, r0 = itype[j] ? SHELL.Cl : SHELL.Na;
        const f = 0.22 * (d - r0) / d; bx = dx * f; by = dy * f; bz = dz * f;
      }
      const nx = x + gauss() * sig.W + fx + bx, ny = y + gauss() * sig.W + fy + by, nz = z + gauss() * sig.W * 0.7 + bz;
      if (nx < 0.9 || nx > X - 0.9 || ny < 0.9 || ny > Y - 0.9 || nz < 0.9 || nz > ZMAX - 0.9) continue;
      // 결정과 겹치지 않게
      const ci = Math.round((nx - x0) / D) + MG, cj = Math.round((ny - y0) / D), ck = Math.round((nz - Z0) / D);
      let block = false;
      for (let dj = -1; dj <= 1 && !block; dj++) for (let di = -1; di <= 1 && !block; di++) for (let dk = -1; dk <= 1 && !block; dk++) {
        const a2 = ci + di, b2 = cj + dj, c2 = ck + dk; if (!inBlk(a2, b2, c2) || occ[sid(a2, b2, c2)] < 0) continue;
        const s = sid(a2, b2, c2), dx = sitePos[3 * s] - nx, dy = sitePos[3 * s + 1] - ny, dz = sitePos[3 * s + 2] - nz, m = siteType[s] ? MIN.ClW : MIN.NaW;
        if (dx * dx + dy * dy + dz * dz < m * m) block = true;
      }
      if (block) continue;
      if (!minDist(w, -1, 'W', nx, ny, nz)) continue;
      wp[3 * w] = nx; wp[3 * w + 1] = ny; wp[3 * w + 2] = nz;
    }
    if (step <= fine) fineFrames.push(snap());
    if (step % stride === 0) { frames.push(snap()); record(step); }
  }
  return {cfg, NI, NW, NS, ni, nj, nk, MG, GI, GJ, sitePos, siteType, itype, frames, fineFrames, events, counts, stride, x0, y0, X, Y,
    pairsAt: f => { const c = counts[f]; return (c.na + c.cl) / 2; }};
}

// ---------------------------------------------------------------------------------------------------
// 재생: 기록한 틀 사이를 보간한다(f 는 실수 — 틀 번호). 결정 ↔ 녹음이 바뀌는 틀에서는 건너뛰지 않고 그 자리에서 바뀐다.
// ---------------------------------------------------------------------------------------------------
export function stateAt(sim, f, fineMode = false) {
  const F = fineMode ? sim.fineFrames : sim.frames, n = F.length;
  const fc = clamp(f, 0, n - 1), a = Math.floor(fc), b = Math.min(n - 1, a + 1), q = fc - a;
  const A = F[a], B = F[b];
  const ip = new Float32Array(sim.NI * 3), wp = new Float32Array(sim.NW * 3), st = new Uint8Array(sim.NI);
  for (let i = 0; i < sim.NI; i++) {
    const sa = A.st[i], sb = B.st[i];
    st[i] = q < 0.5 ? sa : sb;
    if (sa === sb || sa === 1 && sb === 0 || sa === 0 && sb === 1) for (let d = 0; d < 3; d++) ip[3 * i + d] = A.ip[3 * i + d] + (B.ip[3 * i + d] - A.ip[3 * i + d]) * q;
    else for (let d = 0; d < 3; d++) ip[3 * i + d] = A.ip[3 * i + d];
  }
  for (let k = 0; k < sim.NW * 3; k++) {
    const d = B.wp[k] - A.wp[k];
    wp[k] = A.wp[k] + d * q;
  }
  return {ip, wp, st};
}

// ---------------------------------------------------------------------------------------------------
// 시뮬레이션 넷(모듈을 읽을 때 한 번 — 결정적)
// ---------------------------------------------------------------------------------------------------
import {CAL} from './calibration.mjs';
// 균형(balance·close·essence): 넓이 80 × 58 Å, 결정 12 × 12 × 3(바닥에 놓임). 꼭짓점 Cl⁻ 하나가 처음 떨어지도록(분자 시뮬레이션 연구: 꼭짓점 Cl⁻ 이 먼저)
export const BAL_CFG = {seed: 7601, X: 80, Y: 58, ni: 20, nj: 10, x0: 40 - 9.5 * D_NACL, y0: 1.6, steps: CAL.balSteps, stride: 7, fine: 0,
  nu: CAL.nu, beta: 0.5, betaOn: 0.5, pAtt: 0.02, age: 40, forceFirst: {i: 19, j: 9, k: 2, step: 2}};
// 첫 2초(hook): 물이 아주 많은 곳의 작은 결정(상자 밖으로 나간 이온은 멀리 간 것으로 — 포화에서 멂). 빨리 감기.
export const HOOK_CFG = {seed: 7602, X: 36, Y: 54, ni: 7, nj: 7, x0: 18 - 3 * D_NACL, y0: 27 - 3 * D_NACL, steps: 600, stride: 5, fine: 0,
  nu: CAL.hookNu, beta: 0.5, betaOn: 0.5, pAtt: 0.02, age: 40, open: true, forceFirst: {i: 6, j: 6, k: 2, step: 1}};
// 조건 바꾸기(conditions)는 분자 그림이 아니라 알갱이 둘레의 짙기(확산층 모형)로 본다 — 젓는 흐름은 나노미터 크기에서 생기는 일이 아니다.
// 녹는 빠르기 J = D·(c_포화 − c_물)/δ(확산층 두께 δ — 저으면 얇아짐), 물의 짙기 c(t) = c_포화·(1 − e^{−t/τ}), τ ∝ δ / D.
export const LAYER = {still: 1.0, stir: 0.25};                        // 확산층 두께(가만히 = 1, 상대값 — 모형)
export const HOT_D = 2.0;                                             // 데운 물에서 빨라지는 배율(모형 값 — 화면에는 숫자 없이 '빨리')
export function bulkCurve(tau, cSat, n = 200, tmax = 4) { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = cSat * (1 - Math.exp(-(i / (n - 1)) * tmax / tau)); return v; }
export const solAt = T => { for (let i = 0; i + 1 < SOL.length; i++) { const [a0, b0] = SOL[i], [a1, b1] = SOL[i + 1]; if (T <= a1) return b0 + (b1 - b0) * (T - a0) / (a1 - a0); } return SOL[SOL.length - 1][1]; };

let SIMS = null;
// 시뮬레이션은 수십 초 걸리므로 결과를 outputs/<slug>/simcache 에 둔다(설정·모형 코드가 바뀌면 새로 계산 — 열쇠는 그 둘의 해시).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import v8 from 'node:v8'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.join(HERE, 'model.mjs'), 'utf8');
function cached(name, cfg) {
  const dir = path.join(process.env.SCISHORT_ROOT || path.resolve(HERE, '../..'), 'outputs', path.basename(HERE), 'simcache');
  const key = crypto.createHash('sha1').update(JSON.stringify(cfg) + SRC).digest('hex').slice(0, 12), f = path.join(dir, `${name}-${key}.bin`);
  if (fs.existsSync(f)) { const o = v8.deserialize(fs.readFileSync(f)); o.pairsAt = fr => (o.counts[fr].na + o.counts[fr].cl) / 2; return o; }
  const o = simulate(cfg); const {pairsAt, ...keep} = o;
  fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(f, v8.serialize(keep));
  return o;
}
export function sims() {
  if (SIMS) return SIMS;
  const t0 = Date.now();
  SIMS = {BAL: cached('BAL', BAL_CFG), HOOK: cached('HOOK', HOOK_CFG)};
  if (process.env.SIM_LOG) console.error(`[model] 시뮬레이션 ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return SIMS;
}

/** 녹은 양(g / 물 100 g)과 빠르기(겉 이온 100개당, 기록 틀마다 이동 평균). */
export function gauges(sim, win = 30) {
  const n = sim.counts.length, g = new Float32Array(n), off = new Float32Array(n), on = new Float32Array(n);
  const stepOf = f => f * sim.stride;
  const offS = new Float32Array(n), onS = new Float32Array(n);
  for (const e of sim.events) { const f = Math.min(n - 1, Math.ceil(e.step / sim.stride)); (e.type === 'off' ? offS : onS)[f]++; }
  for (let f = 0; f < n; f++) {
    const c = sim.counts[f]; g[f] = gPer100((c.na + c.cl) / 2, sim.NW);
    let so = 0, sn = 0, ex = 0, m = 0;
    for (let k = Math.max(1, f - win); k <= Math.min(n - 1, f + win); k++) { so += offS[k]; sn += onS[k]; ex += sim.counts[k].exposed; m++; }
    const perSite = 100 / Math.max(1, ex / m) / (m * sim.stride);
    off[f] = so * perSite; on[f] = sn * perSite;
  }
  return {g, off, on, stepOf};
}
export {clamp, lerp, smooth, easeInOut};
