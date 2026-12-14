// 109 유전자 가위 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 가위가 DNA 를 따라 미끄러지다 세 글자 신호(PAM)에 멈추고,
//   신호 옆에서 두 가닥이 벌어지고, 안내 RNA 가 신호 쪽부터 글자를 맞춰 보고, 다 맞으면 두 날이 각각 한 가닥을 끊는다.
//   맞지 않으면 벌어진 자리가 닫히고 가위가 떨어져 나간다. 끊긴 뒤에 붙이는 일은 세포가 한다.
// 3D 층(pipeline/render/three3d.mjs): 이중나선·단백질·날처럼 생김새가 뜻을 나르는 것만 3D 덩어리로 세운다.
//   DNA 뼈대·염기·단백질·날은 무광(mat). 빛나는 것(glowMat)은 신호(PAM)·맞은 글자·끊긴 틈뿐 — 에너지와 신호만 빛난다.
//   글자·이름표는 3D 를 그린 뒤 2D 로 얹는다(3D 안에 글자를 만들지 않는다). 3D 는 y 420~1260 띠 안에만 그린다.
// 색: 난색 = 안내 RNA·주소·맞은 글자, 한색 = DNA 두 가닥·단백질·끊긴 자리.
// 모형 메모: 염기쌍 26개만 세운다(실제 사람 DNA 는 30억 글자). 안내 RNA 20글자 · 신호 세 글자 · 신호에서 세 글자
//   떨어진 절단 자리는 비율을 지켰고, 나선의 굵기·홈과 단백질 모양은 그림용이다.
//   시간 배율: 찾는 일은 실제보다 훨씬 빠르게, 끊는 일은 훨씬 느리게 보인다(hook·find 에 쪽지).
import * as K from './kit.mjs';
import {plan, cutState, MATCH_N, SEED_N} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, rgba, poly} from '../../pipeline/render/index.mjs';
import {THREE, drawThree, mat, glowMat} from '../../pipeline/render/three3d.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.52}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const BAND = [420, 840];                                  // 3D 를 그리는 띠 [맨 위 y, 높이]
const topNote = (stage, s, a = 1, y = 1198) => { if (a > 0.01) K.note(stage, s, 540, y, {alpha: a}); };

// ---------------------------------------------------------------------------------------------------
// DNA 모형 — 염기쌍 26개. 0~19 = 안내 RNA 가 맞춰 보는 20글자, 20~22 = 세 글자 신호(PAM), 23~25 = 그 너머.
// 끊는 자리는 신호에서 세 글자 떨어진 곳 = 16번과 17번 사이.
// ---------------------------------------------------------------------------------------------------
const BP = 26, RISE = 0.40, TURN = Math.PI * 2 / 10.5, RAD = 0.62;
const SPACER = [0, 19], PAM = [20, 22], CUT_I = 16, SEED0 = SPACER[1] - SEED_N + 1;
const xOf = i => (i - (BP - 1) / 2) * RISE;
const ang = i => i * TURN;
const isSpacer = i => i >= SPACER[0] && i <= SPACER[1];
const isPam = i => i >= PAM[0] && i <= PAM[1];
/** 신호 쪽부터 센 맞은 글자: m 개를 맞췄으면 19번부터 거꾸로 m 개가 맞은 것이다. */
const isMatched = (i, m) => isSpacer(i) && i > SPACER[1] - m;

const UP = new THREE.Vector3(0, 1, 0);
const TMP = new THREE.Vector3();
const GEO = {};
function geo() {
  if (!GEO.cyl) {
    GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1);     // 반지름 1 · 높이 1 · +Y 방향
    GEO.ball = new THREE.SphereGeometry(1, 12, 8);
    GEO.box = new THREE.BoxGeometry(1, 1, 1);
  }
  return GEO;
}
/** 막대 하나를 두 점 사이에 놓는다(굵기 r). */
function bar(m, a, b, r) {
  const d = TMP.subVectors(b, a), len = d.length();
  if (!(len > 1e-5)) { m.visible = false; return; }
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(r, len, r);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.visible = true;
}
const ball = (m, p, r) => { m.position.copy(p); m.scale.setScalar(Math.max(1e-4, r)); m.visible = r > 1e-3; };

/** 한 번만 세우는 장면 그래프. 프레임마다 자리와 보임만 바꾼다(three3d 는 빛을 스스로 넣는다 — 조명은 더하지 않는다). */
let WORLD = null;
function world() {
  if (WORLD) return WORLD;
  const g = geo(), scene = new THREE.Scene();
  const M = {
    bbA: mat(PAL.strandA, {roughness: 0.75}), bbB: mat(PAL.strandB, {roughness: 0.75}),
    base: mat(PAL.base, {roughness: 0.85}), baseDim: mat(PAL.baseDim, {roughness: 0.9}),
    guide: mat(PAL.warm, {roughness: 0.6}), tmpl: mat(PAL.tmpl, {roughness: 0.75}),
    prot: mat(PAL.prot, {roughness: 0.85}),
    blade: mat(PAL.blade, {roughness: 0.35, metalness: 0.4}),
    pam: glowMat(PAL.pam, 1.7), match: glowMat(PAL.match, 1.3), gap: glowMat(PAL.gap, 1.9),
  };
  const add = (geom, material, parent = scene) => { const m = new THREE.Mesh(geom, material); m.visible = false; parent.add(m); return m; };
  const nodeA = [], nodeB = [], linkA = [], linkB = [], base = [], pamGlow = [], matchGlow = [], guide = [], guideLink = [], tmpl = [];
  for (let i = 0; i < BP; i++) {
    nodeA.push(add(g.ball, M.bbA)); nodeB.push(add(g.ball, M.bbB));
    base.push(add(g.cyl, M.base));
    pamGlow.push(add(g.ball, M.pam)); matchGlow.push(add(g.ball, M.match));
    guide.push(add(g.ball, M.guide)); tmpl.push(add(g.ball, M.tmpl));
    if (i < BP - 1) { linkA.push(add(g.cyl, M.bbA)); linkB.push(add(g.cyl, M.bbB)); guideLink.push(add(g.cyl, M.guide)); }
  }
  const protein = new THREE.Group(); scene.add(protein);
  [[0, 0.95, -0.55, 1.05], [-0.8, 0.62, -0.75, 0.72], [0.85, 0.66, -0.7, 0.7], [0, 0.42, 0.25, 0.5], [0, 1.6, -0.3, 0.58]]
    .forEach(([x, y, z, r]) => { const m = add(g.ball, M.prot, protein); m.position.set(x, y, z); m.scale.setScalar(r); m.visible = true; });
  const bladeA = add(g.box, M.blade), bladeB = add(g.box, M.blade);
  const gapGlow = [add(g.ball, M.gap), add(g.ball, M.gap)];
  const cam = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.1, 100);
  WORLD = {scene, cam, M, nodeA, nodeB, linkA, linkB, base, pamGlow, matchGlow, guide, guideLink, tmpl, protein, bladeA, bladeB, gapGlow};
  return WORLD;
}
function hideAll(w) {
  const off = m => { m.visible = false; };
  [w.nodeA, w.nodeB, w.linkA, w.linkB, w.base, w.pamGlow, w.matchGlow, w.guide, w.guideLink, w.tmpl, w.gapGlow].forEach(a => a.forEach(off));
  w.bladeA.visible = false; w.bladeB.visible = false; w.protein.visible = false;
}

/**
 * DNA 한 토막을 세운다.
 *   open  0~1 신호 옆 20글자에서 두 가닥이 벌어진 정도     match 0~1 신호 쪽부터 맞춘 글자의 비율
 *   part  0~1 끊긴 두 끝이 벌어진 정도(>0 이면 16/17 사이가 이미 끊긴 것)   mis 어긋난 글자 번호(없으면 -1)
 *   guide 0~1 안내 RNA 가 보이는 정도   pam 0~1 신호가 빛나는 정도   tmpl 0~1 본보기 DNA   spin 나선을 돌린 각
 * 돌려주는 값: 끊는 자리와 신호의 x(카메라·이름표가 쓴다).
 */
function dna(w, s = {}) {
  const open = clamp(s.open ?? 0), m = Math.round(clamp(s.match ?? 0) * MATCH_N), part = clamp(s.part ?? 0);
  const spin = s.spin ?? 0, mis = s.mis ?? -1, cut = part > 0.001, gShow = clamp(s.guide ?? 0), tShow = clamp(s.tmpl ?? 0);
  const shift = i => (cut ? (i > CUT_I ? 1 : -1) * part * 0.52 : 0);
  const openAt = i => open * (isSpacer(i) ? clamp(smooth((SPACER[1] + 1 - i) / 2.2) + 0.25) : 0);
  const pos = (i, strand) => {
    const a = ang(i) + spin + (strand === 'B' ? Math.PI : 0), o = openAt(i);
    const r = RAD + (strand === 'B' ? o * 0.95 : o * 0.12);
    return new THREE.Vector3(xOf(i) + shift(i), Math.cos(a) * r + (strand === 'B' ? o * 0.5 : -o * 0.1), Math.sin(a) * r);
  };
  const gPos = i => {
    const a = ang(i) + spin + Math.PI * 0.42, o = openAt(i);
    return new THREE.Vector3(xOf(i) + shift(i), Math.cos(a) * (RAD + o * 0.3) - 0.06, Math.sin(a) * (RAD + o * 0.3));
  };
  const A = [], B = [], G = [];
  for (let i = 0; i < BP; i++) { A.push(pos(i, 'A')); B.push(pos(i, 'B')); G.push(gPos(i)); }
  for (let i = 0; i < BP; i++) {
    ball(w.nodeA[i], A[i], 0.115); ball(w.nodeB[i], B[i], 0.115);
    if (i < BP - 1) { bar(w.linkA[i], A[i], A[i + 1], 0.075); bar(w.linkB[i], B[i], B[i + 1], 0.075); }
    // 염기쌍: 벌어진 곳과 끊긴 자리에서는 사라진다
    const broken = cut && (i === CUT_I || i === CUT_I + 1);
    if (openAt(i) < 0.35 && !broken) { w.base[i].material = isPam(i) ? w.M.base : w.M.baseDim; bar(w.base[i], A[i], B[i], 0.062); }
    // 신호(PAM) 세 글자는 빛난다
    if (isPam(i)) ball(w.pamGlow[i], A[i], 0.19 * clamp(s.pam ?? 1));
    // 안내 RNA: 벌어진 자리에서 A 가닥을 따라 눕는다. 맞은 글자는 두 줄 사이의 빛나는 점.
    if (gShow > 0.01 && isSpacer(i)) {
      ball(w.guide[i], G[i], 0.1 * gShow);
      if (i < SPACER[1]) bar(w.guideLink[i], G[i], gPos(i + 1), 0.055 * gShow);
      if (isMatched(i, m) && i !== mis) ball(w.matchGlow[i], G[i].clone().lerp(A[i], 0.5), 0.085 * gShow);
    }
    // 고쳐 쓸 본보기 DNA 한 토막(수선 장면) — 끊긴 자리 아래에 나란히
    if (tShow > 0.01 && i >= CUT_I - 5 && i <= CUT_I + 6) ball(w.tmpl[i], new THREE.Vector3(xOf(i), -1.3 + tShow * 0.15, 0.1), 0.1 * tShow);
  }
  if (cut) {
    const k = 0.14 * Math.min(1, part * 2.2) * clamp(s.snip ?? 1);
    ball(w.gapGlow[0], A[CUT_I].clone().lerp(A[CUT_I + 1], 0.5), k);
    ball(w.gapGlow[1], B[CUT_I].clone().lerp(B[CUT_I + 1], 0.5), k);
  }
  return {xCut: xOf(CUT_I) + RISE / 2, xPam: xOf(PAM[0] + 1)};
}

/** 가위(카스나인 + 안내 RNA): 단백질 덩어리를 DNA 의 x 자리에 놓는다. away 가 0 이면 붙어 있고, 클수록 떨어져 있다. */
function scissors(w, x, o = {}) {
  w.protein.visible = true;
  w.protein.position.set(x, (o.lift ?? 0) + 0.1, -(o.away ?? 0) - 0.3);
  w.protein.rotation.set(0, 0, o.tilt ?? 0);
  w.protein.scale.setScalar(o.scale ?? 1);
}
/** 두 날(HNH · RuvC): 각각 한 가닥 쪽으로 들어온다. k = 0(멀리) ~ 1(닿음). */
function blades(w, xCut, k, o = {}) {
  const kk = clamp(k), r = o.size ?? 0.42;
  w.bladeA.scale.set(r * 0.9, r * 0.22, r * 0.5); w.bladeB.scale.set(r * 0.9, r * 0.22, r * 0.5);
  w.bladeA.position.set(xCut, lerp(1.15, 0.26, kk), lerp(0.95, 0.2, kk));
  w.bladeB.position.set(xCut, lerp(-1.15, -0.26, kk), lerp(-0.95, -0.2, kk));
  w.bladeA.rotation.set(lerp(-0.5, -0.12, kk), 0, 0);
  w.bladeB.rotation.set(lerp(0.5, 0.12, kk), 0, 0);
  w.bladeA.visible = kk > 0.02; w.bladeB.visible = kk > 0.02;
}
/** 카메라: 가운데(cx) 를 보며 dist 만큼 떨어져 조금 위에서 내려다본다. */
function eye(w, cx, dist, o = {}) {
  w.cam.position.set(cx + (o.dx ?? 0), o.dy ?? 1.1, dist);
  w.cam.lookAt(cx + (o.lx ?? 0), o.ly ?? 0.05, 0);
  return w.cam;
}
/** 3D 를 띠 안에만 그린다. 돌려주는 project 로 이름표 자리를 잡는다. */
const paint = (stage, w, a = 1) => drawThree(stage, w.scene, w.cam, {alpha: clamp(a), rect: [0, BAND[0], 1080, BAND[1]]});
/** 3D 점 → 화면 자리(띠 밖으로 나가지 않게 가둔다). */
function at(v, p, y0 = BAND[0] + 50, y1 = 1150) {
  const q = v.project(p);
  return {x: clamp(q.x, 240, 840), y: clamp(q.y, y0, y1), ok: q.ok};
}

// ---------------------------------------------------------------------------------------------------
// 2D 부품
// ---------------------------------------------------------------------------------------------------
/** 글자 줄(ATGC 대신 네모 칸) — 수선 장면에서 글자가 빠지고 더해지는 것을 보인다. */
function letterRow(stage, x0, y, n, o = {}) {
  const c = stage.ctx, wd = o.w ?? 46, gap = o.gap ?? 6, mark = o.mark ?? [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (wd + gap), hit = mark.includes(i);
    rect(c, x, y, wd, 56, 6, hit ? rgba(o.markColor || PAL.warm, 0.85) : rgba(o.color || PAL.bar, 0.45), rgba('#000', 0.5), 2);
  }
}
/** 가로 막대 계기(차오르는 양). 값은 숫자로 찍지 않는다. */
function levelBar(stage, x, y, w, h, v, o = {}) {
  const c = stage.ctx;
  K.unlitRect(stage, x - 190, y - 12, w + 210, h + 24, 1);
  rect(c, x, y, w, h, 8, rgba('#0E0E10', 0.92), PAL.border, 2);
  if (v > 0.02) rect(c, x + 4, y + 4, Math.max(0, (w - 8) * clamp(v)), h - 8, 4, o.color || PAL.warm);
  if (o.label) K.uText(stage, o.label, x - 22, y + h / 2 + 9, {size: 26, weight: 700, color: PAL.muted, align: 'right', ...K.so});
}

// ---------------------------------------------------------------------------------------------------
// 장면
// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초에 이미 끊긴 자리(두 끝의 빛 = 썸네일). 가위가 떨어지고, 틈이 벌어지고, 멀리서 본 가닥으로 물러난다.
function hook(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  const part = lerp(0.12, 1, prog(t, pl.hGap[0], pl.hGap[1]));
  const away = prog(t, pl.hPart, pl.hPart + 0.8);
  const zoom = prog(t, pl.hZoom[0], pl.hZoom[1]);
  const s = dna(w, {open: 1 - zoom * 0.5, match: 1, part, snip: 1, guide: 1 - zoom * 0.6, pam: 1});
  scissors(w, s.xPam - 0.7, {away: away * 3.0, lift: away * 1.4, tilt: away * 0.5});
  blades(w, s.xCut, 1 - away);
  eye(w, s.xCut, lerp(4.2, 11.5, zoom), {dy: lerp(0.9, 2.3, zoom), ly: 0});
  paint(stage, w);
  K.note(stage, '실제보다 느리게', 540, 612, {alpha: smooth((t - 0.3) / 0.3) * (1 - smooth((t - pl.hZoom[1]) / 0.4))});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]));
}

// origin — 사람이 발명한 것이 아니라, 세균이 바이러스를 막던 장치
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '어디서 왔나', '세균의 방어 장치'], [pl.o3Crispr - 0.2, '세균의 DNA', '크리스퍼 구간']]);
  const cx = 540, cy = 820;
  const inn = K.fadeIn(t, pl.o2 + 0.1, 0.5), vir = K.fadeIn(t, pl.o2Virus, 0.35), blk = K.fadeIn(t, pl.o2Block, 0.3);
  const arr = K.fadeIn(t, pl.o3Crispr, 0.4);
  // 세균 한 마리(알약 모양)
  withAlpha(c, inn * (1 - arr * 0.8), () => {
    rect(c, cx - 300, cy - 140, 600, 280, 140, rgba('#2C3A46', 0.95), PAL.cool, 3);
    rect(c, cx - 266, cy - 120, 532, 64, 32, rgba('#3C5162', 0.5));
    K.tagBox(stage, '세균', cx, cy + 196, {color: PAL.cool, size: 28});
  });
  // 바이러스가 다가오고, 세균이 막아 낸다
  if (vir > 0.01 && arr < 0.6) withAlpha(c, vir * (1 - arr), () => {
    const vx = lerp(170, cx - 320, Math.min(1, vir * 1.2)), vy = cy - 236;
    circle(c, vx, vy, 32, rgba('#8A5A3A', 0.95), PAL.warm, 3);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; line(c, [[vx + Math.cos(a) * 32, vy + Math.sin(a) * 32], [vx + Math.cos(a) * 54, vy + Math.sin(a) * 54]], PAL.warm, 4); }
    K.tagBox(stage, '바이러스', vx + 190, vy - 20, {color: PAL.warm, size: 26});
    if (blk > 0.01) withAlpha(c, blk, () => {
      line(c, [[cx - 296, cy - 118], [cx - 176, cy - 238]], PAL.coolHi, 10, {cap: 'round'});
      line(c, [[cx - 296, cy - 238], [cx - 176, cy - 118]], PAL.coolHi, 10, {cap: 'round'});
    });
  });
  // 크리스퍼 구간: 되풀이되는 칸 사이에 쳐들어왔던 바이러스 조각이 끼어 있다
  if (arr > 0.01) withAlpha(c, arr, () => {
    const n = 4, y = 880, x0 = 150, wd = 86, gp = 92;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (wd + gp);
      poly(c, [[x, y], [x + wd, y], [x + wd / 2, y + 74]], rgba(PAL.cool, 0.75));
      if (i < n - 1) rect(c, x + wd + 8, y + 6, gp - 16, 62, 8, rgba(PAL.warm, K.fadeIn(t, pl.o3Piece + i * 0.18, 0.3) * 0.85), rgba('#000', 0.5), 2);
    }
    K.tagBox(stage, '되풀이되는 칸', 320, y - 66, {color: PAL.cool, size: 26});
    K.tagBox(stage, '바이러스 조각', 740, y + 146, {color: PAL.warm, size: 26, alpha: K.fadeIn(t, pl.o3Piece, 0.3)});
  });
  topNote(stage, '그림용 모형 — 칸 수와 크기는 실제와 다릅니다', K.fadeIn(t, pl.o3, 0.5) * 0.9);
}

// history — 2007 요구르트 세균 · 2012 두 RNA 를 하나로 · 2020 노벨 화학상
function history(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '밝혀진 길', '기억에서 도구로'], [pl.h5 - 0.2, '2012년', '하나로 이은 안내 RNA']]);
  const y = 620, x0 = 160, x1 = 920;
  const stops = [[pl.h4Year, '2007', '요구르트 세균의 면역'], [pl.h5, '2012', '자르는 도구로'], [pl.h6Nobel, '2020', '노벨 화학상']];
  line(c, [[x0, y], [x1, y]], rgba(PAL.grey, 0.8), 4);
  stops.forEach(([tt, yr, txt], i) => {
    const a = K.fadeIn(t, tt - 0.15, 0.4), x = lerp(x0, x1, i / (stops.length - 1));
    withAlpha(c, 0.4 + 0.6 * a, () => {
      circle(c, x, y, 16, a > 0.5 ? PAL.warm : PAL.grey);
      K.uText(stage, yr, x, y - 44, {role: 'display', size: 40, weight: 700, color: a > 0.5 ? PAL.warmHi : PAL.muted, align: 'center', ...K.so});
      K.note(stage, txt, x, y + 72, {size: 24, maxWidth: 320});
    });
  });
  // 따로 있던 두 개의 RNA 가 하나로 이어진다
  const two = K.fadeIn(t, pl.h5Two, 0.4), one = prog(t, pl.h5One, pl.h5One + 0.7);
  if (two > 0.01) withAlpha(c, two, () => {
    const yy = 900, ax = lerp(200, 330, one), bx = lerp(640, 530, one), by = yy + lerp(110, 0, one);
    line(c, [[ax, yy], [ax + 200, yy]], PAL.warm, 14, {cap: 'round'});
    line(c, [[bx, by], [bx + 200, by]], PAL.warmHi, 14, {cap: 'round'});
    K.tagBox(stage, one > 0.6 ? '하나로 이은 안내 RNA' : '따로 있던 두 개의 RNA', 540, yy + 190, {color: PAL.warm, size: 28});
  });
  topNote(stage, '샤르팡티에 · 다우드나', K.fadeIn(t, pl.h6Nobel, 0.4));
}

// essence — 안내 RNA 가 자리를 정하고, 단백질이 그 자리를 끊는다
function essence(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  const gd = K.fadeIn(t, pl.e7Guide, 0.5), ct = K.fadeIn(t, pl.e7Cut, 0.3);
  const s = dna(w, {open: 0.85 * gd, match: gd, guide: gd, part: ct * 0.3, snip: ct, pam: 1});
  scissors(w, s.xPam - 0.7);
  blades(w, s.xCut, ct);
  eye(w, s.xCut + 0.3, 5.0, {dy: 1.2});
  paint(stage, w);
  K.head(stage, '원리 한 줄', '자리를 정하고, 끊는다');
  const c = stage.ctx;
  withAlpha(c, K.fadeIn(t, pl.e7Place, 0.35), () => K.tagBox(stage, '안내 RNA — 자리를 정한다', 540, 1136, {color: PAL.warm, size: 30}));
  withAlpha(c, ct, () => K.tagBox(stage, '단백질 — 그 자리를 끊는다', 540, 1204, {color: PAL.cool, size: 30}));
}

// find — DNA 를 따라 미끄러지다 세 글자 신호에 멈춘다. 신호가 없는 자리에는 아예 붙지 못한다.
function find(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  K.headList(stage, t, [[0, '먼저 찾는 것', '유전자가 아니라 신호'], [pl.f9Pam - 0.2, '세 글자 신호', 'PAM']]);
  const slide = clamp((t - pl.slide[0]) / Math.max(1e-6, pl.slide[1] - pl.slide[0]));
  const stopped = t >= pl.findStop.stop;
  const pass = clamp((t - pl.pass[0]) / Math.max(1e-6, pl.pass[1] - pl.pass[0]));
  const s = dna(w, {open: 0, match: 0, guide: 0, pam: K.fadeIn(t, pl.f9Pam - 0.3, 0.4)});
  // 멈추기 전에는 왼쪽 끝에서 신호 앞까지 미끄러진다. s10 에서는 신호 없는 자리를 스쳐 지나간다.
  const xHold = s.xPam - 0.7;
  const xNow = pass > 0.01 ? lerp(xHold, xOf(2), Math.sin(pass * Math.PI) * 0.9) : stopped ? xHold : lerp(xOf(0) - 1.0, xHold, easeInOut(slide));
  scissors(w, xNow, {away: pass > 0.01 ? Math.sin(pass * Math.PI) * 0.5 : 0, lift: pass > 0.01 ? Math.sin(pass * Math.PI) * 0.3 : 0});
  eye(w, (stopped ? xHold : lerp(xOf(0), xHold, easeInOut(slide))) + 0.3, 5.6, {dy: 1.25});
  const v = paint(stage, w);
  const c = stage.ctx;
  const pamA = K.fadeIn(t, pl.f9Pam - 0.1, 0.4) * (pass > 0.01 ? 0.5 : 1);
  if (pamA > 0.01) {
    const q = at(v, new THREE.Vector3(xOf(PAM[0] + 1), 1.0, 0));
    if (q.ok) K.tagBox(stage, 'PAM — 세 글자', q.x, q.y, {color: PAL.pam, ink: PAL.warmHi, size: 28, alpha: pamA});
  }
  withAlpha(c, K.fadeIn(t, pl.f10Off, 0.3) * K.fadeOut(t, pl.f10Stop + 0.3, 0.3), () => K.note(stage, '신호가 없으면 아예 붙지 못합니다', 540, 1204, {size: 30, color: PAL.ink}));
  topNote(stage, '실제보다 빠르게 — 찾는 데 걸리는 시간은 훨씬 깁니다', K.fadeIn(t, pl.f8Slide, 0.4) * K.fadeOut(t, pl.f9Pam, 0.4) * 0.95);
}

// pair — 신호 옆에서 두 가닥이 벌어지고, 안내 RNA 가 20글자를 신호 쪽부터 맞춰 본다. 신호 쪽 13글자가 어긋나면 떨어져 나간다.
function pair(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  K.headList(stage, t, [[0, '맞춰 보기', '스무 글자'], [pl.r12 - 0.2, '어긋나면', '자르지 못한다']]);
  const open = smooth((t - pl.pairOpen) / 0.5);
  const match = clamp((t - pl.pairMatch[0]) / Math.max(1e-6, pl.pairMatch[1] - pl.pairMatch[0]));
  const bad = t >= pl.mis.at, off = clamp((t - pl.mis.off) / 0.8);
  const s = dna(w, {open: open * (1 - off * 0.9), match: bad ? 1 : match, guide: 1 - off * 0.8, pam: 1, mis: bad ? SEED0 + pl.mis.idx : -1});
  scissors(w, s.xPam - 0.7, {away: off * 2.6, lift: off * 1.2, tilt: off * 0.4});
  eye(w, s.xCut + 0.5, 4.6, {dy: 1.15});
  const v = paint(stage, w);
  const c = stage.ctx;
  const n = bad ? MATCH_N : Math.round(match * MATCH_N);
  withAlpha(c, K.fadeIn(t, pl.r11Match - 0.2, 0.3) * (1 - off), () =>
    K.bigNumber(stage, `${n} / 20`, 540, 1130, {size: 60, sub: '맞춰 본 글자', color: n >= MATCH_N && !bad ? PAL.warmHi : PAL.ink}));
  if (bad) {
    const q = at(v, new THREE.Vector3(xOf(SEED0 + pl.mis.idx), 1.0, 0), BAND[0] + 50, 1040);
    withAlpha(c, K.fadeIn(t, pl.mis.at, 0.3) * (1 - off * 0.6), () => {
      if (q.ok) K.tagBox(stage, '신호 쪽 13글자 가운데 하나가 어긋남', clamp(q.x, 330, 750), q.y, {color: PAL.coolHi, size: 26});
      K.note(stage, '가위는 자르지 못하고 떨어져 나갑니다', 540, 1204, {size: 30, color: PAL.ink, alpha: K.fadeIn(t, pl.r12NoCut, 0.3)});
    });
  }
}

// cut — 스무 글자가 모두 맞으면 두 날이 각각 한 가닥을 끊는다. 신호에서 세 글자, 뭉툭한 두 끝.
function cutScene(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  K.headList(stage, t, [[0, '끊는 순간', '두 개의 날'], [pl.c14 - 0.2, '끊는 자리', '신호에서 세 글자']]);
  const cs = cutState(t, pl.cut);
  const s = dna(w, {open: Math.max(cs.open, 0.8), match: 1, guide: 1, pam: 1, part: cs.part, snip: cs.snip});
  scissors(w, s.xPam - 0.7);
  blades(w, s.xCut, K.fadeIn(t, pl.cutShow, 0.4));
  const closeUp = prog(t, pl.blunt[0], pl.blunt[0] + 0.8);
  eye(w, s.xCut, lerp(4.4, 3.2, closeUp), {dy: lerp(1.15, 0.8, closeUp)});
  const v = paint(stage, w);
  const c = stage.ctx;
  withAlpha(c, K.fadeIn(t, pl.c13Blades, 0.35) * K.fadeOut(t, pl.blunt[0] - 0.2, 0.3), () =>
    K.tagBox(stage, '날 하나에 한 가닥씩', 540, 1136, {color: PAL.blade, size: 28}));
  withAlpha(c, K.fadeIn(t, pl.blunt[0], 0.35) * K.fadeOut(t, pl.offTarget[0] - 0.2, 0.3), () => {
    const q = at(v, new THREE.Vector3(s.xCut, -1.0, 0), BAND[0] + 60, 1060);
    if (q.ok) K.tagBox(stage, '뭉툭하게 잘린 두 끝', q.x, q.y, {color: PAL.gap, ink: PAL.coolHi, size: 28});
    K.note(stage, '신호에서 세 글자 떨어진 자리', 540, 1204, {size: 30, color: PAL.ink});
  });
  // 먼 쪽 몇 글자가 달라도 잘릴 수 있다 — 꼭 확인한다
  withAlpha(c, K.fadeIn(t, pl.offTarget[0], 0.35) * K.fadeOut(t, pl.offTarget[1], 0.4), () => {
    K.tagBox(stage, '먼 쪽 몇 글자가 달라도 잘릴 수 있습니다', 540, 1136, {color: PAL.warm, size: 27});
    K.note(stage, '그래서 엉뚱한 자리를 잘랐는지 꼭 확인합니다', 540, 1204, {size: 29, color: PAL.ink});
  });
}

// repair — 세포가 급히 붙이면 글자가 빠지거나 더해져 유전자가 꺼진다. 본보기를 함께 넣으면 바꿔 넣는다.
function repair(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  K.headList(stage, t, [[0, '끊긴 다음', '붙이는 일은 세포가'], [pl.p18 - 0.2, '본보기를 넣으면', '원하는 글자로']]);
  const glue = prog(t, pl.glue, pl.glue + 0.7), tmpl = K.fadeIn(t, pl.tmpl[0], 0.5);
  const s = dna(w, {open: 0.25, match: 0, guide: 0, pam: 0.5, part: lerp(1, 0.08, glue), snip: 1 - glue * 0.7, tmpl});
  eye(w, s.xCut, 3.8, {dy: 1.0});
  paint(stage, w);
  const c = stage.ctx;
  const indel = K.fadeIn(t, pl.indel, 0.4), offA = K.fadeIn(t, pl.off - 0.3, 0.4);
  if (tmpl < 0.4) {
    withAlpha(c, indel, () => {
      letterRow(stage, 258, 1072, 11, {mark: [5, 6]});
      K.note(stage, '글자가 몇 개 빠지거나 더해집니다', 540, 1204, {size: 29, color: PAL.ink});
    });
    withAlpha(c, offA, () => K.tagBox(stage, '설계도가 어긋나 유전자가 꺼진다', 540, 1012, {color: PAL.coolHi, size: 28}));
  } else withAlpha(c, tmpl, () => {
    K.tagBox(stage, '고쳐 쓸 본보기 DNA', 540, 1072, {color: PAL.tmpl, size: 28});
    K.note(stage, '세포가 그것을 보고 원하는 글자로 바꿔 넣습니다', 540, 1204, {size: 29, color: PAL.ink, alpha: K.fadeIn(t, pl.p18Swap, 0.3)});
  });
  // 한 줄 정리: 끊는 일은 가위, 고쳐 쓰는 일은 세포
  withAlpha(c, K.fadeIn(t, pl.p19Cell - 0.4, 0.4), () => {
    K.tagBox(stage, '끊는 일 — 가위', 338, 1012, {color: PAL.blade, size: 27});
    K.tagBox(stage, '고쳐 쓰는 일 — 세포', 742, 1012, {color: PAL.tmpl, size: 27});
  });
}

// case — 2023년 12월 첫 허가. 겸상 적혈구병: 태아 헤모글로빈을 막고 있던 스위치 자리를 끊는다.
function caseScene(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  K.headList(stage, t, [[0, '쓰이는 곳', '2023년 12월 첫 허가'], [pl.a21 - 0.2, '겸상 적혈구병', '스위치 자리를 끊는다']]);
  const cs = cutState(t, pl.caseCut);
  const show3d = K.fadeIn(t, pl.a21 - 0.5, 0.6);
  const c = stage.ctx;
  if (show3d > 0.01) {
    const s = dna(w, {open: Math.max(cs.open, show3d * 0.7), match: show3d, guide: show3d, pam: 1, part: cs.part, snip: cs.snip});
    scissors(w, s.xPam - 0.7);
    blades(w, s.xCut, show3d);
    eye(w, s.xCut, 4.2, {dy: 1.1});
    paint(stage, w, show3d);
  }
  withAlpha(c, K.fadeIn(t, pl.a20Year, 0.4) * (1 - show3d), () => {
    K.bigNumber(stage, '2023년 12월', 540, 780, {size: 68, sub: '미국에서 첫 허가', color: PAL.warmHi});
    K.note(stage, '이 방식으로 만든 첫 치료제', 540, 900, {size: 30, color: PAL.ink});
  });
  withAlpha(c, show3d * K.fadeOut(t, pl.hbFill[0] - 0.3, 0.3), () =>
    K.tagBox(stage, '태아 헤모글로빈을 막고 있던 스위치', 540, 1136, {color: PAL.warm, size: 27}));
  const fill = prog(t, pl.hbFill[0], pl.hbFill[1]);
  if (fill > 0.01) withAlpha(c, K.fadeIn(t, pl.hbFill[0], 0.3), () => {
    levelBar(stage, 320, 1104, 600, 44, fill, {label: '태아 헤모글로빈'});
    K.note(stage, '태아 때의 헤모글로빈을 다시 만들어 증상이 줄어듭니다', 540, 1204, {size: 28, color: PAL.ink, maxWidth: 940});
  });
}

// close — 맺음
function close(stage, t, p, ctx) {
  const pl = P(ctx), w = world(); hideAll(w);
  const s = dna(w, {open: 0.5, match: 1, guide: 0.8, pam: 1, spin: (t - pl.z23) * 0.22});
  scissors(w, s.xPam - 0.7);
  eye(w, s.xCut + 0.4, 5.4, {dy: 1.3});
  paint(stage, w, K.fadeOut(t, pl.end - 1.2, 1.0));
  K.closing(stage, K.fadeIn(t, pl.z23 + 0.3, 0.5), K.fadeIn(t, pl.z23 + 1.2, 0.6));
}

export const scenes = {hook, origin, history, essence, find, pair, cut: cutScene, repair, case: caseScene, close};
