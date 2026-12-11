// 98 우주 사진의 색 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
// 낱말 시각은 tts 표기로 찾는다(넘께·발끼·일쪼·여덜·불께·측정깝쓸 — 2026-12-11 대본 검수).
// 소리 사건의 시각은 여기의 화면 사건 시각 그대로다(손으로 따로 적지 않는다).
import * as Mdl from './model.mjs';

let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), SC = id => tl.scene(id);
  const p = {};
  // ---- hook: 결과 먼저 — 합성 판이 흑백 판 다섯으로 갈라지고, 색이 입혀져 다시 겹친다 ----------------
  p.split = [0.2, 1.0];
  p.hookTint = [1.10, 1.30, 1.50, 1.70, 1.90];
  p.merge = [2.30, 3.10];
  p.morph = [S('s01').end + 0.1, S('s01').end + 0.9];
  // ---- release ------------------------------------------------------------------------------------
  p.rel0 = SC('release').start;
  p.roman = w('s02', '로먼');
  const tile0 = p.rel0 + 0.5, tile1 = Math.min(w('s02', '공개했습니다'), S('s02').end - 0.4);
  p.tiles = Array.from({length: 28}, (_, i) => tile0 + (tile1 - tile0) * i / 27);   // 칸 28개(7 × 4), 한 줄씩
  p.rowTicks = [0, 7, 14, 21].map(i => p.tiles[i]);
  p.galaxy = w('s03', '우리은하'); p.pix = w('s03', '백억');
  p.scan = [w('s03', '별이'), S('s03').end - 0.1];
  // ---- detector -----------------------------------------------------------------------------------
  p.det0 = SC('detector').start; p.zoom = [p.det0 + 0.1, p.det0 + 1.0];
  p.photons0 = p.zoom[1]; p.photons1 = w('s05', '흑백입니다');
  p.bigN = w('s05', '큰'), p.smallN = w('s05', '작은');
  p.toGray = [w('s05', '흑백입니다'), w('s05', '흑백입니다', 0.8)];
  // ---- essence ------------------------------------------------------------------------------------
  p.ess0 = SC('essence').start;
  p.essFan = [w('s06', '필터마다'), w('s06', '필터마다', 0.7)];
  p.essTint = Mdl.USED.map((_, i) => w('s06', '사람이') + 0.25 * i);
  { const m0 = Math.max(w('s06', '입힌'), p.essTint[4] + 0.35); p.essMerge = [m0, m0 + 1.0]; }
  // ---- filters ------------------------------------------------------------------------------------
  p.fil0 = SC('filters').start;
  p.pass = w('s07', '지나가');
  const f0 = w('s07', '필터를'), f1 = w('s08', '바꿔'), f2 = S('s08').end - 0.6;
  p.fSw = [f0, f1, f1 + (f2 - f1) / 3, f1 + 2 * (f2 - f1) / 3, f2];   // 판이 바뀌는 시각(F062 → F213)
  p.fBar = p.fSw.map((t, i) => i === 0 ? w('s07', '생깁니다') : t + 0.45);
  // ---- infrared -----------------------------------------------------------------------------------
  p.ir0 = SC('infrared').start;
  p.eye = w('s09', '눈은'); p.longer = w('s09', '긴'); p.roman2 = w('s09', '로먼은'); p.upTo = w('s09', '삼마이크로미터까지');
  const b0 = S('s10').start - 0.5, b1 = w('s10', '일곱');
  p.bands8 = Mdl.FILTERS.map((_, i) => b0 + (b1 - b0) * i / 8);
  p.seven = b1; p.ir = w('s10', '적외선을');
  // ---- assign -------------------------------------------------------------------------------------
  p.as0 = SC('assign').start; p.rule = w('s11', '규칙을');
  p.tintB = w('s12', '파랑'), p.tintG = w('s12', '초록'), p.tintR = w('s12', '빨강을');
  p.asTint = {F062: p.tintB, F106: p.tintB + 0.2, F158: p.tintG, F184: p.tintR, F213: p.tintR + 0.2};
  p.asMerge = [w('s13', '무지개'), w('s13', '무지개', 0.9)];
  p.rep = w('s13', '대신');
  // ---- dust ---------------------------------------------------------------------------------------
  p.du0 = SC('dust').start; p.dustOn = w('s14', '먼지가'); p.short = w('s14', '짧은');
  p.a2Track = [w('s14', '먼지는'), w('s14', '가립니다')];          // 0 → 추적 별의 소광
  p.blue = w('s15', '파랑'), p.red = w('s15', '빨강');
  p.a2More = [w('s15', '먼지를'), w('s15', '불께', 0.3)];           // 추적 별의 소광 → 가장 두꺼운 곳(a2 = A2_THICK)
  p.thick = p.a2More[1];
  // ---- eye ----------------------------------------------------------------------------------------
  p.ey0 = SC('eye').start; p.curve = [w('s16', '한가운데에서'), w('s16', '일쪼')];
  p.trillion = w('s16', '일쪼'); p.longest = w('s17', '가장'); p.tenth = w('s17', '열');
  p.wipe = [w('s18', '맨눈으로는'), w('s18', '어두운', 0.6)];
  // ---- phone --------------------------------------------------------------------------------------
  p.ph0 = SC('phone').start; p.measure = w('s19', '측정깝쓸'); p.toColor = w('s19', '옮긴');
  p.phone = w('s20', '휴대전화'); p.zoomV = [p.phone, p.phone + 1.2];
  p.phR = w('s20', '빨강'), p.phG = w('s20', '초록'), p.phB = w('s20', '파랑');
  p.cones = w('s21', '세'); p.similar = w('s21', '비슷하게');
  // ---- close --------------------------------------------------------------------------------------
  p.cl0 = SC('close').start; p.clFan = [p.cl0 + 0.1, p.cl0 + 0.8];
  p.clTint = Mdl.USED.map((_, i) => w('s22', '사람이') + 0.25 * i);
  { const m0 = Math.max(w('s22', '입힌'), p.clTint[4] + 0.35); p.clMerge = [m0, m0 + 1.0]; }
  p.end = tl.duration;
  p.photons = photonSchedule(p.photons0, p.photons1);
  CACHE = {tl, p};
  return p;
}

// ---- 검출기 격자: 추적 별 둘레 8 × 5 픽셀(F213 판에서 3 × 3 화소씩 모은 값 = 빛의 세기) ----------------
export const GRID = {cols: 8, rows: 5, step: 4};
export const GRID_VALS = (() => {
  const P = Mdl.RAW.P.F213, cx = Math.round(Mdl.TRACK.u * Mdl.PW), cy = Math.round(Mdl.TRACK.v * Mdl.PH), out = [];
  for (let j = 0; j < GRID.rows; j++) for (let i = 0; i < GRID.cols; i++) {
    const x0 = cx + (i - GRID.cols / 2) * GRID.step, y0 = cy + (j - GRID.rows / 2) * GRID.step;
    let s = 0; for (let y = 0; y < GRID.step; y++) for (let x = 0; x < GRID.step; x++) s += P[(y0 + y) * Mdl.PW + x0 + x];
    out.push(s / (GRID.step * GRID.step));
  }
  return out;
})();
export const GRID_SRC = (() => {   // 같은 자리의 판 좌표(흑백 판 잘라 보기용)
  const cx = Math.round(Mdl.TRACK.u * Mdl.PW), cy = Math.round(Mdl.TRACK.v * Mdl.PH);
  return [cx - GRID.cols / 2 * GRID.step, cy - GRID.rows / 2 * GRID.step, GRID.cols * GRID.step, GRID.rows * GRID.step];
})();
export const PIX_A = GRID_VALS.indexOf(Math.max(...GRID_VALS));     // 별이 있는 픽셀
let PIX_B_ = null;                                                     // 가장 어두운 픽셀(끝까지 센 수가 가장 작은 것)
export const pixB = p => { if (PIX_B_ == null) { const f = GRID_VALS.map((_, k) => countAt(p, k, p.photons1)); PIX_B_ = f.indexOf(Math.min(...f)); } return PIX_B_; };
/** 빛 알갱이 도착(픽셀마다 세기에 비례하는 포아송 — 씨앗 고정). 가장 밝은 픽셀은 초당 RMAX 개. */
const RMAX = 9, FLIGHT = 0.35;
function photonSchedule(t0, t1) {
  const r = Mdl.rng(4242), mx = Math.max(...GRID_VALS), out = [];
  GRID_VALS.forEach((v, k) => {
    const rate = RMAX * v / mx; if (rate <= 0) return;
    let t = t0;
    for (;;) { t += -Math.log(1 - r()) / rate; if (t > t1) break; out.push({k, land: t, start: t - FLIGHT, dx: (r() - 0.5) * 0.5}); }
  });
  return out.sort((a, b) => a.land - b.land);
}
export const FLIGHT_SEC = FLIGHT;
/** 픽셀 k 가 시각 t 까지 센 수. */
export const countAt = (p, k, t) => { let n = 0; for (const e of p.photons) { if (e.land > t) break; if (e.k === k) n++; } return n; };

/** 소리 사건(설명용 합성음, 기본음 700 Hz 아래). 장면 코드의 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const fq = [560, 500, 440, 380, 330];     // 파장 순서(짧은 → 긴)를 높은 → 낮은 음으로
  add('hook_split', p.split[0], 'whoosh', {dur: 0.7, gain_db: -24, f_start: 260, f_end: 520}, '합성 판이 흑백 판 다섯으로 갈라짐');
  p.hookTint.forEach((t, i) => add('hook_tint_' + (i + 1), t, 'tick', {freq: fq[i], decay: 0.06, gain_db: -23}, `${Mdl.USED[i]} 판에 색이 입혀짐`));
  add('hook_merge', p.merge[1], 'swell', {freqs: [262, 330, 392], dur: 1.2, gain_db: -22}, '색 입힌 판 다섯이 겹쳐 합성 판');
  p.rowTicks.forEach((t, i) => add('tile_row_' + (i + 1), t, 'tick', {freq: 420 + 30 * i, decay: 0.05, gain_db: -25, repeat: 7, interval: +((p.tiles[1] - p.tiles[0]).toFixed(3))}, '모자이크 칸이 하나씩 찍힘(한 줄 일곱 칸)'));
  add('scan', p.scan[0], 'whoosh', {dur: Math.min(2.5, p.scan[1] - p.scan[0]), gain_db: -27, f_start: 200, f_end: 400}, '별을 세는 줄이 지나감');
  const A = p.photons.filter(e => e.k === PIX_A).slice(0, 10);
  A.forEach((e, i) => add('photon_a_' + (i + 1), e.land, 'tick', {freq: 600, decay: 0.03, gain_db: -27}, '별 픽셀에 빛 알갱이가 떨어져 수가 하나 오름'));
  add('to_gray', p.toGray[0], 'tone', {freq: 220, dur: 0.6, gain_db: -25}, '수가 회색 밝기가 됨');
  add('ess_fan', p.essFan[0], 'whoosh', {dur: 0.6, gain_db: -26, f_start: 240, f_end: 480}, '흑백 판 다섯이 펼쳐짐');
  p.essTint.forEach((t, i) => add('ess_tint_' + (i + 1), t, 'tick', {freq: fq[i], decay: 0.06, gain_db: -24}, `${Mdl.USED[i]} 판에 색`));
  add('ess_merge', p.essMerge[1], 'swell', {freqs: [262, 330, 392], dur: 1.1, gain_db: -23}, '겹쳐 합성 판');
  p.fSw.forEach((t, i) => add('filter_' + Mdl.USED[i], t, 'tick', {freq: fq[i], decay: 0.07, gain_db: -22}, `필터 ${Mdl.USED[i]} 를 끼움 — 흑백 판 한 장`));
  p.bands8.forEach((t, i) => add('band_' + Mdl.FILTERS[i].name, t, 'tick', {freq: 360 + 25 * i, decay: 0.04, gain_db: -26}, `로먼 필터 ${Mdl.FILTERS[i].name} 띠가 놓임`));
  add('tint_B', p.tintB, 'tone', {freq: 392, dur: 0.45, gain_db: -23}, '짧은 파장 두 장에 파랑');
  add('tint_G', p.tintG, 'tone', {freq: 330, dur: 0.45, gain_db: -23}, '가운데 한 장에 초록');
  add('tint_R', p.tintR, 'tone', {freq: 262, dur: 0.45, gain_db: -23}, '긴 파장 두 장에 빨강');
  add('as_merge', p.asMerge[1], 'swell', {freqs: [262, 330, 392], dur: 1.2, gain_db: -23}, '겹쳐 대표색 사진');
  add('dust_on', p.dustOn, 'noise', {dur: 1.0, gain_db: -30, low: 120, high: 600}, '먼지가 별 앞에 깔림');
  add('dust_thick', p.thick, 'tone', {freq: 147, dur: 0.8, glide_to: 110, gain_db: -24}, '가장 두꺼운 먼지 — 빨강 판에서도 어두움');
  add('eye_block', p.trillion, 'tone', {freq: 220, dur: 0.9, glide_to: 98, gain_db: -22}, '보이는 빛은 1조 가운데 하나만 닿음');
  add('ir_pass', p.tenth, 'tick', {freq: 440, decay: 0.08, gain_db: -23}, '가장 긴 적외선은 열 가운데 하나 닿음');
  add('wipe', p.wipe[0], 'whoosh', {dur: Math.min(1.6, p.wipe[1] - p.wipe[0]), gain_db: -27, f_start: 300, f_end: 150}, '로먼 그림 → 맨눈 그림');
  add('measure', p.toColor, 'tick', {freq: 500, decay: 0.07, gain_db: -24, repeat: 2, interval: 0.14}, '다섯 값 → 색 하나');
  add('ph_R', p.phR, 'tone', {freq: 262, dur: 0.35, gain_db: -25}, '휴대전화 빨강 필터');
  add('ph_G', p.phG, 'tone', {freq: 330, dur: 0.35, gain_db: -25}, '휴대전화 초록 필터');
  add('ph_B', p.phB, 'tone', {freq: 392, dur: 0.35, gain_db: -25}, '휴대전화 파랑 필터');
  add('cones', p.cones, 'tick', {freq: 360, decay: 0.06, gain_db: -25, repeat: 3, interval: 0.16}, '눈의 세 세포 곡선');
  p.clTint.forEach((t, i) => add('cl_tint_' + (i + 1), t, 'tick', {freq: fq[i], decay: 0.06, gain_db: -25}, `${Mdl.USED[i]} 판에 색`));
  add('cl_merge', p.clMerge[1], 'swell', {freqs: [262, 392], dur: 1.2, gain_db: -23}, '겹쳐 합성 판');
  return ev;
}
