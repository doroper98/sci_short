// 79 뇌의 용량과 시냅스 — 같은 시계(PLAN.md 13·15절, '대본 검수 뒤 고친 것').
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). scenes3d(3D 층·계기·이름표)·make_sound·tools/bake3d 가 모두 이것만 읽는다.
//   const P = plan(tl);
//   const A = at(P, t);    // → null(2D 장면) | {scene, tau, fires, grow, cut, cam, full, p, over}
//                          //   p    = 3D 층 인자(three3d frame() 그대로 — synapse(stage, A.p))
//                          //   over = 보내는 쪽을 치운 층 위에 온전한 층을 겹칠 때 {p, alpha}(장면 전환 0.5초 동안만), 아니면 null
//   sounds(P)              // → sound.json events(모형의 사건 시각을 영상 시각으로 옮긴 것)
// 시각은 숫자로 박지 않고 타임라인의 문장·낱말 시각에서 계산한다(낱말은 tts 표기: 물질 → 물찔 등).
import * as M from './model.mjs';
import {CAM, HIDE_PRE, camMix} from './syn.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;
export const ease = q => { q = clamp(q); return q * q * (3 - 2 * q); };
const easeOut = q => { q = clamp(q); return 1 - (1 - q) ** 2; };
const lin = q => clamp(q);

/** 모든 3D 프레임이 같은 이름 목록을 돌려받는다(캐시 키가 같게). 지시선의 끝·자·잔상 윤곽이 쓴다. */
export const OUTLINE_N = 24;
function headOutline() {   // 강화 전 받는 쪽 머리의 윤곽(자르는 면 z = 0 위): 왼쪽 아래 → 꼭대기 → 오른쪽 아래, 24점
  const P = M.profiles().post.filter(([y]) => y <= -10 && y >= -440), n = OUTLINE_N / 2, side = [];
  for (let i = 0; i < n; i++) { const y = lerp(-440, -10, i / (n - 1)); let r = P[0][1];
    for (let j = 1; j < P.length; j++) if ((P[j - 1][0] - y) * (P[j][0] - y) <= 0) { const a = P[j - 1], b = P[j]; r = lerp(a[1], b[1], (y - a[0]) / ((b[0] - a[0]) || 1)); break; }
    side.push([y, r]); }
  return [...side.map(([y, r]) => [-r, y, 0]), ...side.reverse().map(([y, r]) => [r, y, 0])];
}
export const OUTLINE = headOutline();
export const ANCHORS = ['pre', 'postHead', 'cleft', 'preMem', 'postMem', 'caChannel2', 'hero1', 'site1', 'receptor2', 'scaffold',
  {name: 'gapTop', at: [-150, 10, 0]}, {name: 'gapBot', at: [-150, -10, 0]}, {name: 'ntCloud', at: [10, 0, -6]}, {name: 'postIn', at: [-40, -110, -20]},
  ...OUTLINE.map((at, i) => ({name: 'o' + i, at}))];

// ---------------------------------------------------------------- 조각 보간
/** keys [[t, v], …] 사이를 선형으로(끝 밖은 끝 값). */
export function keyAt(keys, t) {
  if (typeof keys === 'number') return keys;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const a = keys[i - 1], b = keys[i]; return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-9, b[0] - a[0])); }
  return keys[keys.length - 1][1];
}
/** keyAt 의 역(값이 단조 증가하는 구간에서 v 가 되는 첫 시각). 범위 밖이면 null. */
export function keyInv(keys, v) {
  for (let i = 1; i < keys.length; i++) { const a = keys[i - 1], b = keys[i];
    if (b[1] > a[1] && v >= a[1] && v <= b[1]) return lerp(a[0], b[0], (v - a[1]) / (b[1] - a[1])); }
  return null;
}
/** 카메라 열쇠 [[t, cam, easing?], …] — 다음 열쇠의 easing 으로 넘어간다(기본 ease). drift(t) 는 az 에 더하는 작은 돌림. */
function camAt(keys, t, drift) {
  let c = keys[0][1];
  if (t >= keys[keys.length - 1][0]) c = keys[keys.length - 1][1];
  else for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const a = keys[i - 1], b = keys[i]; if (t > a[0]) c = camMix(a[1], b[1], (b[2] || ease)((t - a[0]) / Math.max(1e-9, b[0] - a[0]))); else c = a[1]; break; }
  if (drift) c = {...c, az: c.az + drift(t)};
  return c;
}

// ---------------------------------------------------------------- 계획
const FIRE = [{t0: 0, slots: [1, 0]}];
export const B_STEP = 0.55, B_N = 5, B_TAU = [0.25, 1.4];   // strength s15: 되풀이(시간을 건너뜀)

export function plan(tl) {
  const S = id => tl.sentence(id), sc = id => tl.scene(id), w = (id, word) => tl.wordStart(id, word);
  const out = {scenes: {}, list: []};
  const add = o => { out.scenes[o.id] = o; out.list.push(o); return o; };

  // ---- hook (s01): 결과 먼저 — 쏟아지는 순간(tau 0.36)에서 시작, 2.2초에 받는 쪽이 가장 밝음(1.25), 문장 끝 치워짐(3.0)
  {
    const s = sc('hook'), s1 = S('s01'), tw = s1.end + 0.9;
    add({id: 'hook', t0: 0, t1: s.end,
      cam: [[0, CAM.hook], [tw, CAM.wide, q => 0.5 * (lin(q) + easeOut(q))]], drift: t => -2.5 * Math.sin(Math.PI * clamp((t - tw) / 6)),
      cut: 1, grow: 0, full: 1,
      segs: [{t0: 0, t1: s.end, fires: FIRE, tau: [[0, 0.36], [2.2, 1.25], [s1.end, 3.0], [s.end, 3.2]]}],
      kick: [0, s1.end]});
  }
  // ---- release (s08~s11)
  {
    const s = sc('release'), s8 = S('s08'), s9 = S('s09'), s10 = S('s10'), s11 = S('s11');
    const tE = w('s09', '전기'), c0 = s8.start + 0.4;
    add({id: 'release', t0: s.start, t1: s.end,
      cam: [[s.start, CAM.wide], [s9.start, CAM.wide], [s9.end, CAM.mid], [s10.start + 0.3, CAM.mid], [s10.end, CAM.zoom]],
      cut: [[c0, 0], [c0 + 2.8, 1]], grow: 0, full: 1,
      segs: [{t0: s.start, t1: s.end, fires: FIRE,
        tau: [[s.start, -0.6], [tE, 0], [s9.end, 0.05], [w('s10', '열려'), 0.056], [w('s10', '칼슘이'), 0.1], [s10.end, 0.24], [s11.start, 0.244],
          [w('s11', '주머니를'), 0.25], [w('s11', '쏟아집니다'), 0.42], [s11.end, 0.43], [s.end, 0.46]]}],
      kick: [tE, s.end]});
  }
  // ---- receive (s12~s14)
  {
    const s = sc('receive'), s12 = S('s12'), s13 = S('s13'), s14 = S('s14'), tE = w('s13', '전기를');
    add({id: 'receive', t0: s.start, t1: s.end,
      cam: [[s.start, CAM.zoom], [s12.end, CAM.recv], [tE, CAM.recv], [s13.end, CAM.mid]],
      drift: t => 2.5 * ease((t - s14.start) / Math.max(1, s.end - s14.start)),
      cut: 1, grow: 0, full: 1,
      segs: [{t0: s.start, t1: s.end, fires: FIRE,
        tau: [[s.start, 0.46], [s12.end, 0.52], [s13.start, 0.525], [w('s13', '새'), 0.85], [s13.end, 1.05], [s14.start, 1.06], [s14.end, 1.6], [s.end, 3.0]]}],
      kick: [s.start, s14.end]});
  }
  // ---- strength (s15~s16): 되풀이 B1~B5(top, 보내는 쪽을 치움) → 강화(grow 0 → 1) → 같은 신호 C(mid, 고정)
  {
    const s = sc('strength'), s15 = S('s15'), s16 = S('s16'), tB = s15.start + 0.6, tG = w('s15', '수용체가'), tC = w('s16', '같은');
    const segs = [{t0: s.start, t1: tB, fires: FIRE, tau: [[s.start, 3.0], [tB, 3.1]]}];
    for (let i = 0; i < B_N; i++) { const a = tB + i * B_STEP; segs.push({t0: a, t1: a + B_STEP, fires: FIRE, tau: [[a, B_TAU[0]], [a + B_STEP, B_TAU[1]]], rep: i}); }
    const tBe = tB + B_N * B_STEP;
    segs.push({t0: tBe, t1: s16.start, fires: FIRE, tau: [[tBe, B_TAU[1]], [s16.start, 3.0]]});
    segs.push({t0: s16.start, t1: s.end, fires: FIRE, tau: [[s16.start, -0.15], [tC, 0.25], [s16.end, 1.2], [s.end, 2.4]], compare: true});
    add({id: 'strength', t0: s.start, t1: s.end,
      cam: [[s.start, CAM.mid], [s.start + 0.6, CAM.top], [s16.start, CAM.top], [s16.start + 0.6, CAM.mid]],
      drift: t => (t < s16.start ? 1.5 * Math.sin(Math.PI * clamp((t - tB) / Math.max(1, s16.start - tB))) : 0),
      cut: 1, grow: [[tG, 0], [s15.end, 1]],
      full: [[s.start + 0.1, 1], [s.start + 0.6, 0], [s16.start, 0], [s16.start + 0.5, 1]],
      segs, tB, tBe, tG, tC, kick: [tB, tBe]});
  }
  // ---- close (s22): 전달 D(grow 1), mid → wide
  {
    const s = sc('close'), s22 = S('s22');
    add({id: 'close', t0: s.start, t1: s.end,
      cam: [[s.start, CAM.mid], [s22.end, CAM.wide]], drift: t => -4 * ease((t - s.start) / Math.max(1, s.end - s.start)),
      cut: 1, grow: 1, full: 1,
      segs: [{t0: s.start, t1: s.end, fires: FIRE, tau: [[s.start, 0.12], [s22.start + 0.4, 0.2], [s22.end, 1.6], [s.end, 1.9]]}],
      kick: [s22.start + 0.4, s22.end]});
  }
  out.duration = tl.duration;
  return out;
}

/** 장면 안의 조각(시각 t). */
function segOf(sc, t) { for (const g of sc.segs) if (t >= g.t0 && t < g.t1) return g; return t < sc.segs[0].t0 ? sc.segs[0] : sc.segs[sc.segs.length - 1]; }
export function sceneOf(P, t) { for (const s of P.list) if (t >= s.t0 && t < s.t1) return s; const last = P.list[P.list.length - 1]; return t >= last.t1 && t <= P.duration && last.t1 >= P.duration - 1e-6 ? last : null; }

/** 영상 시각 t 의 3D 층 상태(없으면 null). */
export function at(P, t) {
  const sc = sceneOf(P, t); if (!sc) return null;
  const g = segOf(sc, t), tau = keyAt(g.tau, t), grow = keyAt(sc.grow, t), cut = keyAt(sc.cut, t), full = clamp(keyAt(sc.full, t));
  const cam = camAt(sc.cam, t, sc.drift);
  const base = {cam, cut, tau, fires: g.fires, grow, phase: t, anchors: ANCHORS};
  let p = base, over = null;
  if (full < 0.999) { p = {...base, hide: HIDE_PRE}; if (full > 0.001) over = {p: base, alpha: full}; }
  return {scene: sc.id, seg: g, tau, fires: g.fires, grow, cut, cam, full, p, over};
}

// ---------------------------------------------------------------- 시간 배율(키커)
const fmtSlow = x => { if (x >= 1e4) { const v = x / 1e4; return `약 ${v >= 10 ? Math.round(v) : (Math.round(v * 10) / 10).toString()}만 배`; }
  if (x >= 1000) return `약 ${(Math.round(x / 100) * 100).toLocaleString('en-US')}배`; return `약 ${Math.round(x / 10) * 10}배`; };
const fmtMs = ms => (ms >= 1 ? `${Math.round(ms)}` : `${(Math.round(ms * 10) / 10) || 0.1}`);
/** 장면 id 의 [ta, tb] 구간에서 모형 시간이 흐른 만큼으로 계산한 키커("실제 약 0.5/1000초 · 약 4만 배 느리게"). */
export function slowKicker(P, id, ta = null, tb = null) {
  const sc = P.scenes[id]; ta = ta ?? sc.kick[0]; tb = tb ?? sc.kick[1];
  const ms = keyAt(segOf(sc, tb - 1e-6).tau, tb - 1e-6) - keyAt(segOf(sc, ta).tau, ta);
  return `실제 약 ${fmtMs(ms)}/1000초 · ${fmtSlow((tb - ta) / (ms / 1000))} 느리게`;
}

// ---------------------------------------------------------------- 소리(PLAN 12절) — 기본음·잡음 대역 모두 700 Hz 아래, 음악 없음
const r3 = x => Math.round(x * 1000) / 1000;
/** 조각 g 안에서 모형 시각 v 가 되는 영상 시각(없으면 null). */
const tOf = (g, v) => { const t = keyInv(g.tau, v); return t === null || t < g.t0 - 1e-6 || t >= g.t1 ? null : t; };
export function sounds(P) {
  const ev = [], add = (id, at, kind, params, means) => { if (at !== null && at >= 0) ev.push({id, at: r3(at), kind, params, means}); };
  const fireEvents = M.state(5, FIRE, 0).events;   // 사건 시각(모형) — grow 에 따라 bind/open 은 조금 달라진다
  const evAt = (name, grow = 0, which = 0) => (grow ? M.state(5, FIRE, grow).events : fireEvents).filter(e => e.name === name)[which]?.tau;
  const chirp = (id, g, grow, gain, means, ta = null, tb = null) => {   // 받는 쪽 전압(epsp)을 따라가는 낮은 소리: 180 → 300 Hz, 크기 ∝ epsp
    ta = Math.max(g.t0, ta ?? g.t0); tb = Math.min(g.t1, tb ?? g.t1);
    const pts = []; let peak = 0;
    for (let k = 0; k <= 48; k++) { const t = lerp(ta, tb, k / 48), v = M.epsp(keyAt(g.tau, t), g.fires, grow); peak = Math.max(peak, v); pts.push([r3(t - ta), Math.round(180 + 60 * Math.min(2, v)), Math.round(Math.min(1, v / 2) * 1000) / 1000]); }
    if (peak < 0.05) return;
    const first = pts.findIndex(q => q[2] > 0.01), t0 = pts[Math.max(0, first - 1)][0];
    add(id, ta + t0, 'chirp', {points: pts.slice(Math.max(0, first - 1)).map(q => [r3(q[0] - t0), q[1], q[2]]), harmonics: [1, 0.35], gain_db: gain}, means);
  };
  const S = P.scenes;
  // hook: 0초 화면은 이미 쏟아지는 중 — 첫 소리를 0.3초 안에
  { const g = S.hook.segs[0];
    add('h_pour', 0.02, 'noise', {dur: 0.5, low: 90, high: 420, attack: 0.04, release: 0.35, gain_db: -26}, '틈으로 쏟아지는 신경전달물질(0초 화면)');
    add('h_open', tOf(g, evAt('open')), 'tick', {freq: 330, decay: 0.05, gain_db: -22, repeat: 3, interval: 0.07}, '받는 쪽 수용체가 열림');
    chirp('h_epsp', g, 0, -20, '받는 세포의 전압(epsp)을 따라가는 소리');
    add('h_clear', tOf(g, evAt('clear')), 'whoosh', {dur: 1.0, f_start: 560, f_end: 180, q: 1.6, gain_db: -30}, '물질이 치워짐'); }
  // release
  { const g = S.release.segs[0];
    add('r_arrive', tOf(g, 0.0001), 'swell', {freqs: [98, 147], dur: 1.8, attack: 0.5, gain_db: -26}, '전기 신호가 끝에 닿음');
    for (let k = 0; k < M.G.CA_PER; k++) add(`r_ca${k}`, tOf(g, M.T.CA_OPEN[0] + 0.012 + 0.036 * k + 0.006), 'tick', {freq: 260 + 12 * k, decay: 0.04, gain_db: -26},
      `칼슘이 통로로 들어옴(${k + 1}번째 무리 — 모형의 칼슘 점과 같은 시각)`);
    for (const e of fireEvents.filter(e => e.name === 'fuse')) add(`r_fuse${e.slot}`, tOf(g, e.tau), 'noise', {dur: 0.28, low: 70, high: 380, attack: 0.01, release: 0.22, gain_db: -19}, '주머니가 세포막과 합쳐짐(융합)'); }
  // receive
  { const g = S.receive.segs[0];
    add('v_bind', tOf(g, Math.max(g.tau[0][1] + 0.005, evAt('bind'))), 'tick', {freq: 300, decay: 0.05, gain_db: -24}, '수용체에 붙음');
    add('v_open', tOf(g, evAt('open')), 'tick', {freq: 360, decay: 0.05, gain_db: -21, repeat: 3, interval: 0.08}, '수용체가 열림');
    chirp('v_epsp', g, 0, -19, '받는 세포의 전압(epsp)');
    add('v_clear', tOf(g, evAt('clear')), 'whoosh', {dur: 1.4, f_start: 560, f_end: 160, q: 1.6, gain_db: -28}, '물질이 치워짐'); }
  // strength: 되풀이 B1~B5(짧게), 수용체가 하나씩 더해짐, 같은 신호 C(비교 — 다른 소리 비움)
  { const st = S.strength;
    for (const g of st.segs.filter(q => q.rep !== undefined)) {
      add(`s_b${g.rep}`, tOf(g, evAt('open')), 'tick', {freq: 330, decay: 0.04, gain_db: -24}, `되풀이 ${g.rep + 1}번째 전달 — 수용체 열림`);
      chirp(`s_b${g.rep}_epsp`, g, keyAt(st.grow, g.t0), -24, `되풀이 ${g.rep + 1}번째 전달의 전압`); }
    const L = M.layout(); L.receptors.filter(r => r.extra).sort((a, b) => a.order - b.order).forEach(r => {
      const t = keyInv(st.grow, (r.order + 0.5) / M.G.N_REC_EXTRA); add(`s_rec${r.order}`, t, 'tick', {freq: 420, decay: 0.035, gain_db: -27}, `수용체가 하나 더해짐(${13 + r.order}번째)`); });
    const g = st.segs.find(q => q.compare);
    chirp('s_c_epsp', g, 1, -19, '강화 뒤 같은 신호 — 전압이 두 배(같은 소리 크기 규칙으로 더 크게 들림)'); }
  // close
  { const g = S.close.segs[0];
    for (const e of fireEvents.filter(e => e.name === 'fuse').slice(0, 1)) add('z_fuse', tOf(g, e.tau), 'noise', {dur: 0.24, low: 70, high: 360, attack: 0.01, release: 0.2, gain_db: -26}, '주머니가 합쳐짐');
    chirp('z_epsp', g, 1, -25, '받는 세포의 전압(강화된 시냅스)'); }
  return ev.sort((a, b) => a.at - b.at);
}
