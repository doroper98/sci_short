// 예인 소나 — sound.json 을 같은 시계(plan.mjs)와 같은 식(acoustics.mjs)에서 만든다. 손으로 고치지 말 것.
//   node episodes/towed-array-sonar-remake/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리다. 실제 바다, 배, 잠수함의 녹음이 아니며 실제 장비의 소리도 아니다. 기본음과 잡음 대역은 700 Hz 아래.
//   · 배 소음의 크기와 '먼 소리'의 크기는 화면의 신호 줄과 같은 식(A.ownNoise, heard)
//   · 마이크가 켜지는 때의 톡 소리는 화면의 도착 시각(A.lag)
//   · 더한 소리의 크기 비는 A.summed 의 봉우리 비(겨눈 쪽 1, 다른 쪽은 그보다 작게)
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs'))), tl = loadTimeline(path.resolve(arg('--timeline', path.join(root, 'outputs/towed-array-sonar-remake/narration/timeline.json'))));
const {plan} = await import('./plan.mjs'), A = await import('./acoustics.mjs'), p = plan(tl), ev = [], r3 = x => Math.round(x * 1000) / 1000, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, up = (t, a, d) => sm((t - a) / d);
const add = (id, at, kind, params, means) => ev.push({id, at: r3(Math.max(0, at)), kind, params, means});
const env = (a, b, f, st = 0.05) => { const P = []; for (let t = a; t <= b + 1e-6; t += st) P.push([r3(t - a), r3(f(t))]); return P; }, hum = (a, b, hz, f, st = 0.04) => env(a, b, f, st).map(([t, v]) => [t, hz, v]), HM = [0.55, 1, 0.75, 0.4, 0.2];
const pk = (hz, w) => Array.from({length: 33}, (_, i) => { const t = i / 32 * 4 * w - 2 * w; return [r3(t + 2 * w), hz, r3(Math.exp(-((t / w) ** 2)))]; });
// hook: 물 위 → 물속
add('h_sea', 0, 'env_noise', {points: [[0, 0.7], [0.5, 1], [0.95, 0.8], [1.2, 0.25], [2.6, 0.12], [4.2, 0]], low: 160, high: 680, gain_db: -15}, '물 위의 바람과 물결(첫 소리)');
add('h_dive', 0.72, 'whoosh', {dur: 1.3, f_start: 620, f_end: 130, q: 0.9, gain_db: -14}, '카메라가 물속으로 들어간다');
[4.25, 4.65, 5.03, 5.41].forEach((t, i) => add('h_r' + i, t, 'tick', {freq: [260, 330, 330, 330][i], decay: 0.07, click: 0.05, gain_db: -25}, i ? '줄 위에 배 길이를 하나씩 잰다' : '배 길이'));
// line: 마이크가 차례로 켜진다
for (let i = 0; i < 4; i++) add('l_m' + i, p.l3 + 0.15 + i * 0.42, 'tick', {freq: [294, 330, 392, 440][i], decay: 0.1, click: 0, gain_db: -27, pan: 0.5 - i * 0.33}, '물속 마이크가 차례로 드러난다');
add('l_hear', p.l5 - 0.1, 'chirp', {points: hum(p.l5 - 0.1, p.l6 + 0.7, 110, t => up(t, p.l5 - 0.1, 0.8) * (1 - up(t, p.l6 + 0.1, 0.6)) * (0.55 + 0.45 * Math.cos(2 * Math.PI * (t - p.l5) * 1.25))), harmonics: HM, gain_db: -25}, '낮은 소리가 마이크를 지난다');
// sea: 전파는 물에서 곧 사라지고, 높은 소리는 금방, 낮은 소리는 오래
for (let i = 0; i < 3; i++) add('a_rad' + i, p.a2 + 0.05 + i * 0.22, 'tone', {freq: 620, dur: 0.16, harmonics: [1, 0.1], gain_db: -28 - i * 5}, '전파가 물에서 곧 사라진다');
const s0 = p.a3 + 0.1; for (let i = 0; i < 7; i++) add('a_hi' + i, s0 + i * 0.16, 'tick', {freq: 680, decay: 0.05, click: 0, gain_db: -24 - i * 4}, '높은 소리는 금방 줄어든다');
add('a_lo', s0, 'chirp', {points: hum(s0, p.a5 + 0.9, 98, t => up(t, s0, 0.5) * (1 - up(t, p.a5 + 0.1, 0.8)) * (0.5 + 0.5 * Math.cos(2 * Math.PI * (t - s0) * 62 / 21 / 2))), harmonics: HM, gain_db: -21}, '낮은 소리는 멀리까지 간다');
// noise: 배 소음(1/r)과 먼 소리. 화면의 신호 줄과 같은 식
const q5 = x => x * x * x * (x * (6 * x - 15) + 10), R = t => 15 + 285 * q5(cl((t - p.n4 + 0.25) / (p.n5 + 0.5 - p.n4 + 0.25))), nz = t => up(t, p.n1 - 0.35, 0.5) * A.ownNoise(R(t)), nEnd = p.S.noise[1];
add('n_own', p.n1 - 0.35, 'env_noise', {points: env(p.n1 - 0.35, nEnd + 0.3, t => 1.5 * nz(t) * (0.72 + 0.28 * Math.sin(2 * Math.PI * 6.2 * t)) * (1 - up(t, nEnd - 0.1, 0.4)), 0.02), low: 130, high: 690, gain_db: -13}, '배의 소음: 멀어질수록 1/거리로 준다');
add('n_eng', p.n1 - 0.35, 'chirp', {points: hum(p.n1 - 0.35, nEnd + 0.3, 82, t => nz(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 6.2 * t)) * (1 - up(t, nEnd - 0.1, 0.4)), 0.02), harmonics: [0.5, 1, 0.9, 0.7, 0.5], gain_db: -18}, '배의 엔진');
add('n_far', p.n2 - 0.4, 'chirp', {points: hum(p.n2 - 0.4, nEnd + 0.35, 123, t => up(t, p.n2 - 0.4, 0.8) * (1 - up(t, nEnd - 0.05, 0.4)) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 1.9 * t)), 0.03), harmonics: HM, gain_db: -17}, '먼 소리: 크기는 그대로인데 배 소음이 줄어 드러난다');
// ears: 오른쪽 귀가 먼저, 왼쪽 귀가 조금 늦게
{ const T = 2.35, th = 48 * A.D2R, cv = 9.5; for (const [nm, z, pan, f] of [['R', 3.2, 0.85, 392], ['L', -3.2, -0.85, 392]]) for (let n = -6; n < 8; n++) { const t = n * T - z * Math.sin(th) / cv + p.e3 - 0.35; if (t > p.e1 && t < p.S.ears[1] - 0.15) add(`e_${nm}${n + 6}`, t - 0.01, 'tick', {freq: f, decay: 0.12, click: 0.05, gain_db: -22, pan}, nm === 'R' ? '오른쪽 귀에 닿는다' : '왼쪽 귀에 닿는다'); } }
// arrive: 마이크마다 닿는 때
const {N, th, other} = A.ARR, F8 = [262, 294, 330, 349, 392, 440, 494, 523].reverse(); for (let n = 20; n < 40; n++) for (let i = 0; i < N; i++) { const t = n * A.TP + A.lag(i, th); if (t > p.r2 - 0.1 && t < p.m1 + 0.2) add(`r_${n}_${i}`, t - 0.01, 'tick', {freq: F8[i], decay: 0.09, click: 0.03, gain_db: -25, pan: r3((i - 3.5) / 3.5 * 0.7)}, '마이크에 차례로 닿는다'); }
// sum: 모두 더한 소리. 봉우리의 비를 식에서 얻는다
const mx = Math.max(...Array.from({length: N}, (_, k) => A.lag(k, th))), peak = g => { let m = 0; for (let t = 0; t < A.TP; t += 0.01) m = Math.max(m, Math.abs(A.summed(t, 0, g, th))); return m; }, rt = peak(other) / peak(th);
for (let n = 20; n < 40; n++) { const t = n * A.TP + mx; if (t > p.m5 - 0.1 && t < p.m7 - 0.2) add(`s_big${n}`, t - 0.56, 'chirp', {points: pk(123, 0.28), harmonics: HM, gain_db: -11}, '더한 소리: 겨눈 쪽은 크게'); if (t > p.m9 + 0.3 && t < p.S.sum[1] + 0.2) add(`s_small${n}`, t - 0.56, 'chirp', {points: pk(110, 0.28), harmonics: HM, gain_db: r3(-11 + 20 * Math.log10(rt))}, `다른 쪽 소리: 더하면 ${rt.toFixed(2)}배로 작다`); }
add('s_slide', p.m1 + 0.4, 'whoosh', {dur: Math.max(0.6, p.m3 - p.m1), f_start: 240, f_end: 420, q: 1.2, gain_db: -27}, '신호를 차이만큼 늦춰 맞춘다');
// length
add('g_wave', p.g1, 'chirp', {points: hum(p.g1, p.g3 + 0.2, 98, t => up(t, p.g1, 0.6) * (1 - up(t, p.g3 - 0.5, 0.6)) * (0.5 + 0.5 * Math.cos(2 * Math.PI * 24 / 30 * t))), harmonics: HM, gain_db: -26}, '느리게 지나가는 낮은 물결');
add('g_long', p.g5, 'whoosh', {dur: Math.max(1, p.g6 + 1.4 - p.g5), f_start: 180, f_end: 560, q: 1.6, gain_db: -26}, '줄이 길어진다'); add('g_ok', p.g6 + 1.45, 'tick', {freq: 440, decay: 0.16, click: 0, gain_db: -24}, '방향이 또렷해진다');
// mirror
add('i_r', p.i2 + 0.0, 'tick', {freq: 349, decay: 0.16, click: 0, gain_db: -23, pan: 0.8}, '오른쪽 방향'); add('i_l', p.i3 + 0.0, 'tick', {freq: 349, decay: 0.16, click: 0, gain_db: -23, pan: -0.8}, '왼쪽 방향: 똑같은 소리');
add('i_head', p.i5 + 0.35, 'whoosh', {dur: 1.0, f_start: 220, f_end: 380, q: 1.1, gain_db: -26}, '고개를 돌린다'); add('i_ship', p.i6 - 0.9, 'whoosh', {dur: Math.max(1.5, p.i8 - p.i6 + 1), f_start: 140, f_end: 260, q: 0.9, gain_db: -23}, '배가 방향을 튼다');
add('i_t', p.i8, 'tick', {freq: 440, decay: 0.18, click: 0, gain_db: -22, pan: 0.6}, '진짜 방향은 그대로'); add('i_f', p.i9 + 0.2, 'tone', {freq: 330, glide_to: 247, dur: 0.45, harmonics: [1, 0.15], gain_db: -25, pan: -0.6}, '가짜 방향은 옮겨 간다');
// air
{ const a = p.S.air[0], drop = p.k1 + 0.95, hit = drop + 2.6; add('k_plane', a, 'env_noise', {points: [[0, 0.35], [0.9, 1], [1.7, 0.8], [3.4, 0.15], [4.6, 0]], low: 140, high: 560, gain_db: -17, pan: 0.2}, '초계기가 지나간다'); add('k_hit', hit - 0.02, 'custom', {layers: [{kind: 'noise', params: {dur: 0.5, low: 180, high: 690, attack: 0.004, release: 0.4, gain_db: -2}}, {kind: 'tone', params: {freq: 210, glide_to: 120, dur: 0.35, gain_db: -4}}], gain_db: -17}, '소노부이가 물에 닿는다'); add('k_son', p.k4 - 0.8, 'chirp', {points: hum(p.k4 - 0.8, p.S.air[1] + 0.1, 110, t => up(t, p.k4 - 0.8, 0.5) * (1 - up(t, p.S.air[1] - 0.3, 0.35)) * (0.5 + 0.5 * Math.cos(2 * Math.PI * t * 9 / 6.5))), harmonics: HM, gain_db: -25}, '부표의 마이크가 듣는다'); for (let i = 0; i < 3; i++) add('k_rad' + i, p.k5 - 1.2 + i * 0.3, 'tone', {freq: 620, dur: 0.14, harmonics: [1, 0.1], gain_db: -28}, '전파로 보낸다'); }
// close · ending
add('c_1', p.c2 - 0.05, 'tick', {freq: 330, decay: 0.16, click: 0, gain_db: -24}, '까닭 하나'); add('c_2', p.c4 - 0.15, 'tick', {freq: 440, decay: 0.16, click: 0, gain_db: -24}, '까닭 둘');
{ const P0 = 60 / 13, a = p.S.ending[0]; for (let k = 0; a + 0.6 + k * P0 < p.end - 2.2; k++) add('z_' + k, a + 0.6 + k * P0, 'swell', {freqs: [110, 165], dur: 3.6, attack: 0.5, detune: 0.1, cutoff: 600, gain_db: -27}, '마이크가 천천히 빛난다'); }
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); } ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1, notes: '설명용 합성음(녹음 아님, 실제 장비나 함정의 소리 아님). make_sound.mjs 가 plan.mjs 의 같은 시계와 acoustics.mjs 의 같은 식으로 만든다 — 손으로 고치지 말 것. 기본음과 잡음 대역 700 Hz 아래. 배경음악은 config/music.json 기본곡(run.sh mix).', ambient: {enabled: false}, events: ev}, null, 1) + '\n'); console.log(`[make_sound] ${ev.length}개, 다른 쪽/겨눈 쪽 봉우리 비 ${rt.toFixed(3)} → sound.json`);
