// 2D text on top of the 3D picture: title, step header, the IN → OUT chain, facts, and labels pinned to 3D points.
import {STEPS, END_T_V as END_T} from './world.mjs';
const TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
const ss = (t, a, b) => sm((t - a) / (b - a));
export const C = {ink: '#F2F1EE', mute: '#A9A7A2', dim: '#6E6C68', line: '#4A4946', accent: '#FF9F43'};
const font = (size, weight = 600, display = false) => `${weight} ${size}px ${display ? 'InterDisplay' : 'Inter'}`;
function text(c, s, x, y, o = {}) {
  c.save(); c.font = font(o.size || 36, o.weight || 600, o.display);
  c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = `${o.tracking ?? 0}px`;
  c.globalAlpha = cl(o.alpha ?? 1);
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 12; c.shadowOffsetY = 2;
  c.fillStyle = o.color || C.ink; c.fillText(s, x, y); c.restore();
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };

function header(c, t) {
  let i = STEPS.findIndex(s => t >= s.t && t < s.end); if (i < 0) return;
  const s = STEPS[i], lt = t - s.t, a = ss(t, 2.8, 3.3) * (1 - ss(t, END_T - 0.2, END_T + 0.3));
  const y = 300, gap = 46, x0 = 540 - gap * 6;
  c.save(); c.globalAlpha = a;
  for (let k = 1; k <= 13; k++) { const x = x0 + (k - 1) * gap, cur = k === s.n, done = k < s.n;
    if (k > 1) { c.strokeStyle = done || cur ? 'rgba(255,159,67,0.55)' : 'rgba(242,241,238,0.12)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - gap + 8, y); c.lineTo(x - 8, y); c.stroke(); }
    c.beginPath(); c.arc(x, y, cur ? 9 : 6, 0, TAU); c.fillStyle = cur ? C.accent : done ? 'rgba(255,159,67,0.7)' : 'rgba(242,241,238,0.2)'; c.fill(); }
  c.restore();
  const ia = a * ss(lt, 0.0, 0.35);
  text(c, `STEP ${String(s.n).padStart(2, '0')} / 13`, 540, 368, {size: 26, weight: 700, color: C.accent, tracking: 3, alpha: ia});
  text(c, s.name, 540, 436, {size: 62, weight: 800, display: true, alpha: ia, tracking: -1});
}

// IN → OUT: each step's OUT slides up and becomes the next step's IN
const Y_IN = 1338, Y_OUT = 1404, Y_FACT = 1480;
function chainRow(c, label, s, y, col, a, size) {
  c.save(); c.font = font(size, 700); const lw = c.measureText(label).width; c.font = font(size, 600); const tw = c.measureText(s).width; c.restore();
  const gapPx = 18, x0 = 540 - (lw + gapPx + tw) / 2;
  text(c, label, x0, y, {size: size * 0.72, weight: 800, align: 'left', color: col, alpha: a * 0.85, tracking: 2});
  text(c, s, x0 + lw + gapPx, y, {size, weight: 600, align: 'left', color: col, alpha: a});
}
function chain(c, t) {
  const i = STEPS.findIndex(s => t >= s.t && t < s.end); if (i < 0) return;
  const s = STEPS[i], lt = t - s.t, A = ss(t, 2.8, 3.3) * (1 - ss(t, END_T - 0.2, END_T + 0.3));
  const outAt = s.outAt ?? s.t + (s.end - s.t) * 0.55, ou = ss(t, outAt, outAt + 0.4);
  // scrim
  const g = c.createLinearGradient(0, 1240, 0, 1540); g.addColorStop(0, 'rgba(8,9,11,0)'); g.addColorStop(0.35, 'rgba(8,9,11,0.62)'); g.addColorStop(1, 'rgba(8,9,11,0)');
  c.fillStyle = g; c.fillRect(0, 1240, 1080, 300);
  c.fillStyle = 'rgba(8,9,11,0.35)'; c.fillRect(0, 1300, 1080, 210);
  const sl = i > 0 ? ss(lt, 0.0, 0.55) : 1;      // slide progress of the previous OUT into IN
  if (i > 0 && sl < 1) {
    text(c, '', 0, 0);
    chainRow(c, 'IN', STEPS[i - 1].inp, Y_IN - 50 * sl, C.mute, A * (1 - sl), 34);
    c.save(); c.globalAlpha = 1; c.restore();
    const y = Y_OUT + (Y_IN - Y_OUT) * sl, col = mixHex(C.accent, C.mute, sl);
    chainRow(c, sl > 0.5 ? 'IN' : 'OUT', s.inp, y, col, A, 40 - 6 * sl);
  } else chainRow(c, 'IN', s.inp, Y_IN, C.mute, A * (i === 0 ? ss(t, 2.9, 3.4) : 1), 34);
  // connector chevron
  const ca = A * (i === 0 ? ss(t, 3.0, 3.5) : ss(lt, 0.45, 0.8));
  c.save(); c.globalAlpha = ca * 0.7; c.strokeStyle = C.accent; c.lineWidth = 3; c.beginPath(); c.moveTo(528, 1356); c.lineTo(540, 1366); c.lineTo(552, 1356); c.stroke(); c.restore();
  if (ou > 0) chainRow(c, 'OUT', s.out, Y_OUT + 16 * (1 - ou), C.accent, A * ou, 40);
  // facts: newest whose time has come
  const f = s.facts.filter(([, at]) => t >= at); 
  s.facts.forEach(([str, at], k) => { const nxt = s.facts[k + 1]; const a = ss(t, at, at + 0.4) * (nxt ? 1 - ss(t, nxt[1] - 0.25, nxt[1] + 0.1) : 1) * (1 - ss(t, s.end - 0.25, s.end));
    if (a > 0.01) text(c, str, 540, Y_FACT + 10 * (1 - ss(t, at, at + 0.4)), {size: 32, weight: 500, color: C.ink, alpha: a * A}); });
}

function tag(c, s, x, y, o = {}) {
  const size = o.size || 26;
  c.save(); c.font = font(size, 600); c.globalAlpha = cl(o.alpha ?? 1);
  const w = c.measureText(s).width + size * 0.9, h = size * 1.55, x0 = cl(x - w / 2, 40, 1040 - w);
  c.beginPath(); c.roundRect(x0, y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(14,15,17,0.82)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = o.color || 'rgba(255,159,67,0.8)'; c.stroke();
  c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x0 + w / 2, y + 1);
  c.restore();
}
function labels(c, list, project, cam) {
  for (const L of list) {
    if (!(L.a > 0.01)) continue;
    const p = project(cam, L.p); if (!p.ok) continue;
    const tx = cl(p.x + (L.dx || 0), 140, 940), ty = cl(p.y + (L.dy || 0), 520, 1230);
    c.save(); c.globalAlpha = L.a; c.strokeStyle = 'rgba(255,159,67,0.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tx, ty); c.stroke();
    c.beginPath(); c.arc(p.x, p.y, 5, 0, TAU); c.fillStyle = C.accent; c.fill(); c.restore();
    tag(c, L.text, tx, ty, {alpha: L.a});
  }
}
function title(c, t) {
  const a = ss(t, 0.2, 0.8) * (1 - ss(t, 2.4, 2.9));
  if (a > 0.01) {
    text(c, 'From sand to chip', 540, 420, {size: 84, weight: 800, display: true, alpha: a, tracking: -2});
    text(c, '13 steps · each one feeds the next', 540, 490, {size: 34, weight: 500, color: C.mute, alpha: a});
  }
  const e = ss(t, END_T + 0.2, END_T + 0.9);
  if (e > 0.01) {
    text(c, 'Sand → chip', 540, 420, {size: 88, weight: 800, display: true, alpha: e, tracking: -2});
    text(c, 'Hundreds of steps · about 3 months', 540, 490, {size: 36, weight: 600, color: C.accent, alpha: e});
    const ch = ss(t, END_T + 1.0, END_T + 1.8);
    const words = ['sand', 'silicon', 'polysilicon', 'ingot', 'wafer', 'circuits', 'chip'];
    c.save(); c.font = font(28, 600); const full = words.join('  →  '), w = c.measureText(full).width; c.restore();
    text(c, full, 540, 1404, {size: 28, weight: 600, color: C.mute, alpha: ch});
  }
}
export function drawOverlay(c, t, list, project, cam) {
  labels(c, list, project, cam);
  const hg = c.createLinearGradient(0, 230, 0, 500); hg.addColorStop(0, 'rgba(8,9,11,0)'); hg.addColorStop(0.3, 'rgba(8,9,11,0.55)'); hg.addColorStop(0.75, 'rgba(8,9,11,0.55)'); hg.addColorStop(1, 'rgba(8,9,11,0)');
  c.fillStyle = hg; c.fillRect(0, 230, 1080, 270);
  header(c, t); chain(c, t); title(c, t);
}
