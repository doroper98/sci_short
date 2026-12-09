// 95 쌍둥이자리 유성우 — 작업자 A 의 장면: hook(s01~s02) · name(s03~s04) · radiant(s16~s17) · year(s18~s19) (PLAN.md 4절).
// 무대: 땅에서 본 하늘(sky.mjs). 같은 시계: plan.mjs 의 plan(tl) → 사건 시각. 하늘·별똥별·계기·소리가 그 값을 읽는다.
// 빛나는 것(lit)은 별, 별똥별의 자취·머리, 돋보기 안의 달궈진 덮개·증발 기체뿐. 산등성이·선·계기·글자·먼지 알갱이는 무광.
// 장면 함수는 t 만의 함수다(누적 상태·Math.random 없음).
import * as M from './model.mjs';
import {PAL, CORE, so, tag, uText, unlitRect, chip, rgba, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, fadeIn, fadeOut, win, MORPH} from './kit.mjs';
import {SKY0, kstJ, skyCam, skyGlow, skyStars, skyTrails, visibleTrails, trailXY, horizonClip, brightOf, ridge, gemini, starXY, CASTOR, POLLUX,
  flight, flightDraw, unlitCircle, GUIDED, softPlate} from './sky.mjs';
import {plan, hookH, hookRate, CHIP, MOONSET_KST} from './plan.mjs';

let PP = null, PP_TL = null;
export const planOf = tl => { if (PP_TL !== tl) { PP = plan(tl); PP_TL = tl; } return PP; };
const bump = q => (q <= 0 || q >= 1 ? 0 : Math.sin(Math.PI * q));
const CHIP_BL = [250, 1196], CHIP_TL = [250, 470];

/** 칩 두 개를 겹쳐 넘김(바뀌는 시각에서 0.3초). list = [[시각, 글, [x, y]?], …] */
function chipSwap(stage, t, list, xy = CHIP_BL, a = 1) {
  let k = 0; while (k + 1 < list.length && t >= list[k + 1][0]) k++;
  const cur = list[k], q = k > 0 ? smooth((t - cur[0]) / 0.3) : 1;
  if (k > 0 && q < 1) { const pv = list[k - 1]; chip(stage, pv[1], ...(pv[2] || xy), {alpha: a * (1 - q)}); }
  chip(stage, cur[1], ...(cur[2] || xy), {alpha: a * q});
}
/** 시각 글: KST 시(소수) → '12월 14일 밤 8시 30분'(10분 단위). 자정 뒤 '12월 15일 새벽 0시 10분'. */
function clockText(kst) {
  const tot = Math.floor(kst * 6 + 1e-6) / 6, hh = Math.floor(tot), mm = Math.round((tot - hh) * 60);
  const day = hh >= 24 ? 15 : 14, h24 = hh % 24, part = hh >= 24 ? '새벽' : '밤', h12 = hh >= 24 ? h24 : h24 > 12 ? h24 - 12 : h24;
  return `12월 ${day}일 ${part} ${h12}시${mm ? ` ${mm}분` : ''}`;
}
/** 무광 고리. */
function ringM(c, x, y, r, col, w = 3, a = 1) { withAlpha(c, a, () => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }); }

// ===================================================================================== hook (s01~s02)
let BRIGHT14 = null, BRIGHT14_KEY = null;
function bright14(Jp) {   // "한 점에서"의 때에 보이는 자취 가운데 가장 밝은 14개(한 번만 고른다)
  if (BRIGHT14_KEY !== Jp) { BRIGHT14 = visibleTrails(Jp).sort((a, b) => a.m.mag - b.m.mag).slice(0, 14).map(v => v.m); BRIGHT14_KEY = Jp; }
  return BRIGHT14;
}
function hook(stage, t, p, ctx) {
  const P = planOf(ctx.tl), H = P.scenes.hook, E = H.ev, c = stage.ctx;
  const h = hookH(t), J = SKY0 + h / 24, cam = skyCam(J);
  skyGlow(stage, cam);
  lit(stage, k => { skyStars(k, cam); skyTrails(k, cam, J, {rate: hookRate(t)}); });
  // "한 점에서": 밝은 자취 14개를 복사점까지 되짚는 점선(0.6초에 그어짐) + 복사점의 무광 고리
  const gq = clamp((t - E.point) / 0.6), la = gq > 0 ? fadeOut(t, E.linesOut, 0.5) * fadeOut(t, H.t1 - 0.5, 0.4) : 0;
  if (la > 0.01) {
    const Jp = SKY0 + hookH(E.point) / 24, vis = new Set(visibleTrails(J).map(v => v.m));
    withAlpha(c, 0.5 * la, () => {
      for (const m of bright14(Jp)) {
        if (!vis.has(m)) continue;
        const pp = trailXY(m, cam, 1); if (!pp) continue;
        line(c, [[pp.b.x, pp.b.y], [pp.a.x, pp.a.y], [lerp(pp.a.x, cam.cx, gq), lerp(pp.a.y, cam.cy, gq)]], PAL.line, 2, {dash: [7, 9]});
      }
    });
    ringM(c, cam.cx, cam.cy, lerp(16, 24, smooth(gq)), PAL.line, 3, la);
  }
  ridge(stage, cam);
  // 계기(0.35초부터 — 0초 프레임에는 없다)
  const a = fadeIn(t, 0.35, 0.4);
  if (a > 0.01) {
    uText(stage, clockText(20.5 + h), 70, 1150, {size: 28, weight: 700, color: PAL.ink, alpha: a, ...so});
    chipSwap(stage, t, [[0, CHIP.ff1h], [2.6, CHIP.ff6m]], [250, 1200], a);
    const N = Math.round(M.seenRate(J)), sc = 1 + 0.12 * bump((t - E.hundred) / 0.4);
    uText(stage, '한 시간에', 1010, 1150, {size: 28, weight: 500, color: PAL.muted, align: 'right', alpha: a, ...so});
    c.save(); c.translate(1010, 1185); c.scale(sc, sc); c.translate(-1010, -1185);
    uText(stage, `약 ${N}개`, 1010, 1205, {role: 'display', size: 64, weight: 700, color: PAL.warmHi, align: 'right', alpha: a, ...so});
    c.restore();
  }
}

// ===================================================================================== name (s03~s04)
// 별똥별 하나: 복사점에서 방위각 NAME_PA 쪽으로 4° → 18°. 폴룩스 옆 2° 를 스치는 길(아래 계산 — 두 답 가운데 돋보기 반대쪽).
const NAME_PA = (() => {
  const ang = (a, b) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) * M.R2D;
  let best = null;
  for (let pa = 90; pa < 150; pa += 0.05) {
    let mn = 1e9; for (let d = 1; d < 30; d += 0.05) mn = Math.min(mn, ang(M.offsetDir(M.RADIANT, pa, d), POLLUX.u));
    const err = Math.abs(mn - 2); if (!best || err < best.err) best = {pa, err};
  }
  return best.pa;
})();
const NAME_D = [4, 18];
const nameDir = q => M.offsetDir(M.RADIANT, NAME_PA, lerp(NAME_D[0], NAME_D[1], q));
const MAG_N = {x: 820, y: 1030, R: 140};
/** 지금 그어지는 별똥별: {k(몇 번째), u(0..1 진행, 1 넘으면 지나간 뒤), age} 또는 null */
function namePass(t, N) {
  let cur = null; for (const t0 of N.passes) if (t >= t0) cur = t0;
  if (cur == null) return null;
  return {u: (t - cur) / N.PASS, age: t - cur};
}
function nameMeteor(k, cam, pass, a) {
  if (!pass || a <= 0.01) return;
  const u = clamp(pass.u), fade = pass.u <= 1 ? 1 : 1 - smooth((pass.age - N_PASS) / 1.2);
  if (fade <= 0.01) return;
  const A = M.camXY(nameDir(0), cam), B = M.camXY(nameDir(u), cam); if (!A.front || !B.front) return;
  meteorTrailBright(k, A, B, a * fade, pass.u <= 1);
}
const N_PASS = 0.8;
function meteorTrailBright(k, A, B, a, head) {
  // 밝은 별똥별(자취 + 머리): kit.meteorTrail 과 같은 생김새, 굵기만 크게
  const dx = B.x - A.x, dy = B.y - A.y, n = 6;
  k.save(); k.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const q0 = i / n, q1 = (i + 1) / n, f = (i + 1) / n;
    k.globalAlpha = a * (0.25 + 0.75 * f); k.strokeStyle = PAL.warm; k.lineWidth = 10 * (0.3 + 0.7 * f);
    k.beginPath(); k.moveTo(A.x + dx * q0, A.y + dy * q0); k.lineTo(A.x + dx * q1, A.y + dy * q1); k.stroke();
  }
  k.globalAlpha = a; k.strokeStyle = CORE(PAL.warm); k.lineWidth = 4;
  k.beginPath(); k.moveTo(A.x + dx * 0.3, A.y + dy * 0.3); k.lineTo(B.x, B.y); k.stroke();
  if (head) { k.beginPath(); k.arc(B.x, B.y, 7, 0, 6.2832); k.fillStyle = CORE(PAL.warm); k.fill(); }
  k.restore();
}
/** 돋보기 안: 알갱이(무광) + 앞쪽의 눌린 밝은 덮개와 뒤로 흐르는 증발 기체(lit). glow 0..1, shrink 0..1. dir = 화면에서 나아가는 방향. */
function magnifierGrain(stage, t, cx, cy, R, dir, glow, shrink, a) {
  const c = stage.ctx, r = 12 * (1 - 0.55 * shrink), [dx, dy] = dir, nx = -dy, ny = dx;
  unlitCircle(stage, cx, cy, R + 4, a);
  withAlpha(c, a, () => {
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 6.2832); c.fillStyle = 'rgba(12,12,15,0.93)'; c.fill(); c.restore();
    c.beginPath(); c.arc(cx, cy, R, 0, 6.2832); c.strokeStyle = PAL.line; c.lineWidth = 3; c.stroke();
    // 마주 오는 공기(무광 한색 점) — 알갱이 쪽으로 흐른다(빛나지 않음)
    c.save(); c.beginPath(); c.arc(cx, cy, R - 3, 0, 6.2832); c.clip();
    for (let i = 0; i < 26; i++) {   // 알갱이와 함께 움직이는 눈으로 보면 공기는 앞(dir)에서 뒤로 흘러온다
      const lat = (M.rnd(i, 51) - 0.5) * 2 * R, s = R - (((M.rnd(i, 52) * 2 * R + 260 * t) % (2 * R)));
      circle(c, cx + dx * s + nx * lat, cy + dy * s + ny * lat, 2.2, rgba(PAL.coolHi, 0.35));
    }
    c.restore();
    circle(c, cx, cy, r, PAL.dust);
    circle(c, cx - dx * r * 0.3 - nx * r * 0.3, cy - dy * r * 0.3 - ny * r * 0.3, r * 0.55, rgba('#D8D2C6', 0.6));
  });
  if (glow > 0.01) lit(stage, k => {
    k.save(); k.beginPath(); k.arc(cx, cy, R - 3, 0, 6.2832); k.clip();
    k.globalAlpha *= a * glow;
    // 증발 기체: 뒤로(−dir) 흐르는 난색 점들
    for (let i = 0; i < 22; i++) {
      const s = 14 + 110 * M.rnd(i, 61), spread = (M.rnd(i, 62) - 0.5) * (8 + 0.35 * s);
      const x = cx - dx * s + nx * spread, y = cy - dy * s + ny * spread, rr = 1.6 + 2.6 * (1 - s / 130);
      k.globalAlpha = a * glow * (1 - s / 140);
      k.beginPath(); k.arc(x, y, rr, 0, 6.2832); k.fillStyle = i % 3 ? PAL.warm : CORE(PAL.warm); k.fill();
    }
    // 앞쪽의 눌린 밝은 덮개(알갱이 앞면을 감싸는 초승달 모양)
    k.globalAlpha = a * glow;
    const ang = Math.atan2(dy, dx);
    k.beginPath(); k.arc(cx, cy, r + 5, ang - 1.25, ang + 1.25); k.arc(cx + dx * 2, cy + dy * 2, r + 1, ang + 1.1, ang - 1.1, true); k.closePath();
    k.fillStyle = PAL.warm; k.fill();
    k.beginPath(); k.arc(cx, cy, r + 2.5, ang - 0.9, ang + 0.9); k.strokeStyle = CORE(PAL.warm); k.lineWidth = 2.5; k.stroke();
    k.restore();
  });
}
function name(stage, t, p, ctx) {
  const P = planOf(ctx.tl), N = P.scenes.name, E = N.ev, c = stage.ctx;
  const flowing = t >= E.s4, h = N.hEnd + (flowing ? 0.1 * (t - E.s4) : 0), J = SKY0 + h / 24, cam = skyCam(J);
  const trA = flowing ? lerp(0.25, 1, smooth((t - E.rain) / 0.6)) : lerp(1, 0.25, smooth((t - N.t0) / 0.4));
  skyGlow(stage, cam);
  const pass = t < E.s4 ? namePass(t, N) : null, gone = fadeOut(t, E.s4, 0.4);
  lit(stage, k => {
    skyStars(k, cam);
    skyTrails(k, cam, J, {rate: flowing ? 0.1 : 0, a: trA});
    nameMeteor(k, cam, pass, gone);
  });
  ridge(stage, cam);
  // 이름표 둘(같은 때): "떨어지는"에서 나타나 s04 에서 사라짐
  const ta = win(t, E.fall, E.s4, 0.35);
  if (ta > 0.01) {
    const pl = starXY(POLLUX, cam), mid = M.camXY(nameDir(0.55), cam);
    tag(stage, '별 — 약 34광년 밖', pl.x + 8, pl.y - 6, 700, 760, {alpha: ta, size: 30});
    const vis = pass ? (pass.u <= 1 ? 1 : 1 - smooth((pass.age - N_PASS) / 1.2)) : 0;   // 자취가 보이는 정도 — 이름표가 빈 하늘을 또렷이 가리키지 않게
    tag(stage, '별똥별 — 땅 위 약 100 km', mid.x - 6, mid.y, 470, 1140, {alpha: ta * Math.max(0.25, vis), size: 30});
  }
  // 돋보기("모래알만 한"): 머리가 지나갈 때마다 알갱이가 줄어들며 빛난다
  const ma = win(t, E.sand, E.s4, 0.4);
  if (ma > 0.01) {
    const A = M.camXY(nameDir(0), cam), B = M.camXY(nameDir(1), cam), L = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    const dir = [(B.x - A.x) / L, (B.y - A.y) / L];
    const u = pass ? pass.u : 2, flying = u >= 0 && u <= 1;
    const head = flying ? M.camXY(nameDir(clamp(u)), cam) : B;
    // 지시선: 돋보기 가장자리 → 머리(지나간 뒤에는 자취의 끝)
    const vx = head.x - MAG_N.x, vy = head.y - MAG_N.y, vl = Math.hypot(vx, vy) || 1;
    withAlpha(c, ma, () => { line(c, [[MAG_N.x + vx / vl * MAG_N.R, MAG_N.y + vy / vl * MAG_N.R], [head.x, head.y]], rgba(PAL.line, 0.6), 2); ringM(c, head.x, head.y, 11, PAL.line, 2); });
    magnifierGrain(stage, t, MAG_N.x, MAG_N.y, MAG_N.R, dir, flying ? bump(u * 0.9 + 0.05) : 0, flying ? u : 0, ma);
    withAlpha(c, ma, () => {   // 자: 알갱이 지름(24 px) = 약 1 mm
      const x0 = MAG_N.x - 12, y0 = MAG_N.y + 78;
      line(c, [[x0, y0 - 6], [x0, y0], [x0 + 24, y0], [x0 + 24, y0 - 6]], PAL.line, 2.5);
      uText(stage, '약 1 mm', MAG_N.x, y0 + 32, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...so});
    });
  }
  // 어원 카드(s04): 流 星 雨 / 흐를 유 · 별 성 · 비 우 — 말해질 때 그 칸이 난색으로(무광 색 바꿈)
  const ca = fadeIn(t, E.card, 0.5);
  if (ca > 0.01) {
    const HZ = [['流', '흐를 유'], ['星', '별 성'], ['雨', '비 우']];
    softPlate(stage, 230, 1035, 850, 1236, 0.72 * ca, 110, 34);   // 카드 뒤의 옅은 판(자취가 글자를 긋지 않게, 빛 지도도 끔)
    HZ.forEach(([hz, rd], i) => {
      const x = 360 + 180 * i, on = smooth((t - E.hz[i]) / 0.3), col = on > 0.5 ? PAL.warmHi : PAL.ink;
      uText(stage, hz, x, 1128, {role: 'body', size: 80, weight: 700, color: col, align: 'center', alpha: ca, ...so});
      uText(stage, rd, x, 1192, {size: 28, weight: 500, color: on > 0.5 ? PAL.warmHi : PAL.muted, align: 'center', alpha: ca, ...so});
    });
  }
  chipSwap(stage, t, [[N.t0, CHIP.real], [E.s4, CHIP.ff6m]], CHIP_TL, fadeIn(t, N.t0, 0.3));
}

// ===================================================================================== radiant (s16~s17)
function railInset(stage, a) {   // 비유: 한 점으로 모이는 곧은 기찻길(무광) — x 70~290, y 1040~1220
  if (a <= 0.01) return;
  const c = stage.ctx, vx = 180, vy = 1046, bl = 84, br = 276, by = 1176;
  unlitRect(stage, 62, 1030, 236, 200, a);
  withAlpha(c, a, () => {
    rect(c, 64, 1032, 232, 196, 14, 'rgba(12,12,15,0.72)');
    const top = 0.8, ty = lerp(by, vy, top);                        // 기찻길은 소실점의 80% 까지 — 그 너머는 한 점으로 모인다
    line(c, [[64, vy], [296, vy]], rgba(PAL.muted, 0.35), 1.5);   // 지평선
    for (let i = 0; i < 8; i++) {   // 침목: 멀수록 좁고 촘촘하다(원근)
      const z = 1 / (1 + i * 0.5), y = vy + (by - vy) * z; if (y < ty) continue;
      const hw = (br - bl) / 2 * z * 1.15;
      line(c, [[vx - hw, y], [vx + hw, y]], rgba(PAL.muted, 0.9), Math.max(1.5, 5 * z), {cap: 'butt'});
    }
    line(c, [[bl, by], [lerp(bl, vx, top), ty]], PAL.line, 3); line(c, [[br, by], [lerp(br, vx, top), ty]], PAL.line, 3);
    line(c, [[lerp(bl, vx, top), ty], [vx, vy]], rgba(PAL.line, 0.5), 1.5, {dash: [3, 4]}); line(c, [[lerp(br, vx, top), ty], [vx, vy]], rgba(PAL.line, 0.5), 1.5, {dash: [3, 4]});
    uText(stage, '비유: 곧은 기찻길', 180, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
  });
}
function radiant(stage, t, p, ctx) {
  const P = planOf(ctx.tl), R = P.scenes.radiant, E = R.ev, c = stage.ctx;
  const a = fadeIn(t, R.t0, 0.35);
  const q = easeInOut((t - E.far) / 2.6), cam3 = flight(q);
  // 하늘의 별(q 0.8 부터) — 극대 때 하늘(23:00 KST)과 같은 투영
  const sky = skyCam(M.PEAK_JD), sa = smooth((q - 0.8) / 0.2) * a;
  if (sa > 0.01) lit(stage, k => skyStars(k, sky, {a: sa}));
  // 알갱이(무광 점)가 안내선을 따라 실제 빠르기로 내려와(3.1초) 100 km 에서 머리가 되어 빛난다(0.77초). 안내선 20개를 0.24초씩 돌아가며.
  const heads = [], dust = [], G = GUIDED.length;
  const jA = Math.floor((t - R.headT0) / R.HEAD_GAP) - 4, jB = Math.floor((t + R.DUST_DUR - R.headT0) / R.HEAD_GAP);
  for (let j = jA; j <= jB; j++) {
    const k = GUIDED[((j % G) + G) % G], th = R.headT0 + j * R.HEAD_GAP;
    const sh = (t - th) / R.HEAD_DUR, sd = (t - (th - R.DUST_DUR)) / R.DUST_DUR;
    if (j >= 0 && sh >= 0 && sh <= 1) heads.push({k, s: sh});
    else if (sd >= 0 && sd < 1) dust.push({k, s: sd});
  }
  const side = (1 - smooth(q / 0.35)) * a, back = q >= 1 ? clamp((t - E.qEnd) / 0.5) : 0;
  const stackA = 0.55 * smooth((t - E.far) / 1.2);   // 한 시간치 겹침은 눈이 옮겨 가기 시작할 때부터(칩도 그때 바뀐다)
  const backA = lerp(1, 0.33, smooth((t - E.gem) / 0.5)) * (1 - smooth((t - (E.name - 0.5)) / 0.5));   // 점선 0.45 → 0.15(별자리 선) → 0(이름)
  const out = withA(c, a, () => flightDraw(stage, cam3, {side, guideA: 1 - 0.6 * smooth((q - 0.6) / 0.4), trailA: stackA, heads, dust, back, backA}));
  // 옆에서 본 것들의 글(무광): 보는 사람, 높이 선
  if (side > 0.01) {
    if (out.ground) uText(stage, '보는 사람', out.ground.x, out.ground.y + 44, {size: 26, weight: 500, color: PAL.muted, align: 'center', alpha: side, ...so});
    for (const z of [80, 100]) { const pz = cam3.proj([0, 0, z]); uText(stage, `${z} km`, 66, pz.y - 22, {size: 26, weight: 500, color: PAL.muted, alpha: side, ...so}); }
  }
  // 가운데 고리(되짚은 선이 모이는 곳)
  if (back > 0.01) ringM(c, cam3.cx, cam3.cy, 18, PAL.line, 3, 0.85 * smooth(back) * fadeOut(t, E.gem, 0.6));
  // 이름표: "나란히" → 길 하나에, "한 점에서" → 가운데에
  const pa = win(t, E.parallel, Math.min(E.far + 0.9, E.point), 0.35) * a;
  if (pa > 0.01 && out.sheaf) tag(stage, '나란히 들어오는 알갱이들', out.sheaf.x, out.sheaf.y, Math.max(400, out.sheaf.x - 50), Math.max(565, out.sheaf.y - 20), {alpha: pa, align: 'right'});
  const ka = win(t, E.point, E.s17, 0.35);
  if (ka > 0.01) tag(stage, '한 점에서 퍼지는 듯 보인다', cam3.cx, cam3.cy - 22, 540, 610, {alpha: ka, align: 'center'});
  railInset(stage, win(t, E.rail, E.s16end, 0.4));
  // s17: 쌍둥이자리 선 + 카스토르·폴룩스, "이름이" → 이름
  const gq = clamp((t - E.gem) / 0.8);
  if (gq > 0) {
    gemini(stage, sky, gq);
    const la = fadeIn(t, E.gem + 0.4, 0.4), ca = starXY(CASTOR, sky), po = starXY(POLLUX, sky);
    softPlate(stage, 230, 715, 400, 790, 0.7 * la, 40, 22); softPlate(stage, 710, 965, 860, 1040, 0.7 * la, 40, 22);   // 이름표 뒤의 옅은 판(점선·자취가 글을 긋지 않게)
    tag(stage, '카스토르', ca.x - 8, ca.y - 4, 380, 760, {alpha: la, size: 28});
    tag(stage, '폴룩스', po.x + 8, po.y + 4, 720, 1010, {alpha: la, size: 28});
  }
  const na = fadeIn(t, E.name, 0.5);
  if (na > 0.01) {
    softPlate(stage, 150, 1095, 930, 1240, 0.72 * na, 120, 34);
    uText(stage, '쌍둥이자리 유성우', 540, 1150, {role: 'display', size: 60, weight: 700, color: PAL.warm, align: 'center', alpha: na, ...so});
    uText(stage, '영어 이름 Geminids = Gemini(쌍둥이자리) + -id(…의 자손)', 540, 1205, {size: 26, weight: 500, color: '#C9C5BD', align: 'center', alpha: na, ...so});
  }
  chipSwap(stage, t, [[R.t0, CHIP.realGrain], [E.far + 0.3, CHIP.stack]], CHIP_TL, a);
}
function withA(c, a, fn) { c.save(); c.globalAlpha *= clamp(a); try { return fn(); } finally { c.restore(); } }

// ===================================================================================== year (s18~s19)
const YEAR150 = M.meteors(150, 99);
const NB = {x0: 110, x1: 970, y: 1160, h0: 18};           // 밤 막대: x 110 = 18시 … x 970 = 06시
const xOfH = kst => NB.x0 + (kst - NB.h0) * (NB.x1 - NB.x0) / 12;
const GA = {x0: 200, x1: 880, y: 1165};                    // 하늘 밝기 손잡이: 6.5 등급(아주 어두운 곳) → 4.0(도시)
function crescent(c, x, y, r, a) {   // 무광 초승달(밝은 부분 약 25% — 오른쪽이 밝다)
  withAlpha(c, a, () => {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip();
    circle(c, x, y, r, PAL.ink); circle(c, x - r * 0.4, y, r, '#2A2A30');   // 왼쪽으로 0.4r 비킨 그늘 원 → 밝은 부분 약 25%
    c.restore();
    c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = rgba(PAL.muted, 0.3); c.lineWidth = 1.2; c.stroke();
  });
}
function year(stage, t, p, ctx) {
  const P = planOf(ctx.tl), Y = P.scenes.year, E = Y.ev, c = stage.ctx;
  const a = fadeIn(t, Y.t0, 0.35);
  const kst = 19 + clamp(t - E.t0, 0, 4), J = kstJ(kst), cam = skyCam(J), running = t > E.t0 && t < E.stop;
  const inS19 = t >= E.s19 - 0.4;
  const cq = easeInOut((t - E.city) / 1.6);
  const lm = t < E.s19 ? 6.2 + 0.3 * smooth((t - E.moonset) / 0.6) : lerp(6.5, 4.0, cq);
  skyGlow(stage, cam);
  // 도시의 불빛에 뜬 하늘(무광 따뜻한 회색 막, 아래가 짙다)
  const va = 0.30 * cq;
  if (va > 0.005) { const g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, rgba('#6A6258', va * 0.45)); g.addColorStop(1, rgba('#6A6258', va)); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); }
  const bq = clamp((t - E.build) / E.buildDur);     // 한 시간치 150개가 겹쳐 그려진 정도
  lit(stage, k => {
    k.globalAlpha *= a;
    skyStars(k, cam, {lm});
    skyTrails(k, cam, J, {lm: Math.min(lm, 6.5), rate: running ? 1 : 0, a: 1 - smooth(bq / 0.6)});
    if (bq > 0) {
      horizonClip(k, cam);
      for (const m of YEAR150) {
        const t0 = E.build + E.buildDur * m.u, grow = clamp((t - t0) / 0.1); if (grow <= 0 || m.mag > lm) continue;
        const pp = trailXY(m, cam, grow); if (!pp) continue;
        const br = brightOf(m, 6.5);
        k.save(); k.globalAlpha *= 1; meteorTrailK(k, pp, br); k.restore();
      }
      k.restore();
    }
  });
  // lm 보다 어두운 자취: 있지만 안 보이는 것(무광 회색 가는 선)
  if (bq > 0 && lm < 6.5) withAlpha(c, 0.35 * a, () => {
    for (const m of YEAR150) {
      if (m.mag <= lm || t < E.build + E.buildDur * m.u) continue;
      const pp = trailXY(m, cam, 1); if (!pp || pp.b.y > cam.horizonY) continue;
      line(c, [[pp.a.x, pp.a.y], [pp.b.x, pp.b.y]], PAL.grey, 1.5);
    }
  });
  ridge(stage, cam);
  // 밤 막대(s18) → 하늘 밝기 손잡이(s19)
  const nbA = a * fadeOut(t, E.s19 - 0.2, 0.4), gaA = fadeIn(t, E.s19 - 0.1, 0.4);
  if (nbA > 0.01) nightBar(stage, t, E, kst, nbA);
  if (gaA > 0.01) gauge(stage, t, E, lm, cq, gaA);
  chipSwap(stage, t, [[Y.t0, CHIP.ff1h], [E.stop, CHIP.at23], [E.build, CHIP.stack]], [250, 1030], a);
}
function meteorTrailK(k, pp, br) {
  const w = 7 * (0.55 + 0.45 * br), a = br, dx = pp.b.x - pp.a.x, dy = pp.b.y - pp.a.y;
  k.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const q0 = i / 6, q1 = (i + 1) / 6, f = (i + 1) / 6;
    k.globalAlpha = a * (0.25 + 0.75 * f); k.strokeStyle = PAL.warm; k.lineWidth = Math.max(1.2, w * (0.3 + 0.7 * f));
    k.beginPath(); k.moveTo(pp.a.x + dx * q0, pp.a.y + dy * q0); k.lineTo(pp.a.x + dx * q1, pp.a.y + dy * q1); k.stroke();
  }
  k.globalAlpha = a; k.strokeStyle = CORE(PAL.warm); k.lineWidth = Math.max(1, w * 0.4);
  k.beginPath(); k.moveTo(pp.a.x + dx * 0.3, pp.a.y + dy * 0.3); k.lineTo(pp.b.x, pp.b.y); k.stroke();
}
function nightBar(stage, t, E, kst, a) {
  const c = stage.ctx, y = NB.y, xm = xOfH(MOONSET_KST), xn = xOfH(kst);
  unlitRect(stage, 60, 1080, 960, 160, a);
  withAlpha(c, a, () => {
    rect(c, NB.x0, y - 6, NB.x1 - NB.x0, 12, 6, 'rgba(14,14,17,0.9)', rgba(PAL.border, 1), 1.5);
    rect(c, NB.x0, y - 6, xm - NB.x0, 12, 6, rgba(PAL.cool, 0.55));                 // 달이 떠 있는 구간(18:00 ~ 달넘이)
    [[18, '18시'], [21, '21시'], [24, '0시'], [27, '3시'], [30, '6시']].forEach(([hh, s]) => {
      const x = xOfH(hh); line(c, [[x, y + 8], [x, y + 16]], rgba(PAL.line, 0.7), 2);
      uText(stage, s, x, 1218, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
    });
    // 초승달: 바늘이 달넘이를 지나면 아래로 내려가며 사라진다
    const mq = smooth((t - E.moonset) / 0.8);
    crescent(c, (NB.x0 + xm) / 2, 1134 + 22 * mq, 13, 1 - mq);
    const ml = fadeIn(t, E.moonset, 0.4);
    if (ml > 0.01) uText(stage, '달이 짐 — 밤 10시쯤', xm - 6, 1104, {size: 26, weight: 700, color: PAL.coolHi, align: 'right', alpha: ml, ...so});
    // 절정 눈금(23시)
    const pa = fadeIn(t, E.peak, 0.4);
    if (pa > 0.01) withAlpha(c, pa, () => { const x = xOfH(23); line(c, [[x, y - 20], [x, y + 20]], PAL.warmHi, 4, {cap: 'butt'}); uText(stage, '절정', x, 1130, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...so}); });
    // 바늘 = 지금 시각(같은 시계)
    c.beginPath(); c.moveTo(xn, y + 8); c.lineTo(xn - 9, y + 25); c.lineTo(xn + 9, y + 25); c.closePath(); c.fillStyle = PAL.ink; c.fill();
  });
}
function gauge(stage, t, E, lm, cq, a) {
  const c = stage.ctx, y = GA.y, xk = lerp(GA.x0, GA.x1, cq);
  unlitRect(stage, 60, 950, 960, 290, a);
  withAlpha(c, a, () => {
    rect(c, GA.x0, y - 6, GA.x1 - GA.x0, 12, 6, 'rgba(14,14,17,0.9)', rgba(PAL.border, 1), 1.5);
    if (xk > GA.x0 + 2) rect(c, GA.x0, y - 6, xk - GA.x0, 12, 6, rgba('#6A6258', 0.9));
    circle(c, xk, y, 14, PAL.ink); circle(c, xk, y, 6, '#2A2A30');
    uText(stage, '아주 어두운 곳', GA.x0, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
    uText(stage, '도시', GA.x1, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
    const N = Math.round(M.visibleRate(150, lm)), done = cq >= 0.999;
    uText(stage, done ? '한 시간에' : '한 시간에 최대', 1010, 1010, {size: 28, weight: 500, color: PAL.muted, align: 'right', ...so});   // 14 는 도시의 계산값이지 최대가 아니다
    uText(stage, done ? `약 ${N}개` : `${N}개`, 1010, 1074, {role: 'display', size: 64, weight: 700, color: PAL.warmHi, align: 'right', ...so});
    uText(stage, '복사점이 머리 위일 때의 계산값', 1010, 1124, {size: 26, weight: 500, color: PAL.muted, align: 'right', ...so});
  });
}

export const scenesA = {hook, name, radiant, year};

// ---------------------------------------------------------------- 머리글(PLAN 5절): 장면 id → [[시각, 키커, 제목], …]
export function titlesA(tl) {
  const S = id => tl.sentence(id), MO = MORPH(tl);
  return {
    hook: [[MO[1], '2026년 12월 14일 밤 · 서울의 동쪽 하늘(모형)', '별똥별은 왜 해마다 같은 날 쏟아질까?']],
    name: [[S('s03').start, '별똥별', '떨어지는 별이 아니라 먼지'], [S('s04').start, '유성우', '흐르는 별의 비']],
    radiant: [[S('s16').start, '나란한 길', '멀어서 한 점에서 퍼져 보인다'], [S('s17').start, '이름의 유래', '그 점이 쌍둥이자리에']],
    year: [[S('s18').start, '2026년', '12월 14일 밤이 절정'], [S('s19').start, '얼마나 보일까', '어두운 곳에서 최대 150개']],
  };
}
