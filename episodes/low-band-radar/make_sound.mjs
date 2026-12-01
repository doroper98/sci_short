// 61 저주파 레이더 — sound.json 을 model.mjs 의 같은 시계(plan)에서 만든다. 실행: node episodes/low-band-radar/make_sound.mjs
// 모두 합성한 설명용 소리(녹음 아님 — 전파는 소리가 없다). 기본음·잡음 대역 모두 700 Hz 아래(사용자 규칙).
//  - 파면이 떠남: 짧은 음, 파장이 길수록 낮게(3 cm 520 Hz · 2 m 140 Hz · 10 m 90 Hz)
//  - 파면이 부품에 닿음: 틱 · 메아리가 레이더 쪽에 닿음: 둥(세기 = 계산한 메아리의 로그)
//  - 공진: 2 m 의 낮은 지속음(설명용) · 다이얼: 음높이가 파장을 따라 내려가거나 올라가는 쓸림
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const tlj = JSON.parse(fs.readFileSync(path.join(root, 'outputs/low-band-radar/narration/timeline.json'), 'utf8'));
const {Timeline} = await import(path.join(root, 'pipeline/render/timeline.mjs'));
const tl = new Timeline(tlj), R = M.plan(tl), ev = [];
const r3 = x => Math.round(x * 1000) / 1000;
const add = (id, at, kind, params, means) => ev.push({id, at: r3(at), kind, params, means});
const tick = (id, at, freq, g, means, decay = 0.06) => add(id, at, 'tick', {freq, decay, click: 0.12, gain_db: g}, means);
const tx = (id, at, freq, means, g = -20) => add(id, at, 'tone', {freq, dur: 0.35, attack: 0.02, release: 0.25, harmonics: [1, 0.4], gain_db: g}, means);
const sweep = (id, a, b, f0, f1, means, g = -27) => add(id, a, 'whoosh', {dur: Math.max(0.2, b - a), f_start: f0, f_end: f1, gain_db: g}, means);
/** 메아리의 둥: 세기를 계산한 메아리의 로그에 맞춤(1 m² 근처 −14 dB, 0.0001 m² 는 −40 dB 아래로) */
const echoDb = s => Math.max(-48, -14 + 6.5 * Math.log10(s));
const thud = (id, at, s, means) => add(id, at, 'custom', {layers: [{kind: 'tone', params: {freq: 92, dur: 0.55, attack: 0.01, release: 0.45, harmonics: [1, 0.5, 0.25], gain_db: echoDb(s)}}]}, means);
const F = {S: 520, L: 140, X10: 90};

// hook
tx('tx_hook', 0.02, F.L, '2 m 파면이 떠남', -19);
tick('touch_hook', R.hook.touch, 300, -20, '파면이 꼬리날개 앞전(부품)에 닿음');
add('res_hook', R.hook.touch, 'tone', {freq: F.L, dur: R.hook.rw0 - R.hook.touch, attack: 0.15, release: 0.5, harmonics: [1, 0.3], gain_db: -30}, '부품의 공진(설명용 지속음 — 전파는 소리가 없음)');
thud('echo_hook', R.hook.back, M.ECHO_L, `메아리가 레이더 쪽에 닿음(${M.ECHO_L.toFixed(2)} m²)`);
sweep('rewind', R.hook.rw0, R.hook.rw1, 480, 150, '되감기', -26);
tx('tx_short', R.hook.rw1, F.S, '3 cm 빛줄기', -24);
// origin
tx('tx_o10', R.o10, F.X10, '10 m 파면이 탑을 떠남', -20);
tick('year', R.year, 220, -18, '1962', 0.1);
tick('edge', R.wedge0 + (600 - 120) / 260, 330, -21, '파면이 모서리 끝을 지남 — 모서리파');
for (let i = 0; i < 7; i++) tick(`facet_${i}`, R.facet0 + (i + 1) / 7 * (R.facet1 - R.facet0), 260, -24, `면 ${i + 1} 의 튕김 방향`, 0.04);
// essence
sweep('dial_up', R.sweep0, R.sweep1, F.S, 70, '파장 다이얼 3 cm → 20 m(음높이 = 파장)');
sweep('dial_back', R.sweep1, R.back1, 70, F.S, '다이얼 20 m → 3 cm');
tick('mirror', R.mirror, 420, -20, '거울처럼 튕김');
sweep('dial_l', R.toL0, R.toL1, F.S, F.L, '다이얼 3 cm → 2 m');
// short
tx('tx_rays', R.rays0, F.S, '3 cm 빛줄기', -22);
sweep('tilt', R.tilt0, R.tilt1, 260, 200, '면을 0° → 30° 기울임', -28);
tick('coat_hit', R.coat0 + (930 - 480) / M.VC, 300, -20, '3 cm 파면이 칠에 닿음 — 되돌아가는 것 없음');
tick('quarter', R.quarter, 360, -22, '4분의 1 파장');
tick('mm', R.mm, 360, -22, '7.5 mm');
// long
sweep('dial_long', R.dialL0, R.dialL1, F.S, F.L, '다이얼 3 cm → 2 m');
tx('tx_long', R.ltx, F.L, '2 m 파면이 떠남', -20);
tick('touch_long', R.ltouch, 300, -20, '파면이 부품에 닿음');
add('res_long', R.res, 'tone', {freq: F.L, dur: 3.0, attack: 0.3, release: 0.8, harmonics: [1, 0.3], gain_db: -28}, '공진(설명용 지속음 — 전파는 소리가 없음)');
tx('tx_long2', R.l2tx, F.L, '2 m 파면', -22);
thud('echo_long', R.l2back, M.ECHO_L, `메아리가 레이더 쪽에 닿음(${M.ECHO_L.toFixed(2)} m²)`);
tick('coat_hit_l', R.coatL + (930 - 480) / M.VC, 240, -20, '2 m 파면이 칠에 닿음 — 거의 다 되돌아감');
sweep('to20', R.to20a, R.to20b, F.L, 70, '다이얼 2 m → 20 m');
tick('vhf', R.vhf, 200, -21, 'VHF 1~10 m');
sweep('back2', R.back2a, R.back2b, 70, F.L, '다이얼 20 m → 2 m');
// beam
tx('beam_s', R.beam0, F.S, '3 cm 빔', -22);
tx('beam_l', R.beamL, F.L, '2 m 빔(같은 안테나)', -20);
sweep('grow', R.grow0, R.grow1, 120, 260, '안테나를 67배로', -28);
sweep('shrink', R.shrink0, R.shrink1, 260, 120, '다시 5 m', -28);
tick('where', R.where, 240, -20, '이 폭 안 어딘가');
// track
sweep('scan', R.scan0, R.found + 0.6, 120, 150, '찾는 레이더의 빔이 돎', -30);
thud('found', R.found, M.ECHO_L, '빔이 모형기를 지남 — 메아리');
tx('fine', R.fine0, F.S, '정밀 레이더의 좁은 빔', -24);
tick('lock', R.fine1, 420, -20, '좁은 빔이 모형기를 짚음');
// close
tx('tx_close', R.ctx, F.L, '2 m 파면', -20);
tick('touch_close', M.finTouch(R.ctx), 300, -21, '파면이 부품에 닿음');
thud('echo_close', R.cback, M.ECHO_L, '메아리가 레이더 쪽에 닿음');
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1, notes: '설명용 합성음(녹음 아님 — 전파는 소리가 없다). make_sound.mjs 가 model.mjs 의 같은 시계(plan)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래.', ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(ev.length, 'events');
