// 52 네이버 지도 내 위치 — 한 모형(같은 시계). scenes.mjs(그림)와 make_sound.mjs(소리)가 모두 여기서 읽는다.
// 기하는 실제 값(km): 지구 반지름 6,371 km, 위성 높이 20,200 km(GPS.gov), 전파의 빠르기 299,792.458 km/s.
// 화면은 지구 중심을 지나는 한 단면(위성 넷과 휴대전화가 한 평면에 있다고 둔 설명 모형). 같은 자로 그린다(위성·휴대전화의 크기만 크게).
// 신호 앞면은 실제보다 SLOW 배 느리게 퍼진다 — 키커가 이 값과 실제 걸린 시간을 적는다(정직한 시간 배율).
// 위성은 실제로 12시간에 한 바퀴 돌지만, SLOW 배로 늘린 영상 170초 = 실제 8.5초 동안 0.07도쯤 움직이므로 멈춘 것으로 그린다.

export const RE = 6371, ALT = 20200, RO = RE + ALT, C = 299792.458;   // km, km/s
export const SLOW = 20;                                              // 신호 장면의 시간 배율(실제보다 20배 느리게)
export const PERIOD = 1.0;                                           // 화면에서 신호 앞면(시각 표지) 사이의 간격(초) — 실제 0.05초
export const SATS = [{id: 'A', deg: -24}, {id: 'B', deg: -7}, {id: 'C', deg: 9}, {id: 'D', deg: 25}].map(s => {
  const r = s.deg * Math.PI / 180; return {...s, x: RO * Math.sin(r), y: RO * Math.cos(r)};
});
export const P = [0, RE];                                            // 휴대전화(지표)
export const dist = k => Math.hypot(SATS[k].x - P[0], SATS[k].y - P[1]);
export const travel = k => dist(k) / C;                              // 실제 걸린 시간(초)
export const travelScreen = k => travel(k) * SLOW;                   // 화면에서 걸리는 시간(초)
export const US_TO_M = C * 1e3 * 1e-6;                               // 1 µs → 299.8 m

// 카메라: 지구 중심 좌표(km) → 화면(px). s = px/km, (px, py) = 휴대전화가 놓이는 화면 자리
export const CAM = {
  full: {s: 0.0361, px: 540, py: 1150},
  wide: {s: 0.018, px: 540, py: 1190},
};
export const toS = (cam, x, y) => [cam.px + x * cam.s, cam.py - (y - P[1]) * cam.s];
export const camMix = (a, b, q) => ({s: a.s + (b.s - a.s) * q, px: a.px + (b.px - a.px) * q, py: a.py + (b.py - a.py) * q});

// 두 공(A·D)의 겉면이 만나는 원: 단면에서는 P 와 그 거울점 P'(A–D 선에 대해)을 잇는 지름
export function mirrorP(i = 0, j = 3) {
  const a = SATS[i], b = SATS[j], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
  const u = ((P[0] - a.x) * dx + (P[1] - a.y) * dy) / L2, fx = a.x + u * dx, fy = a.y + u * dy;
  return [2 * fx - P[0], 2 * fy - P[1]];
}

// 신호 앞면: 위성 k 가 화면 시각 e 에 낸 앞면의 반지름(km) = (t − e) × C / SLOW. 앞면은 PERIOD 마다 하나.
// phase[k] = 그 위성의 앞면이 휴대전화에 닿는 시각의 기준(첫 장면의 '잡는 시각'에서 거꾸로 정함 — 한 시계).
export const ACQ_HOOK = [0.30, 0.70, 1.10, 1.50];                    // 결과 먼저: 위성 하나씩 잡는 시각(앞면이 닿는 순간)
export const phase = SATS.map((_, k) => ACQ_HOOK[k] - travelScreen(k));   // 앞면을 낸 화면 시각(mod PERIOD)
const mod = (a, n) => ((a % n) + n) % n;
/** t 에 하늘에 떠 있는 위성 k 의 앞면 반지름들(km) — 휴대전화보다 조금 더 멀리까지 */
export function fronts(k, t, maxKm = dist(k) * 1.6) {
  const out = [], e0 = phase[k] + Math.floor((t - phase[k]) / PERIOD) * PERIOD;
  for (let e = e0; ; e -= PERIOD) { const r = (t - e) * C / SLOW; if (r > maxKm) break; if (r >= 0) out.push({r, e}); }
  return out;
}
/** 위성 k 의 앞면이 휴대전화에 닿는 시각 가운데 t 이상인 첫 시각 */
export function nextArrival(k, t) { const a0 = phase[k] + travelScreen(k); return a0 + Math.ceil((t - a0) / PERIOD - 1e-9) * PERIOD; }
/** [t0, t1) 사이에 위성 k 의 앞면이 닿는 시각들 */
export function arrivals(k, t0, t1) { const out = []; for (let a = nextArrival(k, t0); a < t1; a += PERIOD) out.push(a); return out; }

// 도시 장면(옆에서 본 거리): 1 m = CITY.s px, 휴대전화가 (540, CITY.gy)
export const CITY = {s: 7, gy: 1090, x0: 540};
// 위성 신호의 방향(도시 장면은 평면파): 각 위성의 휴대전화에서 본 올려본각
export const elev = k => { const dx = SATS[k].x - P[0], dy = SATS[k].y - P[1]; return Math.atan2(dy, dx); };   // 라디안(0 = 오른쪽 수평)
// 건물(m): 왼쪽·오른쪽 벽. 반사: 위성 D 의 직선 신호는 오른쪽 건물에 가리고, 왼쪽 건물 벽에 튕긴 신호가 닿는다
export const BLD = {left: {x0: -60, x1: -14, h: 55}, right: {x0: 16, x1: 70, h: 62}};
/** 반사로 늘어난 길(m): 왼쪽 벽(x = BLD.left.x1)에 튕겨 오는 길 − 직선 길. 평면파이므로 2 × 벽까지 거리 × cos(입사각) */
export function bounceExtra(k = 3) { const a = elev(k), dWall = 0 - BLD.left.x1; return 2 * dWall * Math.cos(a); }
// 오차 원 반지름(m, 설명용 모형 값 — 탁 트인 곳은 GPS.gov 의 스마트폰 약 4.9 m)
export const ERR = {open: 4.9, city: 30, wifi: 12, step: 0.35};      // step: 걸음마다 늘어나는 어림 오차(m, 모형 값)

// 시계 장면(휴대전화 둘레 확대): 1 km = INSET.s px
export const INSET = {s: 420, cx: 540, cy: 760, x0: 100, y0: 410, w: 880, h: 720};
/** 위성 k 의 '거리 조건' 선(확대 화면, 휴대전화 둘레): 시선 방향 u, 그 선은 P + b·u 를 지나고 u 에 수직 */
export function losUnit(k) { const dx = P[0] - SATS[k].x, dy = P[1] - SATS[k].y, L = Math.hypot(dx, dy); return [dx / L, dy / L]; }

// 실내 장면: 미리 만든 3차원 지도와 카메라 화면의 맞춘 점(설명 모형 — 회사가 밝힌 원리를 직접 그린 도식)
export const FEATS = [[-0.8, 0.55, 0], [-0.35, 0.82, 0], [0.25, 0.6, 0], [0.75, 0.85, 0], [-0.6, -0.1, 0], [0.05, 0.15, 0], [0.62, -0.05, 0], [-0.15, -0.45, 0], [0.45, -0.5, 0]];

// ------------------------------------------------------------------ 실행 계획(같은 시계)
export function plan(tl) {
  const S = id => tl.sentences.find(s => s.id === id), sc = id => tl.scenes.find(s => s.id === id);
  const word = (id, w) => { const s = S(id), tts = s.tts || s.text, i = tts.indexOf(w); if (i < 0) throw new Error(`no word ${w} in ${id}`); return s.chars[i].start; };
  const R = {};
  // hook: 결과 먼저(0.30·0.70·1.10·1.50 에 위성 하나씩 → 1.75 점) → 2.2~3.0 되감기 → s02 에서 다시 하나씩
  R.hook = {acq: ACQ_HOOK.slice(), fix: 1.75, rw0: 2.2, rw1: 3.0};
  const r0 = word('s02', '밖에') - 0.2;
  R.replay = {acq: [], fix: 0};
  let tt = r0; for (let k = 0; k < 4; k++) { tt = nextArrival(k, tt); R.replay.acq.push(tt); tt += 0.35; }
  R.replay.fix = Math.max(R.replay.acq[3] + 0.35, word('s02', '찍힙니다') - 0.1);
  // origin: 군용 수신기 → 1983 → 항로를 벗어남 → 민간 수신기
  R.mil = word('s03', '군용');
  R.year = word('s04', '천구백');
  R.plane0 = word('s04', '대한항공') - 0.2; R.plane1 = word('s04', '격추되자');
  R.civ = word('s04', '민간에');
  // essence: s05 방송, s06 위성 B 의 앞면 하나를 따라 잰다, s07 넷 모두
  R.cast = S('s05').start + 0.3;
  R.meas = nextArrival(1, S('s06').start + 0.5 + travelScreen(1));       // 이 앞면이 닿을 때 계기가 찍힌다
  R.measEmit = R.meas - travelScreen(1);
  R.allD = S('s07').start + 0.6;
  // spheres: A 의 공 → D 의 공(겉면이 만나는 원) → B 의 공(두 점) → 한 점
  R.sp1 = word('s08', '거리를') - 0.1; R.sp2 = word('s09', '둘이면'); R.ell = word('s09', '원으로') - 0.2;
  R.sp3 = word('s09', '셋이면'); R.two = word('s09', '두 점') ; R.drop = word('s10', '우주에'); R.one = word('s10', '땅');
  // clock: s11 두 시계, s12 앞면 하나(B), s13 휴대전화 시계 1 µs 늦음 → 선이 어긋남, s14 넷째 위성 → 시계 오차를 구함
  R.clk0 = S('s11').start;
  R.c12 = nextArrival(1, S('s12').start + 0.4 + travelScreen(1)); R.c12Emit = R.c12 - travelScreen(1);
  R.zoom0 = S('s13').start - 0.6; R.zoom1 = S('s13').start + 0.2;
  R.bias0 = word('s13', '백만분의') - 0.1; R.bias1 = word('s13', '삼백미터');
  R.fourth = word('s14', '넷째') - 0.1; R.solve0 = word('s14', '시계 오차') + 0.1; R.solve1 = Math.min(S('s14').end + 0.2, R.solve0 + 2.2);
  // city
  R.city0 = sc('city').start; R.open = S('s15').start + 0.3; R.rise0 = word('s15', '건물') - 0.6; R.rise1 = word('s15', '건물') + 0.8;
  R.block = word('s16', '가리거나') - 0.2; R.bounce = word('s16', '튕겨') - 0.1; R.grow1 = word('s16', '길게') + 0.4;
  R.wifi = word('s17', '와이파이') - 0.1; R.tower = word('s17', '기지국') - 0.1; R.wifiDone = S('s17').end;
  R.cut = word('s18', '끊기면') - 0.2; R.walk0 = word('s18', '걸음') - 0.1; R.walk1 = S('s18').end + 0.5;
  R.app0 = S('s19').start + 0.2; R.app1 = word('s19', '그립니다');
  // indoor: 지붕 → 3차원 지도 → 카메라 화면 → 맞춘 점 → 자리와 방향
  R.in0 = sc('indoor').start; R.map3 = word('s21', '로봇으로') - 0.1; R.cam = word('s21', '카메라') - 0.1;
  R.match0 = word('s21', '견주어') - 0.2; R.match1 = word('s21', '자리와') - 0.1; R.pose = word('s21', '방향을');
  // myth
  R.m0 = sc('myth').start; R.uplink = word('s22', '방송만') - 0.2; R.nothing = word('s22', '우리'); R.calc = word('s23', '스스로') - 0.3;
  R.mAcq = []; tt = word('s23', '받기만'); for (let k = 0; k < 4; k++) { tt = nextArrival(k, tt); R.mAcq.push(tt); tt += 0.3; }
  R.mFix = Math.max(R.mAcq[3] + 0.4, R.calc + 0.6);
  // close
  R.cAcq = []; tt = sc('close').start + 0.4; for (let k = 0; k < 4; k++) { tt = nextArrival(k, tt); R.cAcq.push(tt); tt += 0.3; }
  R.cFix = R.cAcq[3] + 0.4;
  return R;
}
