// 113 로켓 나선 — 공통 모듈(설명 모형). 밤 제작의 scenes.mjs 가 가져다 쓸 수 있게 화면 의존을 줄였다.
//
// 물리(나선 곡선을 그리지 않는다):
//   2단이 ω 로 돌며 연료 알갱이를 내보낸다. 알갱이는 놓인 방향으로 곧게 날아간다(관성).
//   2단을 따라 움직이는 틀에서 보면 → 아르키메데스 나선 r = v·(t − θ/ω).
//   땅에서 보면 → 2단과 알갱이가 모두 궤도 속도(초속 약 8 km, Keck 천문대 설명 '초속 5마일')를 이어받아
//   나선 전체가 2단과 함께 하늘을 가로지른다. 진공이라 비행운처럼 뒤에 남지 않는다.
//   알갱이가 2단에서 멀어지는 속도(배출 속도)는 확인한 값이 없다 — 화면에서 숫자로 쓰지 않는다.
//
//   import {P, particles, localPos, Splat, sky, ridge} from '…/samples/rocket-spiral/spiral.mjs'
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const P = JSON.parse(fs.readFileSync(path.join(HERE, 'spiral_physics.json'), 'utf8'));

export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => { const r = Math.sqrt(-2 * Math.log(u() + 1e-12)); return r * Math.cos(2 * Math.PI * u()); };
  return {u, g};
}

/** 알갱이 목록(시드 고정). 각 알갱이: 나온 시각 tau, 방향 d(2단 틀, 회전면 = xy), 속도 v, 확산 잡음 g, 크기 s. */
export function particles(p = P) {
  const R = rng(p.seed), w = 2 * Math.PI * p.omega_rev_per_s, out = [];
  const n0 = Math.floor(p.duration * p.rate_per_s);
  for (let i = 0; i < n0; i++) {
    const tau = (i + R.u()) / p.rate_per_s;
    if (R.u() >= (1 - p.pulse_depth) + p.pulse_depth * (0.5 + 0.5 * Math.cos(2 * w * tau))) continue;   // 회전에 맞춘 맥동(Keck: 'pfff, pfff')
    const th = w * tau + (p.spread_deg * Math.PI / 180) * R.g(), ph = (p.out_of_plane_deg * Math.PI / 180) * R.g();
    out.push({tau, d: [Math.cos(th) * Math.cos(ph), Math.sin(th) * Math.cos(ph), Math.sin(ph)], v: p.speed * (1 + p.speed_jitter * R.g()),
      g: [R.g(), R.g(), R.g()], s: 0.7 + 0.6 * R.u()});
  }
  return {list: out, w};
}

/** 2단 틀에서 알갱이의 자리(모형 단위)와 밝기(0..1), 크기(모형 단위). 아직 안 나왔거나 다 흐려졌으면 null. */
export function localPos(pt, t, p = P) {
  if (pt.tau > t) return null;
  const age = t - pt.tau, b = Math.exp(-age / p.fade_s) * Math.min(1, age / 0.12);
  if (b < 0.01) return null;
  const dif = p.diffusion * Math.sqrt(age);
  return {l: [pt.d[0] * pt.v * age + pt.g[0] * dif, pt.d[1] * pt.v * age + pt.g[1] * dif, pt.d[2] * pt.v * age + pt.g[2] * dif],
    b, size: (0.035 + 0.022 * age) * pt.s, age};
}

/** 2단의 축 방향(2단 틀) — 내보내는 쪽의 반대가 머리. */
export function stageAxisLocal(w, t) { return [Math.cos(w * t), Math.sin(w * t), 0]; }

/** 가우스 점을 더하는 빛 버퍼. 다 더한 뒤 toLayer(ctx2d) 로 알파가 있는 층을 만든다(가산 합성용). */
export class Splat {
  constructor(W, H, createCanvas, col = [0.62, 0.82, 1.0]) {
    this.W = W; this.H = H; this.acc = new Float32Array(W * H * 3); this.col = col;
    this.canvas = createCanvas(W, H); this.ctx = this.canvas.getContext('2d'); this.img = this.ctx.createImageData(W, H);
  }
  clear() { this.acc.fill(0); }
  /** 화면 (sx, sy) 에 퍼짐 sig px, 빛 총량 flux 의 점. 넓게 퍼질수록 같은 빛이 옅어진다. */
  add(sx, sy, sig, flux) {
    const {W, H, acc, col} = this; sig = Math.max(0.7, sig);
    const amp = flux / (2 * Math.PI * sig * sig);
    if (amp < 2e-4) return;
    const R = Math.ceil(sig * 2.5), x0 = Math.max(0, Math.floor(sx - R)), x1 = Math.min(W - 1, Math.ceil(sx + R));
    const y0 = Math.max(0, Math.floor(sy - R)), y1 = Math.min(H - 1, Math.ceil(sy + R));
    if (x0 > x1 || y0 > y1) return;
    const k = -1 / (2 * sig * sig);
    for (let y = y0; y <= y1; y++) {
      const dy = y - sy, row = y * W;
      for (let x = x0; x <= x1; x++) {
        const dx = x - sx, e = amp * Math.exp((dx * dx + dy * dy) * k);
        if (e < 1e-4) continue;
        const o = (row + x) * 3; acc[o] += e * col[0]; acc[o + 1] += e * col[1]; acc[o + 2] += e * col[2];
      }
    }
  }
  toLayer(gainK = 1.4) {
    const d = this.img.data, acc = this.acc;
    for (let i = 0, j = 0; i < acc.length; i += 3, j += 4) {
      const r = 1 - Math.exp(-acc[i] * gainK), g = 1 - Math.exp(-acc[i + 1] * gainK), bb = 1 - Math.exp(-acc[i + 2] * gainK);
      const a = Math.max(r, g, bb);
      if (a < 1 / 255) { d[j + 3] = 0; continue; }
      d[j] = 255 * r / a; d[j + 1] = 255 * g / a; d[j + 2] = 255 * bb / a; d[j + 3] = 255 * a;
    }
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  }
}

/** 해 뜨기 약 1시간 전 하늘(동쪽 = 왼쪽 아래가 조금 밝다) + 희미한 별. 별은 하늘에 붙어 있다(카메라를 돌리지 않는다). */
export function sky(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#04060d'); g.addColorStop(0.55, '#071022'); g.addColorStop(0.82, '#0d1d3a'); g.addColorStop(1, '#16294a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W * 0.05, H * 0.93, 10, W * 0.05, H * 0.93, H * 0.55);
  r.addColorStop(0, 'rgba(90,120,170,0.35)'); r.addColorStop(0.5, 'rgba(40,70,120,0.12)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  const R = rng(5);
  for (let i = 0; i < 260; i++) { const x = R.u() * W, y = R.u() * H * 0.86, a = 0.15 + 0.45 * R.u() ** 3, s = 0.6 + 1.2 * R.u() ** 4;
    ctx.fillStyle = `rgba(220,230,255,${a})`; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
}

/** 산등성이 실루엣(땅은 아직 그림자 속). 알갱이 층 위에 그려 나선이 산 너머에서 떠오르게 한다. */
export function ridge(ctx, W, H, y0 = 0.885) {
  ctx.fillStyle = '#020306'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 12) { const y = H * y0 - 38 * Math.exp(-(((x - W * 0.62) / 260) ** 2)) - 14 * Math.sin(x / 97) - 8 * Math.sin(x / 31 + 1); ctx.lineTo(x, y); }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
}
