// Semiconductor manufacturing, end to end — silent, English on-screen text only, 1080x1920.
// One-off for YK's own Instagram Reel (2026-12-14). Not part of the daily queue: nothing here is under finals/**.
// Facts and sources: README.md in this folder.
import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs')));
const {GlobalFonts} = await import(pathToFileURL(path.join(root, 'pipeline/render/node_modules/@napi-rs/canvas/index.js')));
const {clamp, lerp, smooth, easeInOut, easeOut, rgba, mix, withAlpha, rand} = kit;
const TAU = Math.PI * 2;
// kit.lit runs fn on the real context too, so keep each call's state changes inside save/restore
const lit = (stage, fn, o) => kit.lit(stage, cc => { cc.save(); try { fn(cc); } finally { cc.restore(); } }, o);

for (const w of ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold']) {
  GlobalFonts.registerFromPath(`/usr/share/fonts/opentype/inter/Inter-${w}.otf`, 'Inter');
  GlobalFonts.registerFromPath(`/usr/share/fonts/opentype/inter/InterDisplay-${w}.otf`, 'InterDisplay');
}

// ------------------------------------------------------------------ palette
export const C = {
  ink: '#F2F1EE', mute: '#A9A7A2', dim: '#6E6C68', line: '#4A4946',
  si: '#8E9AAF', siHi: '#C9D3E3', siDk: '#4E5668',
  sand: '#D9B98A', sandDk: '#9C7F57', carbon: '#3A3A3A',
  melt: '#FF8A2A', meltHi: '#FFD08A', hot: '#FF5A1F',
  oxide: '#5FB3FF', oxideHi: '#A8D6FF',
  resist: '#E8B33A', resistHi: '#FFD978', exposed: '#8A5A12',
  uv: '#A77BFF', uvHi: '#D9C6FF',
  plasma: '#D65CFF', plasmaHi: '#F3B8FF',
  film: '#9AA3B0', filmHi: '#D7DDE6',
  ionB: '#FF6B6B', ionP: '#55E0A0', doped: '#2FAE77',
  cu: '#E0884A', cuHi: '#FFC08A', ild: '#2E3A4A',
  good: '#5BE08A', bad: '#FF5A5A', pkg: '#17181B', pkgHi: '#3A3D44', gold: '#F2C14E',
  accent: '#FF9F43',
};

// ------------------------------------------------------------------ timeline (seconds)
export const STEPS = [
  {id: 'title', dur: 3.4},
  {id: 'sand', dur: 5.4, n: 1, name: 'Sand to silicon'},
  {id: 'purify', dur: 5.8, n: 2, name: 'Purification'},
  {id: 'crystal', dur: 6.0, n: 3, name: 'Crystal growth'},
  {id: 'wafer', dur: 5.6, n: 4, name: 'Wafering'},
  {id: 'oxide', dur: 5.0, n: 5, name: 'Oxidation'},
  {id: 'litho', dur: 6.6, n: 6, name: 'Photolithography'},
  {id: 'etch', dur: 5.2, n: 7, name: 'Etching'},
  {id: 'implant', dur: 5.2, n: 8, name: 'Ion implantation'},
  {id: 'depo', dur: 5.4, n: 9, name: 'Deposition'},
  {id: 'repeat', dur: 5.0, n: 10, name: 'Repeat & stack'},
  {id: 'metal', dur: 5.8, n: 11, name: 'Metal wiring'},
  {id: 'test', dur: 4.8, n: 12, name: 'Wafer test'},
  {id: 'pack', dur: 6.2, n: 13, name: 'Packaging'},
  {id: 'end', dur: 4.2},
];
let acc = 0; for (const s of STEPS) { s.start = acc; acc += s.dur; s.end = acc; }
export const DURATION = acc;
const NSTEP = 13, XF = 0.35;   // cross-fade seconds

// ------------------------------------------------------------------ text helpers
function font(size, weight = 600, display = false) { return `${weight} ${size}px ${display ? 'InterDisplay' : 'Inter'}`; }
function text(c, s, x, y, o = {}) {
  c.save();
  c.font = font(o.size || 36, o.weight || 600, o.display);
  c.textAlign = o.align || 'center'; c.textBaseline = o.baseline || 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = `${o.tracking ?? 0}px`;
  c.globalAlpha *= clamp(o.alpha ?? 1);
  if (o.shadow !== false) { c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 10; c.shadowOffsetY = 2; }
  c.fillStyle = o.color || C.ink; c.fillText(s, x, y);
  c.restore();
}
function tag(c, s, x, y, o = {}) {   // small label in a pill
  const size = o.size || 26;
  c.save(); c.font = font(size, 600); c.globalAlpha *= clamp(o.alpha ?? 1);
  const w = c.measureText(s).width + size * 0.9, h = size * 1.55;
  const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
  c.beginPath(); c.roundRect(x0, y - h / 2, w, h, h / 2); c.fillStyle = 'rgba(16,16,18,0.78)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = o.color || C.line; c.stroke();
  c.fillStyle = o.text || C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x0 + w / 2, y + 1);
  c.restore();
}
const fin = (t, a, d = 0.45) => smooth((t - a) / d);           // fade in at a
const win = (t, a, b, d = 0.35) => fin(t, a, d) * (1 - fin(t, b, d));
const prog = (t, a, b) => clamp((t - a) / (b - a));

// ------------------------------------------------------------------ chrome: step header + progress dots + fact lines
function header(stage, step, lt) {
  const c = stage.ctx, a = fin(lt, 0.05, 0.4);
  // progress: 13 dots
  const y = 318, gap = 46, x0 = 540 - gap * (NSTEP - 1) / 2;
  for (let i = 1; i <= NSTEP; i++) {
    const x = x0 + (i - 1) * gap, done = i < step.n, cur = i === step.n;
    c.beginPath(); c.arc(x, y, cur ? 9 : 6, 0, TAU);
    c.fillStyle = cur ? C.accent : done ? rgba(C.accent, 0.55) : rgba(C.ink, 0.18); c.fill();
    if (cur) lit(stage, cc => { cc.beginPath(); cc.arc(x, y, 9, 0, TAU); cc.fillStyle = C.accent; cc.fill(); }, {gain: 0.6});
  }
  text(c, `STEP ${String(step.n).padStart(2, '0')} / ${NSTEP}`, 540, 384, {size: 26, weight: 700, color: C.accent, tracking: 3, alpha: a});
  text(c, step.name, 540, 452, {size: 64, weight: 800, display: true, alpha: a, tracking: -1});
}
function facts(c, lines, lt, y0 = 1215) {   // 1–2 lines under the picture, above the Reels caption zone
  lines.forEach((ln, i) => {
    const [s, at] = Array.isArray(ln) ? ln : [ln, 0.5 + i * 0.6];
    const a = fin(lt, at, 0.4), dy = (1 - a) * 14;
    text(c, s, 540, y0 + i * 52 + dy, {size: i === 0 ? 38 : 32, weight: i === 0 ? 700 : 500, color: i === 0 ? C.ink : C.mute, alpha: a});
  });
}

// ------------------------------------------------------------------ shared drawing
function glowDot(stage, x, y, r, col, a = 1) {
  const c = stage.ctx; if (a <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, rgba(col, 0.55 * a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 3, 0, TAU); c.fill();
  lit(stage, cc => { cc.globalAlpha *= a; cc.beginPath(); cc.arc(x, y, r, 0, TAU); cc.fillStyle = col; cc.fill(); });
}
function waferTop(c, cx, cy, R, o = {}) {   // polished wafer seen from above, optional die grid and gleam
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.closePath();
  const g = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  const m = o.mirror ?? 1;
  g.addColorStop(0, mix('#6B7280', '#D8DEE8', m)); g.addColorStop(0.45, mix('#565C66', '#8C95A3', m)); g.addColorStop(1, mix('#4A4F58', '#C3CBD8', m));
  c.fillStyle = g; c.fill(); c.clip();
  if (o.die) {
    const s = o.die, n = Math.ceil(R / s) + 1;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = cx + i * s - s / 2, y = cy + j * s - s / 2;
      const corners = [[x, y], [x + s, y], [x, y + s], [x + s, y + s]];
      if (!corners.every(([px, py]) => (px - cx) ** 2 + (py - cy) ** 2 < (R * 0.96) ** 2)) continue;
      const col = o.dieColor ? o.dieColor(i, j) : null;
      c.fillStyle = col || rgba('#1E2A3A', 0.55); c.fillRect(x + 2, y + 2, s - 4, s - 4);
      if (!col && o.dieAlpha !== 0) { c.fillStyle = rgba('#7FB2FF', 0.10 + 0.08 * rand(i * 31 + j)); c.fillRect(x + 5, y + 5, s - 10, (s - 10) * 0.5); }
    }
  }
  if (o.gleam != null) {
    const gx = cx - R + o.gleam * 2 * R;
    const lg = c.createLinearGradient(gx - 120, cy - R, gx + 120, cy + R);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${0.35 * m})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  }
  c.restore();
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.lineWidth = 3; c.strokeStyle = rgba('#E6EBF2', 0.5); c.stroke(); c.restore();
  // notch
  c.save(); c.fillStyle = '#18181B'; c.beginPath(); c.arc(cx, cy + R, 9, Math.PI, 0, false); c.fill(); c.restore();
}

// ------------------------------------------------------------------ 0 title
function title(stage, t, lt) {
  const c = stage.ctx;
  const R = 300, cx = 540, cy = 900, spin = lt * 0.15;
  withAlpha(c, fin(lt, 0, 0.8), () => {
    c.save(); c.translate(cx, cy); c.rotate(spin); c.translate(-cx, -cy);
    waferTop(c, cx, cy, R, {die: 44, gleam: ((lt * 0.35) % 1.4) - 0.2});
    c.restore();
  });
  // grains of sand drifting toward the wafer
  for (let i = 0; i < 70; i++) {
    const q = ((lt * 0.25 + rand(i) ) % 1);
    const ang = rand(i * 7) * TAU, r0 = 520 + rand(i * 3) * 160, r = lerp(r0, R * 0.9, easeInOut(q));
    const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.9;
    withAlpha(c, (1 - q) * 0.9 * fin(lt, 0.2), () => { c.fillStyle = mix(C.sand, C.sandDk, rand(i * 5)); c.beginPath(); c.arc(x, y, 3 + rand(i * 9) * 4, 0, TAU); c.fill(); });
  }
  text(c, 'FROM SAND TO CHIP', 540, 420, {size: 30, weight: 700, color: C.accent, tracking: 6, alpha: fin(lt, 0.3)});
  text(c, 'How a chip is made', 540, 500, {size: 72, weight: 800, display: true, alpha: fin(lt, 0.5), tracking: -1.5});
  text(c, '13 steps, start to finish', 540, 1330, {size: 36, weight: 500, color: C.mute, alpha: fin(lt, 1.1)});
}

// ------------------------------------------------------------------ 1 sand → metallurgical silicon (arc furnace)
function sand(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const fx = 540, fy = 860, fw = 420, fh = 380;
  // furnace shell
  c.save();
  const sh = c.createLinearGradient(fx - fw / 2, 0, fx + fw / 2, 0);
  sh.addColorStop(0, '#2A2B30'); sh.addColorStop(0.5, '#3A3C43'); sh.addColorStop(1, '#232428');
  c.fillStyle = sh; c.beginPath(); c.roundRect(fx - fw / 2, fy - fh / 2 + 40, fw, fh, 26); c.fill();
  c.restore();
  // charge: sand + carbon falling in
  const fall = prog(lt, 0.3, 2.6);
  for (let i = 0; i < 90; i++) {
    const q = (fall * 1.6 + rand(i)) % 1, isC = i % 4 === 0;
    const x = fx - 140 + rand(i * 13) * 280, y = lerp(560, fy + 40, q);
    withAlpha(c, (fall > 0 ? 1 : 0) * (1 - prog(lt, 2.8, 3.4)), () => { c.fillStyle = isC ? C.carbon : mix(C.sand, C.sandDk, rand(i * 7)); c.beginPath(); c.arc(x, y, isC ? 6 : 4, 0, TAU); c.fill(); });
  }
  // electrodes
  for (const ex of [fx - 110, fx, fx + 110]) {
    c.fillStyle = '#2E2E33'; c.fillRect(ex - 22, 560, 44, 300 + 20 * Math.sin(lt * 3 + ex));
    c.fillStyle = '#55565E'; c.fillRect(ex - 22, 560, 10, 300);
  }
  // arc glow
  const arc = fin(lt, 1.2, 0.6);
  for (const ex of [fx - 110, fx, fx + 110]) {
    const fl = 0.75 + 0.25 * Math.sin(lt * 40 + ex);
    glowDot(stage, ex, 880, 26 * fl, C.meltHi, arc);
  }
  // molten pool + tapping stream
  const pool = fin(lt, 1.8, 0.8);
  withAlpha(c, pool, () => {
    const g = c.createLinearGradient(0, 920, 0, 1010);
    g.addColorStop(0, C.meltHi); g.addColorStop(1, C.hot);
    lit(stage, cc => { cc.fillStyle = g; cc.beginPath(); cc.roundRect(fx - 170, 920, 340, 90, 18); cc.fill(); }, {gain: 0.8});
  });
  const tap = prog(lt, 2.8, 4.6);
  if (tap > 0) {
    lit(stage, cc => { cc.strokeStyle = C.melt; cc.lineWidth = 12; cc.lineCap = 'round'; cc.beginPath(); cc.moveTo(fx + 200, 990); cc.quadraticCurveTo(fx + 280, 1000, fx + 300, lerp(1000, 1120, Math.min(1, tap * 2))); cc.stroke(); }, {gain: 0.7});
    // cooled chunks of 98-99 % silicon
    for (let i = 0; i < 9; i++) {
      const a = fin(lt, 3.2 + i * 0.12, 0.3);
      withAlpha(c, a, () => { c.fillStyle = mix(C.siDk, C.si, rand(i * 3)); c.beginPath(); c.moveTo(fx + 250 + (i % 3) * 36, 1140 - Math.floor(i / 3) * 22); c.lineTo(fx + 280 + (i % 3) * 36, 1125 - Math.floor(i / 3) * 22); c.lineTo(fx + 286 + (i % 3) * 36, 1150 - Math.floor(i / 3) * 22); c.closePath(); c.fill(); });
    }
  }
  tag(c, 'Quartz sand (SiO₂)', 330, 600, {alpha: fin(lt, 0.4), color: C.sandDk});
  tag(c, 'Carbon', 760, 600, {alpha: fin(lt, 0.7)});
  tag(c, 'Arc furnace  ~2,000 °C', 540, 1075, {alpha: fin(lt, 1.4), color: C.hot});
  tag(c, 'Silicon ~99%', 840, 1180, {alpha: fin(lt, 3.6), color: C.si});
  facts(c, [['Quartz + carbon, melted by electric arcs', 0.6], ['Oxygen leaves as CO → silicon about 99% pure', 2.4]], lt, 1262);
}

// ------------------------------------------------------------------ 2 purification (trichlorosilane + Siemens reactor)
function purify(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  // left: distillation column
  const colX = 300, top = 560, bot = 1110;
  c.save(); c.fillStyle = '#26272C'; c.beginPath(); c.roundRect(colX - 70, top, 140, bot - top, 30); c.fill();
  c.strokeStyle = C.line; c.lineWidth = 2; for (let i = 1; i < 8; i++) { const y = top + i * (bot - top) / 8; c.beginPath(); c.moveTo(colX - 60, y); c.lineTo(colX + 60, y); c.stroke(); }
  c.restore();
  // rising pure molecules (blue), impurities (red) dropping
  for (let i = 0; i < 46; i++) {
    const imp = i % 6 === 0, q = (lt * (imp ? 0.22 : 0.35) + rand(i)) % 1;
    const y = imp ? lerp(top + 60, bot - 30, q) : lerp(bot - 30, top + 30, q);
    const x = colX - 45 + rand(i * 5) * 90;
    withAlpha(c, fin(lt, 0.4) * Math.sin(q * Math.PI), () => { c.fillStyle = imp ? C.bad : C.oxideHi; c.beginPath(); c.arc(x, y, imp ? 6 : 5, 0, TAU); c.fill(); });
  }
  tag(c, 'SiHCl₃, distilled', colX, 530, {alpha: fin(lt, 0.5), color: C.oxide});
  tag(c, 'Impurities out', colX, 1150, {alpha: fin(lt, 1.0), color: C.bad});
  // pipe
  c.save(); c.strokeStyle = '#3B3D44'; c.lineWidth = 14; c.beginPath(); c.moveTo(colX + 70, 620); c.lineTo(540, 620); c.lineTo(540, 700); c.stroke(); c.restore();
  // right: Siemens bell-jar reactor with hot U-rods growing thicker
  const rx = 730, rTop = 640, rBot = 1110, grow = easeOut(prog(lt, 1.4, 5.2));
  c.save(); c.beginPath(); c.moveTo(rx - 170, rBot); c.lineTo(rx - 170, rTop + 120); c.arc(rx, rTop + 120, 170, Math.PI, 0); c.lineTo(rx + 170, rBot); c.closePath();
  c.fillStyle = 'rgba(160,190,230,0.06)'; c.fill(); c.strokeStyle = rgba('#A8D6FF', 0.45); c.lineWidth = 3; c.stroke(); c.restore();
  const rodW = 10 + 34 * grow;
  for (const ux of [rx - 70, rx + 70]) {
    const g = c.createLinearGradient(ux - rodW / 2, 0, ux + rodW / 2, 0);
    g.addColorStop(0, mix(C.siDk, '#8A5A3A', 0.4)); g.addColorStop(0.5, mix(C.siHi, C.meltHi, 0.55)); g.addColorStop(1, mix(C.siDk, '#8A5A3A', 0.4));
    lit(stage, cc => { cc.fillStyle = g; cc.beginPath(); cc.roundRect(ux - rodW / 2, rTop + 120, rodW, rBot - rTop - 140, rodW / 2); cc.fill(); }, {gain: 0.35});
  }
  lit(stage, cc => { cc.fillStyle = mix(C.siHi, C.meltHi, 0.55); cc.fillRect(rx - 70 - rodW / 2, rTop + 110, 140 + rodW, rodW * 0.9); }, {gain: 0.35});
  // depositing molecules onto rods
  for (let i = 0; i < 30; i++) {
    const q = (lt * 0.6 + rand(i * 3)) % 1, side = i % 2 ? 1 : -1, ux = rx + side * 70;
    const x = lerp(ux + side * 110, ux + side * rodW / 2, q), y = rTop + 200 + rand(i * 11) * 260;
    withAlpha(c, fin(lt, 1.4) * (1 - q), () => { c.fillStyle = C.oxideHi; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); });
  }
  tag(c, 'Hot rods ~1,100 °C', rx, 600, {alpha: fin(lt, 1.6), color: C.melt});
  tag(c, 'Polysilicon grows', rx, 1150, {alpha: fin(lt, 2.6), color: C.si});
  // purity counter
  const nines = Math.min(9, Math.floor(2 + 7 * easeInOut(prog(lt, 2.2, 4.6))));
  const pur = '99.' + '9'.repeat(Math.max(0, nines - 2)) + '%';
  facts(c, [[`Purity ${pur}`, 0.5], ['Electronic grade: 9 to 11 nines', 3.4]], lt, 1262);
}

// ------------------------------------------------------------------ 3 Czochralski crystal growth
function crystal(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const cx = 540, surf = 1040, pull = easeInOut(prog(lt, 1.2, 5.6));
  // heaters
  for (const hx of [cx - 250, cx + 250]) {
    const fl = 0.85 + 0.15 * Math.sin(lt * 6 + hx);
    lit(stage, cc => { cc.fillStyle = C.hot; cc.globalAlpha *= 0.85 * fl; cc.fillRect(hx - 12, 920, 24, 210); }, {gain: 0.7});
  }
  // crucible + melt
  c.save(); c.fillStyle = rgba('#D9E6F2', 0.16); c.beginPath(); c.roundRect(cx - 200, 990, 400, 150, [0, 0, 40, 40]); c.fill(); c.strokeStyle = rgba('#D9E6F2', 0.5); c.lineWidth = 3; c.stroke(); c.restore();
  const mg = c.createLinearGradient(0, surf, 0, 1135);
  mg.addColorStop(0, C.meltHi); mg.addColorStop(1, C.hot);
  lit(stage, cc => { cc.fillStyle = mg; cc.beginPath(); cc.roundRect(cx - 192, surf, 384, 92, [0, 0, 34, 34]); cc.fill(); }, {gain: 0.9});
  // ingot: neck, shoulder, body
  const neckTop = 560, len = lerp(10, 400, pull), bottom = surf + 2, topY = bottom - len;
  const bodyR = 110 * smooth(prog(len, 70, 150));
  c.save();
  const rot = lt * 1.3;
  const g = c.createLinearGradient(cx - 120, 0, cx + 120, 0);
  const sh = (Math.sin(rot) + 1) / 2;
  g.addColorStop(0, '#4D5563'); g.addColorStop(0.3 + 0.2 * sh, '#D5DCE7'); g.addColorStop(1, '#3E4450');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(cx - 5, topY - 10);
  const shoulderY = topY + 70;
  c.lineTo(cx - 5, Math.min(bottom, topY + 30));
  if (len > 30) { c.quadraticCurveTo(cx - bodyR * 0.6, shoulderY - 10, cx - bodyR, Math.min(bottom, shoulderY + 30)); c.lineTo(cx - bodyR, bottom); c.lineTo(cx + bodyR, bottom); c.lineTo(cx + bodyR, Math.min(bottom, shoulderY + 30)); c.quadraticCurveTo(cx + bodyR * 0.6, shoulderY - 10, cx + 5, Math.min(bottom, topY + 30)); }
  c.lineTo(cx + 5, topY - 10); c.closePath(); c.fill();
  c.restore();
  // hot glow where crystal meets melt
  glowDot(stage, cx, bottom, 18, C.meltHi, 0.7);
  // seed + pull wire
  c.strokeStyle = '#9EA4AE'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, neckTop - 40); c.lineTo(cx, topY - 10); c.stroke();
  c.fillStyle = '#B8BFCA'; c.fillRect(cx - 10, topY - 40, 20, 30);
  // rotation arrows
  withAlpha(c, fin(lt, 0.8), () => {
    c.strokeStyle = C.oxide; c.lineWidth = 4; c.beginPath(); c.ellipse(cx, topY - 70, 50, 12, 0, 0.2, Math.PI - 0.2); c.stroke();
    kit.arrow(c, [cx, topY - 130], [cx, topY - 200], C.oxide, 5, {head: 16});
  });
  tag(c, 'Seed crystal, rotated and pulled up', cx, 520, {alpha: fin(lt, 0.4), color: C.oxide});
  tag(c, 'Molten silicon ~1,420 °C', cx, 1180, {alpha: fin(lt, 0.8), color: C.melt});
  facts(c, [['Atoms follow the seed: one single crystal', 0.6], ['Ingot 300 mm wide, up to ~2 m long', 2.8]], lt, 1262);
}

// ------------------------------------------------------------------ 4 slicing + polishing
function wafer(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const cut = prog(lt, 0.4, 2.6), part = easeOut(prog(lt, 2.4, 3.4)), pol = prog(lt, 3.3, 5.2);
  // ingot lying on its side → slices
  const y = 760, h = 230, x0 = 210, x1 = 870, n = 14, step_ = (x1 - x0) / n;
  withAlpha(c, 1 - fin(lt, 3.2, 0.5), () => {
    for (let i = n - 1; i >= 0; i--) {
      const xs = x0 + i * step_ + part * (i - n / 2) * 12;
      const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      g.addColorStop(0, '#5A616E'); g.addColorStop(0.35, '#C7CFDB'); g.addColorStop(1, '#434956');
      c.fillStyle = g; c.fillRect(xs, y - h / 2, step_ - (part > 0 ? 3 : 0), h);
      c.fillStyle = '#AEB8C6'; c.beginPath(); c.ellipse(xs + step_, y, 22, h / 2, 0, 0, TAU); c.fill();
    }
    // diamond wires
    const wy = lerp(y - h / 2 - 70, y + h / 2 + 20, easeInOut(cut));
    if (cut < 1) for (let i = 1; i < n; i++) { c.strokeStyle = rgba('#EAF2FF', 0.85); c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + i * step_, 560); c.lineTo(x0 + i * step_, wy); c.stroke(); glowDot(stage, x0 + i * step_, wy, 3, '#FFFFFF', 0.8 * (cut > 0 ? 1 : 0)); }
  });
  tag(c, 'Diamond-coated wire saw', 540, 540, {alpha: win(lt, 0.4, 3.0), color: C.line});
  // single wafer polished
  withAlpha(c, fin(lt, 3.3, 0.5), () => {
    waferTop(c, 540, 820, 250, {mirror: pol, gleam: pol > 0 ? ((lt * 0.5) % 1.3) - 0.15 : null});
    tag(c, pol < 0.5 ? 'Lap · etch · polish' : 'Mirror finish', 540, 1110, {color: C.oxide});
  });
  facts(c, [['Sliced about 0.8 mm thick', 0.8], ['Polished flat: 300 mm wafer, 0.775 mm', 3.6]], lt, 1262);
}

// ------------------------------------------------------------------ cross-section (steps 5–9) shared state
// x span of the section and its layers; each scene draws the same section in the state it has reached.
const X0 = 100, X1 = 980, SURF = 950, SUB = 1150;     // silicon surface y and bottom
const OPEN = [[290, 430], [650, 790]];                 // two windows opened by litho/etch
function substrate(c, o = {}) {
  const g = c.createLinearGradient(0, SURF, 0, SUB);
  g.addColorStop(0, '#5C6676'); g.addColorStop(1, '#333944');
  c.fillStyle = g; c.fillRect(X0, SURF, X1 - X0, SUB - SURF);
  // lattice dots
  c.fillStyle = rgba(C.siHi, 0.32);
  for (let x = X0 + 14; x < X1; x += 28) for (let y = SURF + 16; y < SUB; y += 28) c.fillRect(x - 2, y - 2, 4, 4);
  // doped wells
  if (o.doped) for (const [a, b] of OPEN) {
    c.save(); c.globalAlpha *= o.doped;
    const gg = c.createRadialGradient((a + b) / 2, SURF, 10, (a + b) / 2, SURF, 120);
    gg.addColorStop(0, rgba(C.doped, 0.95)); gg.addColorStop(1, rgba(C.doped, 0));
    c.fillStyle = gg; c.beginPath(); c.ellipse((a + b) / 2, SURF, (b - a) / 2 + 40, 80, 0, 0, Math.PI); c.fill(); c.restore();
  }
  c.strokeStyle = rgba('#FFFFFF', 0.14); c.lineWidth = 2; c.strokeRect(X0, SURF, X1 - X0, SUB - SURF);
}
const OX = 44;   // oxide thickness (px)
function oxideLayer(c, frac = 1, open = 0) {   // open: 0..1 how deep the windows are etched
  const top = SURF - OX * frac;
  const g = c.createLinearGradient(0, top, 0, SURF); g.addColorStop(0, rgba(C.oxideHi, 0.95)); g.addColorStop(1, rgba(C.oxide, 0.85));
  c.fillStyle = g;
  if (open <= 0) { c.fillRect(X0, top, X1 - X0, SURF - top); return; }
  let x = X0;
  for (const [a, b] of OPEN) { c.fillRect(x, top, a - x, SURF - top); const d = OX * frac * (1 - open); if (d > 0.5) c.fillRect(a, SURF - d, b - a, d); x = b; }
  c.fillRect(x, top, X1 - x, SURF - top);
}
const RS = 58;   // resist thickness
function resistLayer(c, frac = 1, developed = 0, exposed = 0) {
  const base = SURF - OX, top = base - RS * frac;
  c.fillStyle = rgba(C.resist, 0.92);
  let x = X0;
  for (const [a, b] of OPEN) {
    c.fillRect(x, top, a - x, base - top);
    const keep = 1 - developed;
    if (keep > 0) { c.fillStyle = mix(C.resist, C.exposed, exposed); c.fillRect(a, base - (base - top) * keep, b - a, (base - top) * keep); c.fillStyle = rgba(C.resist, 0.92); }
    x = b;
  }
  c.fillRect(x, top, X1 - x, base - top);
}
function sectionLabel(c, s, y, col, a = 1) { tag(c, s, X1 - 8, y, {align: 'right', color: col, alpha: a, size: 24}); }

// ------------------------------------------------------------------ 5 oxidation
function oxide(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  // furnace tube glow behind
  const fg = c.createRadialGradient(540, 860, 40, 540, 860, 520);
  fg.addColorStop(0, rgba(C.hot, 0.22 * fin(lt, 0.2))); fg.addColorStop(1, rgba(C.hot, 0));
  c.fillStyle = fg; c.fillRect(0, 500, 1080, 760);
  const g = easeOut(prog(lt, 0.8, 4.0));
  substrate(c);
  oxideLayer(c, g);
  // O2 molecules raining
  for (let i = 0; i < 40; i++) {
    const q = (lt * 0.55 + rand(i)) % 1, x = X0 + 30 + rand(i * 9) * (X1 - X0 - 60), y = lerp(560, SURF - OX * g, q);
    withAlpha(c, fin(lt, 0.4) * (1 - q * 0.3), () => { c.fillStyle = '#FF7B7B'; c.beginPath(); c.arc(x - 5, y, 6, 0, TAU); c.arc(x + 5, y, 6, 0, TAU); c.fill(); });
  }
  tag(c, 'O₂ / H₂O  ~900–1,200 °C', 540, 540, {alpha: fin(lt, 0.4), color: C.hot});
  sectionLabel(c, 'SiO₂ (oxide)', SURF - OX - 30, C.oxide, fin(lt, 1.6));
  sectionLabel(c, 'Silicon wafer', SUB + 32, C.si, fin(lt, 0.6));
  facts(c, [['A thin glass layer grows on the surface', 0.6], ['It insulates and protects the silicon', 2.6]], lt, 1262);
}

// ------------------------------------------------------------------ 6 photolithography
function litho(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const coat = easeOut(prog(lt, 0.3, 1.4)), expo = prog(lt, 2.2, 3.8), dev = easeInOut(prog(lt, 4.4, 5.6));
  substrate(c); oxideLayer(c);
  resistLayer(c, coat, dev, clamp(expo * 1.3));
  // spin-coat drops
  if (lt < 1.4) withAlpha(c, 1 - fin(lt, 1.0, 0.4), () => { for (let i = 0; i < 6; i++) { const y = lerp(600, SURF - OX - 20, prog(lt, i * 0.12, 0.6 + i * 0.12)); c.fillStyle = C.resistHi; c.beginPath(); c.arc(540 + (i - 2.5) * 22, y, 9, 0, TAU); c.fill(); } });
  // mask (reticle) and light
  const ma = win(lt, 1.5, 4.2);
  if (ma > 0.01) withAlpha(c, ma, () => {
    const my = 690;
    c.fillStyle = rgba('#CFE3FF', 0.18); c.fillRect(X0 - 20, my, X1 - X0 + 40, 22);
    c.fillStyle = '#1C1D22'; let x = X0 - 20; for (const [a, b] of OPEN) { c.fillRect(x, my, a - x, 22); x = b; } c.fillRect(x, my, X1 + 20 - x, 22);
    tag(c, 'Mask (pattern)', X0 + 70, my - 32, {color: C.line, size: 24});
    const la = win(lt, 2.2, 3.9, 0.25);
    for (const [a, b] of OPEN) {
      const lg = c.createLinearGradient(0, 560, 0, SURF - OX - RS);
      lg.addColorStop(0, rgba(C.uv, 0.0)); lg.addColorStop(0.3, rgba(C.uv, 0.55 * la)); lg.addColorStop(1, rgba(C.uvHi, 0.85 * la));
      c.fillStyle = lg; c.fillRect(a, 560, b - a, my - 560);
      lit(stage, cc => { cc.globalAlpha *= la; cc.fillStyle = C.uvHi; cc.fillRect(a + 6, my + 22, b - a - 12, SURF - OX - RS - my - 22); }, {gain: 0.6});
    }
    tag(c, 'UV light  193 nm · EUV 13.5 nm', 540, 540, {alpha: fin(lt, 2.2), color: C.uv});
  });
  sectionLabel(c, 'Photoresist', SURF - OX - RS - 30, C.resist, fin(lt, 0.9) * (1 - fin(lt, 1.6)));
  tag(c, 'Exposed resist washes away', 540, 1180, {alpha: fin(lt, 4.6), color: C.resist});
  facts(c, [['Light copies the mask pattern onto the wafer', 0.5], ['Features smaller than most viruses', 3.0]], lt, 1262);
}

// ------------------------------------------------------------------ 7 etching (plasma)
function etch(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const e = easeInOut(prog(lt, 0.8, 3.0)), strip = easeInOut(prog(lt, 3.4, 4.4));
  substrate(c); oxideLayer(c, 1, e);
  withAlpha(c, 1 - strip, () => resistLayer(c, 1, 1, 0));
  // plasma ions falling straight down
  const pa = win(lt, 0.3, 3.2);
  const pg = c.createLinearGradient(0, 520, 0, 760); pg.addColorStop(0, rgba(C.plasma, 0.0)); pg.addColorStop(1, rgba(C.plasma, 0.28 * pa));
  c.fillStyle = pg; c.fillRect(X0, 520, X1 - X0, 240);
  for (let i = 0; i < 70; i++) {
    const q = (lt * 0.9 + rand(i)) % 1, x = X0 + 20 + rand(i * 17) * (X1 - X0 - 40);
    const inWin = OPEN.some(([a, b]) => x > a && x < b);
    const yEnd = inWin ? SURF - OX * (1 - e) : SURF - OX - RS;
    const y = lerp(560, yEnd, q);
    withAlpha(c, pa * (1 - q * 0.2), () => { lit(stage, cc => { cc.fillStyle = C.plasmaHi; cc.fillRect(x - 2, y - 14, 4, 18); }, {gain: 0.5}); });
  }
  tag(c, 'Plasma (reactive ions)', 540, 540, {alpha: fin(lt, 0.4), color: C.plasma});
  tag(c, 'Resist removed', 540, 1180, {alpha: fin(lt, 3.6), color: C.resist});
  facts(c, [['Plasma cuts only where resist is gone', 0.6], ['It cuts straight down, not sideways', 2.4]], lt, 1262);
}

// ------------------------------------------------------------------ 8 ion implantation
function implant(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const dope = easeOut(prog(lt, 1.0, 4.0)), anneal = fin(lt, 3.8, 0.8);
  substrate(c, {doped: dope}); oxideLayer(c, 1, 1);
  // ion beam
  const ba = win(lt, 0.4, 3.9);
  for (let i = 0; i < 80; i++) {
    const q = (lt * 1.4 + rand(i)) % 1, x = X0 + 20 + rand(i * 29) * (X1 - X0 - 40);
    const inWin = OPEN.some(([a, b]) => x > a && x < b);
    const yEnd = inWin ? SURF + 30 + rand(i * 3) * 40 : SURF - OX;
    const y = lerp(560, yEnd, q), col = i % 2 ? C.ionB : C.ionP;
    withAlpha(c, ba, () => glowDot(stage, x, y, 4, col, 0.9));
  }
  // anneal glow
  withAlpha(c, anneal * (1 - fin(lt, 4.8, 0.4)), () => { const g = c.createLinearGradient(0, SURF, 0, SUB); g.addColorStop(0, rgba(C.hot, 0.25)); g.addColorStop(1, rgba(C.hot, 0)); c.fillStyle = g; c.fillRect(X0, SURF, X1 - X0, SUB - SURF); });
  tag(c, 'Ions: boron · phosphorus · arsenic', 540, 540, {alpha: fin(lt, 0.4), color: C.ionP});
  sectionLabel(c, 'Doped regions', SUB + 32, C.doped, fin(lt, 2.0));
  tag(c, 'Oxide blocks the rest', 360, 860, {alpha: fin(lt, 1.6), color: C.oxide, size: 24});
  facts(c, [['Atoms shot into the silicon change how it conducts', 0.6], ['Then heated to settle them into the crystal', 3.6]], lt, 1262);
}

// ------------------------------------------------------------------ 9 deposition (CVD / ALD / PVD)
function depo(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  substrate(c, {doped: 1}); oxideLayer(c, 1, 1);
  const L = [[C.film, 0.6, 2.4], [C.oxideHi, 2.4, 3.6], [C.cu, 3.6, 4.8]];   // three films, each conformal
  let off = 0;
  for (const [col, a, b] of L) {
    const g = easeOut(prog(lt, a, b)), th = 20 * g;
    if (g <= 0) break;
    c.fillStyle = rgba(col, 0.9);
    // conformal: follows the steps of the windows
    c.beginPath();
    c.moveTo(X0, SURF - OX - off - th);
    for (const [wa, wb] of OPEN) {
      c.lineTo(wa + off, SURF - OX - off - th); c.lineTo(wa + off, SURF - off - th); c.lineTo(wb - off, SURF - off - th); c.lineTo(wb - off, SURF - OX - off - th);
    }
    c.lineTo(X1, SURF - OX - off - th); c.lineTo(X1, SURF - OX - off);
    for (const [wa, wb] of [...OPEN].reverse()) { c.lineTo(wb - off, SURF - OX - off); c.lineTo(wb - off, SURF - off); c.lineTo(wa + off, SURF - off); c.lineTo(wa + off, SURF - OX - off); }
    c.lineTo(X0, SURF - OX - off); c.closePath(); c.fill();
    off += th;
  }
  // atoms arriving
  for (let i = 0; i < 60; i++) {
    const q = (lt * 0.8 + rand(i)) % 1, x = X0 + 20 + rand(i * 41) * (X1 - X0 - 40), y = lerp(560, SURF - OX - off, q);
    const col = lt < 2.4 ? C.filmHi : lt < 3.6 ? C.oxideHi : C.cuHi;
    withAlpha(c, fin(lt, 0.4) * (1 - fin(lt, 4.8, 0.4)), () => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); });
  }
  tag(c, 'CVD · ALD · PVD', 540, 540, {alpha: fin(lt, 0.4), color: C.film});
  tag(c, 'One layer can be a few atoms thick', 540, 1180, {alpha: fin(lt, 2.6), color: C.film});
  facts(c, [['Thin films are added, layer on layer', 0.6], ['Insulators, silicon, metals', 2.4]], lt, 1262);
}

// ------------------------------------------------------------------ 10 repeat & stack
function repeat(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  // a stack of many patterned layers builds up; loop arrows cycle through 4 words
  const words = ['Litho', 'Etch', 'Implant', 'Deposit'], cyc = Math.floor(lt * 2.2) % 4;
  const cy = 640, rad = 130;
  for (let i = 0; i < 4; i++) {
    const ang = -Math.PI / 2 + i * TAU / 4, x = 540 + Math.cos(ang) * rad * 1.9, y = cy + Math.sin(ang) * rad;
    tag(c, words[i], x, y, {alpha: fin(lt, 0.2 + i * 0.1), color: i === cyc ? C.accent : C.line, text: i === cyc ? C.accent : C.ink, size: 28});
  }
  c.save(); c.strokeStyle = rgba(C.accent, 0.5 * fin(lt, 0.4)); c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -lt * 40; c.beginPath(); c.ellipse(540, cy, rad * 1.9, rad, 0, 0, TAU); c.stroke(); c.restore();
  // growing stack
  const nL = Math.floor(lerp(3, 16, easeOut(prog(lt, 0.4, 4.2))));
  const baseY = 1160, lh = 13, cols = [C.film, C.oxide, C.resist, C.cu, C.ild, C.si];
  substrateMini(c, baseY);
  for (let k = 0; k < nL; k++) {
    const y = baseY - 80 - k * lh, col = cols[(k * 7) % cols.length];
    c.fillStyle = rgba(col, 0.85);
    // each layer patterned differently
    const per = 28 + (k % 5) * 10;
    for (let x = X0; x < X1; x += per) { if (rand(k * 100 + x) < 0.72) c.fillRect(x + 2, y - lh + 2, per * (0.45 + 0.4 * rand(k + x)), lh - 3); }
  }
  const steps = Math.round(lerp(1, 700, easeInOut(prog(lt, 0.4, 4.2))));
  text(c, `${steps >= 700 ? '~' : ''}${steps.toLocaleString('en-US')}`, 540, 668, {size: 96, weight: 800, display: true, color: C.accent});
  text(c, 'process steps', 540, 712, {size: 32, weight: 600, color: C.mute});
  facts(c, [['The cycle repeats with new masks', 0.6], ['Dozens of patterned layers, one on another', 2.6]], lt, 1262);
}
function substrateMini(c, baseY) { const g = c.createLinearGradient(0, baseY - 80, 0, baseY); g.addColorStop(0, '#5C6676'); g.addColorStop(1, '#333944'); c.fillStyle = g; c.fillRect(X0, baseY - 80, X1 - X0, 80); }

// ------------------------------------------------------------------ 11 metal wiring (copper interconnect levels)
function metal(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const baseY = 1150, levels = 7, lv = lt => Math.floor(lerp(0, levels, easeOut(prog(lt, 0.5, 4.6))) + 0.001);
  const shown = lv(lt), frac = (lerp(0, levels, easeOut(prog(lt, 0.5, 4.6))) - shown);
  // transistors row
  c.fillStyle = '#3B4352'; c.fillRect(X0, baseY - 40, X1 - X0, 40);
  for (let x = X0 + 30; x < X1 - 20; x += 60) { c.fillStyle = C.doped; c.fillRect(x, baseY - 40, 34, 10); c.fillStyle = C.film; c.fillRect(x + 8, baseY - 58, 18, 18); }
  // interconnect levels: dielectric + copper lines and vias, thicker higher up
  let y = baseY - 58;
  for (let k = 0; k < levels; k++) {
    const h = 26 + k * 7, a = k < shown ? 1 : k === shown ? smooth(frac) : 0;
    if (a <= 0) break;
    withAlpha(c, a, () => {
      c.fillStyle = rgba(C.ild, 0.85); c.fillRect(X0, y - h, X1 - X0, h);
      const pitch = 60 + k * 24, w = pitch * 0.48;
      for (let x = X0 + 10; x + w < X1; x += pitch) {
        // via down, then line
        c.fillStyle = C.cu; c.fillRect(x + w * 0.35, y - h * 0.45, w * 0.3, h * 0.45);
        const g = c.createLinearGradient(0, y - h, 0, y - h * 0.45); g.addColorStop(0, C.cuHi); g.addColorStop(1, C.cu);
        c.fillStyle = g; c.fillRect(x, y - h, w, h * 0.55);
      }
    });
    y -= h;
  }
  // current pulse travelling along the top line
  if (lt > 3.4) { const q = ((lt - 3.4) * 0.8) % 1; glowDot(stage, lerp(X0 + 20, X1 - 20, q), y + 10, 6, C.cuHi, fin(lt, 3.4)); }
  tag(c, 'Copper lines + vias', 540, 560, {alpha: fin(lt, 0.4), color: C.cu});
  sectionLabel(c, 'Transistors', baseY + 32, C.doped, fin(lt, 0.4));
  facts(c, [['Billions of transistors get wired together', 0.6], ['10+ metal levels, finest at the bottom', 2.8]], lt, 1262);
}

// ------------------------------------------------------------------ 12 wafer test (probe)
function test(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const R = 330, cx = 540, cy = 870, die = 44;
  const order = []; const n = Math.ceil(R / die) + 1;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) order.push([j % 2 ? -i : i, j]);   // serpentine scan
  const scan = prog(lt, 0.6, 4.0), done = Math.floor(scan * order.length);
  const idx = new Map(order.map((k, i) => [k.join(','), i]));
  let probe = null;
  waferTop(c, cx, cy, R, {die, mirror: 0.8, dieColor: (i, j) => {
    const k = idx.get(`${i},${j}`);
    if (k == null || k > done) return null;
    if (k === done) probe = [cx + i * die, cy + j * die];
    return rand(i * 57 + j * 13) < 0.08 ? rgba(C.bad, 0.85) : rgba(C.good, 0.55);
  }});
  if (probe && scan < 1) {
    const [px, py] = probe;
    c.save(); c.strokeStyle = '#C9CED6'; c.lineWidth = 3;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(px + k * 30, py - 260); c.lineTo(px + k * 6, py); c.stroke(); }
    c.restore();
    glowDot(stage, px, py, 5, '#FFFFFF', 0.9);
  }
  tag(c, 'Pass', 380, 1240 - 20, {alpha: fin(lt, 1.2), color: C.good, text: C.good});
  tag(c, 'Fail', 700, 1240 - 20, {alpha: fin(lt, 1.2), color: C.bad, text: C.bad});
  facts(c, [['Every chip on the wafer is tested', 0.4], ['Bad ones are marked and set aside', 2.6]], lt, 1290);
}

// ------------------------------------------------------------------ 13 packaging
function pack(stage, t, lt, step) {
  const c = stage.ctx; header(stage, step, lt);
  const dice = prog(lt, 0.3, 1.6), lift = easeInOut(prog(lt, 1.6, 2.6)), bond = prog(lt, 2.6, 3.8), mold = easeInOut(prog(lt, 3.8, 4.8)), done = fin(lt, 5.0, 0.4);
  // wafer being diced (fades out)
  withAlpha(c, 1 - fin(lt, 1.6, 0.6), () => {
    waferTop(c, 540, 820, 280, {die: 56, mirror: 0.8});
    c.strokeStyle = rgba('#FFFFFF', 0.8); c.lineWidth = 2;
    const L = Math.floor(dice * 10);
    for (let k = -5; k <= -5 + L; k++) { c.beginPath(); c.moveTo(540 + k * 56 - 28, 540); c.lineTo(540 + k * 56 - 28, 1100); c.stroke(); }
  });
  // one die → substrate
  withAlpha(c, fin(lt, 1.6, 0.5), () => {
    c.save(); c.translate(540, 900); c.scale(1.6, 1.6); c.translate(-540, -900);
    const sx = 540, sy = 1010, sw = 420, sh = 40;
    c.fillStyle = '#1F5A3A'; c.fillRect(sx - sw / 2, sy, sw, sh);                       // package substrate
    for (let k = -8; k <= 8; k++) { c.fillStyle = '#C7CBD2'; c.beginPath(); c.arc(sx + k * 24, sy + sh + 10, 9, 0, TAU); c.fill(); }   // solder balls
    const dy = lerp(700, sy - 46, lift);
    const dg = c.createLinearGradient(sx - 120, dy, sx + 120, dy + 40); dg.addColorStop(0, '#8C95A3'); dg.addColorStop(1, '#C9D3E3');
    c.fillStyle = dg; c.fillRect(sx - 120, dy, 240, 40);
    c.fillStyle = rgba('#1E2A3A', 0.5); for (let x = sx - 110; x < sx + 110; x += 22) c.fillRect(x, dy + 6, 16, 12);
    // wire bonds
    if (bond > 0) { c.strokeStyle = C.gold; c.lineWidth = 2.5; const nb = Math.floor(bond * 8); for (let k = 0; k < nb; k++) for (const sgn of [-1, 1]) { const x0 = sx + sgn * (110 - k * 6), x1 = sx + sgn * (200 - k * 4); c.beginPath(); c.moveTo(x0, sy - 44); c.quadraticCurveTo(x0 + sgn * 40, sy - 110 + k * 6, x1, sy); c.stroke(); } }
    // mold cap
    if (mold > 0) { c.fillStyle = rgba(C.pkg, 0.97 * mold); c.beginPath(); c.roundRect(sx - 205, lerp(sy, sy - 140, mold), 410, lerp(0, 140, mold), 10); c.fill();
      withAlpha(c, done, () => { text(c, 'CHIP', sx, sy - 58, {size: 40, weight: 800, color: '#8A8D94', tracking: 8, shadow: false}); });
      lit(stage, cc => { cc.globalAlpha *= 0.25 * mold; cc.fillStyle = C.pkgHi; cc.fillRect(sx - 200, sy - 138, 400, 4); }, {gain: 0.3}); }

    c.restore();
  });
  tag(c, 'Cut into chips', 540, 540, {alpha: win(lt, 0.3, 1.8), color: C.line});
  tag(c, 'Bond · connect · mold', 540, 540, {alpha: fin(lt, 2.6), color: C.gold});
  tag(c, 'Final test ✓', 540, 1215, {alpha: done, color: C.good, text: C.good});
  facts(c, [['Each chip is sealed and wired to the outside', 0.6]], lt, 1300);
}

// ------------------------------------------------------------------ end card
function end(stage, t, lt) {
  const c = stage.ctx;
  // mini timeline of all 13 names
  const names = STEPS.filter(s => s.n).map(s => s.name);
  const top = 470;
  names.forEach((s, i) => text(c, `${String(i + 1).padStart(2, '0')}  ${s}`, 540, top + i * 46, {size: 30, weight: 600, color: i % 2 ? C.mute : C.ink, alpha: fin(lt, 0.1 + i * 0.05, 0.3)}));
  text(c, 'Sand → chip', 540, 1160, {size: 64, weight: 800, display: true, alpha: fin(lt, 1.0), tracking: -1});
  text(c, 'Hundreds of steps · about 3 months', 540, 1225, {size: 34, weight: 600, color: C.accent, alpha: fin(lt, 1.4)});
}

export const SCENES = {title, sand, purify, crystal, wafer, oxide, litho, etch, implant, depo, repeat, metal, test, pack, end};

export function frame(stage, t, look) {
  kit.filmBackground(stage, look);
  const draw = (s, alpha) => {
    if (alpha <= 0.002) return;
    const c = stage.ctx; c.save(); c.globalAlpha = alpha;
    SCENES[s.id](stage, t, t - s.start, s);
    c.restore();
  };
  const i = STEPS.findIndex(s => t >= s.start && t < s.end), cur = STEPS[i < 0 ? STEPS.length - 1 : i];
  const lt = t - cur.start, nxt = STEPS[(i < 0 ? STEPS.length : i) + 1];
  const outA = nxt && cur.end - t < XF ? (cur.end - t) / XF : 1;
  draw(cur, Math.min(i === 0 ? 1 : fin(lt, 0, XF), outA));
  kit.filmLook(stage, t, look);
}
