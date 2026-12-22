// 112 레인센서 — 빛의 길과 광 다이오드 신호를 한 곳에서 계산한다(그림·계기·와이퍼·소리가 모두 이 값을 쓴다).
// 굴절률: 유리 1.5, 물 1.33, 공기 1.0(설명 모형의 대표값). 화면 자: 유리 단면 모형의 px(world3d.mjs SEC 와 같은 자).
//  - 입사각 45°(유리 면에 수직인 선과 이루는 각, 출처: en.wikipedia Rain_sensor).
//  - 유리 → 공기 임계각 asin(1/1.5) = 41.8° → 대본·화면 "약 42°". 45° > 42° → 전반사(마른 유리에서는 모두 되튐).
//  - 유리 → 물 임계각 asin(1.33/1.5) = 62.5° → 대본·화면은 출처대로 "약 60°"(계산값 62.5 는 화면에 쓰지 않는다).
//    45° < 60° → 전반사가 깨진다. 빗방울이 덮은 자리의 빛은 물속으로 굴절해 빠져나가고(굴절각 asin(1.5·sin45°/1.33) = 52.9°),
//    되튀는 몫은 프레넬 반사 약 1%(45°, 유리 → 물, 편광 평균 — 이 파일의 R_WET).
//  - 빛줄기 한 줄기는 나란한 가닥 RAYS 개로 그린다(실제 센서는 렌즈로 빛을 나란하게 만들어 유리의 넓은 면을 본다).
//    광 다이오드 신호 = 가닥마다 되튀어 온 몫의 평균 → 빗방울이 덮은 넓이만큼 줄어든다(s13 "빗방울이 덮은 자리에서").
export const D2R = Math.PI / 180;
export const N_GLASS = 1.5, N_WATER = 1.33;
export const INC = 45;                                                    // 입사각(도)
export const CRIT_AIR = Math.asin(1 / N_GLASS) / D2R;                     // 41.8
export const CRIT_WATER = Math.asin(N_WATER / N_GLASS) / D2R;             // 62.5 (화면에는 "약 60°")
export const ESC = Math.asin(N_GLASS * Math.sin(INC * D2R) / N_WATER) / D2R;   // 52.9 — 빗방울 속으로 꺾여 나가는 각
/** 45° 프레넬 반사율(유리 → 물, s·p 평균). 약 0.0098. */
export const R_WET = (() => {
  const ci = Math.cos(INC * D2R), ct = Math.cos(ESC * D2R), n1 = N_GLASS, n2 = N_WATER;
  const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
  return (rs * rs + rp * rp) / 2;
})();

// 유리 단면의 자(px): 바깥 면 y 690, 안쪽 면 y 830. 가닥 RAYS 개가 바깥 면의 x HIT0 + k·STEP 에 닿는다.
export const SEC = {top: 690, bot: 830, lens: 862, led: [372, 912], pd: [708, 912]};
export const RAYS = 7, STEP = 24, HIT0 = 540 - STEP * (RAYS - 1) / 2;
export const HITS = Array.from({length: RAYS}, (_, k) => HIT0 + k * STEP);
const tan45 = Math.tan(INC * D2R);
/** 가닥 k 의 세 점(px): 렌즈(들어감) → 바깥 면(닿음) → 렌즈(나옴). 45° 길이므로 dx = dy. */
export function rayPts(k) {
  const hx = HITS[k], d = (SEC.lens - SEC.top) * tan45;
  return {a: [hx - d, SEC.lens], h: [hx, SEC.top], b: [hx + d, SEC.lens]};
}
const smoothstep = x => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
/** 빗방울 drops = [{x, r}](바깥 면 위의 반구, px)가 가닥 k 의 닿는 자리를 덮는 정도 0..1(가장자리 4 px 에서 부드럽게). */
export function cover(k, drops) {
  let c = 0;
  for (const d of drops || []) if (d.r > 0.5) c = Math.max(c, smoothstep((d.r - Math.abs(HITS[k] - d.x)) / 4 + 0.5));
  return c;
}
/** 가닥 k 가 되튀는 몫: 마른 자리 1(전반사), 젖은 자리 R_WET(대부분 빠져나감). */
export const reflOf = c => 1 - (1 - R_WET) * c;
/** 광 다이오드 신호(0..1) = 가닥들이 되튀어 온 몫의 평균. */
export function reading(drops) { let s = 0; for (let k = 0; k < RAYS; k++) s += reflOf(cover(k, drops)); return s / RAYS; }
/** 젖은 넓이 비율 w(0..1)로 쓴 같은 식 — 앞유리 장면(차)의 신호. */
export const readingWet = w => 1 - (1 - R_WET) * w;
/** 빗방울의 높이(반지름에 대한 비)와, 빗방울을 나온 뒤 그리는 길이(px). */
export const DROP_H = 0.95, ESC_OUT = 70;
/** 가닥 k 가 빗방울(x, r — 높이 DROP_H·r 의 반구) 속으로 빠져나가는 길이(px): 빗방울 겉면까지. */
export function escLen(k, drop) {
  if (!drop || drop.r <= 0.5) return 0;
  const sx = Math.sin(ESC * D2R), sy = Math.cos(ESC * D2R), dx = HITS[k] - drop.x, rx = drop.r, ry = DROP_H * drop.r;
  const A = (sx / rx) ** 2 + (sy / ry) ** 2, B = 2 * dx * sx / rx ** 2, Cc = (dx / rx) ** 2 - 1;
  const disc = B * B - 4 * A * Cc; if (disc <= 0) return 0;
  return Math.max(0, (-B + Math.sqrt(disc)) / (2 * A));
}
