// 80 별자리는 수만 년 뒤 어떻게 변할까 — 작업자 B 의 장면: depth(s05~s07) · motion(s08~s12). PLAN.md 4절.
//
// 내보내는 것: scenesB = {depth, motion}, titlesB(tl), soundsB(tl). 장면은 y 280~1240 안의 그림과 계기만 그린다
// (바탕·머리글·자막·진행 막대·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsB)가 같은 표를 읽는다.
// 문법: 빛나는 것은 별(sky.drawStar — lit 안의 색 원 + 흰 심)뿐. 선·화살표·고리·자·은하 원반·달 원반·지구는 무광.
//   난색 = 함께 가는 무리(북두칠성 다섯), 하늘에서 '보이는' 옆 방향 몫, 가까운 별. 한색 = 견주는 것(두베·알카이드, 먼 별).
//
// depth — 3차원 무대: 지구(태양)가 원점, 일곱 별은 star.r0(pc → 광년)의 실제 자리. 카메라는 지구에서 dipper 방향을 보는 자리
//   (= 하늘 창의 CAMS.dipper 와 같은 입체 투영 — k = 0 에서 화면 자리가 sky.skyXY 와 똑같다)에서 출발해, 무리 쪽 한 점(60광년)
//   둘레를 동쪽 축으로 78° 돌아 나가며 물러난다. 투영은 카메라 둘레의 입체 투영(작은 각에서 원근 투영과 같다)이라 출발점이 이어진다.
//   s06 동안 시선 축 둘레로 천천히 14° 돌아(같은 별의 앞뒤가 엇갈려 입체가 드러남) 2초 넘게 멈춘 화면이 없다.
//   s07 의 화살표 = 별의 3차원 속도(태양 기준) × 20만 년(방향만 보이는 도식 — 숫자로 쓰지 않음).
// motion — 도식 넷(s08~s11, 머리글 키커 '도식')과 보름달 자(s12, 모형값).
//   s08 은하를 위에서 본 도식(무광 원반, 팔 둘, 무광 중심 덩어리). 태양 둘레의 별 무리가 시계 방향으로 함께 돈다.
//   s09 그 무리로 확대(고리를 지나 9배) → 속도 화살표(공통 230 + 저마다 다른 몫, 1.4 px per km/s) → 태양의 속도를 빼면
//       서로에 대한 작은 화살표만 남고, 별들이 그 방향으로 천천히 어긋나 간다. 저마다 다른 몫의 크기는 도식(중앙값 약 31).
//   s10 지구(= 태양 자리)와 별 하나(위의 별 K)의 옆모습: 화살표를 시선 방향 몫(점선, 무채색)과 옆 방향 몫(난색)으로 가르고,
//       별이 화살표를 따라 미끄러지는 동안 오른쪽 '지구에서 본 하늘' 원 안의 점은 옆 방향 몫만큼(시선 각)만 움직인다.
//   s11 같은 옆 빠르기의 두 별(20광년·100광년): 같은 시간 같은 거리를 옆으로 가는 동안 지구에서 본 각(부채꼴)과
//       막대(같은 자, 1°당 13 px)가 함께 자란다. 각 = atan(옆 거리 / 거리) — 비는 약 5배.
//   s12 보름달 원반(무광, 지름 420 px = 31.1′) 위를 바너드별이 남쪽 가장자리에서 북쪽 가장자리까지 건너고, 해 계수기가
//       0 → model.moonTime(바너드별) ≈ 180년. 방향은 실제 위치각(북쪽 위·동쪽 왼쪽).
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
import {
  PAL, CORE, so, fadeIn, fadeOut, win, unlitRect, uText, label, note, tag, bigNumber,
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, withAlpha, lit,
} from './kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const LY = M.PC_TO_LY;

// =====================================================================================================
// sky.mjs(작업자 A)가 있으면 그것을 쓰고, 없으면 같은 시그니처의 임시 함수로 대신한다.
// =====================================================================================================
let SKY = null;
try { SKY = await import('./sky.mjs'); } catch (e) { console.warn('[scenes_b] sky.mjs 를 읽지 못해 임시 함수를 씁니다:', e.message); }
let PLAN = null;
try { PLAN = await import('./plan.mjs'); } catch { PLAN = null; }

const DATA = SKY?.DATA || M.load(JSON.parse(fs.readFileSync(path.join(HERE, 'stars.json'), 'utf8')));
const CAM0 = SKY?.CAMS?.dipper || {center: {ra: 186, dec: 56.5}, scale: 1420, cx: 540, cy: 700, rotate: 0};
const BD = DATA.featured.constellations.find(c => c.id === 'big-dipper');
const DIPPER = BD.stars.map(s => s.hip);
const FIVE = SKY?.GROUP?.five || [53910, 58001, 59774, 62956, 65378];
const HIPS = {dubhe: 54061, merak: 53910, alkaid: 67301, barnard: 87937};

function starColorFb(ci) {
  const CI = [[-0.2, '#CFE0FF'], [0.6, '#FFF4E6'], [1.6, '#FFC98A']];
  if (ci == null || Number.isNaN(ci)) return CI[1][1];
  if (ci <= CI[0][0]) return CI[0][1]; if (ci >= CI[2][0]) return CI[2][1];
  const i = ci < CI[1][0] ? 0 : 1; return mix(CI[i][1], CI[i + 1][1], (ci - CI[i][0]) / (CI[i + 1][0] - CI[i][0]));
}
/** 별 하나(lit, 밝은 심 + 색) — sky.drawStar 와 같은 시그니처. */
function drawStarFb(stage, x, y, mag, {ci, scale = 1, alpha = 1, color} = {}) {
  if (alpha <= 0.01) return;
  const r = clamp(7.4 - 1.3 * mag, 1.2, 9) * scale, col = color || starColorFb(ci);
  lit(stage, c => {
    c.save(); c.globalAlpha *= alpha;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill();
    if (r >= 1.8) { c.beginPath(); c.arc(x, y, r * 0.5, 0, TAU); c.fillStyle = CORE(col); c.fill(); }
    c.restore();
  });
}
const drawStar = SKY?.drawStar || drawStarFb;
const skyXY = SKY?.skyXY || ((unit, cam) => M.proj(cam.center, unit, {scale: cam.scale, cx: cam.cx, cy: cam.cy, rotate: cam.rotate || 0}));
const camMix = SKY?.camMix || ((a, b, k) => (k < 0.5 ? a : b));
const WIN = SKY?.WIN || {x: 40, y: 290, w: 1000, h: 770, r: 28};

/** 하늘 창(바탕 + 배경 별, 북두칠성 일곱은 빼고). sky.mjs 가 없으면 임시 창. */
function skyPane(stage, cam, alpha) {
  if (alpha <= 0.01) return;
  if (SKY?.skyWindow) {
    SKY.skyWindow(stage, 0, {alpha});
    SKY.drawStars(stage, 0, cam, {skip: DIPPER, dim: 0.8, alpha});
    SKY.endWindow(stage);
    return;
  }
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); c.fillStyle = '#15161B'; c.fill();
    c.strokeStyle = PAL.border; c.lineWidth = 2; c.stroke();
  });
  for (const s of DATA.stars) {
    if (s.mag > 5.0 || DIPPER.includes(s.hip)) continue;
    const p = skyXY(M.at(s, 0).unit, cam);
    if (!p.front || p.x < WIN.x + 6 || p.x > WIN.x + WIN.w - 6 || p.y < WIN.y + 6 || p.y > WIN.y + WIN.h - 6) continue;
    drawStarFb(stage, p.x, p.y, s.mag, {ci: s.ci, alpha: alpha * 0.7});
  }
}
const timeGaugeNow = (stage, alpha) => { if (SKY?.timeGauge && alpha > 0.01) SKY.timeGauge(stage, 0, {alpha}); };

// =====================================================================================================
// 같은 시계 — 타임라인에서 두 장면의 사건 시각을 한 번 계산한다
// =====================================================================================================
const CACHE = new WeakMap();
const warned = new Set();
function wordAt(tl, sid, word, frac = 0.5) {
  try { return tl.wordStart(sid, word); } catch {
    const key = sid + ':' + word;
    if (!warned.has(key)) { warned.add(key); console.warn(`[scenes_b] 낱말 '${word}' 을 ${sid} 에서 찾지 못함 — 문장의 ${Math.round(frac * 100)}% 자리로 대신`); }
    const s = tl.sentence(sid); return lerp(s.start, s.end, frac);
  }
}

export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f), sc = id => tl.scene(id);
  // ---------------- depth ----------------
  const d = {start: sc('depth').start, end: sc('depth').end, s05: S('s05'), s06: S('s06'), s07: S('s07')};
  {
    d.glide1 = d.start + 1.0;                                         // 앞 장면의 하늘 구도 → CAMS.dipper
    d.paneOut0 = d.start + 0.7; d.paneOut1 = d.paneOut0 + 0.9;         // 하늘 창이 걷힘(별 일곱은 그대로 남음)
    d.rot0 = Math.max(d.glide1 + 0.15, d.s05.start + 0.3);             // 옆으로 돌아 나감(0 → 78°)
    d.rot1 = Math.max(d.rot0 + 3.6, d.s06.start + 0.5);
    d.lines0 = d.rot0 + 0.5;                                           // 지구에서 별마다 뻗은 시선
    d.earth = d.rot0 + 1.6;                                            // 이름표 '지구'
    d.arcs = Math.min(d.rot1 - 0.6, d.s06.start);                      // 거리 자(40·80·120광년의 원호)
    d.ring = Math.max(d.arcs + 0.6, w('s06', '가까운', 0.3));          // 무리 다섯의 난색 고리 · 두 별의 한색 고리
    d.merak = w('s06', '팔씹광년', 0.45);                              // 이름표 '메라크 · 80광년'
    d.dubhe = Math.max(d.merak + 0.8, w('s06', '백이십광년', 0.7));    // 이름표 '두베 · 123광년'
    d.arrows = w('s07', '제각기', 0.35);                               // 별마다 3차원 속도 화살표
    d.ret0 = Math.max(d.arrows + 1.4, w('s07', '지금', 0.6) - 0.9);    // 지구 자리로 되돌아옴
    d.ret1 = Math.min(d.ret0 + 2.0, d.end - 0.9);
    d.yaw0 = d.rot1 - 0.4; d.yaw1 = d.ret0;                            // 시선 축 둘레의 느린 돌기(0 → 14°)
    d.paneIn = d.ret1 - 0.35;                                          // 하늘 창이 다시 깔림
    d.nowTag = d.ret1 - 0.1;                                           // 이름표 '지금 지구에서 본 모습'
    d.fadeEnd = d.end - 0.45;                                          // 다음 장면(도식)으로 넘기기 전에 걷음
    d.entryCam = CAM0;
    if (PLAN?.plan && PLAN?.state) {
      try { const P = PLAN.plan(tl), A = PLAN.state(P, d.start - 1e-3, 'origin'); if (A?.cam) d.entryCam = A.cam; } catch { /* 앞 장면 계획 없음 */ }
    }
  }
  // ---------------- motion ----------------
  const m = {start: sc('motion').start, end: sc('motion').end};
  for (const id of ['s08', 's09', 's10', 's11', 's12']) m[id] = S(id);
  {
    m.gal = m.start;                                                    // 은하 도식이 나타남
    m.center = w('s08', '은하의', 0.15);                                // 이름표 '은하의 중심'
    m.sun = w('s08', '둘레를', 0.4);                                    // 이름표 '태양' + 태양의 속도 화살표
    m.num = w('s08', '초속', 0.6);                                      // 큰 숫자 '초속 약 230 km'
    m.ring = m.s09.start - 0.55;                                        // 무리 둘레의 고리
    m.zoom0 = m.s09.start - 0.15; m.zoom1 = m.zoom0 + 1.8;              // 고리 속으로 9배 확대(돌기는 멈추며 무리와 함께 감)
    m.arr0 = Math.max(m.zoom1 - 0.3, w('s09', '방향이', 0.2) - 0.1); m.arr1 = m.arr0 + 1.1;   // 별마다 속도 화살표(차례로)
    m.sub0 = Math.max(m.arr1 + 0.5, w('s09', '이웃한', 0.45)); m.sub1 = m.sub0 + 1.4;           // 태양의 속도를 뺌 → 서로에 대한 화살표
    m.num2 = Math.max(m.sub1 - 0.4, w('s09', '수십', 0.7) - 0.2);       // 큰 숫자 '서로에 대해 초속 수십 km'
    m.tr0 = m.s10.start - 0.55; m.tr1 = m.tr0 + 1.3;                    // 별 하나와 지구만 남아 옆모습으로
    m.rad0 = Math.max(m.tr1 - 0.2, w('s10', '지구에서', 0.2) - 0.1);   // 지구 쪽 갈래(다가오거나 멀어지는 몫)
    m.split0 = Math.max(m.rad0 + 0.8, w('s10', '옆으로', 0.4) - 0.1); m.split1 = m.split0 + 0.8;   // 화살표를 두 몫으로
    m.tag10 = m.split1 - 0.2;
    m.slide0 = Math.max(m.split1 + 0.2, w('s10', '하늘에서', 0.55) - 0.15); m.slide1 = m.slide0 + 2.2;   // 별이 미끄러지고 하늘의 점이 옆으로
    m.tr2 = m.s11.start - 0.6; m.tr2e = m.tr2 + 1.2;                    // 두 별의 옆모습으로
    m.move0 = Math.max(m.tr2e - 0.1, w('s11', '같은', 0.05) + 0.4);     // 같은 빠르기로 옆으로(끝까지 같은 빠르기)
    m.moveRef = Math.max(m.move0 + 2.4, w('s11', '움직여', 0.75) + 0.2);   // 이때 옆으로 6광년
    m.tr3 = m.s12.start - 0.7; m.tr3e = m.tr3 + 1.0;                    // 보름달 자로
    m.cross0 = Math.max(m.tr3e + 0.15, w('s12', '바너드별도', 0.45) - 0.1);
    m.cross1 = Math.min(Math.max(m.cross0 + 3.4, w('s12', '걸립니다', 0.85) - 0.1), m.end - 0.5);   // 해 계수기 0 → 180
    m.moonTag = m.cross0 - 0.3;
    m.noteIn = m.cross1 + 0.15;                                         // '밝은 별의 보통 빠르기로는 약 4만 년'
  }
  const P = {d, m};
  CACHE.set(tl, P);
  return P;
}

// =====================================================================================================
// 부품 — 굵기 있는 무광 화살표, 점선 원
// =====================================================================================================
/** a → b 무광 화살표(굵기 w, 채운 머리). dash 면 몸통만 점선. 짙은 테두리로 바탕과 가른다. */
function fatArrow(c, a, b, col, {w = 6, head = null, dash = null, alpha = 1, edge = true} = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 1.5 || alpha <= 0.01) return;
  const ux = dx / L, uy = dy / L, h = Math.min(head ?? (10 + w * 2.6), L * 0.7), hw = h * 0.55;
  const back = [b[0] - ux * h * 0.9, b[1] - uy * h * 0.9];
  const tri = [[b[0], b[1]], [b[0] - ux * h - uy * hw, b[1] - uy * h + ux * hw], [b[0] - ux * h + uy * hw, b[1] - uy * h - ux * hw]];
  withAlpha(c, alpha, () => {
    if (edge && !dash) { line(c, [a, back], 'rgba(10,10,12,0.55)', w + 3, {cap: 'butt'}); }
    line(c, [a, back], col, w, {cap: 'butt', dash});
    c.beginPath(); c.moveTo(...tri[0]); c.lineTo(...tri[1]); c.lineTo(...tri[2]); c.closePath();
    if (edge) { c.strokeStyle = 'rgba(10,10,12,0.55)'; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = col; c.fill();
  });
}
function dashedCircle(c, x, y, r, col, w = 2, dash = [6, 8]) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.stroke(); c.restore();
}
/** 무광 지구(작은 두 톤 원반). */
function earthDot(c, x, y, r = 10, a = 1) {
  withAlpha(c, a, () => {
    circle(c, x, y, r + 2, 'rgba(10,10,12,0.6)');
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#7FA9C9'); g.addColorStop(1, '#2F5675');
    circle(c, x, y, r, g);
  });
}

// =====================================================================================================
// depth — 3차원 무대
// =====================================================================================================
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function skyBasis(center) {
  const a = center.ra * D2R, d = center.dec * D2R;
  return {c: [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], e: [-Math.sin(a), Math.cos(a), 0],
    n: [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)]};
}
const B0 = skyBasis(CAM0.center);
const DEPTH = {tilt: 78, pivot: 60, dist1: 236, yaw: 14, nearZ: 0.03};   // 도, 광년
// 일곱 별(광년) — years = 0 의 실제 자리
const D7 = BD.stars.map(s => {
  const st = DATA.byHip.get(s.hip);
  return {hip: s.hip, ko: s.ko, st, r: st.r0.map(x => x * LY), mag: st.mag, ci: st.ci, five: FIVE.includes(s.hip),
    dly: st.d0 * LY, vly: mul3(st.v, M.PC_PER_YR_PER_KMS * 200000 * LY)};   // 20만 년 동안의 이동(광년, 도식용 길이)
});
const D7BY = new Map(D7.map(s => [s.hip, s]));

/** k(0..1, 돌아 나간 정도) · yaw(도) → 카메라. P(p) → [x, y, depth] | null. k = 0, yaw = 0 이면 CAMS.dipper 의 skyXY 와 같다. */
function depthCam(k, yawDeg) {
  const a = DEPTH.tilt * k * D2R, y = yawDeg * D2R, {c: C, e: E0, n: N0} = B0;
  const e = add3(mul3(E0, Math.cos(y)), mul3(N0, Math.sin(y))), n = sub3(mul3(N0, Math.cos(y)), mul3(E0, Math.sin(y)));
  const f = sub3(mul3(C, Math.cos(a)), mul3(n, Math.sin(a))), u = add3(mul3(n, Math.cos(a)), mul3(C, Math.sin(a)));
  const dist = lerp(DEPTH.pivot, DEPTH.dist1, Math.pow(k, 1.35));
  const pos = sub3(mul3(C, DEPTH.pivot), mul3(f, dist));
  const F = CAM0.scale, rot = (CAM0.rotate || 0) * D2R, cr = Math.cos(rot), sr = Math.sin(rot);
  const P = p => {
    const dv = sub3(p, pos), L = Math.hypot(...dv); if (L < 1e-6) return null;
    const Z = dot3(dv, f) / L; if (Z < DEPTH.nearZ) return null;
    const kk = 2 / (1 + Z); let x = -kk * dot3(dv, e) / L, yy = kk * dot3(dv, u) / L;
    if (rot) [x, yy] = [x * cr - yy * sr, x * sr + yy * cr];
    return [CAM0.cx + x * F, CAM0.cy - yy * F, Z * L];
  };
  /** 선분 a→b 를 앞쪽(Z > nearZ)만 잘라 화면 점 둘로. */
  const seg = (A, B) => {
    const za = dot3(sub3(A, pos), f) - DEPTH.nearZ * Math.hypot(...sub3(A, pos)), zb = dot3(sub3(B, pos), f) - DEPTH.nearZ * Math.hypot(...sub3(B, pos));
    if (za <= 0 && zb <= 0) return null;
    let a2 = A, b2 = B;
    if (za <= 0) a2 = add3(A, mul3(sub3(B, A), (-za + 1e-3) / (zb - za)));
    if (zb <= 0) b2 = add3(B, mul3(sub3(A, B), (-zb + 1e-3) / (za - zb)));
    const pa = P(a2), pb = P(b2); return pa && pb ? [pa, pb] : null;
  };
  return {P, seg, pos, f, u, e, k};
}

function depth(stage, t, p, ctx) {
  const {d} = sched(ctx.tl), c = stage.ctx;
  // 돌아 나간 정도(나갈 때와 돌아올 때) · 시선 축 둘레의 느린 돌기
  const kOut = easeInOut((t - d.rot0) / (d.rot1 - d.rot0)), kRet = easeInOut((t - d.ret0) / (d.ret1 - d.ret0));
  const k = kOut * (1 - kRet);
  const yaw = DEPTH.yaw * smooth((t - d.yaw0) / Math.max(0.5, d.yaw1 - d.yaw0)) * (1 - kRet);
  const aAll = fadeOut(t, d.fadeEnd, 0.4);
  // 앞 장면의 구도 → dipper(창 안에서). 그동안 별 자리는 하늘 투영 그대로.
  const glide = t < d.glide1 ? camMix(d.entryCam, CAM0, easeInOut((t - d.start) / (d.glide1 - d.start))) : null;
  const aPane = Math.max(1 - smooth((t - d.paneOut0) / (d.paneOut1 - d.paneOut0)), smooth((t - d.paneIn) / 0.6)) * aAll;
  const cam3 = depthCam(k, yaw);
  const pts = new Map();
  for (const s of D7) {
    if (glide) { const q = skyXY(M.at(s.st, 0).unit, glide); pts.set(s.hip, [q.x, q.y, 100]); }
    else pts.set(s.hip, cam3.P(s.r));
  }
  const side = smooth(k / 0.6);                 // 옆모습의 정도(시선·거리 자·고리의 세기)
  const ORIGIN = [0, 0, 0];

  // 3차원 무대는 시간 자(y 1142~) 위에서 자른다 — 지구가 아래에서 들어오는 동안 시선이 시간 자를 가로지르지 않게
  c.save(); c.beginPath(); c.rect(0, 272, 1080, 1132 - 272); c.clip();
  // 0) 하늘 창(출발과 도착 때만)
  skyPane(stage, glide || CAM0, aPane);
  withAlpha(c, aAll, () => {
    // 1) 거리 자 — 지구를 중심으로 한 40·80·120광년의 원호(c–e 평면, 옆에서 보면 거의 제 모양)
    const aArc = smooth((t - d.arcs) / 0.8) * side;
    if (aArc > 0.01) {
      for (const R of [40, 80, 120]) {
        const P3 = []; for (let i = 0; i <= 40; i++) { const ph = lerp(-24, 30, i / 40) * D2R; P3.push(add3(mul3(B0.c, R * Math.cos(ph)), mul3(B0.e, R * Math.sin(ph)))); }
        const scr = P3.map(cam3.P).filter(Boolean);
        if (scr.length > 2) {
          withAlpha(c, aArc, () => line(c, scr.map(q => [q[0], q[1]]), rgba(PAL.muted, 0.55), 2, {dash: [3, 9]}));
          const L0 = scr[scr.length - 1];
          note(stage, `${R}광년`, L0[0] - 12, L0[1], {alpha: aArc, size: 24, align: 'right'});
        }
      }
    }
    // 2) 시선(지구 → 별, 가는 무광 선)
    const aSight = smooth((t - d.lines0) / 1.0) * smooth(k / 0.25);
    if (aSight > 0.01) for (const s of D7) {
      const sg = cam3.seg(ORIGIN, s.r); if (!sg) continue;
      withAlpha(c, aSight * 0.7, () => line(c, [[sg[0][0], sg[0][1]], [sg[1][0], sg[1][1]]], rgba(PAL.muted, 0.75), 1.6));
    }
    // 3) 지구(원점) — 카메라가 지구를 떠난 뒤에만
    const E = cam3.P(ORIGIN), aE = smooth((k - 0.12) / 0.25);
    if (E && aE > 0.01 && E[1] < 1244) {
      earthDot(c, E[0], E[1], 11, aE);
      label(stage, '지구', E[0] - 26, E[1] + 4, {alpha: aE * smooth((t - d.earth) / 0.5) * smooth((1100 - E[1]) / 30) * (1 - smooth((t - d.dubhe) / 0.5)), align: 'right', size: 28});
    }
    // 4) 북두칠성의 선(3차원에서도 그대로 잇는다 — 옆에서 보면 지그재그)
    for (const [a, b] of BD.lines) {
      let pa, pb;
      if (glide) { pa = pts.get(a); pb = pts.get(b); } else { const sg = cam3.seg(D7BY.get(a).r, D7BY.get(b).r); if (!sg) continue; [pa, pb] = sg; }
      const dx = pb[0] - pa[0], dy = pb[1] - pa[1], L = Math.hypot(dx, dy), g = 7; if (L < 2 * g + 2) continue;
      line(c, [[pa[0] + dx / L * g, pa[1] + dy / L * g], [pb[0] - dx / L * g, pb[1] - dy / L * g]], PAL.line, 3.2);
    }
    // 5) 무리 다섯의 난색 고리, 두 별의 한색 고리
    const aRing = smooth((t - d.ring) / 0.6) * side * (1 - smooth((t - d.ret0) / 0.6));
    if (aRing > 0.01 && !glide) {
      const P5 = FIVE.map(h => pts.get(h)).filter(Boolean);
      if (P5.length === 5) {
        const mx = P5.reduce((s, q) => s + q[0], 0) / 5, my = P5.reduce((s, q) => s + q[1], 0) / 5;
        const rx = Math.max(...P5.map(q => Math.abs(q[0] - mx))) + 30, ry = Math.max(...P5.map(q => Math.abs(q[1] - my))) + 26;
        withAlpha(c, aRing, () => { c.beginPath(); c.ellipse(mx, my, rx, ry, 0, 0, TAU); c.strokeStyle = rgba(PAL.warmHi, 0.7); c.lineWidth = 2.5; c.stroke(); });
      }
      for (const h of [HIPS.dubhe, HIPS.alkaid]) { const q = pts.get(h); if (q) withAlpha(c, aRing, () => dashedCircle(c, q[0], q[1], 17, rgba(PAL.coolHi, 0.85), 2.5, [5, 5])); }
    }
    // 6) 별마다 3차원 속도 화살표(무리 다섯 = 난색, 둘 = 한색) — '제각기 움직이는'
    const aArr = smooth((t - d.arrows) / 0.5) * (1 - smooth((t - d.ret0 - 0.2) / 0.8));
    if (aArr > 0.01 && !glide) {
      const grow = easeInOut((t - d.arrows) / 0.9);
      for (const s of D7) {
        const sg = cam3.seg(s.r, add3(s.r, mul3(s.vly, grow))); if (!sg) continue;
        fatArrow(c, [sg[0][0], sg[0][1]], [sg[1][0], sg[1][1]], s.five ? PAL.warm : PAL.cool, {w: 4.5, alpha: aArr});
      }
    }
  });
  // 7) 별(lit) — 같은 별은 같은 점으로 이어진다
  for (const s of D7) { const q = pts.get(s.hip); if (q) drawStar(stage, q[0], q[1], s.mag, {ci: s.ci, scale: 1.12, alpha: aAll}); }
  // 8) 이름표(셋까지): 지구 / 메라크 · 80광년 / 두베 · 123광년 → 지금 지구에서 본 모습
  if (!glide) {
    const off = (1 - smooth((t - d.ret0) / 0.5)) * aAll;
    const qm = pts.get(HIPS.merak), qd = pts.get(HIPS.dubhe);
    if (qm) tag(stage, `메라크 · ${Math.round(D7BY.get(HIPS.merak).dly)}광년`, qm[0] + 6, qm[1] + 4, qm[0] + 120, qm[1] + 60, {alpha: smooth((t - d.merak) / 0.4) * off, color: PAL.warmHi, align: 'left'});
    const qa = pts.get(HIPS.alkaid);   // s06: 무리 밖의 두 별(104·123광년)이 더 멀다는 것이 한눈에 — 두 이름표를 함께('지구'는 이때 걷힘)
    if (qa) tag(stage, `알카이드 · ${Math.round(D7BY.get(HIPS.alkaid).dly)}광년`, qa[0] - 6, qa[1] + 4, qa[0] - 60, qa[1] + 62, {alpha: smooth((t - d.dubhe - 0.25) / 0.4) * off, color: PAL.coolHi, align: 'right', size: 28});
    if (qd) tag(stage, `두베 · ${Math.round(D7BY.get(HIPS.dubhe).dly)}광년`, qd[0] + 6, qd[1], qd[0] + 110, qd[1] - 24, {alpha: smooth((t - d.dubhe) / 0.4) * off, color: PAL.coolHi, align: 'left'});
  }
  label(stage, '지금 지구에서 본 모습', 540, WIN.y + WIN.h - 52, {alpha: smooth((t - d.nowTag) / 0.5) * aAll});
  c.restore();
  // 9) 시간 자 — '지금'에 고정
  timeGaugeNow(stage, aAll);
}

// =====================================================================================================
// motion — 도식 넷 + 보름달 자
// =====================================================================================================
const GAL = {cx: 540, cy: 680, R: 360, sunR: 0.58, omega: 4.2 * D2R, Z: 9, zc: [600, 680], scale: 1.4};   // scale = px per km/s(확대 뒤)
// 확대 뒤 화면(태양 기준 px)과 태양에 대한 속도(km/s, 도식) — 줄마다 y 를 달리 해 화살표가 겹치지 않게
const GROUP9 = [
  {dx: 0, dy: 0, rv: [0, 0], sun: true},
  {dx: 0, dy: -190, rv: [23, -28], key: true},
  {dx: 150, dy: -300, rv: [-18, 12]}, {dx: 290, dy: -245, rv: [24, -18]}, {dx: 210, dy: -135, rv: [-35, -25]},
  {dx: -90, dy: -80, rv: [12, 30]}, {dx: 250, dy: 60, rv: [26, 9]}, {dx: 80, dy: 120, rv: [-40, 28]},
  {dx: -130, dy: 180, rv: [-10, -19]}, {dx: 180, dy: 240, rv: [44, 30]}, {dx: 20, dy: 300, rv: [16, -12]},
].map((s, i) => ({...s, mag: s.sun ? 2.0 : 3.1 + (i % 3) * 0.35, ci: s.sun ? 0.65 : [0.1, 0.45, 0.9, 1.3, 0.3][i % 5]}));
const V_SUN = 230;   // km/s(공통 몫 — 화면 왼쪽으로, 은하를 시계 방향으로 돎)

// s10 · s11 · s12 의 자리
const S10 = {earth: [300, 1080], star: [300, 540], arrow: (() => { const v = GROUP9[1].rv, L = Math.hypot(...v); return [v[0] / L * 250, v[1] / L * 250]; })(),
  sky: {x: 800, y: 870, r: 140}};
const S11 = {earth: [360, 1112], pxly: 7.8, near: {d: 20, ang: -26}, far: {d: 100, ang: 10}, lat: 6, barK: 13.2, bars: {x0: 590, y: [690, 760]}};
const S12 = {x: 540, y: 690, r: 210};
const BARNARD = DATA.byHip.get(HIPS.barnard);
const MOON_YEARS = M.moonTime(BARNARD);                 // ≈ 180.16
const BARNARD_PA = M.pm(BARNARD).pa;                    // 위치각(북 0°, 동 90°)
const MEDIAN_KMS = 31.5;                                // brief 7번 — 50 pc 안 이웃 별의 태양에 대한 속도 중앙값(이름표로만)

/** 은하 회전각(라디안): m.gal 부터 일정하게 돌다가 확대(zoom0→zoom1) 동안 멈춘다(무리와 함께 가는 틀). */
function galPhase(m, t) {
  const a = Math.min(t, m.zoom0) - m.start, q = clamp((t - m.zoom0) / (m.zoom1 - m.zoom0));
  return GAL.omega * (Math.max(0, a) + (m.zoom1 - m.zoom0) * (q - q ** 3 + q ** 4 / 2));
}
function drawGalaxy(c, cx, cy, R, rot, alpha) {
  if (alpha <= 0.01) return;
  withAlpha(c, alpha, () => {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.05);
    g.addColorStop(0, 'rgba(70,68,66,0.95)'); g.addColorStop(0.3, 'rgba(50,50,56,0.9)'); g.addColorStop(0.75, 'rgba(36,37,43,0.85)'); g.addColorStop(1, 'rgba(30,31,36,0)');
    c.beginPath(); c.arc(cx, cy, R * 1.05, 0, TAU); c.fillStyle = g; c.fill();
    // 팔 둘(뒤로 끌리는 로그 나선, 무광 옅은 띠)
    for (let arm = 0; arm < 2; arm++) {
      for (const [wk, col] of [[1, 'rgba(84,84,94,0.45)'], [0.45, 'rgba(104,104,114,0.35)']]) {
        let prev = null;
        for (let i = 0; i <= 60; i++) {
          const q = i / 60, r = R * lerp(0.17, 0.98, q), th = rot + arm * Math.PI - Math.log(r / (R * 0.17)) / 0.32;
          const pt = [cx + r * Math.cos(th), cy + r * Math.sin(th)];
          if (prev) line(c, [prev, pt], col, R * 0.11 * wk * (1 - 0.6 * q), {cap: 'round'});
          prev = pt;
        }
      }
    }
    // 중심: 밝은 무광 덩어리(빛 지도에 찍지 않음)
    c.save(); c.translate(cx, cy); c.rotate(rot);
    const rb = R * 0.17;
    const hz = c.createRadialGradient(0, 0, 0, 0, 0, rb * 1.9); hz.addColorStop(0, 'rgba(120,114,104,0.55)'); hz.addColorStop(1, 'rgba(120,114,104,0)');
    c.beginPath(); c.ellipse(0, 0, rb * 1.9, rb * 1.5, 0, 0, TAU); c.fillStyle = hz; c.fill();
    const bg = c.createRadialGradient(-rb * 0.35, -rb * 0.35, rb * 0.1, 0, 0, rb);
    bg.addColorStop(0, '#C9C1B3'); bg.addColorStop(0.7, '#9A9388'); bg.addColorStop(1, '#6F6A62');
    c.beginPath(); c.ellipse(0, 0, rb, rb * 0.78, 0, 0, TAU); c.fillStyle = bg; c.fill();
    c.restore();
  });
}

function motion(stage, t, p, ctx) {
  const {m} = sched(ctx.tl), c = stage.ctx;
  c.save(); c.beginPath(); c.rect(0, 272, 1080, 972); c.clip();
  // ---------------- s08 · s09: 은하 → 무리 확대 → 화살표 → 태양의 속도를 뺌 ----------------
  const phi = galPhase(m, t), th = Math.PI / 2 + phi;                 // 태양의 은하 안 각(화면 아래에서 시작, 시계 방향)
  const sunW = [GAL.cx + GAL.R * GAL.sunR * Math.cos(th), GAL.cy + GAL.R * GAL.sunR * Math.sin(th)];
  const kz = easeInOut((t - m.zoom0) / (m.zoom1 - m.zoom0)), z = Math.pow(GAL.Z, kz);
  const sunS = [lerp(sunW[0], GAL.zc[0], kz), lerp(sunW[1], GAL.zc[1], kz)];
  // 확대하는 동안 화면도 돌려, 확대가 끝날 때 태양이 가는 방향(공통 몫)이 화면 왼쪽이 되게 한다(은하는 그사이 걷힘)
  const vr = -galPhase(m, m.zoom1) * kz, cv = Math.cos(vr), sv = Math.sin(vr);
  const toS = pw => { const dx = (pw[0] - sunW[0]) * z, dy = (pw[1] - sunW[1]) * z; return [sunS[0] + dx * cv - dy * sv, sunS[1] + dx * sv + dy * cv]; };
  const aIn = fadeIn(t, m.gal, 0.5);
  const aGal = aIn * (1 - smooth((kz - 0.2) / 0.7));
  if (aGal > 0.01) {
    c.save(); c.translate(sunS[0], sunS[1]); c.rotate(vr); c.scale(z, z); c.translate(-sunW[0], -sunW[1]);
    drawGalaxy(c, GAL.cx, GAL.cy, GAL.R, phi, aGal);
    withAlpha(c, aGal * 0.8, () => dashedCircle(c, GAL.cx, GAL.cy, GAL.R * GAL.sunR, rgba(PAL.muted, 0.5), 1.5 / z, [5 / z, 7 / z]));
    c.restore();
  }
  // 무리 둘레의 고리(확대의 연결 고리): 은하에서 반지름 40 → 확대 뒤 360
  const aRing = win(t, m.ring, m.zoom1 + 0.2, 0.35) * aIn;
  if (aRing > 0.01) withAlpha(c, aRing, () => { const rr = 40 * z; c.beginPath(); const rc = toS([sunW[0] + 75 / GAL.Z * Math.cos(phi), sunW[1] + 75 / GAL.Z * Math.sin(phi)]); c.arc(rc[0], rc[1], rr, 0, TAU); c.strokeStyle = rgba(PAL.ink, 0.75); c.lineWidth = 2.5; c.stroke(); });
  // 무리의 별(세계 = 태양 둘레의 작은 묶음, 확대 뒤 GROUP9 의 자리) — 은하와 함께 돈다(확대 전)
  const aG = aIn * (1 - smooth((t - m.tr0) / 0.8));                    // K·태양 외의 별: s10 으로 넘어갈 때 걷힘
  const drift = Math.max(0, t - m.sub1) * 0.3;                        // 서로에 대한 속도로 천천히 어긋남(px/(px/s))
  const kSub = easeInOut((t - m.sub0) / (m.sub1 - m.sub0));
  const posOf = s => {
    const ca = Math.cos(phi), sa = Math.sin(phi), ox = s.dx / GAL.Z, oy = s.dy / GAL.Z;   // 은하와 함께 돈 방향
    const pw = [sunW[0] + ox * ca - oy * sa, sunW[1] + ox * sa + oy * ca], q = toS(pw);
    return [q[0] + s.rv[0] * GAL.scale * drift, q[1] + s.rv[1] * GAL.scale * drift];
  };
  const arrOf = s => [(-V_SUN * (1 - kSub) + s.rv[0]) * GAL.scale, s.rv[1] * GAL.scale];   // 화면 px(확대 뒤)
  const P9 = GROUP9.map(posOf);
  const tr = easeInOut((t - m.tr0) / (m.tr1 - m.tr0));                 // → s10
  const tr2 = easeInOut((t - m.tr2) / (m.tr2e - m.tr2));               // → s11
  const tr3 = easeInOut((t - m.tr3) / (m.tr3e - m.tr3));               // → s12
  // 별마다 속도 화살표(확대 뒤): 공통 몫(왼쪽 230) + 저마다 다른 몫 → 태양 것을 빼면 작은 화살표만
  if (t > m.arr0 - 0.05 && t < m.tr1 + 0.1) {
    GROUP9.forEach((s, i) => {
      const grow = easeInOut((t - m.arr0 - i * 0.06) / 0.7), a = aG * smooth((t - m.arr0 - i * 0.06) / 0.25);
      const v = arrOf(s), q = P9[i];
      fatArrow(c, q, [q[0] + v[0] * grow, q[1] + v[1] * grow], PAL.line, {w: 4.5, alpha: a});
    });
  }
  // 태양의 속도 화살표(은하 도식에서: 접선 방향, 무광) — 확대 동안 걷힘
  const aSunArr = fadeIn(t, m.sun + 0.2, 0.4) * (1 - smooth((t - m.zoom0) / 0.5));
  if (aSunArr > 0.01) {
    const tg = [-Math.sin(th + vr), Math.cos(th + vr)], L = 120 * easeInOut((t - m.sun - 0.2) / 0.8);
    fatArrow(c, sunS, [sunS[0] + tg[0] * L, sunS[1] + tg[1] * L], PAL.line, {w: 6, alpha: aSunArr});
  }
  // 별(lit). 태양은 s10 부터 지구 원반으로 바뀌고, K 는 s10·s11 의 별이 된다.
  const sunSmall = 1 - smooth((kz - 0.1) / 0.6);
  GROUP9.forEach((s, i) => {
    if (s.sun || s.key) return;
    drawStar(stage, P9[i][0], P9[i][1], s.mag, {ci: s.ci, scale: lerp(0.8, 1.35, kz), alpha: aG});
  });
  // K 별의 자리와 화살표: 확대 화면 → s10 옆모습 → s11 의 먼 별 → (s12 에서 걷힘)
  const far11 = s11Pos('far', 0), near11 = s11Pos('near', 0);
  const kStar = [lerp(lerp(P9[1][0], S10.star[0], tr), far11[0], tr2), lerp(lerp(P9[1][1], S10.star[1], tr), far11[1], tr2)];
  const sunPos = [lerp(lerp(P9[0][0], S10.earth[0], tr), S11.earth[0], tr2), lerp(lerp(P9[0][1], S10.earth[1], tr), S11.earth[1], tr2)];
  const a12 = 1 - tr3;
  // 태양 → 지구: 별 점이 무광 원반으로 바뀜(같은 자리)
  if (tr < 1) drawStar(stage, sunPos[0], sunPos[1], s9SunMag(sunSmall), {ci: GROUP9[0].ci, scale: lerp(0.9, 1.35, kz), alpha: aIn * (1 - tr)});
  if (tr > 0) earthDot(c, sunPos[0], sunPos[1], 12, smooth(tr) * a12);

  // ---------------- s10: 옆모습 — 시선 방향 몫과 옆 방향 몫 ----------------
  const a10 = smooth(tr) * (1 - tr2);
  const kRad = easeInOut((t - m.rad0) / 0.8), kSplit = easeInOut((t - m.split0) / (m.split1 - m.split0)), kSlide = easeInOut((t - m.slide0) / (m.slide1 - m.slide0));
  const A10 = S10.arrow, st0 = S10.star;
  let kNow = kStar;
  if (a10 > 0.01) {
    const E = S10.earth, sNow = [st0[0] + A10[0] * kSlide, st0[1] + A10[1] * kSlide];
    kNow = [lerp(kStar[0], sNow[0], 1 - tr2), lerp(kStar[1], sNow[1], 1 - tr2)];
    withAlpha(c, a10, () => {
      // 시선(지금, 처음 자리의 점선 잔상)
      if (kSlide > 0.01) line(c, [E, st0], rgba(PAL.coolHi, 0.55), 2, {dash: [8, 8]});
      line(c, [E, kNow], rgba(PAL.muted, 0.85), 2);
      if (kSlide > 0.01) dashedCircle(c, st0[0], st0[1], 9, rgba(PAL.coolHi, 0.7), 2, [3, 4]);
      // 두 몫으로 가름 — 시선 방향(점선 무채색), 옆 방향(난색). 평행사변형의 나머지 두 변은 가는 점선.
      const rad = [0, A10[1]], tan = [A10[0], 0];
      // '지구에서 볼 때' → 지구 쪽 갈래(점선 무채색), '옆으로' → 옆 갈래(난색). 평행사변형의 나머지 두 변은 가는 점선.
      if (kRad > 0.01) fatArrow(c, st0, [st0[0] + rad[0] * kRad, st0[1] + rad[1] * kRad], '#8E8B85', {w: 5, dash: [10, 7], alpha: kRad, edge: false});
      if (kSplit > 0.01) {
        withAlpha(c, kSplit * 0.6, () => line(c, [[st0[0] + rad[0], st0[1] + rad[1]], [st0[0] + A10[0], st0[1] + A10[1]], [st0[0] + tan[0], st0[1] + tan[1]]], rgba(PAL.muted, 0.6), 1.5, {dash: [4, 6]}));
        fatArrow(c, st0, [st0[0] + tan[0] * kSplit, st0[1] + tan[1] * kSplit], PAL.warm, {w: 7, alpha: kSplit});
      }
    });
    // K 의 전체 화살표(확대 화면의 작은 화살표에서 자라 나옴) — 가르면 옅어짐
    const v9 = arrOf(GROUP9[1]), av = [lerp(v9[0], A10[0], tr), lerp(v9[1], A10[1], tr)];
    fatArrow(c, lerp2(P9[1], st0, tr), add2(lerp2(P9[1], st0, tr), av), PAL.line, {w: lerp(4.5, 6, tr), alpha: a10 * (1 - 0.65 * kSplit)});
    // 지구에서 본 하늘(작은 원): 별 점은 시선 각만큼 옆으로만 움직인다
    const SK = S10.sky, ang = Math.atan2(A10[0] * kSlide, -(st0[1] - E[1]) - A10[1] * kSlide);   // 시선이 돈 각
    const ang1 = Math.atan2(A10[0], -(st0[1] - E[1]) - A10[1]), pxPerRad = 120 / ang1;
    withAlpha(c, a10, () => {
      c.beginPath(); c.arc(SK.x, SK.y, SK.r, 0, TAU); c.fillStyle = '#14151A'; c.fill(); c.strokeStyle = PAL.border; c.lineWidth = 2; c.stroke();
      const x0 = SK.x - 60, xs = x0 + ang * pxPerRad;
      if (kSlide > 0.01) { line(c, [[x0, SK.y], [xs, SK.y]], rgba(PAL.warm, 0.85), 4); dashedCircle(c, x0, SK.y, 9, rgba(PAL.coolHi, 0.7), 2, [3, 4]); }
    });
    drawStar(stage, SK.x - 60 + ang * pxPerRad, SK.y, 2.2, {ci: GROUP9[1].ci, scale: 1.3, alpha: a10});
    note(stage, '지구에서 본 하늘', SK.x, SK.y - SK.r - 30, {alpha: a10, size: 26});
    // 이름표(셋까지): '지구'는 두 갈래로 가를 때 '지구 쪽' 갈래의 이름표에 자리를 넘긴다
    label(stage, '지구', E[0] - 26, E[1] + 2, {alpha: a10 * fadeIn(t, m.tr1 - 0.3, 0.4) * (1 - smooth((t - m.rad0) / 0.4)), align: 'right', size: 28});
    note(stage, '지구 쪽 · 다가오거나 멀어지는 몫', st0[0] - 14, st0[1] + A10[1] - 34, {alpha: a10 * fadeIn(t, m.rad0 + 0.3, 0.4), size: 24, align: 'left', color: PAL.muted});
    tag(stage, '옆으로 가는 만큼', st0[0] + A10[0] * 0.55, st0[1] - 3, st0[0] + 210, st0[1] - 110,
      {alpha: a10 * fadeIn(t, m.tag10, 0.4), color: PAL.warmHi, align: 'left', sub: '= 하늘에서 자리의 변화'});
    // 옆 갈래만 하늘로 이어진다: 옆 화살표 끝 → 하늘 원 안의 자취(난색 점선)
    const aLink = a10 * smooth((t - m.slide0 + 0.3) / 0.5);
    if (aLink > 0.01) withAlpha(c, aLink, () => line(c, [[st0[0] + A10[0] + 8, st0[1] + 10], [SK.x - 60 - 4, SK.y - 16]], rgba(PAL.warmHi, 0.7), 2, {dash: [4, 7]}));
  }
  // 태양 이름표(s08~s09) — 은하에서 확대 화면까지 따라감
  label(stage, '태양', sunPos[0], sunPos[1] + 34, {alpha: fadeIn(t, m.sun, 0.4) * (1 - smooth((t - m.tr0) / 0.5)) * aIn, size: 28});
  // 은하의 중심 이름표
  {
    const cS = toS([GAL.cx, GAL.cy]);
    tag(stage, '은하의 중심', cS[0] + 40, cS[1] - 30, cS[0] + 170, cS[1] - 170, {alpha: fadeIn(t, m.center, 0.4) * (1 - smooth((t - m.zoom0) / 0.4)) * aIn, align: 'left'});
  }
  // 큰 숫자: s08 '초속 약 230 km' → s09 '서로에 대해 초속 수십 km'
  bigNumber(stage, `초속 약 ${V_SUN} km`, 540, 1150, {size: 60, alpha: win(t, m.num, m.num2 - 0.35, 0.35) * aIn});
  bigNumber(stage, '서로에 대해 초속 수십 km', 540, 1140, {size: 52, alpha: win(t, m.num2, m.tr0 + 0.4, 0.4),
    sub: `이웃 별 중앙값 ${MEDIAN_KMS} km/s`});

  // ---------------- s11: 같은 옆 빠르기, 가까운 별 · 먼 별 ----------------
  const a11 = smooth(tr2) * (1 - tr3);
  if (a11 > 0.01) {
    const E = S11.earth, latNow = S11.lat * Math.max(0, t - m.move0) / (m.moveRef - m.move0);   // 같은 빠르기(광년/초 화면 시간)
    const parts = [];
    for (const [key, col, colHi, rr] of [['near', PAL.warm, PAL.warmHi, 104], ['far', PAL.cool, PAL.coolHi, 128]]) {
      const p0 = s11Pos(key, 0), p1 = s11Pos(key, latNow), a0 = Math.atan2(p0[1] - E[1], p0[0] - E[0]), a1 = Math.atan2(p1[1] - E[1], p1[0] - E[0]);
      const angDeg = Math.abs(a1 - a0) / D2R;
      parts.push({key, col, colHi, p0, p1, angDeg});
      withAlpha(c, a11, () => {
        line(c, [E, p0], rgba(PAL.muted, 0.5), 1.6, {dash: [6, 7]});
        line(c, [E, p1], rgba(PAL.muted, 0.85), 2);
        if (angDeg > 0.05) {
          c.beginPath(); c.moveTo(...E); c.arc(E[0], E[1], rr, Math.min(a0, a1), Math.max(a0, a1)); c.closePath();
          c.fillStyle = rgba(col, 0.32); c.fill(); c.strokeStyle = rgba(colHi, 0.9); c.lineWidth = 2; c.stroke();
          dashedCircle(c, p0[0], p0[1], 8, rgba(colHi, 0.6), 2, [3, 4]);
        }
        // 같은 옆 빠르기의 화살표(같은 길이, 난색 = 옆 방향 몫)
        const dir = s11Perp(key);
        fatArrow(c, p1, [p1[0] + dir[0] * 62, p1[1] + dir[1] * 62], PAL.warm, {w: 6});
      });
    }
    // 별: 가까운 별은 새로 나타나고, 먼 별은 s10 의 별(K)이 자리를 옮겨 이어진다
    drawStar(stage, parts[0].p1[0], parts[0].p1[1], 2.0, {ci: 0.9, scale: 1.4, alpha: a11});
    const farNow = parts[1].p1;
    kNow = [lerp(kNow[0], farNow[0], tr2), lerp(kNow[1], farNow[1], tr2)];
    note(stage, `${S11.near.d}광년`, parts[0].p0[0] - 30, parts[0].p0[1] - 6, {alpha: a11, size: 28, weight: 700, color: PAL.warmHi, align: 'right'});
    note(stage, `${S11.far.d}광년`, parts[1].p0[0] - 30, parts[1].p0[1] - 4, {alpha: a11, size: 28, weight: 700, color: PAL.coolHi, align: 'right'});
    // 계기: 지구에서 본 각의 막대 둘(같은 자)
    const B = S11.bars;
    note(stage, '지구에서 본 각', B.x0, B.y[0] - 52, {alpha: a11, size: 26, align: 'left'});
    withAlpha(c, a11, () => parts.forEach((q, i) => {
      line(c, [[B.x0, B.y[i] - 16], [B.x0, B.y[i] + 16]], rgba(PAL.muted, 0.8), 2, {cap: 'butt'});
      unlitRect(stage, B.x0, B.y[i] - 12, 430, 24, 1);
      c.fillStyle = q.col; c.fillRect(B.x0 + 2, B.y[i] - 11, Math.min(420, q.angDeg * S11.barK), 22);
    }));
  }
  // K 별(lit) — 확대 화면에서 s11 의 먼 별까지 같은 점
  const aK = aIn * a12;
  drawStar(stage, kNow[0], kNow[1], GROUP9[1].mag - lerp(0, 1.0, tr), {ci: GROUP9[1].ci, scale: lerp(lerp(0.8, 1.35, kz), 1.4, tr), alpha: aK});

  // ---------------- s12: 보름달 자 ----------------
  const aM = smooth(tr3);
  if (aM > 0.01) {
    const {x, y, r} = S12, grow = lerp(0.85, 1, easeInOut(tr3));
    withAlpha(c, aM, () => {
      const R = r * grow;
      circle(c, x, y, R + 3, 'rgba(10,10,12,0.6)');
      const g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
      g.addColorStop(0, '#B4B1AA'); g.addColorStop(0.75, '#8C8982'); g.addColorStop(1, '#6E6B66');
      circle(c, x, y, R, g);
      for (const [mx, my, mr] of [[-0.25, -0.2, 0.22], [0.18, -0.32, 0.16], [0.05, 0.12, 0.26], [-0.32, 0.3, 0.14], [0.36, 0.2, 0.12]]) {
        circle(c, x + mx * R, y + my * R, mr * R, 'rgba(96,93,88,0.38)');
      }
    });
    note(stage, '보름달', x - r - 24, y, {align: 'right', alpha: aM * (1 - smooth((t - m.noteIn) / 0.4)), size: 28, weight: 700, color: PAL.ink});
    // 바너드별: 위치각 방향(북 위·동 왼쪽)으로 지름을 건넘
    const pa = BARNARD_PA * D2R, dir = [-Math.sin(pa), -Math.cos(pa)];
    const q = clamp((t - m.cross0) / (m.cross1 - m.cross0));   // 일정한 빠르기(고유 운동은 일정)
    const A = [x - dir[0] * r, y - dir[1] * r], Bp = [x + dir[0] * r, y + dir[1] * r], cur = [lerp(A[0], Bp[0], q), lerp(A[1], Bp[1], q)];
    withAlpha(c, aM, () => {
      if (q > 0.002) line(c, [A, cur], rgba(PAL.warm, 0.9), 4);
      dashedCircle(c, A[0], A[1], 9, rgba(PAL.muted, 0.8), 2, [3, 4]);
    });
    drawStar(stage, cur[0], cur[1], 2.6, {ci: BARNARD.ci, scale: 1.3, alpha: aM});
    const yrs = MOON_YEARS * q;
    bigNumber(stage, `${Math.round(yrs)}년`, 540, 1020, {size: 76, alpha: aM * fadeIn(t, m.cross0 - 0.4, 0.4)});
    tag(stage, '바너드별', cur[0] - 6, cur[1], 150, 400, {alpha: aM * fadeIn(t, m.moonTag, 0.4), color: PAL.warmHi, align: 'left', sub: '하늘에서 가장 빨리 움직이는 별'});
    note(stage, '밝은 별의 보통 빠르기로는 약 4만 년', 540, 1150, {alpha: aM * fadeIn(t, m.noteIn, 0.5), size: 30});
  }
  c.restore();
}
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
const s9SunMag = small => lerp(1.6, 2.0, small);
/** s11 의 별 자리: 지구에서 ang 방향으로 d 광년, 그 시선에 직각(오른쪽)으로 lat 광년 옮긴 곳. */
function s11Pos(key, lat) {
  const o = S11[key], a = o.ang * D2R, E = S11.earth, s = S11.pxly;
  const dir = [Math.sin(a), -Math.cos(a)], perp = s11Perp(key);
  return [E[0] + dir[0] * o.d * s + perp[0] * lat * s, E[1] + dir[1] * o.d * s + perp[1] * lat * s];
}
function s11Perp(key) { const a = S11[key].ang * D2R; return [Math.cos(a), Math.sin(a)]; }

export const scenesB = {depth, motion};

// =====================================================================================================
// 머리글(PLAN 5절) — 장면 모음의 overlays 가 kit.headList 로 그린다
// =====================================================================================================
export function titlesB(tl) {
  const {d, m} = sched(tl);
  const KD = '옆에서 보면', KM = '왜 움직여 보일까 · 도식';
  return {
    depth: [[d.start, KD, '별들은 한곳에 있지 않다'], [d.s06.start, KD, '80광년에서 120광년까지'], [d.s07.start, KD, '지금 지구에서 본 모습']],
    motion: [[m.start, KM, '별들은 은하를 돈다'], [m.s09.start, KM, '서로 조금씩 엇갈린다'], [m.s10.start, KM, '옆으로 가는 만큼만 보인다'],
      [m.s11.start, KM, '가까울수록 많이'], [m.s12.start, '왜 움직여 보일까', '그래도 아주 느리다']],
  };
}

// =====================================================================================================
// 소리(PLAN 6절) — sound.json events 에 그대로. 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래.
// =====================================================================================================
export function soundsB(tl) {
  const {d, m} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, freq, means, gain = -28) => ev(id, at, 'tick', {freq, decay: 0.06, gain_db: gain}, means);
  // depth
  ev('d_turn', d.rot0, 'whoosh', {dur: r3(d.rot1 - d.rot0), f_start: 180, f_end: 520, q: 1.4, gain_db: -31}, '카메라가 지구 자리에서 옆으로 돌아 나감(별들의 거리가 드러남)');
  tick('d_arcs', d.arcs + 0.3, 240, '거리 자(40·80·120광년의 원호)가 깔림', -30);
  tick('d_ring', d.ring, 330, '무리 다섯의 고리 · 두 별의 고리', -29);
  tick('d_merak', d.merak, 392, "이름표 '메라크 · 80광년'");
  tick('d_dubhe', d.dubhe, 294, "이름표 '두베 · 123광년'");
  tick('d_alkaid', d.dubhe + 0.25, 262, "이름표 '알카이드 · 104광년'", -31);
  BD.stars.forEach((s, i) => tick(`d_arrow${i + 1}`, d.arrows + 0.08 * i, FIVE.includes(s.hip) ? 440 : 262, `${s.ko}의 3차원 속도 화살표가 자람`, -32));
  ev('d_return', d.ret0, 'whoosh', {dur: r3(d.ret1 - d.ret0), f_start: 520, f_end: 180, q: 1.4, gain_db: -31}, '카메라가 지구 자리로 되돌아옴');
  ev('d_now', d.ret1 - 0.05, 'tone', {freq: 262, dur: 0.6, wave: 'sine', attack: 0.02, release: 0.5, harmonics: [1, 0.25], gain_db: -27}, '일곱 별이 다시 국자로 겹침 — 지금 지구에서 본 모습');
  // motion
  ev('m_gal', m.gal + 0.1, 'tone', {freq: 131, dur: 1.2, wave: 'sine', attack: 0.4, release: 0.7, gain_db: -32}, '은하 도식이 나타남');
  tick('m_center', m.center, 262, "이름표 '은하의 중심'", -30);
  tick('m_sun', m.sun, 330, "이름표 '태양' · 태양의 속도 화살표", -29);
  ev('m_zoom', m.zoom0, 'whoosh', {dur: r3(m.zoom1 - m.zoom0), f_start: 200, f_end: 600, q: 1.6, gain_db: -31}, '무리 둘레의 고리 속으로 확대');
  GROUP9.forEach((s, i) => { if (!s.key) tick(`m_arrow${i + 1}`, m.arr0 + i * 0.06, 420 + (i % 4) * 30, '별마다 속도 화살표가 자람(거의 나란함)', -33); });
  {
    const pts = [], N = 14; for (let i = 0; i <= N; i++) { const q = i / N; pts.push([r3(q * (m.sub1 - m.sub0)), Math.round(lerp(520, 260, easeInOut(q))), r3(0.5 - 0.2 * q)]); }
    ev('m_sub', m.sub0, 'chirp', {points: pts, gain_db: -30}, '태양의 속도를 뺌 — 화살표가 함께 줄어 서로에 대한 몫만 남음');
  }
  tick('m_split', m.split0 + 0.1, 350, '화살표를 시선 방향 몫과 옆 방향 몫으로 가름');
  ev('m_slide', m.slide0, 'tone', {freq: 220, dur: r3(m.slide1 - m.slide0), wave: 'tri', attack: 0.2, release: 0.4, glide_to: 294, gain_db: -32}, '별이 화살표를 따라 미끄러지고 하늘의 점이 옆으로 움직임');
  ev('m_move', m.move0, 'tone', {freq: 196, dur: r3(Math.min(m.tr3, m.moveRef + 1.0) - m.move0), wave: 'sine', attack: 0.3, release: 0.5, glide_to: 247, gain_db: -33}, '두 별이 같은 빠르기로 옆으로 — 각의 막대가 자람');
  ev('m_moon', m.tr3 + 0.2, 'tone', {freq: 175, dur: 0.9, wave: 'sine', attack: 0.15, release: 0.6, gain_db: -31}, '보름달 원반이 나타남');
  for (let yv = 10; yv <= Math.floor(MOON_YEARS / 10) * 10; yv += 10) {
    const at = m.cross0 + (yv / MOON_YEARS) * (m.cross1 - m.cross0);
    tick(`m_year${yv}`, at, yv % 50 === 0 ? 392 : 523, `해 계수기 ${yv}년(바너드별이 달 지름의 ${Math.round(yv / MOON_YEARS * 100)}%)`, yv % 50 === 0 ? -28 : -33);
  }
  ev('m_arrive', m.cross1, 'tone', {freq: 262, dur: 0.7, wave: 'sine', attack: 0.01, release: 0.6, harmonics: [1, 0.3], gain_db: -26}, '바너드별이 반대쪽 가장자리에 닿음 — 180년');
  return E;
}
