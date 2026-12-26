// Software renderer for three.js scenes (no WebGL, no browser): z-buffer rasterizer + deferred shading.
// 2026-12-14 사용자: "파이프라인에 threejs를 정식으로 추가 하고" — 반도체 공정 영상(extras/semi-flow-3d, PR 260)에서 쓴
// 렌더러를 도구로 옮겼다. 편은 이 파일을 직접 쓰지 않고 three3d.mjs 의 drawThree() 를 부른다(사용법은 README '3D 층').
// The scene graph, geometry, transforms and camera are plain three.js; this file only draws them.
// Supported material fields (MeshStandardMaterial-like): color, vertexColors, roughness, metalness, emissive,
// emissiveIntensity, opacity, transparent, side, visible, userData.additive (glow: added, no depth write),
// mesh.userData.lines = 옅은 선 묶음. normal.x 를 진하기(0~1)로 읽고, 물체에는 가려지되 선끼리는 가장 진한 것을 쓴다.
// 깊이를 쓰지 않아 옅은 앞 선이 뒤의 밝은 선·빛 자취를 검게 끊지 않고, 진하기 0 에서 진짜 바탕으로 스러진다.
// userData.unlit (flat colour, no lighting).
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();

export function createRenderer(W, H, ss = 2, opts = {}) {
  const w = W * ss, h = H * ss, n = w * h;
  // 시험(2026-12-17, 품질 비교): opts.hq 가 참이면 고급 경로 — GGX 반사 + 환경광 확산 + 그림자 지도 + SSAO + 쉰(sheen)
  // + 3D 층 블룸 + 피사계 심도 + AgX 톤매핑. 거짓이면 기존 경로와 픽셀까지 같다.
  const HQ = !!opts.hq;
  const depth = new Float32Array(n), mat = new Int32Array(n);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), cov = new Float32Array(n), glow = new Float32Array(n * 3);
  const out = new Float32Array(W * H * 4), glowOut = new Float32Array(W * H * 3);
  let mats = [], lineA = null, lineC = null;   // 선 층(userData.lines): 표본마다 가장 진한 선 하나의 진하기와 색

  // per-triangle scratch (clip-space polygon up to 9 verts after near clipping)
  const cx = new Float64Array(12), cy = new Float64Array(12), cz = new Float64Array(12), cw = new Float64Array(12);
  const ca = new Float64Array(12 * 9);   // 9 attrs: wx wy wz nx ny nz r g b

  function clear() {
    depth.fill(Infinity); mat.fill(-1); col.fill(0); cov.fill(0); glow.fill(0);
  }

  // rasterize one screen triangle; mode 0 = opaque gbuffer write, 1 = transparent blend, 2 = additive, 3 = line layer
  function raster(i0, i1, i2, mode, mi, M, cam) {
    const x0 = cx[i0], y0 = cy[i0], x1 = cx[i1], y1 = cy[i1], x2 = cx[i2], y2 = cy[i2];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(area) < 1e-12) return;
    if (M.cull && area > 0) return;       // screen y points down: front faces have negative area
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxX = Math.min(w - 1, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxY = Math.min(h - 1, Math.ceil(Math.max(y0, y1, y2)));
    if (minX > maxX || minY > maxY) return;
    const ia = 1 / area;
    const iw0 = 1 / cw[i0], iw1 = 1 / cw[i1], iw2 = 1 / cw[i2];
    const z0 = cz[i0] * iw0, z1 = cz[i1] * iw1, z2 = cz[i2] * iw2;
    const b0 = i0 * 9, b1 = i1 * 9, b2 = i2 * 9;
    // edge function coefficients: e = A*x + B*y + C
    const A0 = (y1 - y2) * ia, B0 = (x2 - x1) * ia, C0 = (x1 * y2 - x2 * y1) * ia;
    const A1 = (y2 - y0) * ia, B1 = (x0 - x2) * ia, C1 = (x2 * y0 - x0 * y2) * ia;
    const shadeT = mode !== 0;
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      let e0 = A0 * (minX + 0.5) + B0 * py + C0, e1 = A1 * (minX + 0.5) + B1 * py + C1;
      let row = y * w + minX;
      for (let x = minX; x <= maxX; x++, e0 += A0, e1 += A1, row++) {
        const e2 = 1 - e0 - e1;
        if (e0 < 0 || e1 < 0 || e2 < 0) continue;
        const z = e0 * z0 + e1 * z1 + e2 * z2;
        if (z < -1 || z >= depth[row]) continue;
        const q0 = e0 * iw0, q1 = e1 * iw1, q2 = e2 * iw2, qi = 1 / (q0 + q1 + q2);
        const r0 = q0 * qi, r1 = q1 * qi, r2 = q2 * qi;
        const k = row * 3;
        const px = r0 * ca[b0] + r1 * ca[b1] + r2 * ca[b2], pyy = r0 * ca[b0 + 1] + r1 * ca[b1 + 1] + r2 * ca[b2 + 1], pz = r0 * ca[b0 + 2] + r1 * ca[b1 + 2] + r2 * ca[b2 + 2];
        const nx = r0 * ca[b0 + 3] + r1 * ca[b1 + 3] + r2 * ca[b2 + 3], ny = r0 * ca[b0 + 4] + r1 * ca[b1 + 4] + r2 * ca[b2 + 4], nz = r0 * ca[b0 + 5] + r1 * ca[b1 + 5] + r2 * ca[b2 + 5];
        const ar = r0 * ca[b0 + 6] + r1 * ca[b1 + 6] + r2 * ca[b2 + 6], ag = r0 * ca[b0 + 7] + r1 * ca[b1 + 7] + r2 * ca[b2 + 7], ab = r0 * ca[b0 + 8] + r1 * ca[b1 + 8] + r2 * ca[b2 + 8];
        if (mode === 3) { const a = Math.min(1, nx); if (a > lineA[row]) { lineA[row] = a; lineC[k] = ar; lineC[k + 1] = ag; lineC[k + 2] = ab; } }
        else if (!shadeT) {
          depth[row] = z; mat[row] = mi;
          P[k] = px; P[k + 1] = pyy; P[k + 2] = pz; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; A[k] = ar; A[k + 1] = ag; A[k + 2] = ab;
        } else {
          if (HQ) shadeHQ(px, pyy, pz, nx, ny, nz, ar, ag, ab, M, cam, tmpC, 1); else shadeInto(px, pyy, pz, nx, ny, nz, ar, ag, ab, M, cam, tmpC);
          const a = M.opacity;
          if (mode === 2) { glow[k] += tmpC[0] * a; glow[k + 1] += tmpC[1] * a; glow[k + 2] += tmpC[2] * a; }
          else {
            col[k] = col[k] * (1 - a) + tmpC[0] * a; col[k + 1] = col[k + 1] * (1 - a) + tmpC[1] * a; col[k + 2] = col[k + 2] * (1 - a) + tmpC[2] * a;
            cov[row] = cov[row] * (1 - a) + a;
          }
        }
      }
    }
  }
  const tmpC = new Float64Array(3);

  // ---- lighting (linear RGB) ----
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const [KX, KY, KZ] = nrm(-0.45, 0.8, 0.55), [FX, FY, FZ] = nrm(0.7, 0.25, 0.45), [RX, RY, RZ] = nrm(0.1, 0.5, -0.9);
  const ENV = new Float64Array(3);
  function env(rx, ry, rz) {
    // studio: bright soft top, mid-grey walls, dark floor, one warm softbox front-left
    const t = ry;
    let v = t > 0 ? 0.22 + 0.9 * t * (2 - t) : 0.22 + 0.17 * t;   // 0.05 at floor, 0.22 at horizon, 1.12 at top
    v += 0.18 / (1 + t * t * 120);
    let sb = -0.4 * rx + 0.35 * ry + 0.85 * rz; sb = sb > 0 ? sb : 0;
    const s2 = sb * sb, s4 = s2 * s2, s8 = s4 * s4, s16 = s8 * s8, k = s16 * s8 * 2.5;
    let sc = 0.5 * rx + 0.2 * ry + 0.84 * rz; sc = sc > 0 ? sc : 0; const c2 = sc * sc, c4 = c2 * c2, c8 = c4 * c4, kc = c8 * c8 * 1.2;
    ENV[0] = v + k + kc * 0.8; ENV[1] = v * 1.01 + k * 0.85 + kc * 0.9; ENV[2] = v * 1.06 + k * 0.7 + kc * 1.1;
    return ENV;
  }
  function shadeInto(px, py, pz, nx, ny, nz, ar, ag, ab, M, cam, o) {
    if (M.unlit) { o[0] = ar + M.er; o[1] = ag + M.eg; o[2] = ab + M.eb; return; }
    let nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    let vx = cam.x - px, vy = cam.y - py, vz = cam.z - pz; const vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    let ndv = nx * vx + ny * vy + nz * vz;
    if (ndv < 0) { nx = -nx; ny = -ny; nz = -nz; ndv = -ndv; }
    const metal = M.metal, rough = M.rough;
    const shin = 2 / Math.max(0.002, rough * rough * rough * rough) - 2;
    const f0r = 0.04 + (ar - 0.04) * metal, f0g = 0.04 + (ag - 0.04) * metal, f0b = 0.04 + (ab - 0.04) * metal;
    const fre = Math.pow(1 - ndv, 5);
    const Fr = f0r + (1 - f0r) * fre * (1 - rough), Fg = f0g + (1 - f0g) * fre * (1 - rough), Fb = f0b + (1 - f0b) * fre * (1 - rough);
    const kd = 1 - metal;
    // hemisphere ambient
    const hemi = 0.5 + 0.5 * ny;
    let dr = 0.07 + 0.16 * hemi, dg = 0.075 + 0.17 * hemi, db = 0.09 + 0.2 * hemi;
    let sr = 0, sg = 0, sbb = 0;
    const norm = (shin + 8) / 25.1;
    { // key
      const ndl = nx * KX + ny * KY + nz * KZ;
      if (ndl > 0) { dr += ndl * 1.05; dg += ndl * 1.0; db += ndl * 0.95;
        let hx = KX + vx, hy = KY + vy, hz = KZ + vz; const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
        const ndh = (nx * hx + ny * hy + nz * hz) / hl; if (ndh > 0) { const sp = Math.exp(shin * Math.log(ndh)) * norm * ndl; sr += sp * 2.1; sg += sp * 2.0; sbb += sp * 1.9; } }
    }
    { // fill
      const ndl = nx * FX + ny * FY + nz * FZ;
      if (ndl > 0) { dr += ndl * 0.22; dg += ndl * 0.28; db += ndl * 0.38; }
    }
    { // rim
      const ndl = nx * RX + ny * RY + nz * RZ;
      if (ndl > 0) { dr += ndl * 0.45; dg += ndl * 0.48; db += ndl * 0.55;
        let hx = RX + vx, hy = RY + vy, hz = RZ + vz; const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
        const ndh = (nx * hx + ny * hy + nz * hz) / hl; if (ndh > 0) { const sp = Math.exp(shin * Math.log(ndh)) * norm * ndl; sr += sp * 0.9; sg += sp * 0.95; sbb += sp * 1.1; } }
    }
    // reflection of the studio environment, fading with roughness
    const d2 = 2 * ndv, rx = d2 * nx - vx, ry = d2 * ny - vy, rz = d2 * nz - vz;
    const e = env(rx, ry, rz), es = (1 - rough) * (1 - rough);
    o[0] = ar * kd * dr + (sr * 0.25 + e[0] * es) * Fr + M.er;
    o[1] = ag * kd * dg + (sg * 0.25 + e[1] * es) * Fg + M.eg;
    o[2] = ab * kd * db + (sbb * 0.25 + e[2] * es) * Fb + M.eb;
  }

  // ================= 고급 경로(opts.hq) =================
  const aoBuf = new Float32Array(W * H).fill(1), distOut = new Float32Array(W * H);
  const bloomOut = HQ ? new Float32Array(W * H * 3) : null;
  // --- 환경: 위는 차가운 하늘빛, 아래는 따뜻한 반사, 앞왼쪽 큰 소프트박스, 오른쪽 뒤 작은 띠 조명 ---
  const ENVH = new Float64Array(3);
  const [SBX, SBY, SBZ] = nrm(-0.4, 0.35, 0.85), [SCX, SCY, SCZ] = nrm(0.75, 0.15, -0.3);
  function envHQ(rx, ry, rz, blur) {   // blur 0 = 날카로운 반사, 1 = 확산(조도)
    const t = ry;
    let r = 0.16 + 0.10 * t, g = 0.17 + 0.11 * t, b = 0.21 + 0.16 * t;
    if (t > 0) { const k = t * (2 - t); r += 0.55 * k; g += 0.6 * k; b += 0.72 * k; }
    else { const k = -t; r -= 0.08 * k; g -= 0.085 * k; b -= 0.1 * k; }
    const p = 2 + (1 - blur) * 30;        // 소프트박스 로브: 흐릴수록 넓게
    let sb = rx * SBX + ry * SBY + rz * SBZ; sb = sb > 0 ? Math.pow(sb, p) * (1.6 + 1.4 * (1 - blur)) * (0.35 + 0.65 * (1 - blur)) : 0;
    let sc = rx * SCX + ry * SCY + rz * SCZ; sc = sc > 0 ? Math.pow(sc, p * 1.5) * (0.9 + 1.2 * (1 - blur)) * (0.3 + 0.7 * (1 - blur)) : 0;
    ENVH[0] = r + sb * 1.0 + sc * 0.75; ENVH[1] = g + sb * 0.93 + sc * 0.85; ENVH[2] = b + sb * 0.84 + sc * 1.05;
    return ENVH;
  }
  // --- 그림자 지도(키 조명, 정사영) ---
  const SM = 2048, smap = HQ ? new Float32Array(SM * SM) : null;
  const sh = {on: false, cx: 0, cy: 0, cz: 0, R: 1, rx: 0, ry: 0, rz: 0, ux: 0, uy: 0, uz: 0, bias: 0.02};
  function buildShadow(opaque) {
    sh.on = false; if (!opaque.length) return;
    // 그림자를 드리우는 물체들의 경계구(중심 평균, 반지름은 최대 거리)
    let sx = 0, sy = 0, sz = 0, cnt = 0; const cs = [];
    for (const {o} of opaque) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
      const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      cs.push([c, r]); sx += c.x; sy += c.y; sz += c.z; cnt++; }
    sh.cx = sx / cnt; sh.cy = sy / cnt; sh.cz = sz / cnt;
    let R = 0; for (const [c, r] of cs) R = Math.max(R, Math.hypot(c.x - sh.cx, c.y - sh.cy, c.z - sh.cz) + r);
    sh.R = R * 1.02;
    // 기저: L = 키 조명 방향, right·up 은 L 에 수직
    let ux = 0, uy = 1, uz = 0; if (Math.abs(KY) > 0.95) { ux = 1; uy = 0; }
    let rx = uy * KZ - uz * KY, ry = uz * KX - ux * KZ, rz = ux * KY - uy * KX; const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    ux = KY * rz - KZ * ry; uy = KZ * rx - KX * rz; uz = KX * ry - KY * rx;
    Object.assign(sh, {rx, ry, rz, ux, uy, uz});
    sh.texel = 2 * sh.R / SM; sh.bias = sh.texel * 2.5;
    smap.fill(-Infinity);
    const sc = SM / (2 * sh.R);
    for (const {o} of opaque) {
      const g = o.geometry, pos = g.attributes.position; if (!pos) continue;
      const mw = o.matrixWorld.elements, pa = pos.array, idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
      const X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
      for (let t = 0; t < count; t += 3) {
        for (let j = 0; j < 3; j++) { const vi = idx ? idx[t + j] : t + j, lx = pa[vi * 3], ly = pa[vi * 3 + 1], lz = pa[vi * 3 + 2];
          const wx = mw[0] * lx + mw[4] * ly + mw[8] * lz + mw[12] - sh.cx, wy = mw[1] * lx + mw[5] * ly + mw[9] * lz + mw[13] - sh.cy, wz = mw[2] * lx + mw[6] * ly + mw[10] * lz + mw[14] - sh.cz;
          X[j] = (wx * rx + wy * ry + wz * rz + sh.R) * sc; Y[j] = (sh.R - (wx * ux + wy * uy + wz * uz)) * sc; Z[j] = wx * KX + wy * KY + wz * KZ; }
        const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(area) < 1e-9) continue;
        const minX = Math.max(0, Math.floor(Math.min(X[0], X[1], X[2]))), maxX = Math.min(SM - 1, Math.ceil(Math.max(X[0], X[1], X[2])));
        const minY = Math.max(0, Math.floor(Math.min(Y[0], Y[1], Y[2]))), maxY = Math.min(SM - 1, Math.ceil(Math.max(Y[0], Y[1], Y[2])));
        const ia = 1 / area;
        for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
          const px = x + 0.5, py = y + 0.5;
          const e0 = ((X[1] - px) * (Y[2] - py) - (X[2] - px) * (Y[1] - py)) * ia, e1 = ((X[2] - px) * (Y[0] - py) - (X[0] - px) * (Y[2] - py)) * ia, e2 = 1 - e0 - e1;
          if (e0 < 0 || e1 < 0 || e2 < 0) continue;
          const z = e0 * Z[0] + e1 * Z[1] + e2 * Z[2], k = y * SM + x; if (z > smap[k]) smap[k] = z;
        }
      }
    }
    sh.on = true;
  }
  // 0 = 그늘, 1 = 빛. 5탭 PCF.
  function shadowAt(px, py, pz, nx, ny, nz) {
    if (!sh.on) return 1;
    const off = sh.texel * 1.5, wx = px + nx * off - sh.cx, wy = py + ny * off - sh.cy, wz = pz + nz * off - sh.cz;
    const sc = SM / (2 * sh.R), X = (wx * sh.rx + wy * sh.ry + wz * sh.rz + sh.R) * sc, Y = (sh.R - (wx * sh.ux + wy * sh.uy + wz * sh.uz)) * sc, Z = wx * KX + wy * KY + wz * KZ;
    let lit = 0;
    for (let i = 0; i < 9; i++) { const dx = (i % 3 - 1) * 1.6, dy = ((i / 3 | 0) - 1) * 1.6;
      const xi = Math.min(SM - 1, Math.max(0, Math.floor(X + dx))), yi = Math.min(SM - 1, Math.max(0, Math.floor(Y + dy)));
      if (smap[yi * SM + xi] <= Z + sh.bias) lit++; }
    return lit / 9;
  }
  // --- SSAO(출력 해상도, 월드 공간 반구 표본) ---
  const AOK = 12, AOR = 0.42, aoDirs = [];
  for (let i = 0; i < AOK; i++) { // 골든 나선 반구 방향, 가까운 표본을 더 많이
    const z = 1 - (i + 0.5) / AOK, r = Math.sqrt(1 - z * z), ph = i * 2.39996, s = 0.25 + 0.75 * ((i * 7 % AOK) + 0.5) / AOK;
    aoDirs.push([Math.cos(ph) * r * s, Math.sin(ph) * r * s, z * s]); }
  function computeAO(VP, cam) {
    const vp = VP.elements, half = ss >> 1, tmp = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let i = (y * ss + half) * w + x * ss + half; const o = y * W + x;
      if (mat[i] < 0) { // 가운데 표본이 비면 같은 칸의 다른 표본을 쓴다(삼각형 이음새)
        i = -1; for (let sy = 0; sy < ss && i < 0; sy++) for (let sx = 0; sx < ss; sx++) { const q = (y * ss + sy) * w + x * ss + sx; if (mat[q] >= 0) { i = q; break; } } }
      if (i < 0) { aoBuf[o] = 1; distOut[o] = Infinity; tmp[o] = 1; continue; }
      const k = i * 3, px = P[k], py = P[k + 1], pz = P[k + 2];
      let nx = N[k], ny = N[k + 1], nz = N[k + 2]; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const dvx = cam.x - px, dvy = cam.y - py, dvz = cam.z - pz, d0 = Math.hypot(dvx, dvy, dvz);
      if (nx * dvx + ny * dvy + nz * dvz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      distOut[o] = d0;
      // 접선 기저(화소마다 돌려 띠를 깬다 — 결정적 해시)
      const rot = ((x * 73856093 ^ y * 19349663) >>> 0) % 628 / 100;
      let tx = Math.abs(nx) < 0.9 ? 1 : 0, ty = tx ? 0 : 1, tz = 0;
      let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
      tx = by * nz - bz * ny; ty = bz * nx - bx * nz; tz = bx * ny - by * nx;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      let occ = 0;
      for (const [ax, ay, az] of aoDirs) {
        const u = ax * cr - ay * sr, v = ax * sr + ay * cr;
        const sx = px + (tx * u + bx * v + nx * az) * AOR, sy = py + (ty * u + by * v + ny * az) * AOR, sz = pz + (tz * u + bz * v + nz * az) * AOR;
        const cw = vp[3] * sx + vp[7] * sy + vp[11] * sz + vp[15]; if (cw <= 0) continue;
        const qx = Math.floor(((vp[0] * sx + vp[4] * sy + vp[8] * sz + vp[12]) / cw * 0.5 + 0.5) * w), qy = Math.floor((1 - ((vp[1] * sx + vp[5] * sy + vp[9] * sz + vp[13]) / cw * 0.5 + 0.5)) * h);
        if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
        const j = qy * w + qx; if (mat[j] < 0) continue;
        const jk = j * 3, ds = Math.hypot(cam.x - P[jk], cam.y - P[jk + 1], cam.z - P[jk + 2]), dsm = Math.hypot(cam.x - sx, cam.y - sy, cam.z - sz);
        const diff = dsm - ds;
        if (diff > 0.02) occ += diff < AOR * 2 ? 1 : Math.max(0, 1 - (diff - AOR * 2) / AOR);
      }
      tmp[o] = 1 - 0.85 * occ / AOK;
    }
    // 깊이를 보는 4×4 흐림(해시 무늬 지우기)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x; if (distOut[o] === Infinity) continue;
      let s = 0, c = 0; const d = distOut[o];
      for (let dy = -2; dy <= 2; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -2; dx <= 2; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; const q = yy * W + xx;
          if (Math.abs(distOut[q] - d) > 0.3) continue; s += tmp[q]; c++; } }
      aoBuf[o] = c ? s / c : tmp[o];
    }
  }
  // --- GGX 음영 ---
  function shadeHQ(px, py, pz, nx, ny, nz, ar, ag, ab, M, cam, o, ao) {
    if (M.unlit) { o[0] = ar + M.er; o[1] = ag + M.eg; o[2] = ab + M.eb; return; }
    let nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    let vx = cam.x - px, vy = cam.y - py, vz = cam.z - pz; const vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    let ndv = nx * vx + ny * vy + nz * vz;
    if (ndv < 0) { nx = -nx; ny = -ny; nz = -nz; ndv = -ndv; }
    ndv = Math.max(ndv, 1e-3);
    const metal = M.metal, rough = Math.max(0.05, M.rough), a = rough * rough, a2 = a * a, kk = (rough + 1) * (rough + 1) / 8;
    const f0r = 0.04 + (ar - 0.04) * metal, f0g = 0.04 + (ag - 0.04) * metal, f0b = 0.04 + (ab - 0.04) * metal;
    const kd = 1 - metal, gv = ndv / (ndv * (1 - kk) + kk);
    const sh0 = shadowAt(px, py, pz, nx, ny, nz);
    let dr = 0, dg = 0, db = 0, sr = 0, sg = 0, sbb = 0;
    const light = (Lx, Ly, Lz, ir, ig, ib, vis) => {
      const ndl = nx * Lx + ny * Ly + nz * Lz; if (ndl <= 0 || vis <= 0) return;
      // 감싸는 확산(부드러운 물체 느낌)
      const wrap = (ndl + 0.15) / 1.15;
      dr += wrap * ir * vis; dg += wrap * ig * vis; db += wrap * ib * vis;
      let hx = Lx + vx, hy = Ly + vy, hz = Lz + vz; const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1; hx /= hl; hy /= hl; hz /= hl;
      const ndh = Math.max(0, nx * hx + ny * hy + nz * hz), vdh = Math.max(0, vx * hx + vy * hy + vz * hz);
      const dd = ndh * ndh * (a2 - 1) + 1, D = a2 / (Math.PI * dd * dd), G = gv * ndl / (ndl * (1 - kk) + kk);
      const fw = Math.pow(1 - vdh, 5), spec = Math.min(40, D * G / (4 * ndv) * Math.PI) * vis;
      sr += spec * ir * (f0r + (1 - f0r) * fw); sg += spec * ig * (f0g + (1 - f0g) * fw); sbb += spec * ib * (f0b + (1 - f0b) * fw);
    };
    light(KX, KY, KZ, 1.15, 1.08, 1.0, 0.18 + 0.82 * sh0);   // 키(그림자 받음)
    light(FX, FY, FZ, 0.2, 0.26, 0.36, 1);                    // 채움
    light(RX, RY, RZ, 0.55, 0.6, 0.72, 1);                    // 윤곽
    // 환경 확산(조도) × AO
    const ed = envHQ(nx, ny, nz, 1), er = ed[0] * 0.42 * ao, eg = ed[1] * 0.42 * ao, eb = ed[2] * 0.42 * ao;
    // 환경 반사: 거칠수록 흐린 환경, 프레넬(거칠기 보정)
    const d2 = 2 * ndv, rx = d2 * nx - vx, ry = d2 * ny - vy, rz = d2 * nz - vz;
    const es = envHQ(rx, ry, rz, rough), fe = Math.pow(1 - ndv, 5), mx = Math.max(1 - rough, 0);
    const so = Math.min(1, ao + 0.2) * (0.35 + 0.65 * sh0 * 0.5 + 0.325);   // 반사 가림
    const Fr = f0r + (Math.max(mx, f0r) - f0r) * fe, Fg = f0g + (Math.max(mx, f0g) - f0g) * fe, Fb = f0b + (Math.max(mx, f0b) - f0b) * fe;
    const envAtt = 1 - 0.5 * rough;
    // 쉰(sheen): 거친 비금속의 가장자리에 부드러운 빛(구름·솜 같은 몽글한 느낌)
    const shn = kd * Math.pow(1 - ndv, 2.5) * 0.6 * Math.max(0, rough - 0.3) * ao;
    o[0] = ar * kd * (dr + er) + sr * 0.9 + es[0] * Fr * envAtt * so + shn * (0.6 + 0.4 * ar) + M.er;
    o[1] = ag * kd * (dg + eg) + sg * 0.9 + es[1] * Fg * envAtt * so + shn * (0.6 + 0.4 * ag) + M.eg;
    o[2] = ab * kd * (db + eb) + sbb * 0.9 + es[2] * Fb * envAtt * so + shn * (0.65 + 0.35 * ab) + M.eb;
  }
  // --- 피사계 심도: 초점 = 카메라 정면 광선이 z=0 평면(무대 면)과 만나는 거리 ---
  const DOF_A = 70, DOF_MAX = 7;
  // o.dof (기본 1): 흐림 세기 배수(0 = 끔). o.focus: 초점 거리(세계 단위, 카메라부터) — 없으면 z = 0 면.
  function depthOfField(camera, cam, {dof = 1, focus = null} = {}) {
    if (!(dof > 0)) return;
    const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    let f = focus > 0 ? focus : Math.abs(fwd.z) > 1e-3 ? -cam.z / fwd.z : NaN;
    if (!(f > 0)) { const ds = []; for (let i = 0; i < W * H; i += 7) if (distOut[i] < Infinity) ds.push(distOut[i]); ds.sort((p, q) => p - q); f = ds.length ? ds[ds.length >> 1] : 1; }
    const coc = new Float32Array(W * H); let any = false;
    for (let i = 0; i < W * H; i++) { const d = distOut[i]; if (d === Infinity) continue; const c = Math.min(DOF_MAX, DOF_A * dof * Math.abs(d - f) / d); coc[i] = c; if (c > 0.6) any = true; }
    if (!any) return;
    const acc = new Float32Array(W * H * 4), wsum = new Float32Array(W * H), src = out.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, j = i * 4, a = src[j + 3]; if (a <= 0) continue;
      const r = distOut[i] === Infinity ? 0 : coc[i];
      if (r <= 0.6) { acc[j] += src[j]; acc[j + 1] += src[j + 1]; acc[j + 2] += src[j + 2]; acc[j + 3] += a; wsum[i] += 1; continue; }
      const R = Math.ceil(r), r2 = r * r; let cnt = 0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= r2) cnt++;
      const wgt = 1 / cnt, d = distOut[i];
      for (let dy = -R; dy <= R; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > r2) continue; const xx = x + dx; if (xx < 0 || xx >= W) continue;
          const q = yy * W + xx;
          if (distOut[q] < d - 0.3 && coc[q] < r * 0.5) continue;   // 또렷한 앞 물체 위로는 번지지 않는다
          const k = q * 4; acc[k] += src[j] * wgt; acc[k + 1] += src[j + 1] * wgt; acc[k + 2] += src[j + 2] * wgt; acc[k + 3] += a * wgt; wsum[q] += wgt; } }
    }
    // 원래 덮여 있던 화소는 받은 무게로 다시 나눈다(반지름이 서로 다른 이웃 때문에 비치지 않게), 가장자리 밖은 1 을 넘을 때만
    for (let i = 0; i < W * H; i++) { const j = i * 4, ws = wsum[i]; if (ws <= 0) { out[j] = out[j + 1] = out[j + 2] = out[j + 3] = 0; continue; }
      const a = acc[j + 3], s = src[j + 3] > 0.98 ? 1 / ws : (ws > 1 ? 1 / ws : 1);
      out[j] = acc[j] * s; out[j + 1] = acc[j + 1] * s; out[j + 2] = acc[j + 2] * s; out[j + 3] = Math.min(1, a * s); }
  }
  // --- 3D 층 블룸: 톤매핑 전 밝은 곳(반사광)만 넓게 번진다. 빛 지도에는 찍지 않는다(빛나는 것만 HDR) ---
  function bloomPass() {
    const hw = Math.ceil(W / 2), hh = Math.ceil(H / 2), b = new Float32Array(hw * hh * 3), t = new Float32Array(hw * hh * 3);
    let any = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = (y * W + x) * 4, a = out[j + 3]; if (a <= 0) continue;
      const r = out[j], g = out[j + 1], bb = out[j + 2], L = 0.2126 * r + 0.7152 * g + 0.0722 * bb;
      const k = Math.max(0, L - 1.8 * a) / Math.max(L, 1e-4); if (k <= 0) continue; any = true;
      const q = ((y >> 1) * hw + (x >> 1)) * 3; b[q] += r * k * 0.25; b[q + 1] += g * k * 0.25; b[q + 2] += bb * k * 0.25;
    }
    bloomOut.fill(0); if (!any) return;
    const box = (s, d, rad, horiz) => { const L = horiz ? hw : hh, M2 = horiz ? hh : hw, inv = 1 / (2 * rad + 1);
      for (let m = 0; m < M2; m++) { let ar = 0, ag = 0, ab = 0;
        const at = l => (horiz ? m * hw + l : l * hw + m) * 3;
        for (let l = -rad; l <= rad; l++) { const c = at(Math.min(L - 1, Math.max(0, l))); ar += s[c]; ag += s[c + 1]; ab += s[c + 2]; }
        for (let l = 0; l < L; l++) { const c = at(l); d[c] = ar * inv; d[c + 1] = ag * inv; d[c + 2] = ab * inv;
          const c0 = at(Math.max(0, l - rad)), c1 = at(Math.min(L - 1, l + rad + 1)); ar += s[c1] - s[c0]; ag += s[c1 + 1] - s[c0 + 1]; ab += s[c1 + 2] - s[c0 + 2]; } } };
    for (const rad of [4, 6, 9]) { box(b, t, rad, true); box(t, b, rad, false); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = ((y >> 1) * hw + (x >> 1)) * 3, o = (y * W + x) * 3;
      bloomOut[o] = b[q] * 0.35; bloomOut[o + 1] = b[q + 1] * 0.35; bloomOut[o + 2] = b[q + 2] * 0.35; }
  }
  // --- AgX 톤매핑(Wrensch 근사) + 약한 punchy 룩 ---
  const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
  const AGX_EXPO = 1.25, AGX_MIN = -12.47393, AGX_MAX = 4.026069;
  const enc = v => { const c = v < 0 ? 0 : v > 1 ? 1 : v; return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
  const AGXO = new Float64Array(3);
  function agx(r, g, b) {
    r *= AGX_EXPO; g *= AGX_EXPO; b *= AGX_EXPO;
    const ir = 0.842479062253094 * r + 0.0784335999999992 * g + 0.0792237451477643 * b;
    const ig = 0.0423282422610123 * r + 0.878468636469772 * g + 0.0791661274605434 * b;
    const ib = 0.0423756549057051 * r + 0.0784336 * g + 0.879142973793104 * b;
    const lg = v => { const l = Math.log2(Math.max(v, 1e-10)); return (Math.min(AGX_MAX, Math.max(AGX_MIN, l)) - AGX_MIN) / (AGX_MAX - AGX_MIN); };
    let cr = agxC(lg(ir)), cg = agxC(lg(ig)), cb = agxC(lg(ib));
    // 룩: power 1.15, saturation 1.25
    cr = Math.pow(Math.max(cr, 0), 1.15); cg = Math.pow(Math.max(cg, 0), 1.15); cb = Math.pow(Math.max(cb, 0), 1.15);
    const lum = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb, S = 1.6;
    cr = lum + (cr - lum) * S; cg = lum + (cg - lum) * S; cb = lum + (cb - lum) * S;
    const orr = 1.19687900512017 * cr - 0.0980208811401368 * cg - 0.0990297440797205 * cb;
    const og = -0.0528968517574562 * cr + 1.15190312990417 * cg - 0.0989611768448433 * cb;
    const ob = -0.0529716355144438 * cr - 0.0980434501171241 * cg + 1.15107367264116 * cb;
    AGXO[0] = enc(Math.pow(Math.max(orr, 0), 2.2)); AGXO[1] = enc(Math.pow(Math.max(og, 0), 2.2)); AGXO[2] = enc(Math.pow(Math.max(ob, 0), 2.2));
    return AGXO;
  }
  const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  function compositeHQ(px, {out, glow, bloom}, alpha = 1) {
    for (let i = 0, j = 0, q = 0; i < W * H; i++, j += 4, q += 3) {
      const a = out[j + 3] * alpha, gr = (glow[q] + bloom[q]) * alpha, gg = (glow[q + 1] + bloom[q + 1]) * alpha, gb = (glow[q + 2] + bloom[q + 2]) * alpha;
      if (a < 0.0005 && gr + gg + gb < 0.0005) continue;
      const ia = out[j + 3] > 0 ? 1 / out[j + 3] : 0;
      let r = 0, g = 0, b = 0;
      if (a > 0) { const t = agx(out[j] * ia, out[j + 1] * ia, out[j + 2] * ia); r = t[0]; g = t[1]; b = t[2]; }
      let fr = px[j] / 255 * (1 - a) + r * a, fg = px[j + 1] / 255 * (1 - a) + g * a, fb = px[j + 2] / 255 * (1 - a) + b * a;
      if (gr + gg + gb > 0) { fr = enc(lin(fr) + gr); fg = enc(lin(fg) + gg); fb = enc(lin(fb) + gb); }
      px[j] = fr * 255 + 0.5; px[j + 1] = fg * 255 + 0.5; px[j + 2] = fb * 255 + 0.5;
    }
  }

  function matInfo(m) {
    const c = m.color || new THREE.Color(1, 1, 1), e = m.emissive || new THREE.Color(0, 0, 0), ei = m.emissiveIntensity ?? 1;
    return {r: c.r, g: c.g, b: c.b, rough: m.roughness ?? 0.6, metal: m.metalness ?? 0, er: e.r * ei, eg: e.g * ei, eb: e.b * ei,
      opacity: m.opacity ?? 1, transparent: !!m.transparent || m.userData?.additive, additive: !!m.userData?.additive,
      unlit: !!m.userData?.unlit || !!m.userData?.additive || !!m.isMeshBasicMaterial, cull: m.side === THREE.FrontSide, vc: !!m.vertexColors};
  }

  // transform + near-clip + raster a whole mesh
  function drawMesh(mesh, M, mi, mode, VP, cam) {
    const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, colA = M.vc ? g.attributes.color : null;
    if (!pos || !nor) return;
    const mw = mesh.matrixWorld.elements; _nm.getNormalMatrix(mesh.matrixWorld); const nme = _nm.elements;
    const vp = VP.elements;
    const idx = g.index ? g.index.array : null, count = idx ? idx.length : pos.count;
    const pa = pos.array, na = nor.array, cA = colA ? colA.array : null, cs = colA ? colA.itemSize : 3;
    const tv = new Float64Array(3 * 13);   // 3 verts × (clip xyzw + 9 attrs)
    for (let t = 0; t < count; t += 3) {
      for (let j = 0; j < 3; j++) {
        const vi = idx ? idx[t + j] : t + j, o = j * 13;
        const lx = pa[vi * 3], ly = pa[vi * 3 + 1], lz = pa[vi * 3 + 2];
        const wx = mw[0] * lx + mw[4] * ly + mw[8] * lz + mw[12], wy = mw[1] * lx + mw[5] * ly + mw[9] * lz + mw[13], wz = mw[2] * lx + mw[6] * ly + mw[10] * lz + mw[14];
        tv[o] = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
        tv[o + 1] = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
        tv[o + 2] = vp[2] * wx + vp[6] * wy + vp[10] * wz + vp[14];
        tv[o + 3] = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
        const ox = na[vi * 3], oy = na[vi * 3 + 1], oz = na[vi * 3 + 2];
        tv[o + 4] = wx; tv[o + 5] = wy; tv[o + 6] = wz;
        tv[o + 7] = nme[0] * ox + nme[3] * oy + nme[6] * oz; tv[o + 8] = nme[1] * ox + nme[4] * oy + nme[7] * oz; tv[o + 9] = nme[2] * ox + nme[5] * oy + nme[8] * oz;
        if (cA) { tv[o + 10] = M.r * cA[vi * cs]; tv[o + 11] = M.g * cA[vi * cs + 1]; tv[o + 12] = M.b * cA[vi * cs + 2]; }
        else { tv[o + 10] = M.r; tv[o + 11] = M.g; tv[o + 12] = M.b; }
      }
      // trivial reject: all outside one clip plane
      let out = false;
      for (let p = 0; p < 6 && !out; p++) {
        let all = true;
        for (let j = 0; j < 3; j++) {
          const o = j * 13, X = tv[o], Y = tv[o + 1], Z = tv[o + 2], Wc = tv[o + 3];
          const v = p === 0 ? X + Wc : p === 1 ? Wc - X : p === 2 ? Y + Wc : p === 3 ? Wc - Y : p === 4 ? Z + Wc : Wc - Z;
          if (v >= 0) { all = false; break; }
        }
        out = all;
      }
      if (out) continue;
      // near clip (z + w >= 0) — Sutherland–Hodgman on one plane
      let nv = 0;
      const inside = j => tv[j * 13 + 2] + tv[j * 13 + 3] >= 0;
      const put = (src, srcOff, k) => { cx[k] = src[srcOff]; cy[k] = src[srcOff + 1]; cz[k] = src[srcOff + 2]; cw[k] = src[srcOff + 3]; for (let a = 0; a < 9; a++) ca[k * 9 + a] = src[srcOff + 4 + a]; };
      const lerp = (ja, jb, k) => {
        const oa = ja * 13, ob = jb * 13, da = tv[oa + 2] + tv[oa + 3], db = tv[ob + 2] + tv[ob + 3], s = da / (da - db);
        cx[k] = tv[oa] + (tv[ob] - tv[oa]) * s; cy[k] = tv[oa + 1] + (tv[ob + 1] - tv[oa + 1]) * s; cz[k] = tv[oa + 2] + (tv[ob + 2] - tv[oa + 2]) * s; cw[k] = tv[oa + 3] + (tv[ob + 3] - tv[oa + 3]) * s;
        for (let a = 0; a < 9; a++) ca[k * 9 + a] = tv[oa + 4 + a] + (tv[ob + 4 + a] - tv[oa + 4 + a]) * s;
      };
      for (let j = 0; j < 3; j++) {
        const jn = (j + 1) % 3, ai = inside(j), bi = inside(jn);
        if (ai) put(tv, j * 13, nv++);
        if (ai !== bi) lerp(j, jn, nv++);
      }
      if (nv < 3) continue;
      // to screen (keep w for perspective-correct interpolation; cz holds clip z)
      for (let k = 0; k < nv; k++) {
        const iw = 1 / cw[k];
        cx[k] = (cx[k] * iw * 0.5 + 0.5) * w; cy[k] = (1 - (cy[k] * iw * 0.5 + 0.5)) * h;
      }
      for (let k = 1; k < nv - 1; k++) raster(0, k, k + 1, mode, mi, M, cam);
    }
  }

  function render(scene, camera, o = {}) {
    clear();
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const VP = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const cam = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const opaque = [], trans = [], lineM = [];
    mats = [];
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.material || !o.material.visible) return;
      const M = matInfo(o.material);
      if (M.opacity <= 0.002) return;
      M.lines = !!o.userData.lines; const mi = mats.push(M) - 1;
      if (M.transparent || M.opacity < 1) {
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
        _v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
        trans.push({o, M, mi, d: _v.distanceTo(cam) + (o.userData.sortBias || 0)});
      } else if (M.lines) lineM.push({o, M, mi}); else opaque.push({o, M, mi});
    });
    for (const {o, M, mi} of opaque) drawMesh(o, M, mi, 0, VP, cam);
    if (HQ) { buildShadow(opaque); computeAO(VP, cam); }
    // shade gbuffer: one shade per output pixel when its ss×ss samples share a material, else per sample
    const c = new Float64Array(3), m = ss * ss;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const base = (y * ss) * w + x * ss, m0 = mat[base];
      let same = true;
      for (let sy = 0; sy < ss && same; sy++) for (let sx = 0; sx < ss; sx++) if (mat[base + sy * w + sx] !== m0) { same = false; break; }
      if (same) {
        if (m0 < 0) continue;
        let a0 = 0, a1 = 0, a2 = 0, a3 = 0, a4 = 0, a5 = 0, a6 = 0, a7 = 0, a8 = 0;
        for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const k = (base + sy * w + sx) * 3;
          a0 += P[k]; a1 += P[k + 1]; a2 += P[k + 2]; a3 += N[k]; a4 += N[k + 1]; a5 += N[k + 2]; a6 += A[k]; a7 += A[k + 1]; a8 += A[k + 2]; }
        const im = 1 / m;
        if (HQ) shadeHQ(a0 * im, a1 * im, a2 * im, a3, a4, a5, a6 * im, a7 * im, a8 * im, mats[m0], cam, c, aoBuf[y * W + x]);
        else shadeInto(a0 * im, a1 * im, a2 * im, a3, a4, a5, a6 * im, a7 * im, a8 * im, mats[m0], cam, c);
        for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const i = base + sy * w + sx, k = i * 3; col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; cov[i] = 1; }
      } else {
        for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const i = base + sy * w + sx, mi = mat[i]; if (mi < 0) continue; const k = i * 3;
          if (HQ) shadeHQ(P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2], A[k], A[k + 1], A[k + 2], mats[mi], cam, c, aoBuf[y * W + x]);
          else shadeInto(P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2], A[k], A[k + 1], A[k + 2], mats[mi], cam, c);
          col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; cov[i] = 1; }
      }
    }
    if (lineM.length) {
      lineA ??= new Float32Array(n); lineC ??= new Float32Array(n * 3); lineA.fill(0);
      for (const {o, M, mi} of lineM) drawMesh(o, M, mi, 3, VP, cam);
      for (let i = 0, k = 0; i < n; i++, k += 3) { const a = lineA[i]; if (a <= 0) continue; const q = 1 - a; col[k] = col[k] * q + lineC[k] * a; col[k + 1] = col[k + 1] * q + lineC[k + 1] * a; col[k + 2] = col[k + 2] * q + lineC[k + 2] * a; cov[i] = cov[i] * q + a; }
    }
    trans.sort((a, b) => b.d - a.d);
    for (const {o, M, mi} of trans) drawMesh(o, M, mi, M.additive ? 2 : 1, VP, cam);
    // downsample (box ss×ss) into premultiplied linear out + glow
    const inv = 1 / (ss * ss);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0, gr = 0, gg = 0, gb = 0;
      for (let sy = 0; sy < ss; sy++) { let i = (y * ss + sy) * w + x * ss; for (let sx = 0; sx < ss; sx++, i++) {
        const k = i * 3; r += col[k]; g += col[k + 1]; b += col[k + 2]; a += cov[i]; gr += glow[k]; gg += glow[k + 1]; gb += glow[k + 2]; } }
      const o = (y * W + x) * 4, og = (y * W + x) * 3;
      out[o] = r * inv; out[o + 1] = g * inv; out[o + 2] = b * inv; out[o + 3] = a * inv;
      glowOut[og] = gr * inv; glowOut[og + 1] = gg * inv; glowOut[og + 2] = gb * inv;
    }
    if (HQ) { depthOfField(camera, cam, o); bloomPass(); }
    return {out, glow: glowOut, bloom: HQ ? bloomOut : null, W, H};
  }

  // composite onto an sRGB RGBA buffer (Uint8ClampedArray from getImageData), in place
  const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LUT[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const tm = x => { // ACES-ish filmic, then sRGB encode
    const a = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14); const v = a < 0 ? 0 : a > 1 ? 1 : a;
    return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  };
  function composite(px, res, alpha = 1) {
    if (HQ) return compositeHQ(px, res, alpha);
    const {out, glow} = res;
    for (let i = 0, j = 0, q = 0; i < W * H; i++, j += 4, q += 3) {
      const a = out[j + 3] * alpha, gr = glow[q] * alpha, gg = glow[q + 1] * alpha, gb = glow[q + 2] * alpha;
      if (a < 0.0005 && gr + gg + gb < 0.0005) continue;
      let br = LUT[px[j]], bg = LUT[px[j + 1]], bb = LUT[px[j + 2]];
      const ia = out[j + 3] > 0 ? 1 / out[j + 3] : 0;
      // object colour (straight), tone-mapped; background stays as is (we blend in display space)
      let r = 0, g = 0, b = 0;
      if (a > 0) { r = tm(out[j] * ia); g = tm(out[j + 1] * ia); b = tm(out[j + 2] * ia); }
      const sr = px[j] / 255, sg = px[j + 1] / 255, sb = px[j + 2] / 255;
      let fr = sr * (1 - a) + r * a, fg = sg * (1 - a) + g * a, fb = sb * (1 - a) + b * a;
      if (gr + gg + gb > 0) { // additive glow: add in linear, re-encode
        const lr = (fr <= 0.04045 ? fr / 12.92 : Math.pow((fr + 0.055) / 1.055, 2.4)) + gr, lg = (fg <= 0.04045 ? fg / 12.92 : Math.pow((fg + 0.055) / 1.055, 2.4)) + gg, lb = (fb <= 0.04045 ? fb / 12.92 : Math.pow((fb + 0.055) / 1.055, 2.4)) + gb;
        fr = tm2(lr); fg = tm2(lg); fb = tm2(lb);
      }
      px[j] = fr * 255 + 0.5; px[j + 1] = fg * 255 + 0.5; px[j + 2] = fb * 255 + 0.5;
    }
  }
  const tm2 = x => { const c = x > 1 ? 1 : x; return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };

  // project a world point to output pixels (for 2D labels)
  function project(camera, p) {
    _v.copy(p).project(camera);
    return {x: (_v.x * 0.5 + 0.5) * W, y: (1 - (_v.y * 0.5 + 0.5)) * H, z: _v.z, ok: _v.z > -1 && _v.z < 1};
  }
  return {render, composite, project, W, H, ss};
}
