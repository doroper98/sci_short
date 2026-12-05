// 81 세차운동 — 같은 시계(PLAN.md 0·3-3·4·6절). 80번 plan.mjs 의 꼴 그대로.
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). scenes_a.mjs 와 make_sound.mjs 가 이것만 읽는다.
//   const P = plan(tl);
//   const A = state(P, t, id);   // → {scene, years, hours, speed(년/초), hspeed(시간/초), running, cam, sc}
//   P.scenes[id].ev              // 장면의 사건 시각(이름표·고리·멈춤 — 화면과 소리가 같은 값을 쓴다)
//   sounds(P)                    // → sound.json events(작업자 A 의 장면)
// 시각은 숫자로 박지 않고 타임라인의 문장·낱말 시각에서 계산한다(낱말은 tts 표기: 150 → 백오십, 실제 → 실쩨).
// 낱말을 찾지 못하면(대본이 바뀜) 문장 안의 비율로 대신하고 경고를 한 번 남긴다 — 경고가 보이면 낱말을 고친다.
import {CAMS, camMix, camZoom, turnDist, DATA, HIP, equinoxLon} from './sky.mjs';
import * as M from './model.mjs';
import * as PR from './prec.mjs';
import {MORPH} from './kit.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;
const EASE = {
  e: q => { q = clamp(q); return q * q * (3 - 2 * q); },
  l: q => clamp(q),
  i: q => { q = clamp(q); return q * q; },
  o: q => { q = clamp(q); return 1 - (1 - q) ** 2; },
};
export const RUNNING = 300;   // 년/초 — 이보다 빠르면 '달리는 중'(큰 숫자가 +7,300년 꼴, 소리가 남)
export const DAY = PR.SIDEREAL_DAY_HR;   // 별이 한 바퀴 도는 시간(항성시) — 이만큼 돌면 하늘이 제자리로 돌아온다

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

export const SCENES_A = ['hook', 'sky', 'origin', 'poles', 'zodiac', 'close'];
/** 스피카와 추분점 사이의 각(도, J2000 황경 차: 음수 = 스피카가 서쪽). 모형값 −7.99(−2,280) · −5.88(−2,129) · +23.84(0). */
const SPICA = DATA.byHip.get(HIP.spica);
export const spicaGap = years => {
  const d = PR.eclOf(M.at(SPICA, years).unit).lon - equinoxLon(years, 'autumnal');
  return ((d + 540) % 360) - 180;
};

export function plan(tl) {
  const warned = new Set();
  const S = id => tl.sentence(id), sc = id => tl.scene(id);
  const w = (id, word, frac = 0.5) => {
    try { return tl.wordStart(id, word); } catch (e) {
      const s = S(id); if (!warned.has(id + word)) { warned.add(id + word); console.warn(`[plan] ${id} 에서 낱말 "${word}" 를 찾지 못해 문장의 ${Math.round(frac * 100)}% 자리로 대신합니다`); }
      return lerp(s.start, s.end, frac);
    }
  };
  const out = {scenes: {}, list: [], duration: tl.duration};
  const add = o => {
    o.years = mono(o.years); o.hours = mono(o.hours || [[o.t0, 0]]); o.cam = mono(o.cam); o.zoom = mono(o.zoom || [[o.t0, 1]]);
    out.scenes[o.id] = o; out.list.push(o); return o;
  };
  const MO = MORPH(tl);

  // ---- hook (s01): 결과 먼저 — 0 → +11,500(1.5초), '만 이천 년 뒤의' 가 끝날 때까지 직녀성 곁에 머묾(멈추지 않고 +11,900 까지 천천히 흐른다),
  //      '북극성을 직녀성으로' 동안 되감아 '바꿔' 에 지금으로, 그 뒤 하루 회전이 천천히 시작.
  //      (제작 세션: 처음에는 2.4~3.8초에 되감아 '직녀성으로'(4.8초)가 말해질 때 화면이 이미 지금이었다 — 말과 화면을 맞춤)
  {
    const s = sc('hook');
    const tBack = w('s01', '북극성을', 0.6) - 0.1, tNow = w('s01', '바꿔', 0.85);
    add({id: 'hook', t0: s.start, t1: s.end,
      years: [[0, 0], [1.5, 11550, 'o'], [tBack, 11900, 'l'], [tNow, 0], [s.end, 0]],
      hours: [[0, 0], [tNow, 0], [s.end, 1.5, 'i']],
      cam: [[0, 'ringLow'], [MO[0], 'ringLow'], [MO[1], 'ring']],
      trailLag: 1.6,
      ev: {arrive: 1.5, back: tBack, now: tNow, turn: tNow}});
  }
  // ---- sky (s02~s03): 하루 회전(3시간/초 ≈ 8초에 한 바퀴), '한 점을' 에 바짝, s03 에 물러나 작은 지구의 축이 극에 닿음
  {
    const s = sc('sky'), s2 = S('s02'), s3 = S('s03');
    const tPt = w('s02', '한 점을', 0.55), tTouch = w('s03', '닿는', 0.4);
    const h0 = 1.5, h1 = h0 + 3.5, rate = 3;
    add({id: 'sky', t0: s.start, t1: s.end,
      years: [[s.start, 0]],
      hours: [[s.start, h0], [s.start + 2, h1, 'l'], [s.end + 3, h1 + rate * (s.end + 1 - s.start), 'l']],   // s.start+2 → s.end+3 = rate 시간/초
      cam: [[s.start, 'ring'], [s.start + 1.5, 'north'], [tPt - 0.3, 'north'], [tPt + 1.0, 'northTight'], [s2.end + 0.3, 'northTight'], [s3.start + 0.5, 'north']],
      trailLag: 0.8,
      ev: {polaris: w('s02', '북극성', 0.45), point: tPt, earth: s3.start + 0.1, grow: w('s03', '늘이면', 0.25) - 0.4, touch: tTouch, pole: w('s03', '하늘의 북극이', 0.55)}});
  }
  // ---- origin (s04~s06): 기준점(추분점)이 밀린다
  {
    const s = sc('origin'), s4 = S('s04'), s5 = S('s05'), s6 = S('s06');
    const t150 = w('s04', '백오십', 0.4), t2 = w('s04', '이도쯤', 0.6), tSe = w('s05', '세차라고', 0.8);
    const tNot = w('s06', '별이 아니라', 0.15), tRef = w('s06', '기준인', 0.5);
    const run0 = s6.start + 0.45, run1 = Math.max(run0 + 2.5, tRef + 0.5);
    add({id: 'origin', t0: s.start, t1: s.end,
      years: [[s.start, -2280], [t150, -2280], [t2, -2129], [s5.start, -2129], [s5.end, -1670, 'l'], [run0, -1670], [run1, 0], [s.end, 0]],
      cam: [[s.start, 'spicaTight'], [s5.end + 0.1, 'spicaTight'], [run0, 'spicaWide']],
      ev: {swap: s.start, ecl: s.start + 0.3, eclEnd: s4.start + 2.0, spica: s4.start + 0.3, ref: s4.start + 0.9, old: t150, arrive: t2,
        hanja: tSe, hanjaEnd: s5.end + 0.2, still: tNot, ref6: tRef, run0, run1}});
  }
  // ---- poles (s13~s15): 앞 장면(B)의 고리 = 세차의 길. 투반 → 폴라리스 → 직녀성
  {
    const s = sc('poles'), s13 = S('s13'), s14 = S('s14'), s15 = S('s15');
    const tP = w('s15', '폴라리스이고', 0.3), tV = w('s15', '직녀성이', 0.75), tTh = w('s14', '용자리의', 0.5);
    const r0 = s14.start + 0.3, r1 = Math.min(s14.end + 0.4, s15.start - 0.1);
    add({id: 'poles', t0: s.start, t1: s.end,
      years: [[s.start, 0], [s13.start + 0.6, 0], [s13.end, -4550], [s15.start + 0.1, -4550], [tP, 0], [tP + 0.8, 0], [tV, 11700], [s.end, 11700]],
      hours: [[s.start, 0], [r0, 0], [r1, DAY], [tV + 0.3, DAY], [s.end + 1, DAY + 5, 'i']],
      cam: [[s.start, 'ring']],
      trailLag: 0.8,
      ev: {glow: s.start, move: s13.start + 0.6, thuban: s13.end, thubanTag: tTh - 0.2, rot0: r0, rot1: r1, go: s15.start + 0.1, polaris: tP, leave: tP + 0.8,
        errai: null, alderamin: null, vega: tV, s15: s15.start}});
    // 극이 스쳐 가는 별(이름표 없이 고리만): 그 별에 가장 가까운 해를 지나는 시각
    const sc15 = out.scenes.poles, at = y => { for (let t = tP + 0.8; t < tV; t += 0.01) if (keyAt(sc15.years, t) >= y) return t; return null; };
    sc15.ev.errai = at(PR.closest(DATA.byHip.get(HIP.errai), 0, 6000).years);
    sc15.ev.alderamin = at(PR.closest(DATA.byHip.get(HIP.alderamin), 3000, 9000).years);
  }
  // ---- zodiac (s16): 날짜 칸과 태양이 서쪽으로 약 28° 미끄러짐
  {
    const s = sc('zodiac'), s16 = S('s16');
    const tGo = w('s16', '달라져', 0.2), tArr = w('s16', '실쩨', 0.75), tCell = w('s16', '한 칸쯤', 0.85);
    add({id: 'zodiac', t0: s.start, t1: s.end,
      years: [[s.start, -2000], [tGo, -2000], [tArr, 0], [s.end, 0]],
      cam: [[s.start, 'zodiac']],
      ev: {swap: s.start, ari: s.start + 0.6, psc: tGo + 0.6, go: tGo, arrive: tArr, shift: tArr + 0.2, cell: tCell, end: s16.end}});
  }
  // ---- close (s18): 0 → 한 바퀴(25,772년), 끝에 북극성으로 돌아옴
  {
    const s = sc('close'), s18 = S('s18');
    const g0 = s18.start + 0.2, g1 = Math.max(g0 + 3, s18.end);
    add({id: 'close', t0: s.start, t1: s.end,
      years: [[s.start, 0], [g0, 0], [g1, PR.PERIOD_YR], [s.end, PR.PERIOD_YR]],
      cam: [[s.start, 'ringLow']],
      ev: {go: g0, arrive: g1}});
  }
  return out;
}

export function sceneOf(P, t) {
  for (const s of P.list) if (t >= s.t0 && t < s.t1) return s;
  const last = P.list[P.list.length - 1];
  return t >= last.t1 && last.t1 >= P.duration - 1e-6 ? last : null;
}
/** 영상 시각 t 의 하늘 상태. id 를 주면 그 장면의 열쇠로(장면 밖 시각도 끝 값으로). */
export function state(P, t, id = null) {
  const sc = id ? P.scenes[id] : sceneOf(P, t); if (!sc) return null;
  const dt = 1 / 60;
  const years = keyAt(sc.years, t), speed = (keyAt(sc.years, t + dt) - keyAt(sc.years, t - dt)) / (2 * dt);
  const hours = keyAt(sc.hours, t), hspeed = (keyAt(sc.hours, t + dt) - keyAt(sc.hours, t - dt)) / (2 * dt);
  const hLag = keyAt(sc.hours, t - (sc.trailLag || 0.8));
  const cam = camZoom(camKeyAt(sc.cam, t), keyAt(sc.zoom, t));
  return {scene: sc.id, sc, years, speed, running: Math.abs(speed) > RUNNING, hours, hspeed, hLag, cam};
}
/** 장면 첫머리의 겹쳐 넘김(0..1, dur 초). */
export const swapK = (sc, t, dur = 0.5) => clamp((t - sc.t0) / dur);

// ---------------------------------------------------------------- 소리(PLAN 6절) — 기본음 700 Hz 아래, 음악 없음
const r3 = x => Math.round(x * 1000) / 1000;
export function sounds(P) {
  const ev = [], add = (id, at, kind, params, means) => { if (at != null && at >= 0 && at < P.duration) ev.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, means, freq = 300, gain = -29) => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const tone = (id, at, means, freq = 196, gain = -26) => add(id, at, 'tone', {freq, dur: 0.4, wave: 'sine', attack: 0.01, decay: 0.34, harmonics: [1, 0.25], gain_db: gain}, means);
  const dt = 1 / 30, HALF = PR.PERIOD_YR / 2;
  for (const sc of P.list) {
    // 세차의 시간이 달림 → chirp(높이 = 지금에서 돌아간 거리: 160 → 420 Hz, 크기 = 빠르기) + 1,000년 눈금 tick
    let run = null, n = 0, lastTick = -1;
    const flush = () => {
      if (run && run.pts.length >= 4) {
        const t0 = run.t0; add(`${sc.id}_run${n++}`, t0, 'chirp', {points: run.pts.map(([t, f, a]) => [r3(t - t0), f, a]), harmonics: [1, 0.3], gain_db: -25},
          '세차의 시간이 달림 — 높이는 지금에서 돌아간 거리(창의 시대 색과 같은 값), 크기는 달리는 빠르기(시간 자 표식과 같은 시각)');
      }
      run = null;
    };
    let prevY = keyAt(sc.years, sc.t0);
    for (let t = sc.t0; t < sc.t1; t += dt) {
      const y = keyAt(sc.years, t), v = Math.abs((keyAt(sc.years, t + dt / 2) - keyAt(sc.years, t - dt / 2)) / dt);
      if (v > RUNNING) {
        if (!run) run = {t0: t, pts: []};
        run.pts.push([t, Math.round(160 + 260 * Math.min(1, turnDist(y) / HALF)), r3(v < 3000 ? 0.12 + 0.18 * v / 3000 : 0.3 + 0.5 * Math.min(1, v / 15000))]);
      } else if (run) { run.pts.push([t, run.pts[run.pts.length - 1][1], 0]); flush(); }
      const k0 = Math.floor(prevY / 1000), k1 = Math.floor(y / 1000);
      if (k0 !== k1 && t - lastTick > 0.12) {
        const mark = Math.max(k0, k1) * 1000;
        if (mark === 0) tick(`${sc.id}_now${r3(t)}`, t, "시간 자의 '지금'을 지남", 262, -27);
        else tick(`${sc.id}_mark${r3(t)}`, t, `시간 자의 1,000년 눈금(${mark}년)을 지남`, 180, -31);
        lastTick = t;
      }
      prevY = y;
    }
    flush();
    // 하루 회전 → 아주 낮고 작은 지속음(돌 때만, 크기 = 도는 빠르기)
    let hr = null, m = 0;
    const hflush = () => {
      if (hr && hr.pts.length >= 4) add(`${sc.id}_day${m++}`, hr.t0, 'chirp', {points: hr.pts.map(([t, f, a]) => [r3(t - hr.t0), f, a]), harmonics: [1, 0.5, 0.2], gain_db: -33},
        '하늘의 하루 회전 — 별들이 극 둘레를 도는 동안만(크기 = 도는 빠르기)');
      hr = null;
    };
    for (let t = sc.t0; t < sc.t1; t += dt) {
      const hv = Math.abs((keyAt(sc.hours, t + dt / 2) - keyAt(sc.hours, t - dt / 2)) / dt);
      if (hv > 0.15) { if (!hr) hr = {t0: t, pts: []}; hr.pts.push([t, 82, r3(Math.min(1, hv / 4))]); }
      else if (hr) { hr.pts.push([t, 82, 0]); hflush(); }
    }
    if (hr) { hr.pts.push([sc.t1, 82, 0]); hflush(); }
  }
  const E = id => P.scenes[id].ev;
  tone('h_arrive', E('hook').arrive, '하늘의 북극이 직녀성 곁에 닿음(1만 2천 년 뒤, 멈춤)', 220);
  tone('h_now', E('hook').now, '지금으로 되감겨 북극성 곁에 돌아옴', 196);
  tick('s_point', E('sky').point, "'한 점을' — 도는 중심(극 표식)", 330);
  tone('s_touch', E('sky').touch, '자전축의 연장선이 하늘의 북극에 닿음', 247);
  // origin: 스피카–기준점 각이 1° 눈금을 지날 때 tick, 150년 도착 tone
  {
    const sc = P.scenes.origin; let prev = Math.floor(spicaGap(keyAt(sc.years, sc.t0)));
    for (let t = sc.t0; t < sc.t1; t += dt) {
      const g = Math.floor(spicaGap(keyAt(sc.years, t)));
      if (g !== prev) { tick(`o_deg${r3(t)}`, t, `스피카–기준점 각도 자가 1° 눈금을 지남(${Math.max(g, prev)}°)`, 300, -29); prev = g; }
    }
  }
  tone('o_arrive', E('origin').arrive, '150년 뒤(기원전 129년)에 도착 — 각 6°', 220);
  tick('o_hanja', E('origin').hanja, "이름표 '歲差'", 330, -31);
  tone('o_now', E('origin').run1, '기준점이 지금 자리(스피카의 서쪽 24°)에 닿음', 196);
  tone('p_thuban', E('poles').thuban, '하늘의 북극이 투반 곁에 닿음(4,550년 전)', 220);
  tone('p_polaris', E('poles').polaris, '하늘의 북극이 지금 자리(폴라리스 곁)에 닿음', 196);
  tone('p_vega', E('poles').vega, '하늘의 북극이 직녀성 곁에 닿음(1만 1,700년 뒤)', 247);
  tone('z_arrive', E('zodiac').arrive, '날짜 칸과 태양이 물고기자리 위에 도착(지금)', 220);
  tone('c_arrive', E('close').arrive, '한 바퀴(2만 6천 년)를 돌아 북극성 곁에 돌아옴', 196);
  // 핵심 비교(s15 의 도착 둘) 둘레에서는 tick 을 비운다
  const p = E('poles'), quiet = [[p.polaris - 0.4, p.polaris + 0.6], [p.vega - 0.4, p.vega + 0.8]];
  return ev.filter(e => !(e.kind === 'tick' && quiet.some(([a, b]) => e.at > a && e.at < b))).sort((a, b) => a.at - b.at);
}
