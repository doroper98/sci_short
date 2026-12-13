// 59 3D 프린터 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(쓰리디 · 이센티미터 · 천구백팔씹사년 · 영 쩜 이 · 이백도로 · 사십오도보다 · 층쑤가 · 손빠닥만 — 대본의 tts).
// 층 수(몇 장 쌓였나)는 시각의 함수 하나(layersAt)로만 정한다 — 화면의 물건·노즐 높이·층 계기·층 틱 소리가 같은 값을 쓴다.
import * as M from './model.mjs';
let CACHE = null;

export const FF = {t0: 0.0, t1: 1.8, hold: 2.3, back: 3.2};   // hook: 빨리 감기 0 → 100층(0 ~ 1.8 s), 되감기(2.3 ~ 3.2 s)
export const TIME = {h03: M.printTime(0.3), h02: M.printTime(0.2), h01: M.printTime(0.1), palm: M.printTime(0.2, 5)};

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    first: [FF.back + 0.4, S('s02').start - 0.2],                     // hook 끝: 되감은 뒤 첫 층을 긋기 시작
    // origin
    o2: S('s02').start, o2Cut: w('s02', '깎아'), o2Mold: w('s02', '녹인'), o2Pour: w('s02', '부어'), o2Set: w('s02', '굳히는'),
    o3: S('s03').start, o3Year: w('s03', '천구백팔씹년대'), o3Rev: w('s03', '반대로'), o3Stack: w('s03', '한 장씩'), o3Name: w('s03', '적층'),
    o4: S('s04').start, o4Year: w('s04', '천구백팔씹사년'), o4Hull: w('s04', '척 헐'), o4Uv: w('s04', '자외선에'), o4Patent: w('s04', '특허를'),
    o5: S('s05').start, o5Year: w('s05', '천구백팔씹구년'), o5Crump: w('s05', '스콧'), o5Melt: w('s05', '녹인'), o5Patent: w('s05', '특허를'),
    o6: S('s06').start, o6Year: w('s06', '이천구년'), o6End: w('s06', '끝난'), o6Home: w('s06', '집에서'), o6Fast: w('s06', '빠르게'),
    // essence
    e7: S('s07').start, e7Solid: w('s07', '입체를'), e7Cut: w('s07', '잘라'), e7Up: w('s07', '아래부터'), e7End: S('s07').end,
    e8: S('s08').start, e8Hard: w('s08', '어려운'), e8Plane: w('s08', '평면에'), e8Line: w('s08', '선을'), e8Repeat: w('s08', '되풀이가'),
    // slice
    s9: S('s09').start, s9Slicer: w('s09', '슬라이서라는'), s9Model: w('s09', '이센티미터의'), s9Thick: w('s09', '영 쩜 이'), s9Cut: w('s09', '백 장으로'),
    s10: S('s10').start, s10Path: w('s10', '경로도'), s10End: S('s10').end,
    // extrude
    x11: S('s11').start, x11Fil: w('s11', '일 쩜 칠오'), x11Name: w('s11', '필라멘트입니다'),
    x12: S('s12').start, x12Gear: w('s12', '톱니바퀴가'), x12Push: w('s12', '밀어'), x12Temp: w('s12', '이백도로'), x12Melt: w('s12', '녹습니다'),
    x13: S('s13').start, x13Hole: w('s13', '영 쩜 사'), x13Out: w('s13', '나와'), x13Flat: w('s13', '납작하게'), x13Line: w('s13', '가는'),
    x14: S('s14').start, x14Vol: w('s14', '부피는'), x14In: w('s14', '일 밀리미터'), x14Out: w('s14', '삼십'), x14End: S('s14').end,
    // layer
    l15: S('s15').start, l15Move: w('s15', '앞뒤'), l15Hot: w('s15', '뜨거운'), l15Below: w('s15', '아래층'), l15Warm: w('s15', '다시'), l15Bond: w('s15', '엉겨'),
    l16: S('s16').start, l16Wall: w('s16', '바깥'), l16Inside: w('s16', '속은'), l16Grid: w('s16', '성긴'), l16End: S('s16').end,
    l17: S('s17').start, l17Done: w('s17', '한 층이'), l17Up: w('s17', '올라가고'), l17Hundred: w('s17', '백 번'), l17End: S('s17').end,
    // support
    u18: S('s18').start, u18Air: w('s18', '허공으로'), u18Below: w('s18', '아래층이'), u18Sag: w('s18', '처집니다'),
    u19: S('s19').start, u19Deg: w('s19', '사십오도보다'), u19Lean: w('s19', '눕는'), u19Later: w('s19', '나중에'), u19Sup: w('s19', '받침을'), u19End: S('s19').end,
    // compare
    c20: S('s20').start, c20Thin: w('s20', '영 쩜 일'), c20Step: w('s20', '계단이'), c20Count: w('s20', '층쑤가'), c20Long: w('s20', '오래'),
    c21: S('s21').start, c21Line: w('s21', '선을'), c21Palm: w('s21', '손빠닥만'), c21Hours: w('s21', '몇 시간이'),
    // other
    r22: S('s22').start, r22Uv: w('s22', '빛을'), r22Same: w('s22', '한 층씩'),
    r23: S('s23').start, r23Powder: w('s23', '금속'), r23Laser: w('s23', '레이저로'), r23Rocket: w('s23', '로켓'),
    // close
    z24: S('s24').start, end: tl.duration,
  };
  // 층 진행(층 수, 실수) — 장면마다 구간 [시각, 층] 의 꺾은선. 화면·계기·소리가 모두 이것을 쓴다.
  // hook 빨리 감기: 화면 0 ~ 1.8 s = 모형의 실제 0 ~ 약 20분(같은 배율). 층 경계마다 점 하나 — 층마다 다른 시간(model.printTime)을 그대로 따른다.
  const c02 = TIME.h02.cumulative, tot02 = TIME.h02.seconds;
  const ff = [[FF.t0, 0], ...c02.map((c, k) => [FF.t0 + (FF.t1 - FF.t0) * c / tot02, k + 1])];
  p.track = {
    hook: ff.concat([[FF.hold, 100], [FF.back, 0], [p.first[0], 0], [p.first[1], 1]]),
    layer17: [[p.l17, 14.2], [p.l17Up, 15], [p.l17Hundred, 17], [p.l17End + 0.9, 100]],
    // s18: 52 → 58층(깃 바로 아래) · s19 '나중에'에서 받침이 시작되는 24층으로 되감아, 받침과 함께 64층까지 다시 쌓음
    support: [[p.u18, 52], [p.u18Air + 0.4, 58], [p.u19Later - 0.35, 58], [p.u19Later, 24], [p.u19End, 64], [p.u19End + 2, 64]],
  };
  p.supOn = p.u19Later - 0.05;               // 이 시각부터 받침을 그림(되감은 뒤)
  p.supOff = p.u19End + 0.1;                 // 받침을 떼어 냄(다 쌓은 뒤)
  // 층 틱 — 층이 하나 끝날 때마다(소리와 화면의 계기가 같은 시각). 빨리 감기는 10층마다 한 번.
  // s17 은 17층까지 한 층마다, 그 뒤 빨리 감기는 5층마다. 받침 되감기 뒤 다시 쌓기는 4층마다.
  const L17 = p.track.layer17, SU = p.track.support;
  p.layerTicks = ticks(ff, 10).concat(ticks(L17.slice(0, 3), 1, 14), ticks(L17.slice(2), 5, 17),
    ticks(SU.slice(0, 2), 1, 52), ticks(SU.slice(3, 5), 4, 24));
  CACHE = {tl, p};
  return p;
}

/** 꺾은선 trk([[t, v], …]) 의 시각 t 값 */
export function at(trk, t) {
  if (t <= trk[0][0]) return trk[0][1];
  for (let i = 1; i < trk.length; i++) if (t <= trk[i][0]) { const [t0, v0] = trk[i - 1], [t1, v1] = trk[i]; return t1 === t0 ? v1 : v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
  return trk[trk.length - 1][1];
}
/** 꺾은선이 정수 층(every 의 배수)을 지나는 시각들(오르는 구간만) */
function ticks(trk, every = 1, from = 0) {
  const out = [];
  for (let i = 1; i < trk.length; i++) {
    const [t0, v0] = trk[i - 1], [t1, v1] = trk[i]; if (v1 <= v0) continue;
    for (let n = Math.ceil(v0 / every) * every; n <= v1; n += every) if (n > v0 && n > from) out.push({t: t0 + (t1 - t0) * (n - v0) / (v1 - v0), n});
  }
  return out;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // 층 틱: 층이 하나 끝나 노즐이 0.2 mm 올라가는 순간. 빨리 감기에서는 10층마다(같은 높이, 짧게).
  const hookTicks = p.layerTicks.filter(k => k.t < 3), restTicks = p.layerTicks.filter(k => k.t >= 3);
  hookTicks.forEach((k, i) => add('h_layer' + k.n, k.t, 'tick', {freq: 330 + i * 18, decay: 0.05, gain_db: -24}, `층 ${k.n} — 빨리 감기(10층마다 한 번, 층이 쌓일수록 조금 높게)`));
  add('h_back', 2.3, 'whoosh', {dur: 0.9, f_start: 520, f_end: 140, q: 1.2, gain_db: -26}, '되감기 — 층이 위에서부터 사라져 빈 판으로');
  add('h_first', p.first[0], 'tone', {freq: 147, dur: Math.max(0.5, p.first[1] - p.first[0]), gain_db: -32, attack: 0.2, release: 0.4}, '첫 층을 긋기 시작(노즐이 움직이는 동안 낮게)');
  add('o_cut', p.o2Cut, 'noise', {dur: 1.0, low: 200, high: 650, attack: 0.05, release: 0.3, gain_db: -28}, '깎아 내기 — 부스러기가 떨어짐');
  add('o_pour', p.o2Pour, 'whoosh', {dur: 0.9, f_start: 160, f_end: 420, q: 1.4, gain_db: -28}, '녹인 재료를 틀에 부음');
  add('o_stack', p.o3Stack, 'tick', {freq: 294, decay: 0.05, gain_db: -26, repeat: 8, interval: 0.12}, '층을 한 장씩 쌓음(장마다 한 번)');
  add('o_1984', p.o4Year, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '연표 1984');
  add('o_uv', p.o4Uv, 'tone', {freq: 262, dur: 0.8, gain_db: -30}, '자외선이 액체 표면을 그음');
  add('o_1989', p.o5Year, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '연표 1989');
  add('o_2009', p.o6Year, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '연표 2009 — 특허가 끝남');
  add('o_home', p.o6Home, 'tick', {freq: 330, decay: 0.05, gain_db: -28, repeat: 6, interval: 0.16}, '집에서 쓰는 프린터가 하나씩 늘어남');
  add('e_cut', p.e7Cut, 'tick', {freq: 349, decay: 0.04, gain_db: -27, repeat: 5, interval: 0.08}, '입체를 단면으로 자름');
  add('e_stack', p.e7Up, 'tick', {freq: 262, decay: 0.05, gain_db: -27, repeat: 10, interval: 0.11}, '단면을 아래부터 한 장씩 쌓음');
  add('e_line', p.e8Line, 'tone', {freq: 196, dur: 1.4, gain_db: -31, attack: 0.1, release: 0.3}, '평면에 선을 그음');
  add('s_cut', p.s9Cut, 'whoosh', {dur: 1.0, f_start: 180, f_end: 560, q: 2, gain_db: -28}, '모델을 층 100장으로 자르는 선이 아래에서 위로');
  add('s_path', p.s10Path, 'tone', {freq: 175, dur: Math.max(0.6, p.s10End - p.s10Path + 0.8), gain_db: -31, attack: 0.1, release: 0.3}, '한 층의 경로가 그려짐');
  add('x_gear', p.x12Push, 'tick', {freq: 220, decay: 0.03, gain_db: -28, repeat: 10, interval: 0.15}, '톱니바퀴가 줄을 밀어 넣음(이 하나 지날 때마다)');
  add('x_heat', p.x12Temp, 'tone', {freq: 147, dur: 1.0, glide_to: 220, gain_db: -30}, '노즐 온도 약 200 °C');
  add('x_out', p.x13Out, 'noise', {dur: 1.4, low: 150, high: 500, attack: 0.1, release: 0.4, gain_db: -32}, '녹은 플라스틱이 구멍으로 나와 판에 깔림');
  add('x_ratio', p.x14Out, 'tone', {freq: 196, dur: 0.6, glide_to: 392, gain_db: -27}, '줄 1 mm → 선 약 30 mm (같은 자)');
  add('l_bond', p.l15Warm, 'tone', {freq: 165, dur: 1.0, glide_to: 131, gain_db: -30}, '맞닿은 면이 다시 데워져 엉겨 붙음');
  add('l_wall', p.l16Wall, 'tone', {freq: 196, dur: 1.2, gain_db: -32, attack: 0.1, release: 0.3}, '바깥 벽을 그음');
  add('l_fill', p.l16Grid, 'tone', {freq: 247, dur: 1.2, gain_db: -32, attack: 0.1, release: 0.3}, '속 채움 격자를 그음');
  restTicks.forEach(k => add('t_layer' + k.n + '_' + Math.round(k.t * 10), k.t, 'tick', {freq: 294, decay: 0.04, gain_db: -28}, `층 ${k.n} 끝 — 노즐이 0.2 mm 올라감`));
  add('u_sag', p.u18Sag - 0.4, 'tone', {freq: 220, dur: 0.9, glide_to: 110, gain_db: -28}, '받침 없는 선이 처짐(내려가는 음)');
  add('u_back', p.u19Later - 0.35, 'whoosh', {dur: 0.4, f_start: 480, f_end: 160, q: 1.2, gain_db: -28}, '24층으로 되감음(받침이 시작되는 높이)');
  add('u_sup', p.supOn, 'tick', {freq: 262, decay: 0.08, gain_db: -27}, '받침을 함께 쌓기 시작');
  add('u_off', p.supOff, 'tick', {freq: 196, decay: 0.12, click: 0.6, gain_db: -24}, '받침을 떼어 냄');
  add('c_steps', p.c20Thin, 'tick', {freq: 294, decay: 0.04, gain_db: -29, repeat: 6, interval: 0.1}, '층 두께별 계단');
  add('c_time', p.c20Long, 'tone', {freq: 131, dur: 1.2, glide_to: 98, gain_db: -29}, '걸리는 시간 막대가 늘어남');
  add('c_palm', p.c21Hours, 'tone', {freq: 110, dur: 1.4, glide_to: 92, gain_db: -29}, '손바닥만 한 물건 — 몇 시간');
  add('r_uv', p.r22Uv, 'tone', {freq: 262, dur: 1.2, gain_db: -30, attack: 0.05, release: 0.3}, '자외선이 단면만 굳힘');
  add('r_laser', p.r23Laser, 'noise', {dur: 1.2, low: 300, high: 680, attack: 0.05, release: 0.3, gain_db: -32}, '레이저가 금속 가루를 녹임');
  add('z_end', p.z24 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
