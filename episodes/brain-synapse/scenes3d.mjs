// 79 뇌의 용량과 시냅스 — 3D 장면(hook, release, receive, strength, close) + 전압 계기 + em(origin s05 의 흑백 단면). PLAN.md 13~15절.
// 같은 시계: 3D 층·계기·이름표·소리가 모두 plan.mjs 의 at(P, t) 하나를 읽는다(소리는 make_sound.mjs → plan.sounds).
// 빛나는 것: 3D 층의 빛 지도(입자·막 빛 — drawLayer 가 넣음) + 계기의 끝점(lit). 글자·판은 kit 의 uText/panel 이 빛 지도를 끈다.
import * as M from './model.mjs';
import {plan, at, keyAt, keyInv, slowKicker, OUTLINE_N, B_STEP} from './plan.mjs';
import {CAM, synapse, camMix} from './syn.mjs';
import {
  PAL, CORE, so, fadeIn, fadeOut, win, uText, label, tag, scaleBar, bigNumber, panel, midBand,
  rgba, rect, clamp, lerp, smooth, easeInOut, line, circle, withAlpha, lit,
} from './kit.mjs';

let P = null, P_TL = null;
export function getPlan(tl) { if (P_TL !== tl) { P = plan(tl); P_TL = tl; } return P; }

/** 그 시각의 3D 층을 그린다(전환 중이면 두 층). → {A, anc, ppn} */
async function draw3d(stage, t, tl) {
  const A = at(getPlan(tl), t);
  if (!A) return null;
  let r = await synapse(stage, A.p);
  if (A.over) r = await synapse(stage, A.over.p, {alpha: A.over.alpha});
  return {A, anc: r.anchors, ppn: r.pxPerNm};
}

// =====================================================================================================
// 이름표(낱말이 말해지는 시각에 그 물체에만, 한 화면에 셋까지) — 지시선의 끝은 프레임마다 받은 anchor
// =====================================================================================================
function tagA(stage, anc, s, name, dx, dy, a, o = {}) {
  const q = anc[name]; if (!q || a <= 0.01) return;
  const vis = q[2] ? 1 : 0; if (!vis) return;
  const lx = clamp(q[0] + dx, 70, 930), ly = clamp(q[1] + dy, o.yMin ?? 300, 1215);
  tag(stage, s, q[0], q[1], lx, ly, {alpha: a, color: o.color, align: o.align, size: o.size || 30, sub: o.sub});
}
const LBL = (tl) => {   // 장면별 이름표 목록 [글, anchor, dx, dy, 나타남, 사라짐, {color, align}]
  const S = id => tl.sentence(id), w = (id, x) => tl.wordStart(id, x), sc = id => tl.scene(id);
  return {
    release: [
      ['신호를 보내는 세포', 'pre', 110, -170, w('s08', '위는'), S('s09').start, {align: 'left', color: PAL.preHi}],
      ['받는 세포', 'postHead', -70, 150, w('s08', '아래는'), S('s09').start, {align: 'right', color: PAL.postHi}],
      ['틈 · 20 nm', 'gapTop', -64, 12, w('s09', '틈을'), S('s11').start, {align: 'right', bracket: true}],
      ['세포막', 'preMem', 170, -250, w('s10', '세포막의'), S('s11').start, {align: 'left'}],
      ['칼슘', 'caChannel2', -110, -160, w('s10', '칼슘이'), S('s11').start, {align: 'right', color: PAL.coolHi}],
      ['주머니', 'hero1', 150, -230, w('s11', '주머니를'), sc('release').end, {align: 'left'}],
      ['신경전달물질', 'ntCloud', -120, 150, w('s11', '신경전달'), sc('release').end, {align: 'right', color: PAL.nt}],
    ],
    receive: [
      ['수용체', 'receptor2', 170, 170, w('s12', '수용체에'), sc('receive').end, {align: 'left', color: PAL.coolHi}],
      ['새 전기 신호', 'postIn', 200, 170, w('s13', '새'), sc('receive').end, {align: 'left', color: PAL.warmHi}],
    ],
  };
};
function drawTags(stage, t, tl, id, anc, meterOn) {
  const L = LBL(tl)[id]; if (!L) return;
  for (const [s, name, dx, dy, t0, t1, o] of L) {
    const a = win(t, t0, t1, 0.3); if (a <= 0.01) continue;
    if (o.bracket) {   // 틈: 양쪽 막(gapTop·gapBot)을 가리키는 꺾쇠 + 글
      const A = anc.gapTop, B = anc.gapBot; if (!A || !B || !A[2]) continue;
      const x = Math.min(A[0], B[0]) - 14, c = stage.ctx, aa = a * smooth((x - 200) / 80);   // 줌으로 왼쪽 가장자리에 가까워지면 글이 잘리기 전에 사라진다
      if (aa <= 0.01) continue;
      withAlpha(c, aa, () => {
        line(c, [[x + 8, A[1]], [x, A[1]], [x, B[1]], [x + 8, B[1]]], PAL.ink, 2.5, {cap: 'butt'});
        uText(stage, s, x - 14, (A[1] + B[1]) / 2 + 10, {size: 30, weight: 700, color: PAL.ink, align: 'right', ...so});
      });
      continue;
    }
    tagA(stage, anc, s, name, dx, dy, a, {...o, yMin: meterOn ? 580 : 300});
  }
}

// =====================================================================================================
// 전압 계기(14절) — 받는 세포의 전압 epsp(모형 단위), 가로 = 모형 시간 0 → 2/1000초
// =====================================================================================================
const MT = {x: 60, y: 296, w: 960, h: 240, x0: 104, x1: 976, yb: 470, yt: 356, vmax: 2.2, msMax: 2};
const mx = ms => MT.x0 + clamp(ms / MT.msMax) * (MT.x1 - MT.x0);
const my = v => MT.yb - clamp(v / MT.vmax) * (MT.yb - MT.yt);
const EVN = [['arrive', '신호 도착'], ['caOpen', '칼슘'], ['fuse', '방출'], ['open', '수용체 열림']];
function curve(stage, fires, grow, msTo, col, w = 4, o = {}) {
  const pts = [], n = 90;
  for (let i = 0; i <= n; i++) { const ms = msTo * i / n; pts.push([mx(ms), my(M.epsp(ms, fires, grow))]); }
  if (pts.length > 1) line(stage.ctx, pts, col, w, o);
  return pts;
}
/** A = at() 결과. o: {a, names(사건 이름 보임), ghost(처음 곡선 잔상), bracket(0~1/1000초 꺾쇠 a)} */
function meter(stage, t, A, o = {}) {
  const a = o.a ?? 1; if (a <= 0.01 || !A) return;
  const c = stage.ctx, tau = A.tau, fires = A.fires, grow = A.grow;
  withAlpha(c, a * 0.6, () => rect(c, MT.x, MT.y, MT.w, MT.h, 16, '#0E0E10'));   // 판 뒤를 한 겹 더 어둡게(3D 층이 비쳐 어수선하지 않게)
  panel(stage, MT.x, MT.y, MT.w, MT.h, '', a);
  withAlpha(c, a, () => {
    stage.text('받는 세포의 전압 · 모형', MT.x + 24, MT.y + 36, {size: 26, weight: 700, color: PAL.muted});
    const rd = tau < 0 ? '신호 도착 전' : `신호 도착 뒤 ${tau.toFixed(2)}/1000초`;
    stage.text(rd, MT.x + MT.w - 24, MT.y + 36, {size: 26, weight: 700, color: PAL.ink, align: 'right'});
    // 축·눈금
    line(c, [[MT.x0, MT.yb], [MT.x1, MT.yb]], rgba(PAL.muted, 0.8), 2);
    [[0, '0'], [1, '1/1000초'], [2, '2/1000초']].forEach(([ms, s], i) => {
      line(c, [[mx(ms), MT.yb], [mx(ms), MT.yb + 8]], rgba(PAL.muted, 0.8), 2);
      stage.text(s, mx(ms), MT.yb + 34, {size: 24, weight: 500, color: PAL.muted, align: i === 0 ? 'left' : i === 2 ? 'right' : 'center'});
    });
    // 잔상(처음 — 강화 전, 같은 신호)
    if (o.ghost > 0.01) withAlpha(c, o.ghost, () => {
      const g = curve(stage, fires, 0, MT.msMax, rgba(PAL.coolHi, 0.9), 3, {dash: [9, 8]});
      let k = 0; g.forEach((p, i) => { if (p[1] < g[k][1]) k = i; });
      stage.text('처음', g[k][0] + 24, g[k][1] + 34, {size: 26, weight: 700, color: PAL.coolHi, ...so});   // 점선 아래로 떼어
    });
    // 지금 곡선
    const msNow = clamp(tau, 0, MT.msMax);
    if (tau > 0) {
      const pts = curve(stage, fires, grow, msNow, PAL.warmHi, 4);
      if (o.ghost > 0.01 && M.epsp(tau, fires, grow) > 1.2) {   // 끝점 옆(오른쪽, 오른쪽 끝에 가까우면 왼쪽) — 판의 제목 줄(y + 36)에 닿지 않게
        const [ex, ey] = pts[pts.length - 1], right = ex < MT.x1 - 220, yy = Math.max(MT.y + 74, ey + 9);
        withAlpha(c, o.ghost * fadeIn(t, o.ghostLabelT ?? 0, 0.4), () => stage.text('되풀이한 뒤', ex + (right ? 18 : -18), yy, {size: 26, weight: 700, color: PAL.warmHi, align: right ? 'left' : 'right', ...so}));
      }
    }
    // 지금 시각 표식 + 끝점(빛)
    const xN = mx(msNow), v = tau > 0 ? M.epsp(tau, fires, grow) : 0, yN = my(v);
    line(c, [[xN, MT.yt - 6], [xN, MT.yb]], rgba(PAL.ink, 0.35), 2);
    lit(stage, cc => { circle(cc, xN, yN, 8, PAL.warm); circle(cc, xN, yN, 4, CORE(PAL.warm)); });
    // 사건 점(그 사건의 프레임에 켜짐, 이름은 1.2초)
    const evs = M.state(5, fires, grow).events;
    for (const [name, s] of EVN) {
      const e = evs.find(q => q.name === name); if (!e || tau < e.tau) continue;
      const x = mx(e.tau);
      circle(c, x, MT.yb, 6, name === 'caOpen' || name === 'open' ? PAL.coolHi : PAL.warmHi);
      if (o.names) { const tc = keyInv(A.seg.tau, e.tau);
        if (tc !== null && t >= tc && t < tc + 1.6) withAlpha(c, win(t, tc, tc + 1.2, 0.2), () => stage.text(s, x + 10, MT.yb - 14, {size: 26, weight: 700, color: PAL.ink, ...so})); }
    }
    // 0 ~ 1/1000초 꺾쇠(s14)
    if (o.bracket > 0.01) withAlpha(c, o.bracket, () => {
      const y = my(1.45); line(c, [[mx(0), y + 8], [mx(0), y], [mx(1), y], [mx(1), y + 8]], PAL.warmHi, 3, {cap: 'butt'});
    });
  });
}

// =====================================================================================================
// 장면
// =====================================================================================================
export const scenes3d = {
  async hook(stage, t, p, ctx) {
    await draw3d(stage, t, ctx.tl);
  },

  async release(stage, t, p, ctx) {
    const tl = ctx.tl, R = await draw3d(stage, t, tl); if (!R) return;
    const s8 = tl.sentence('s08'), s9 = tl.sentence('s09'), mA = fadeIn(t, s9.start - 0.2, 0.5);
    meter(stage, t, R.A, {a: mA, names: true});
    drawTags(stage, t, tl, 'release', R.anc, mA > 0.01);
    scaleBar(stage, 90, 1196, 200, R.ppn, {alpha: win(t, s8.start + 0.8, s9.start + 1.0, 0.4)});
  },

  async receive(stage, t, p, ctx) {
    const tl = ctx.tl, R = await draw3d(stage, t, tl); if (!R) return;
    const s14 = tl.sentence('s14'), tN = tl.wordStart('s14', '천분의'), aB = fadeIn(t, tN - 0.2, 0.4);
    meter(stage, t, R.A, {names: true, bracket: aB});
    drawTags(stage, t, tl, 'receive', R.anc, true);
    const aN = aB * fadeOut(t, tl.scene('receive').end - 0.4, 0.3);
    if (aN > 0.01) withAlpha(stage.ctx, aN, () => midBand(stage.ctx, 560, 736, 0.62));   // 주머니 무리 위의 큰 숫자가 읽히게
    bigNumber(stage, '약 1/1000초', 540, 640, {alpha: aN, size: 80, sub: '신호 도착에서 새 전기 신호까지'});
  },

  async strength(stage, t, p, ctx) {
    const tl = ctx.tl, P = getPlan(tl), sc = P.scenes.strength, R = await draw3d(stage, t, tl); if (!R) return;
    const s16 = tl.sentence('s16'), cmp = !!R.A.seg.compare;
    // 세계의 잔상: 강화 전 머리 윤곽(점선) — 비교하는 동안
    const aO = cmp ? fadeIn(t, s16.start + 0.5, 0.5) : 0;
    if (aO > 0.01) {
      const pts = []; for (let i = 0; i < OUTLINE_N; i++) { const q = R.anc['o' + i]; if (q) pts.push([q[0], q[1]]); }
      withAlpha(stage.ctx, aO, () => line(stage.ctx, pts, rgba(PAL.coolHi, 0.85), 3, {dash: [10, 9]}));
    }
    meter(stage, t, R.A, {ghost: aO, ghostLabelT: tl.wordStart('s16', '크게')});
    // 큰 숫자: 수용체 12 → N(모형 값, grow 를 따라)
    const L = M.layout(), n = 12 + L.receptors.filter(r => r.extra && M.recScaleOf(r, R.A.grow) >= 0.5).length;
    const aN = win(t, sc.tG - 0.3, s16.start + 0.2, 0.35);
    bigNumber(stage, n > 12 ? `수용체 12 → ${n}` : '수용체 12', 540, 1150, {alpha: aN, size: 72, color: PAL.coolHi, sub: '모형 값'});
  },

  async close(stage, t, p, ctx) {
    await draw3d(stage, t, ctx.tl);
  },
};

/** 3D 장면의 머리글 목록 [[시각, 키커, 제목], …] — scenes.mjs 의 overlays 가 쓴다. */
export function titles3d(tl) {
  const P = getPlan(tl), S = id => tl.sentence(id), w = (id, x) => tl.wordStart(id, x), st = P.scenes.strength;
  const kR = slowKicker(P, 'release'), kV = slowKicker(P, 'receive'), kC = slowKicker(P, 'strength', st.tC, S('s16').end);
  return {
    hook: [[-Infinity, slowKicker(P, 'hook'), '뇌의 기억 용량은 얼마나 될까?']],
    release: [[-Infinity, '설명 모형 · 흥분성 시냅스 하나 · 입자는 크게', '시냅스 하나를 크게 보면'],
      [w('s09', '전기') - 0.3, kR, '전기 신호는 틈을 건너지 못한다'], [S('s10').start - 0.3, kR, '문이 열려 칼슘이 들어온다'], [S('s11').start - 0.3, kR, '주머니가 열려 물질이 쏟아진다']],
    receive: [[-Infinity, kV, '수용체에 꼭 맞게 붙는다'], [S('s13').start - 0.3, kV, '문이 열려 새 전기 신호가 생긴다'], [S('s14').start - 0.3, kV, '여기까지 약 1/1000초']],
    strength: [[-Infinity, '되풀이해 쓰임 · 시간을 건너뜀 · 모형 값', '세게 되풀이해 쓰이면'],
      [st.tG - 0.3, '되풀이해 쓰인 뒤 · 시간을 건너뜀 · 모형 값', '수용체가 늘고 몸집이 커진다'],
      [S('s16').start - 0.3, `${kC} · 처음은 점선`, '같은 신호도 더 크게']],
    close: [[-Infinity, slowKicker(P, 'close'), '']],
  };
}

// =====================================================================================================
// em — origin s05 뒤 절반에서 2D 장면이 부르는 '전자현미경으로 본 단면'(흑백에 가깝게, 빛 지도 없음, 모형 쉼)
// =====================================================================================================
const EM_ANCH = ['preMem', 'postMem', 'cleft', {name: 'gapTop', at: [-150, 10, 0]}, {name: 'gapBot', at: [-150, -10, 0]}];
/** await em(stage, t, k, {alpha, scale}) → {anchors: {preMem, postMem, cleft, gapTop, gapBot}, pxPerNm}. k 0..1 = 줌 진행. */
export async function em(stage, t, k, {alpha = 1, scale = null} = {}) {
  const sc = scale ?? Math.exp(lerp(Math.log(0.9), Math.log(2.6), clamp(k)));
  const p = {cam: {...CAM.em, scale: sc}, cut: 1, tau: -1, fires: [{t0: 0, slots: [1, 0]}], grow: 0, phase: 0, anchors: EM_ANCH};
  return synapse(stage, p, {alpha, desat: 0.85, gain: false});
}
export {camMix};
