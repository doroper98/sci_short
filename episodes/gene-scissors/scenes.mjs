// 109 유전자 가위 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 가위가 DNA 를 따라 미끄러지다 세 글자 신호(PAM)에 멈추고,
//   신호 옆에서 두 가닥이 벌어지고, 안내 RNA 가 신호 쪽부터 글자를 맞춰 보고, 다 맞으면 두 날이 각각 한 가닥을 끊는다.
//   맞지 않으면 벌어진 자리가 닫히고 가위가 떨어져 나간다. 끊긴 뒤에 붙이는 일은 세포가 한다.
// 무대는 모두 three.js 3D(AGENTS.md 2026-12-14 '무대는 반드시 three.js 3D 로 짓는다'): 이중나선·안내 RNA·단백질·
//   두 날·본보기 가닥·세균·바이러스·크리스퍼 구간·햇수 막대·글자 칸·적혈구는 world3d.mjs 에 메시로 서 있다.
//   이 파일은 그 무대를 어느 자세로 어디서 볼지 정하고, 그 위에 글·이름표·계기·자막(2D)만 얹는다.
//   덩어리는 무광(mat), 빛나는 것(glowMat)은 신호(PAM)·맞은 글자·끊긴 틈·햇수 점뿐 — 에너지와 신호만 빛난다.
// 색: 난색 = 안내 RNA·주소·맞은 글자, 한색 = DNA 두 가닥·단백질·끊긴 자리.
// 모형 메모: 염기쌍 26개만 세운다(실제 사람 DNA 는 30억 글자). 안내 RNA 20글자 · 신호 세 글자 · 신호에서 세 글자
//   떨어진 절단 자리는 비율을 지켰고, 나선의 굵기·홈과 단백질 모양은 그림용이다.
//   시간 배율: 찾는 일은 실제보다 훨씬 빠르게, 끊는 일은 훨씬 느리게 보인다(hook·find 에 쪽지).
// 화면 폭 메모: zoom 1 이면 화면 너비가 10.8 단위 = 나선 전체(10.4 단위)가 꼭 들어온다. 가까이 볼수록 zoom 을 올린다.
import * as K from './kit.mjs';
import {plan, cutState, MATCH_N} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, rect, rgba, withAlpha} from '../../pipeline/render/index.mjs';
import * as W3 from './world3d.mjs';
const {PAL} = K;
const {xOf, PAM, SEED0} = W3;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.52}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const topNote = (stage, s, a = 1, y = 1198) => { if (a > 0.01) K.note(stage, s, 540, y, {alpha: a}); };
/** 3D 점(모형 좌표)에 이름표를 붙인다 — 띠 밖으로 나가지 않게 가둔다. */
function tagAt(stage, text, mx, my, o = {}) {
  const [px, py] = W3.atModel(mx, my, o.mz ?? 0);
  K.tagBox(stage, text, clamp(px, o.x0 ?? 300, o.x1 ?? 780), clamp(py, o.y0 ?? 500, o.y1 ?? 1150), o);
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
// hook — 결과 먼저: 0초에 이미 끊긴 자리(두 끝의 빛 = 썸네일). 가위가 떨어지고, 틈이 벌어지고, 가닥 전체로 물러난다.
function hook(stage, t, p, ctx) {
  const pl = P(ctx);
  W3.show('dna');
  const part = lerp(0.6, 1, prog(t, pl.hGap[0], pl.hGap[1]));   // 첫 프레임이 썸네일 — 끊긴 틈이 바로 보여야 한다
  const away = prog(t, pl.hPart, pl.hPart + 0.8);
  const zoom = prog(t, pl.hZoom[0], pl.hZoom[1]);
  const s = W3.dna({open: 1 - zoom * 0.5, match: 0.5, part, snip: 1, guide: 1 - zoom * 0.6, pam: 1});
  W3.scissors(s.xPam - 0.7, {away: away * 3.0, lift: away * 1.4, tilt: away * 0.5});
  W3.blades(s.xCut, 1 - away);
  // 제목이 위쪽을 쓰므로 가닥은 띠의 아래 절반에 둔다. 1.45 배면 18 글자쯤 보여 이중나선으로 읽힌다.
  W3.focus(s.xCut, 0, lerp(1.45, 1.0, zoom), {pitch: lerp(12, 16, zoom), dy: lerp(90, 20, zoom)});
  W3.draw(stage);
  K.note(stage, '실제보다 느리게', 540, 612, {alpha: smooth((t - 0.3) / 0.3) * (1 - smooth((t - pl.hZoom[1]) / 0.4))});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]));
}

// origin — 사람이 발명한 것이 아니라, 세균이 바이러스를 막던 장치
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '어디서 왔나', '세균의 방어 장치'], [pl.o3Crispr - 0.2, '세균의 DNA', '크리스퍼 구간']]);
  W3.show('origin');
  const arr = K.fadeIn(t, pl.o3Crispr, 0.5);
  W3.originStage({
    cell: K.fadeIn(t, pl.o2 + 0.1, 0.5),
    virus: K.fadeIn(t, pl.o2Virus, 0.35),
    block: K.fadeIn(t, pl.o2Block, 0.3),
    array: arr,
    piece: [0, 1, 2, 3].map(i => K.fadeIn(t, pl.o3Piece + i * 0.18, 0.3) * arr),
  });
  W3.draw(stage);
  withAlpha(c, K.fadeIn(t, pl.o2 + 0.3, 0.5) * (1 - arr), () => {
    K.tagBox(stage, '세균', 540, 1058, {color: PAL.cool, size: 30});
    K.tagBox(stage, '바이러스', 286, 560, {color: PAL.warm, size: 27, alpha: K.fadeIn(t, pl.o2Virus + 0.2, 0.3)});
  });
  withAlpha(c, arr, () => {
    K.tagBox(stage, '되풀이되는 칸', 352, 742, {color: PAL.cool, size: 27});
    K.tagBox(stage, '쳐들어왔던 바이러스 조각', 690, 1122, {color: PAL.warm, size: 27, alpha: K.fadeIn(t, pl.o3Piece, 0.3)});
  });
  topNote(stage, '그림용 모형 — 칸 수와 크기는 실제와 다릅니다', K.fadeIn(t, pl.o3, 0.5) * 0.9);
}

// history — 2007 요구르트 세균 · 2012 두 RNA 를 하나로 · 2020 노벨 화학상
function history(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '밝혀진 길', '기억에서 도구로'], [pl.h5 - 0.2, '2012년', '하나로 이은 안내 RNA']]);
  const stops = [[pl.h4Year, '2007', '요구르트 세균의 면역'], [pl.h5, '2012', '자르는 도구로'], [pl.h6Nobel, '2020', '노벨 화학상']];
  const on = stops.map(([tt]) => K.fadeIn(t, tt - 0.15, 0.4));
  const two = K.fadeIn(t, pl.h5Two, 0.4), one = prog(t, pl.h5One, pl.h5One + 0.7);
  W3.show('history');
  W3.historyStage({on, two, one});
  W3.draw(stage);
  stops.forEach(([, yr, txt], i) => {
    const a = on[i], x = 540 + (i - 1) * 318;
    withAlpha(c, 0.45 + 0.55 * a, () => {
      K.uText(stage, yr, x, 592, {role: 'display', size: 40, weight: 700, color: a > 0.5 ? PAL.warmHi : PAL.muted, align: 'center', ...K.so});
      K.note(stage, txt, x, 782, {size: 24, maxWidth: 318});
    });
  });
  if (two > 0.01) withAlpha(c, two, () =>
    K.tagBox(stage, one > 0.6 ? '하나로 이은 안내 RNA' : '따로 있던 두 개의 RNA', 540, 1146, {color: PAL.warm, size: 28}));
  topNote(stage, '샤르팡티에 · 다우드나', K.fadeIn(t, pl.h6Nobel, 0.4));
}

// essence — 안내 RNA 가 자리를 정하고, 단백질이 그 자리를 끊는다
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  W3.show('dna');
  const gd = K.fadeIn(t, pl.e7Guide, 0.5), ct = K.fadeIn(t, pl.e7Cut, 0.3);
  const s = W3.dna({open: 0.85 * gd, match: gd, guide: gd, part: ct * 0.3, snip: ct, pam: 1});
  W3.scissors(s.xPam - 0.7);
  W3.blades(s.xCut, ct);
  W3.focus(s.xCut + 0.2, 0.1, 1.6, {pitch: 9, dy: 30});
  W3.draw(stage);
  K.head(stage, '원리 한 줄', '자리를 정하고, 끊는다');
  withAlpha(c, K.fadeIn(t, pl.e7Place, 0.35), () => K.tagBox(stage, '안내 RNA — 자리를 정한다', 540, 1136, {color: PAL.warm, size: 30}));
  withAlpha(c, ct, () => K.tagBox(stage, '단백질 — 그 자리를 끊는다', 540, 1204, {color: PAL.cool, size: 30}));
}

// find — DNA 를 따라 미끄러지다 세 글자 신호에 멈춘다. 신호가 없는 자리에는 아예 붙지 못한다.
function find(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '먼저 찾는 것', '유전자가 아니라 신호'], [pl.f9Pam - 0.2, '세 글자 신호', 'PAM']]);
  W3.show('dna');
  const slide = clamp((t - pl.slide[0]) / Math.max(1e-6, pl.slide[1] - pl.slide[0]));
  const stopped = t >= pl.findStop.stop;
  const pass = clamp((t - pl.pass[0]) / Math.max(1e-6, pl.pass[1] - pl.pass[0]));
  const s = W3.dna({open: 0, match: 0, guide: 0, pam: K.fadeIn(t, pl.f9Pam - 0.3, 0.4)});
  const xHold = s.xPam - 0.7;
  const xNow = pass > 0.01 ? lerp(xHold, xOf(2), Math.sin(pass * Math.PI) * 0.9) : stopped ? xHold : lerp(xOf(0) - 1.0, xHold, easeInOut(slide));
  W3.scissors(xNow, {away: pass > 0.01 ? Math.sin(pass * Math.PI) * 0.5 : 0, lift: pass > 0.01 ? Math.sin(pass * Math.PI) * 0.3 : 0});
  // 가닥 전체를 보이게 두고(zoom 1.15 = 9.4 단위), 멈춘 뒤에만 신호 쪽으로 조금 다가간다
  W3.focus(clamp(xNow * 0.5 + 0.3, -1.2, 1.2), 0, lerp(1.15, 1.5, easeInOut(slide)), {pitch: 8});
  W3.draw(stage);
  const pamA = K.fadeIn(t, pl.f9Pam - 0.1, 0.4) * (pass > 0.01 ? 0.5 : 1);
  if (pamA > 0.01) tagAt(stage, 'PAM — 세 글자', xOf(PAM[0] + 1), 1.0, {color: PAL.pam, ink: PAL.warmHi, size: 28, alpha: pamA, y0: 520, y1: 1020});
  withAlpha(c, K.fadeIn(t, pl.f10Off, 0.3) * K.fadeOut(t, pl.f10Stop + 0.3, 0.3), () => K.note(stage, '신호가 없으면 아예 붙지 못합니다', 540, 1204, {size: 30, color: PAL.ink}));
  topNote(stage, '실제보다 빠르게 — 찾는 데 걸리는 시간은 훨씬 깁니다', K.fadeIn(t, pl.f8Slide, 0.4) * K.fadeOut(t, pl.f9Pam, 0.4) * 0.95);
}

// pair — 신호 옆에서 두 가닥이 벌어지고, 안내 RNA 가 20글자를 신호 쪽부터 맞춰 본다. 신호 쪽 13글자가 어긋나면 떨어져 나간다.
function pair(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '맞춰 보기', '스무 글자'], [pl.r12 - 0.2, '어긋나면', '자르지 못한다']]);
  W3.show('dna');
  const open = smooth((t - pl.pairOpen) / 0.5);
  const match = clamp((t - pl.pairMatch[0]) / Math.max(1e-6, pl.pairMatch[1] - pl.pairMatch[0]));
  const bad = t >= pl.mis.at, off = clamp((t - pl.mis.off) / 0.8);
  const s = W3.dna({open: open * (1 - off * 0.9), match: bad ? 1 : match, guide: 1 - off * 0.8, pam: 1, mis: bad ? SEED0 + pl.mis.idx : -1});
  W3.scissors(s.xPam - 0.7, {away: off * 2.6, lift: off * 1.2, tilt: off * 0.4});
  W3.focus(s.xCut + 0.7, 0.05, 1.5, {pitch: 9, dy: 40});
  W3.draw(stage);
  const n = bad ? MATCH_N : Math.round(match * MATCH_N);
  withAlpha(c, K.fadeIn(t, pl.r11Match - 0.2, 0.3) * (1 - off), () =>
    K.bigNumber(stage, `${n} / 20`, 540, 1130, {size: 60, sub: '맞춰 본 글자', color: n >= MATCH_N && !bad ? PAL.warmHi : PAL.ink}));
  if (bad) withAlpha(c, K.fadeIn(t, pl.mis.at, 0.3) * (1 - off * 0.6), () => {
    tagAt(stage, '신호 쪽 13글자 가운데 하나가 어긋남', xOf(SEED0 + pl.mis.idx), 1.0, {color: PAL.coolHi, size: 26, x0: 340, x1: 740, y0: 520, y1: 1010});
    K.note(stage, '가위는 자르지 못하고 떨어져 나갑니다', 540, 1204, {size: 30, color: PAL.ink, alpha: K.fadeIn(t, pl.r12NoCut, 0.3)});
  });
}

// cut — 스무 글자가 모두 맞으면 두 날이 각각 한 가닥을 끊는다. 신호에서 세 글자, 뭉툭한 두 끝.
function cutScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '끊는 순간', '두 개의 날'], [pl.c14 - 0.2, '끊는 자리', '신호에서 세 글자']]);
  W3.show('dna');
  const cs = cutState(t, pl.cut);
  const s = W3.dna({open: Math.max(cs.open, 0.8), match: 1, guide: 1, pam: 1, part: cs.part, snip: cs.snip});
  W3.scissors(s.xPam - 0.7);
  W3.blades(s.xCut, K.fadeIn(t, pl.cutShow, 0.4));
  const closeUp = prog(t, pl.blunt[0], pl.blunt[0] + 0.8);
  W3.focus(s.xCut, 0, lerp(1.5, 2.0, closeUp), {pitch: lerp(9, 6, closeUp), dy: 40});
  W3.draw(stage);
  withAlpha(c, K.fadeIn(t, pl.c13Blades, 0.35) * K.fadeOut(t, pl.blunt[0] - 0.2, 0.3), () =>
    K.tagBox(stage, '날 하나에 한 가닥씩', 540, 1136, {color: PAL.blade, size: 28}));
  withAlpha(c, K.fadeIn(t, pl.blunt[0], 0.35) * K.fadeOut(t, pl.offTarget[0] - 0.2, 0.3), () => {
    tagAt(stage, '뭉툭하게 잘린 두 끝', s.xCut, -1.0, {color: PAL.gap, ink: PAL.coolHi, size: 28, y0: 560, y1: 1060});
    K.note(stage, '신호에서 세 글자 떨어진 자리', 540, 1204, {size: 30, color: PAL.ink});
  });
  withAlpha(c, K.fadeIn(t, pl.offTarget[0], 0.35) * K.fadeOut(t, pl.offTarget[1], 0.4), () => {
    K.tagBox(stage, '먼 쪽 몇 글자가 달라도 잘릴 수 있습니다', 540, 1136, {color: PAL.warm, size: 27});
    K.note(stage, '그래서 엉뚱한 자리를 잘랐는지 꼭 확인합니다', 540, 1204, {size: 29, color: PAL.ink});
  });
}

// repair — 세포가 급히 붙이면 글자가 빠지거나 더해져 유전자가 꺼진다. 본보기를 함께 넣으면 바꿔 넣는다.
function repair(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '끊긴 다음', '붙이는 일은 세포가'], [pl.p18 - 0.2, '본보기를 넣으면', '원하는 글자로']]);
  W3.show('dna');
  const glue = prog(t, pl.glue, pl.glue + 0.7), tmpl = K.fadeIn(t, pl.tmpl[0], 0.5);
  const indel = K.fadeIn(t, pl.indel, 0.4), offA = K.fadeIn(t, pl.off - 0.3, 0.4);
  const s = W3.dna({open: 0.25, match: 0, guide: 0, pam: 0.5, part: lerp(1, 0.08, glue), snip: 1 - glue * 0.7, tmpl});
  if (tmpl < 0.4 && indel > 0.02) W3.letterRow(11, {mark: [5, 6], x: s.xCut, y: -1.45});
  W3.focus(s.xCut, -0.45, 1.7, {pitch: 8, dy: 20});
  W3.draw(stage);
  if (tmpl < 0.4) {
    withAlpha(c, indel, () => K.note(stage, '글자가 몇 개 빠지거나 더해집니다', 540, 1204, {size: 29, color: PAL.ink}));
    withAlpha(c, offA, () => K.tagBox(stage, '설계도가 어긋나 유전자가 꺼진다', 540, 1012, {color: PAL.coolHi, size: 28}));
  } else withAlpha(c, tmpl, () => {
    tagAt(stage, '고쳐 쓸 본보기 DNA', s.xCut, -1.5, {color: PAL.tmpl, size: 28, y0: 900, y1: 1090});
    K.note(stage, '세포가 그것을 보고 원하는 글자로 바꿔 넣습니다', 540, 1204, {size: 29, color: PAL.ink, alpha: K.fadeIn(t, pl.p18Swap, 0.3)});
  });
  withAlpha(c, K.fadeIn(t, pl.p19Cell - 0.4, 0.4), () => {
    K.tagBox(stage, '끊는 일 — 가위', 338, 1012, {color: PAL.blade, size: 27});
    K.tagBox(stage, '고쳐 쓰는 일 — 세포', 742, 1012, {color: PAL.tmpl, size: 27});
  });
}

// case — 2023년 12월 첫 허가. 겸상 적혈구병: 태아 헤모글로빈을 막고 있던 스위치 자리를 끊는다.
function caseScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '쓰이는 곳', '2023년 12월 첫 허가'], [pl.a21 - 0.2, '겸상 적혈구병', '스위치 자리를 끊는다']]);
  const cs = cutState(t, pl.caseCut);
  const show3d = K.fadeIn(t, pl.a21 - 0.5, 0.6);
  const fill = prog(t, pl.hbFill[0], pl.hbFill[1]);
  if (fill > 0.02) {
    // 태아 헤모글로빈이 늘면서 낫 모양이던 적혈구가 둥글어진다
    W3.show('cell');
    W3.cellStage({show: K.fadeIn(t, pl.hbFill[0], 0.4), round: fill});
    W3.draw(stage);
  } else {
    W3.show('dna');
    const s = W3.dna({open: Math.max(cs.open, show3d * 0.7), match: show3d, guide: show3d, pam: 1, part: cs.part, snip: cs.snip});
    if (show3d > 0.01) { W3.scissors(s.xPam - 0.7); W3.blades(s.xCut, show3d); }
    W3.focus(s.xCut, 0, lerp(1.1, 1.9, show3d), {pitch: 9});
    W3.draw(stage, {alpha: lerp(0.4, 1, show3d)});
  }
  withAlpha(c, K.fadeIn(t, pl.a20Year, 0.4) * (1 - show3d), () => {
    K.bigNumber(stage, '2023년 12월', 540, 780, {size: 68, sub: '미국에서 첫 허가', color: PAL.warmHi});
    K.note(stage, '이 방식으로 만든 첫 치료제', 540, 900, {size: 30, color: PAL.ink});
  });
  withAlpha(c, show3d * K.fadeOut(t, pl.hbFill[0] - 0.3, 0.3), () =>
    K.tagBox(stage, '태아 헤모글로빈을 막고 있던 스위치', 540, 1136, {color: PAL.warm, size: 27}));
  if (fill > 0.01) withAlpha(c, K.fadeIn(t, pl.hbFill[0], 0.3), () => {
    levelBar(stage, 320, 1104, 600, 44, fill, {label: '태아 헤모글로빈'});
    K.note(stage, '태아 때의 헤모글로빈을 다시 만들어 증상이 줄어듭니다', 540, 1204, {size: 28, color: PAL.ink, maxWidth: 940});
  });
}

// close — 맺음
function close(stage, t, p, ctx) {
  const pl = P(ctx);
  W3.show('dna');
  const s = W3.dna({open: 0.5, match: 1, guide: 0.8, pam: 1, spin: (t - pl.z23) * 0.22});
  W3.scissors(s.xPam - 0.7);
  W3.focus(s.xCut + 0.3, 0, 1.25, {pitch: 11});
  W3.draw(stage, {alpha: K.fadeOut(t, pl.end - 1.2, 1.0)});
  K.closing(stage, K.fadeIn(t, pl.z23 + 0.3, 0.5), K.fadeIn(t, pl.z23 + 1.2, 0.6));
}

export const scenes = {hook, origin, history, essence, find, pair, cut: cutScene, repair, case: caseScene, close};
