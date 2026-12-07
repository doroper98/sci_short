// 88 전류 — 힘이 퍼지는 물결의 생김새(보완 1, PLAN 8절). circuit.mjs 의 drawFront 가 lit() 안에서 부른다.
// 사용자(2026-12-07): "파동이 파도처럼 퍼져나가는걸 고급지게 표현해줘"
//
// 그리는 것(모두 빛나는 것 — 부르는 쪽이 lit() 안에서 부른다. 누적 변수·Math.random 없음, 큰 후광을 직접 그리지 않는다):
//   waveHead     — 앞머리: 전선을 가로지르는 가는 활 모양 마루 하나(가운데가 앞서고, 가운데가 밝고 끝이 흐리다).
//   fieldThreads — 힘이 닿은 전선의 양 가장자리를 따라 흐르는 가는 난색 실. 앞머리 바로 뒤에서는 실 여러 가닥이
//                  바깥으로 부풀었다 가라앉는 '너울'이 되어 앞머리와 함께 달리고, 뒤로 갈수록 잦아들어 실 한 줄만 남는다.
//                  가닥마다 부푸는 높이가 달라, 마디에서는 한 줄로 모이고 마루에서는 부채처럼 벌어진다.
// 너울의 길이(lambda)는 전자의 출렁임 주기와 같은 시계다: plan.mjs 가 SURGE_PER = lambda ÷ V_SIGNAL 로 쓴다
// (실이 가장 부푼 자리 = 전자가 가장 멀리 밀린 자리).
// 시안: 뱃자국 줄(혜성처럼 보임) → 가로 잔물결(생선 가시처럼 보임) → 너울 가닥(이 파일)의 순서로 그려 보고 골랐다.
import {PAL, CORE, clamp, smooth} from './kit.mjs';

const TAU = Math.PI * 2;
const norm = (s, L) => ((s % L) + L) % L;
const inGaps = (s, L, gaps) => { const u = norm(s, L); for (const [a0, b0] of gaps) { const a = norm(a0, L), b = a + (b0 - a0); if ((u >= a && u <= b) || (u + L >= a && u + L <= b)) return true; } return false; };
/** 가장 가까운 빈 구간의 끝까지의 거리(px, 구간 안이면 0). */
const gapDist = (s, L, gaps) => {
  let d = Infinity; const u = norm(s, L);
  for (const [a0, b0] of gaps) { const a = norm(a0, L), b = a + (b0 - a0); for (const v of [u, u + L, u - L]) d = Math.min(d, v < a ? a - v : v > b ? v - b : 0); }
  return d;
};

export const WAVE = {
  d: 34,                                                             // 실의 자리: 전선 중심선에서의 거리(px) — 전선 띠(±27) 바로 밖
  // 너울: lambda = 물결 길이, decay = 잦아드는 거리, rise = 앞머리 뒤 이만큼에서 실이 나타남.
  // strands: amp = 부푸는 높이, a = 알파, w = 굵기, fade = 그 가닥이 흐려지는 거리(Infinity = 남는 실).
  swell: {lambda: 151, decay: 250, rise: 16,
    strands: [{amp: 4, a: 0.42, w: 2.2, fade: Infinity}, {amp: 12, a: 0.6, w: 2, fade: 330},
      {amp: 20, a: 0.5, w: 1.8, fade: 280}, {amp: 28, a: 0.4, w: 1.6, fade: 240}, {amp: 36, a: 0.3, w: 1.4, fade: 200}]},
  innerK: 0.62,                                                      // 고리 안쪽(법선의 반대쪽)은 이만큼만 부푼다(안쪽의 글·꺾쇠와 겹치지 않게)
  bendK: 0.55, bendWin: 40,                                          // 굽은 곳의 안쪽은 이만큼 더 줄인다(가닥이 접히지 않게) · 굽음을 재는 창(±px)
  gapFade: 70,                                                       // 빈 구간(전지·전구·스위치)에서 이 거리 안은 너울이 가라앉는다
  head: {span: 46, a: 1, w: 4.4, bowR: 150},                         // 앞머리 마루: 반 길이, 알파, 굵기, 굽은 정도(이 반지름의 원호처럼)
};

const stroke = (c, pts, col, w, cap = 'round') => {
  if (pts.length < 2) return;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke();
};
/** 빛의 실 한 가닥: 은은한 밑줄(넓고 흐림) + 색 + 밝은 심. a = 알파, g0 = 바탕 알파(c.globalAlpha 를 덮어쓴다). lit 안에서. */
export function strand(c, pts, w, a, g0, cap = 'round') {
  if (a <= 0.004 || pts.length < 2) return;
  c.globalAlpha = g0 * a * 0.16; stroke(c, pts, PAL.warm, w + 6, cap);
  c.globalAlpha = g0 * a; stroke(c, pts, PAL.warm, w, cap);
  c.globalAlpha = g0 * a * 0.85; stroke(c, pts, CORE(PAL.warm), w * 0.42, cap);
}

/**
 * 앞머리. s = 앞머리 자리, back = 꼬리 방향(−1: s 가 줄어드는 쪽), ha = 알파, hide = 그리지 않을 구간.
 * 활 모양 마루 하나: 범위가 다른 세 겹(100% · 72% · 44%)을 포개어 가운데가 밝고 끝이 흐리다.
 */
export function waveHead(c, path, s, back, ha, hide = []) {
  if (ha <= 0.01 || inGaps(s, path.L, hide)) return;
  const H = WAVE.head, fwd = -back, p = path.at(s);
  c.save(); const g0 = c.globalAlpha;
  for (const [q, k, wk] of [[1, 0.3, 0.78], [0.72, 0.32, 1], [0.44, 0.38, 1.1]]) {
    const pts = [], n = 12;
    for (let j = 0; j <= n; j++) { const off = H.span * q * (2 * j / n - 1), lag = off * off / (2 * H.bowR); pts.push([p.x + p.nx * off - fwd * lag * p.tx, p.y + p.ny * off - fwd * lag * p.ty]); }
    strand(c, pts, H.w * wk, ha * H.a * k, g0);
  }
  c.restore();
}

/**
 * 가장자리의 실과 너울. field(s) = 그 자리에 힘이 닿았으면 {x, h}, 아니면 null.
 *   x = 살아 있는 앞머리보다 얼마나 뒤인가(px, 앞머리가 없으면 Infinity), h = 그 앞머리의 세기 0..1.
 * alpha = 전체 알파, amp = 너울 높이의 배율(자가 가까이 있는 재는 장면에서는 낮춘다).
 */
export function fieldThreads(c, path, field, hide, alpha, amp = 1) {
  if (alpha <= 0.01) return;
  const L = path.L, S = WAVE.swell, step = 4, CH = 4, W = WAVE.bendWin;
  const runs = []; let cur = null;
  for (let s = 0; s <= L; s += step) {
    const f = inGaps(s, L, hide) ? null : field(s);
    if (!f) { cur = null; continue; }
    if (!cur) { cur = []; runs.push(cur); }
    const live = Number.isFinite(f.x) && f.h > 0.01;
    let shape = 0, bend = 0;
    if (live) {
      shape = amp * f.h * Math.exp(-f.x / S.decay) * (0.5 - 0.5 * Math.cos(TAU * f.x / S.lambda)) * smooth(gapDist(s, L, hide) / WAVE.gapFade);
      const a = path.at(s - W), b = path.at(s + W); bend = clamp(Math.acos(clamp(a.tx * b.tx + a.ty * b.ty, -1, 1)) / (Math.PI / 2) * 1.4);   // 0 = 곧음, 1 = 모서리 한가운데
    }
    cur.push({p: path.at(s), x: live ? f.x : Infinity, h: live ? f.h : 0, shape, bend});
  }
  c.save(); const g0 = c.globalAlpha;
  for (let j = S.strands.length - 1; j >= 0; j--) {
    const st = S.strands[j], keep = !Number.isFinite(st.fade);
    const aAt = q => { const r = Number.isFinite(q.x) ? smooth(q.x / S.rise) : 1; return keep ? st.a * (Number.isFinite(q.x) ? 1 - q.h * (1 - r) : 1) : (Number.isFinite(q.x) ? st.a * r * q.h * Math.exp(-q.x / st.fade) : 0); };
    for (const side of [1, -1]) for (const run of runs) {
      const pts = run.map(q => { const k = side > 0 ? 1 : WAVE.innerK * (1 - WAVE.bendK * q.bend), o = side * (WAVE.d + st.amp * q.shape * k); return [q.p.x + q.p.nx * o, q.p.y + q.p.ny * o]; });
      for (let i = 0; i < pts.length - 1; i += CH) {            // 알파가 길이를 따라 바뀌므로 토막으로(끝은 겹치지 않게 butt)
        const k = Math.min(pts.length - 1, i + CH), a = aAt(run[(i + k) >> 1]) * alpha;
        if (a > 0.008) strand(c, pts.slice(i, k + 1), st.w, a, g0, 'butt');
      }
    }
  }
  c.restore();
}
