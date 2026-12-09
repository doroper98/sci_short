// 95 쌍둥이자리 유성우 — 같은 시계(PLAN.md 3·4·7절). 작업자 A 의 장면(hook·name·radiant·year)의 사건 시각을 타임라인에서 한 번 계산한다.
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). scenes_a.mjs 와 make_sound.mjs 가 이것만 읽는다 — 화면과 소리가 같은 값.
// 시각은 숫자로 박지 않고 문장·낱말 시각(tts 표기)에서 계산한다. 낱말을 못 찾으면 문장 안의 비율로 대신하고 경고를 한 번 남긴다.
import * as M from './model.mjs';
import {ALL_TRAILS, keptAt, kstJ, PATH_KM, DUST_KM} from './sky.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;

// ---- 시간 배율 칩(PLAN 3절 표 그대로)
export const CHIP = {
  ff1h: '빨리 감기 · 1초에 1시간', ff6m: '빨리 감기 · 1초에 6분', real: '실제 빠르기', realGrain: '실제 빠르기 · 알갱이 크기는 과장', stack: '한 시간치를 겹쳐 그림', at23: '12월 14일 밤 11시쯤',
};

// ---- hook 의 하늘 시계: 20:30 KST 에서 흐른 하늘 시간(h). 0~2.4 s 1초에 1시간 → 0.4초 동안 줄어 → 2.8 s 뒤 1초에 6분.
export function hookH(t) {
  if (t <= 2.4) return Math.max(0, t);
  if (t <= 2.8) { const u = t - 2.4; return 2.4 + u - 0.9 * u * u / 0.8; }
  return 2.62 + 0.1 * (t - 2.8);
}
/** hook 의 지금 배율(화면 1초에 하늘 몇 시간) — 자취가 3프레임에 걸쳐 그어지게. */
export const hookRate = t => (t <= 2.4 ? 1 : t <= 2.8 ? 1 - 1.8 * (t - 2.4) / 0.8 : 0.1);
/** hookH 를 거꾸로(단조 증가): 하늘 시간 h 가 되는 영상 시각. */
function hookTimeOf(h) { let a = 0, b = 400; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (hookH(m) < h) a = m; else b = m; } return (a + b) / 2; }

// ---- 서울의 달넘이(모형): 12월 14일 18~24시에서 달의 고도가 0 아래로 가는 첫 때(KST 시)
export const MOONSET_KST = (M.firstDown(J => M.moonAlt(J), kstJ(18), kstJ(24)) - kstJ(0)) * 24;   // ≈ 21.88(21:53)

export function plan(tl) {
  const warned = new Set();
  const S = id => tl.sentence(id), sc = id => tl.scene(id);
  const w = (id, word, frac = 0.5) => {
    try { return tl.wordStart(id, word); } catch (e) {
      const s = S(id); if (!warned.has(id + word)) { warned.add(id + word); console.warn(`[plan] ${id} 에서 낱말 "${word}" 를 찾지 못해 문장의 ${Math.round(frac * 100)}% 자리로 대신합니다`); }
      return lerp(s.start, s.end, frac);
    }
  };
  const P = {scenes: {}, duration: tl.duration};

  // ---- hook (s01~s02): 밤이 깊어지며 복사점이 떠오르고, 한 점에서 퍼지는 별똥별이 쌓인다
  {
    const s = sc('hook'), s2 = S('s02');
    const hundred = w('s02', '백 개가', 0.2), point = w('s02', '한 점에서', 0.55);
    // 밝은 별똥별(등급 0.5 보다 밝은 것)이 하늘에 나타나는 영상 시각 — 소리(tick)와 같은 목록
    const bright = [];
    for (const m of ALL_TRAILS) {
      if (m.mag >= 0.5 || m.T < 0 || m.T > hookH(s.end) || !keptAt(m)) continue;
      bright.push({t: hookTimeOf(m.T), mag: m.mag});
    }
    bright.sort((a, b) => a.t - b.t);
    P.scenes.hook = {id: 'hook', t0: s.start, t1: s.end, hEnd: hookH(s.end),
      ev: {swell: 0.05, hundred, point, pointEnd: point + 0.6, linesOut: s2.end + 0.4, s2end: s2.end}, bright};
  }
  // ---- name (s03~s04): 하늘 멈춤(실제 빠르기) → 별똥별 하나, 돋보기 → 다시 흐르는 하늘 + 어원
  {
    const s = sc('name'), s3 = S('s03'), s4 = S('s04'), hEnd = P.scenes.hook.hEnd;
    const fall = w('s03', '떨어지는', 0.1), sand = w('s03', '모래알만', 0.45);
    const passes = []; for (let k = 0; fall + 2.4 * k < s4.start - 0.5; k++) passes.push(fall + 2.4 * k);
    P.scenes.name = {id: 'name', t0: s.start, t1: s.end, hEnd,
      ev: {fall, sand, s3: s3.start, s4: s4.start, rain: w('s04', '비처럼', 0.2), card: s4.start + 0.3,
        hz: [w('s04', '흐르는', 0.75), w('s04', '별의', 0.8), w('s04', '비입니다', 0.85)]}, passes, PASS: 0.8};
  }
  // ---- radiant (s16~s17): 옆에서 본 나란한 길 → 땅 위의 눈 → 쌍둥이자리
  {
    const s = sc('radiant'), s16 = S('s16'), s17 = S('s17');
    const far = w('s16', '멀리', 0.35), qEnd = far + 2.6;
    P.scenes.radiant = {id: 'radiant', t0: s.start, t1: s.end,
      ev: {parallel: w('s16', '나란히', 0.1), far, qEnd, rail: w('s16', '기찻길처럼', 0.45), point: Math.max(w('s16', '한 점에서', 0.6), qEnd),
        s16end: s16.end, s17: s17.start, gem: w('s17', '쌍둥이자리에', 0.1), name: w('s17', '이름이', 0.6)},
      headT0: s.start + 0.35, HEAD_GAP: 0.24, HEAD_DUR: PATH_KM / M.ENTRY.speed, DUST_DUR: DUST_KM / M.ENTRY.speed};   // 머리 26.9 km ÷ 35 km/s = 0.77 s, 그 앞의 알갱이 110 km ÷ 35 km/s = 3.1 s(실제 빠르기). 안내선 20개를 0.24 s 씩 돌아가며(한 길에 4.8 s 마다)
  }
  // ---- year (s18~s19): 12월 14일 19:00 → 23:00(1초에 1시간), 달이 짐, 절정 → 한 시간치 150개 → 도시의 하늘
  {
    const s = sc('year'), s18 = S('s18'), s19 = S('s19');
    const t0 = s18.start, stop = t0 + 4;
    const city = w('s19', '도시에서는', 0.3);
    P.scenes.year = {id: 'year', t0: s.start, t1: s.end,
      ev: {t0, stop, moonset: t0 + (MOONSET_KST - 19), peak: w('s18', '절쩡이고', 0.65), build: stop + 1.5, buildDur: 2.5,
        s19: s19.start, city, cityEnd: city + 1.6}};
  }
  return P;
}

// ---------------------------------------------------------------- 소리(PLAN 7절) — 기본음 700 Hz 아래(높은 tick 은 짧게), 음악 없음
const r3 = x => Math.round(x * 1000) / 1000;
export function sounds(P) {
  const ev = [], add = (id, at, kind, params, means) => { if (at != null && at >= 0 && at < P.duration) ev.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, means, freq = 520, gain = -28) => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const swell = (id, at, means, gain = -26, dur = 0.5) => add(id, at, 'swell', {freqs: [220, 330], dur, attack: 0.08, gain_db: gain}, means);
  const tone = (id, at, means, freq = 247, gain = -28) => add(id, at, 'tone', {freq, dur: 0.35, wave: 'sine', attack: 0.01, decay: 0.3, harmonics: [1, 0.25], gain_db: gain}, means);
  const chirp = (id, at, dur, f0, f1, means, gain = -29) => add(id, at, 'chirp', {points: [[0, f0, 0.0], [0.08, f0, 0.5], [r3(dur), f1, 0.5], [r3(dur + 0.05), f1, 0]], harmonics: [1, 0.3], gain_db: gain}, means);

  // hook
  const h = P.scenes.hook, he = h.ev;
  swell('a_h_night', he.swell, '밤이 깊어지기 시작함(땅이 내려가고 자취가 쌓임) — 첫 소리', -26, 0.9);
  let last = -9, n = 0;
  const perSec = new Map();
  for (const b of h.bright) {
    const sec = Math.floor(b.t), c = perSec.get(sec) || 0;
    if (b.t < 0.3 || c >= 3 || b.t - last < 0.12) continue;
    perSec.set(sec, c + 1); last = b.t;
    tick(`a_h_bright${++n}`, b.t, `밝은 별똥별(${b.mag.toFixed(1)}등급)이 하늘에 나타남`, 640, -30);
  }
  tone('a_h_point', he.point, '자취마다 되짚은 점선이 한 점(복사점)으로 모임', 247, -28);

  // name
  const nm = P.scenes.name, ne = nm.ev;
  nm.passes.forEach((t0, k) => chirp(`a_n_pass${k + 1}`, t0, nm.PASS, 520, 300, '별똥별 하나가 실제 빠르기로 그어짐(0.8초)', -31));
  swell('a_n_rain', ne.rain, '하늘이 다시 흐르고 겹친 자취가 돌아옴 — 비처럼', -30);
  ne.hz.forEach((t0, k) => tick(`a_n_hz${k + 1}`, t0, `어원 카드의 ${['流', '星', '雨'][k]} 칸이 밝아짐`, 440, -31));

  // radiant
  const r = P.scenes.radiant, re = r.ev;
  const quiet = [[re.far - 0.2, re.qEnd + 0.6]];   // 핵심 비교(눈이 옮겨 가는 동안) 둘레에서는 머리의 tick 을 비운다
  for (let j = 0, at = r.headT0; at < r.t1 - 0.3; j++, at = r.headT0 + j * r.HEAD_GAP) {
    if (quiet.some(([a, b]) => at > a && at < b)) continue;
    tick(`a_r_head${j + 1}`, at, '별똥별의 머리가 실제 빠르기로 달리기 시작', 600, -32);
  }
  chirp('a_r_eye', re.far, 2.6, 180, 330, '눈이 옆에서 땅 위로 옮겨 감 — 나란한 길이 한 점으로 모임', -29);
  tone('a_r_point', re.qEnd, '모든 길의 연장선이 한 점에 모임', 262, -27);
  tick('a_r_gem', re.gem, '쌍둥이자리 선이 그어지기 시작', 440, -29);

  // year
  const y = P.scenes.year, ye = y.ev;
  tone('a_y_moon', ye.moonset, '바늘이 달넘이를 지남 — 초승달이 짐', 165, -29);
  tick('a_y_peak', ye.peak, '절정 눈금(23시)이 나타남', 520, -29);
  swell('a_y_build', ye.build, '한 시간치 150개가 겹쳐 그려지기 시작', -31, 0.8);
  chirp('a_y_city', ye.city, 1.6, 330, 150, '손잡이가 어두운 곳 → 도시로 — 보이는 수가 150 → 14', -28);
  tick('a_y_end', ye.cityEnd, '손잡이가 도시에 닿음 — 약 14개', 360, -28);

  return ev.sort((a, b) => a.at - b.at);
}
