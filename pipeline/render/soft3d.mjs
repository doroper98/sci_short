// Software renderer for three.js scenes (no WebGL, no browser): z-buffer rasterizer + deferred shading.
// 2026-12-14 사용자: "파이프라인에 threejs를 정식으로 추가 하고" — 반도체 공정 영상(extras/semi-flow-3d, PR 260)에서 쓴
// 렌더러를 도구로 옮겼다. 편은 이 파일을 직접 쓰지 않고 three3d.mjs 의 drawThree() 를 부른다(사용법은 README '3D 층').
// The scene graph, geometry, transforms and camera are plain three.js; this file only draws them.
// Supported material fields (MeshStandardMaterial-like): color, vertexColors, roughness, metalness, emissive,
// emissiveIntensity, opacity, transparent, side, visible, userData.additive (glow: added, no depth write),
// userData.unlit (flat colour, no lighting).
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();

export function createRenderer(W, H, ss = 2) {
  const w = W * ss, h = H * ss, n = w * h;
  const depth = new Float32Array(n), mat = new Int32Array(n);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), cov = new Float32Array(n), glow = new Float32Array(n * 3);
  const out = new Float32Array(W * H * 4), glowOut = new Float32Array(W * H * 3);
  let mats = [];

  // per-triangle scratch (clip-space polygon up to 9 verts after near clipping)
  const cx = new Float64Array(12), cy = new Float64Array(12), cz = new Float64Array(12), cw = new Float64Array(12);
  const ca = new Float64Array(12 * 9);   // 9 attrs: wx wy wz nx ny nz r g b

  function clear() {
    depth.fill(Infinity); mat.fill(-1); col.fill(0); cov.fill(0); glow.fill(0);
  }

  // rasterize one screen triangle; mode 0 = opaque gbuffer write, 1 = transparent blend, 2 = additive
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
        if (!shadeT) {
          depth[row] = z; mat[row] = mi;
          P[k] = px; P[k + 1] = pyy; P[k + 2] = pz; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; A[k] = ar; A[k + 1] = ag; A[k + 2] = ab;
        } else {
          shadeInto(px, pyy, pz, nx, ny, nz, ar, ag, ab, M, cam, tmpC);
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

  function render(scene, camera) {
    clear();
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const VP = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const cam = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const opaque = [], trans = [];
    mats = [];
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.material || !o.material.visible) return;
      const M = matInfo(o.material);
      if (M.opacity <= 0.002) return;
      const mi = mats.push(M) - 1;
      if (M.transparent || M.opacity < 1) {
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
        _v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
        trans.push({o, M, mi, d: _v.distanceTo(cam) + (o.userData.sortBias || 0)});
      } else opaque.push({o, M, mi});
    });
    for (const {o, M, mi} of opaque) drawMesh(o, M, mi, 0, VP, cam);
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
        shadeInto(a0 * im, a1 * im, a2 * im, a3, a4, a5, a6 * im, a7 * im, a8 * im, mats[m0], cam, c);
        for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const i = base + sy * w + sx, k = i * 3; col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; cov[i] = 1; }
      } else {
        for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const i = base + sy * w + sx, mi = mat[i]; if (mi < 0) continue; const k = i * 3;
          shadeInto(P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2], A[k], A[k + 1], A[k + 2], mats[mi], cam, c);
          col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; cov[i] = 1; }
      }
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
    return {out, glow: glowOut, W, H};
  }

  // composite onto an sRGB RGBA buffer (Uint8ClampedArray from getImageData), in place
  const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; LUT[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const tm = x => { // ACES-ish filmic, then sRGB encode
    const a = x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14); const v = a < 0 ? 0 : a > 1 ? 1 : a;
    return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  };
  function composite(px, {out, glow}, alpha = 1) {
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
