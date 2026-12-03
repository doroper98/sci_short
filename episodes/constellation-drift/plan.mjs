// 80 별자리는 수만 년 뒤 어떻게 변할까 — 같은 시계(PLAN.md 0·4·6절).
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). scenes_a.mjs 와 make_sound.mjs 가 이것만 읽는다.
//   const P = plan(tl);
//   const A = state(P, t);   // → null(작업자 B 의 장면) | {scene, years, speed(년/초), running, cam, sc(장면 계획)}
//   P.scenes[id].ev          // 장면의 사건 시각(이름표·고리·멈춤 — 화면과 소리가 같은 값을 쓴다)
//   sounds(P)                // → sound.json events
// 시각은 숫자로 박지 않고 타임라인의 문장·낱말 시각에서 계산한다(낱말은 tts 표기: 북두칠성 → 북두칠썽).
// 낱말을 찾지 못하면(대본이 바뀜) 문장 안의 비율로 대신하고 경고를 한 번 남긴다 — 경고가 보이면 낱말을 고친다.
import {CAMS, camMix, camZoom} from './sky.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;
const EASE = {
  e: q => { q = clamp(q); return q * q * (3 - 2 * q); },
  l: q => clamp(q),
  i: q => { q = clamp(q); return q * q; },
  o: q => { q = clamp(q); return 1 - (1 - q) ** 2; },
};
export const RUNNING = 800;   // 년/초 — 이보다 빠르면 '달리는 중'(큰 숫자가 +37,000년 꼴, 소리가 남)

/** 열쇠 [[t, v, ease?], …] — 다음 열쇠의 ease 로 넘어간다(기본 'e'). */
export function keyAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const a = keys[i - 1], b = keys[i], q = (t - a[0]) / Math.max(1e-9, b[0] - a[0]);
    return lerp(a[1], b[1], EASE[b[2] || 'e'](q));
  }
  return keys[keys.length - 1][1];
}
function camKeyAt(keys, t) {
  const C = k => (typeof k === 'string' ? CAMS[k] : k);
  if (t <= keys[0][0]) return C(keys[0][1]);
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const a = keys[i - 1], b = keys[i];
    return camMix(C(a[1]), C(b[1]), EASE[b[2] || 'e']((t - a[0]) / Math.max(1e-9, b[0] - a[0])));
  }
  return C(keys[keys.length - 1][1]);
}
/** 열쇠들을 시각 순으로 정리(같거나 거꾸로 된 시각은 조금 밀어 단조롭게). */
const mono = keys => { const out = []; for (const k of keys) { const t = out.length ? Math.max(k[0], out[out.length - 1][0] + 0.05) : k[0]; out.push([t, ...k.slice(1)]); } return out; };

export const SCENES_A = ['hook', 'origin', 'axis', 'future', 'close'];

export function plan(tl) {
  const warned = new Set();
  const S = id => tl.sentence(id), sc = id => tl.scene(id);
  /** 낱말 시작 시각(tts 표기). 못 찾으면 문장 안 비율 frac 로 대신. */
  const w = (id, word, frac = 0.5) => {
    try { return tl.wordStart(id, word); } catch (e) {
      const s = S(id); if (!warned.has(id + word)) { warned.add(id + word); console.warn(`[plan] ${id} 에서 낱말 "${word}" 를 찾지 못해 문장의 ${Math.round(frac * 100)}% 자리로 대신합니다`); }
      return lerp(s.start, s.end, frac);
    }
  };
  const out = {scenes: {}, list: [], duration: tl.duration};
  const add = o => { o.years = mono(o.years); o.cam = mono(o.cam); o.zoom = mono(o.zoom || [[o.t0, 1]]); out.scenes[o.id] = o; out.list.push(o); return o; };

  // ---- hook (s01): 결과 먼저 — 0 → +10만 년(2초), 멈춤, 물음의 말과 같이 지금으로 되감기, 천천히 다가감
  {
    const s = sc('hook');
    // 되감기는 물음의 말과 같이 간다: "북두칠성은 여전히 국자 모양의" 동안 천천히 돌아와 '별자리일까요' 에 지금의 국자가 된다
    const tBack = Math.max(4.4, Math.min(w('s01', '별자리일까요', 0.8), s.end - 1.2));
    add({id: 'hook', t0: s.start, t1: s.end,
      years: [[0, 0], [2.0, 100000], [2.6, 100000], [tBack, 0], [s.end, 0]],
      cam: [[0, 'dipperLow']], zoom: [[tBack, 1], [s.end, 1.12, 'l']],
      ev: {arrive: 2.0, back: tBack}});
  }
  // ---- origin (s02~s04)
  {
    const s = sc('origin'), s2 = S('s02'), s3 = S('s03'), s4 = S('s04');
    const z0 = camZoom(CAMS.dipperLow, 1.12);
    const a = s2.start + 0.2, d = Math.max(0.6, (s2.end - a) / 4);
    const tH = w('s03', '핼리는', 0.35), tB = w('s03', '발표했습니다', 0.9);
    const tArrow = s4.start + 0.2, tEach = w('s04', '별마다', 0.05), tGo = w('s04', '고유', 0.75);
    add({id: 'origin', t0: s.start, t1: s.end,
      years: [[s.start, 0], [a, 0], [a + d, -2000], [a + 2 * d, 0], [a + 3 * d, -2000], [a + 4 * d, 0],
        [tH + 0.15, 0], [tH + 1.0, -1850], [tH + 1.5, -1850], [Math.max(tH + 2.5, tB), 0], [s.end, 0]],
      cam: [[s.start, z0], [s2.start + 1.8, 'arc'], [s4.end + 0.1, 'arc'], [Math.max(s4.end + 0.6, s.end), 'dipper']],   // 끝: 다음 장면(depth)의 '지구에서 본 모습'과 같은 구도로
      zoom: [[s.start, 1], [s3.start, 1], [s4.end, 1.05, 'l'], [Math.max(s4.end + 0.6, s.end), 1]],
      ev: {old: a, halley: tH, loupe: tH + 0.15, rewound: tH + 1.0, replay: tH + 1.5, replayEnd: Math.max(tH + 2.5, tB), arrow: tArrow, each: tEach, proper: tGo}});
  }
  // ---- axis (s13~s14): 수천 년에는 모양 그대로(±2천 년) → 북쪽 하늘로 물러나 하늘의 북극이 원을 따라 움직임
  {
    const s = sc('axis'), s13 = S('s13'), s14 = S('s14');
    const tSky = Math.max(s13.start + 2.4, w('s13', '밤하늘이', 0.75) - 0.6), a = s13.start + 0.1, d = Math.max(0.5, (tSky - 0.2 - a) / 3);
    const tA = w('s14', '천천히', 0.3), tV = w('s14', '직녀성이', 0.7);
    add({id: 'axis', t0: s.start, t1: s.end,
      years: [[s.start, 0], [a, 0], [a + d, -2000], [a + 2 * d, 2000], [a + 3 * d, 0], [tA, 0], [tV, 12000], [s.end, 12000]],
      cam: [[s.start, 'dipper'], [tSky, 'dipper'], [tSky + 1.6, 'polar']],
      zoom: [[s.start, 1], [tSky, 1.03, 'l'], [tSky + 1.6, 1], [s.end, 1.04, 'l']],
      ev: {ghosts: a, sky: tSky, trails: tSky + 1.2, center: tSky + 1.5, polaris: tSky + 2.6, circle: Math.max(tSky + 3, tA - 0.8), turn: tA, vega: tV - 0.6, arrive: tV}});
  }
  // ---- future (s15~s19)
  {
    const s = sc('future'), s15 = S('s15'), s16 = S('s16'), s17 = S('s17'), s18 = S('s18'), s19 = S('s19');
    const t5 = w('s16', '다섯', 0.15), tY = w('s16', '양', 0.6);
    const t50 = w('s17', '오만', 0.1), tK = w('s17', '꺾이고', 0.45), t10 = w('s17', '십만', 0.6);
    const tHold = Math.max(t50 + 0.8, Math.min(tK + 0.6, t10 - 0.8));
    const tO = s18.start - 0.25, tOr = w('s18', '오리온자리는', 0.4);
    const oA = Math.max(tO + 0.8, tOr - 0.4), tD = s19.start - 0.3, tP = Math.max(s19.start + 1.6, w('s19', '올려다본', 0.4));
    add({id: 'future', t0: s.start, t1: s.end,
      years: [[s.start, 0], [t5, 0], [s16.end, 20000, 'i'], [t50, 50000, 'o'], [tHold, 50000], [t10, 100000],
        [oA, 100000], [oA + 1.6, 0], [oA + 2.4, 0], [oA + 4.0, 100000],
        [s19.start + 0.4, 100000], [tP, -100000], [s.end, -100000]],
      cam: [[s.start, 'polar'], [s.start + 1.4, 'dipper'], [tO, 'dipper'], [tO + 0.01, 'orion'], [tD, 'orion'], [tD + 0.01, 'dipper']],
      zoom: [[s.start, 1], [t5, 1], [s16.end, 1], [t10 + 0.5, 1], [tO, 1.03, 'l'], [tO + 0.01, 1], [tD, 1.04, 'l'], [tD + 0.01, 1], [tP, 1], [s.end, 1.05, 'l']],
      ev: {arrows: s.start + 1.0, five: t5, two: tY, fifty: t50, hold: tHold, hundred: t10, orion: tO, orionTag: tO + 0.6, orionGo: oA,
        dipper: tD, past: tP, s18: s18.start, s19: s19.start},
      swap: [[tO, 'orion'], [tD, 'big-dipper']]});
  }
  // ---- close (s20): 10만 년 전 → 지금(국자로 맞춰져 멈춤)
  {
    // '제각기 움직이는 별들을' 동안 별이 움직이고, '지금' 이라는 말에 지금의 국자로 맞춰져 멈춘다(말·그림·시계가 같은 때)
    const s = sc('close'), back = Math.max(s.start + 2.2, Math.min(w('s20', '지금', 0.6), s.end - 1.5));
    add({id: 'close', t0: s.start, t1: s.end,
      years: [[s.start, -100000], [back, 0], [s.end, 0]],
      cam: [[s.start, 'dipper'], [s.start + 1.6, 'dipperLow']], zoom: [[s.start, 1.05], [s.start + 1.6, 1], [s.end, 1.06, 'l']],
      ev: {now: back}});
  }
  return out;
}

export function sceneOf(P, t) {
  for (const s of P.list) if (t >= s.t0 && t < s.t1) return s;
  const last = P.list[P.list.length - 1];
  return t >= last.t1 && last.t1 >= P.duration - 1e-6 ? last : null;
}
/** 영상 시각 t 의 하늘 상태. scene 을 주면 그 장면의 열쇠로(장면 밖 시각도 끝 값으로). */
export function state(P, t, id = null) {
  const sc = id ? P.scenes[id] : sceneOf(P, t); if (!sc) return null;
  const years = keyAt(sc.years, t), dt = 1 / 60, speed = (keyAt(sc.years, t + dt) - keyAt(sc.years, t - dt)) / (2 * dt);
  const cam = camZoom(camKeyAt(sc.cam, t), keyAt(sc.zoom, t));
  let view = 'big-dipper';
  if (sc.swap) for (const [ts, v] of sc.swap) if (t >= ts) view = v;
  return {scene: sc.id, sc, years, speed, running: Math.abs(speed) > RUNNING, cam, view};
}
/** 화면 전환(창 안 겹쳐 넘김) — 마지막 바꿈에서 지난 정도 0..1(0.5초). */
export function swapK(sc, t, dur = 0.5) {
  if (!sc.swap) return {k: 1, from: null};
  let last = null, prev = 'big-dipper';
  for (const [ts, v] of sc.swap) if (t >= ts) { if (last) prev = last[1]; last = [ts, v]; }
  if (!last) return {k: 1, from: null};
  const k = clamp((t - last[0]) / dur);
  return {k, from: k < 1 ? prev : null, at: last[0]};
}

// ---------------------------------------------------------------- 소리(PLAN 6절) — 기본음 700 Hz 아래, 음악 없음
const r3 = x => Math.round(x * 1000) / 1000;
export function sounds(P) {
  const ev = [], add = (id, at, kind, params, means) => { if (at != null && at >= 0 && at < P.duration) ev.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, means, freq = 300, gain = -29) => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const stop = (id, at, means, freq = 196) => add(id, at, 'tone', {freq, dur: 0.35, wave: 'sine', attack: 0.01, decay: 0.3, harmonics: [1, 0.25], gain_db: -26}, means);
  for (const sc of P.list) {
    // 시간이 달리는 구간 → chirp(높이 = |years|: 지금 160 Hz → 10만 년 420 Hz, 크기 = 빠르기) + 1만 년 눈금마다 낮은 tick
    const dt = 1 / 30; let run = null, n = 0;
    const flush = () => {
      if (!run || run.pts.length < 4) { run = null; return; }
      const t0 = run.t0; add(`${sc.id}_run${n++}`, t0, 'chirp', {points: run.pts.map(([t, f, a]) => [r3(t - t0), f, a]), harmonics: [1, 0.3], gain_db: -25},
        '시간이 달림 — 높이는 지금에서 얼마나 먼가(|년|), 크기는 달리는 빠르기(화면의 시간 자 표식과 같은 시각)');
      run = null;
    };
    let prevY = keyAt(sc.years, sc.t0);
    for (let t = sc.t0; t < sc.t1; t += dt) {
      const y = keyAt(sc.years, t), v = Math.abs((keyAt(sc.years, t + dt / 2) - keyAt(sc.years, t - dt / 2)) / dt);
      if (v > 300) {
        if (!run) run = {t0: t, pts: []};
        run.pts.push([t, Math.round(160 + 260 * Math.min(1, Math.abs(y) / 100000)), Math.round((v < 3000 ? 0.12 + 0.18 * v / 3000 : 0.3 + 0.7 * Math.min(1, v / 60000)) * 1000) / 1000]);
      } else if (run) { run.pts.push([t, run.pts[run.pts.length - 1][1], 0]); flush(); }
      const k0 = Math.floor(prevY / 10000), k1 = Math.floor(y / 10000);
      if (k0 !== k1) { const mark = Math.max(k0, k1) * 10000; if (mark !== 0) tick(`${sc.id}_mark${r3(t)}`, t, `시간 자의 ${Math.abs(mark / 10000)}만 년 눈금을 지남`, 180, -30); else tick(`${sc.id}_now${r3(t)}`, t, "시간 자의 '지금'을 지남", 262, -27); }
      prevY = y;
    }
    flush();
  }
  const E = id => P.scenes[id].ev;
  stop('h_arrive', E('hook').arrive, '10만 년 뒤에 도착(멈춤)');
  stop('h_back', E('hook').back, '지금으로 돌아옴', 220);
  tick('o_ring', E('origin').halley, '아르크투루스의 추적 고리', 330);
  stop('o_replayEnd', E('origin').replayEnd, '1,850년의 자취가 지금 자리에 닿음', 220);
  tick('o_arrow', E('origin').arrow, '아르크투루스의 화살표가 자람', 300);
  tick('o_proper', E('origin').proper, "이름표 '고유 운동'", 330);
  tick('a_sky', E('axis').sky, '북쪽 하늘로 물러남', 250);
  tick('a_center', E('axis').center, "밤하늘이 도는 중심(이름표)", 330);
  stop('a_arrive', E('axis').arrive, '하늘의 북극이 직녀성 곁에 닿음', 220);
  tick('f_arrows', E('future').arrows, '일곱 별의 화살표', 300);
  tick('f_five', E('future').five, '함께 가는 다섯의 고리', 330);
  tick('f_two', E('future').two, '두베·알카이드의 고리', 300);
  stop('f_fifty', E('future').fifty, '5만 년 뒤에 도착(멈춤 — 다른 소리 비움)');
  stop('f_hundred', E('future').hundred, '10만 년 뒤에 도착', 175);
  stop('f_past', E('future').past, '10만 년 전에 도착', 165);
  stop('z_now', E('close').now, '지금의 국자로 돌아옴', 220);
  // 핵심 비교(5만 년 멈춤, 오리온) 동안에는 tick 을 비운다
  const f = E('future'), quiet = [[f.fifty + 0.05, f.hold], [f.orion, f.orionGo]];
  return ev.filter(e => !(e.kind === 'tick' && quiet.some(([a, b]) => e.at > a && e.at < b))).sort((a, b) => a.at - b.at);
}
