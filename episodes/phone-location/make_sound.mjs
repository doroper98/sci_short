// 52 네이버 지도 내 위치 — sound.json 을 model.mjs 의 같은 시계(plan, arrivals)에서 만든다. 실행: node episodes/phone-location/make_sound.mjs
// 모두 합성한 설명용 소리(녹음 아님). 기본음·잡음 대역 모두 700 Hz 아래(사용자 규칙).
//  - 위성 신호가 휴대전화에 닿아 그 위성을 '잡을' 때: 짧은 틱(위성마다 조금 다른 높이 300~390 Hz)
//  - 위치가 정해짐: 낮은 둥(87 Hz + 배음) · 되감기: 낮은 쓸림
//  - 공이 하나씩 더해짐: 단계마다 높아지는 짧은 음(220 → 330 Hz)
//  - 시계가 어긋남: 낮은 지속음 · 시계 오차를 구함: 둥
//  - 거리 장면: 가림·반사 때 낮은 음, 공유기·기지국 신호 고리마다 아주 약한 틱, 걸음마다 아주 약한 틱
//  - 실내: 점을 하나 맞출 때마다 틱, 자리와 방향이 정해질 때 둥
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const tl = JSON.parse(fs.readFileSync(path.join(root, 'outputs/phone-location/narration/timeline.json'), 'utf8'));
const R = M.plan(tl), ev = [];
const r3 = x => Math.round(x * 1000) / 1000;
const add = (id, at, kind, params, means) => ev.push({id, at: r3(at), kind, params, means});
const S = id => tl.sentences.find(s => s.id === id), sc = id => tl.scenes.find(s => s.id === id);
const FREQ = [300, 330, 360, 390];
const acqTicks = (key, acq, g = -16) => acq.forEach((t, k) => add(`${key}_acq_${k}`, t, 'tick', {freq: FREQ[k], decay: 0.06, click: 0.15, gain_db: g}, `위성 ${k + 1}의 신호가 닿아 그 위성을 잡음`));
const thud = (id, at, g = -14, means = '위치가 정해짐') => add(id, at, 'custom', {layers: [{kind: 'tone', params: {freq: 87, dur: 0.5, attack: 0.01, release: 0.4, harmonics: [1, 0.5, 0.25], gain_db: g}}]}, means);
acqTicks('hook', R.hook.acq, -15);
thud('hook_fix', R.hook.fix, -14);
add('rewind', R.hook.rw0, 'whoosh', {dur: R.hook.rw1 - R.hook.rw0, f_start: 520, f_end: 150, gain_db: -24}, '되감기');
acqTicks('replay', R.replay.acq, -17);
thud('replay_fix', R.replay.fix, -16);
// origin
add('mil_on', R.mil, 'tick', {freq: 240, decay: 0.08, gain_db: -20}, '군용 수신기가 신호를 받음');
add('year', R.year, 'tick', {freq: 220, decay: 0.1, gain_db: -18}, '1983');
add('civ_on', R.civ, 'tick', {freq: 280, decay: 0.08, gain_db: -19}, '민간 수신기가 신호를 받음');
// essence: 위성 B 의 앞면 하나가 닿음 → 넷의 거리
add('meas_emit', R.measEmit, 'tick', {freq: 330, decay: 0.05, gain_db: -22}, '위성이 시각을 실은 신호를 냄');
add('meas_arrive', R.meas, 'tick', {freq: 330, decay: 0.07, click: 0.15, gain_db: -15}, '그 신호가 휴대전화에 닿음');
M.SATS.forEach((_, k) => add(`dist_${k}`, M.nextArrival(k, R.allD), 'tick', {freq: FREQ[k], decay: 0.05, gain_db: -19}, `위성 ${k + 1}까지의 거리`));
// spheres
[[R.sp1, 220], [R.sp2, 275], [R.sp3, 330]].forEach(([t, f], i) => add(`sphere_${i + 1}`, t, 'tone', {freq: f, dur: 0.22, attack: 0.01, release: 0.18, gain_db: -19}, `공 ${i + 1}`));
thud('sphere_one', R.one, -15, '한 점으로 좁혀짐');
// clock
add('c12_arrive', R.c12, 'tick', {freq: 330, decay: 0.07, click: 0.15, gain_db: -15}, '앞면이 닿음(걸린 시간)');
add('bias', R.bias0, 'tone', {freq: 72, dur: R.bias1 - R.bias0, attack: 0.5, release: 0.6, harmonics: [1, 0.4], gain_db: -27}, '휴대전화 시계가 어긋남(설명용 지속음)');
add('fourth', R.fourth + 0.1, 'tick', {freq: FREQ[3], decay: 0.06, click: 0.15, gain_db: -16}, '넷째 위성');
thud('solved', R.solve1, -15, '시계 오차를 구해 네 선이 한 점에서 만남');
// city
add('rise', R.rise0, 'whoosh', {dur: R.rise1 - R.rise0, f_start: 140, f_end: 320, gain_db: -26}, '건물이 서 있는 거리');
add('bounce', R.bounce, 'tick', {freq: 260, decay: 0.12, gain_db: -18}, '벽에 튕긴 신호가 닿음');
add('wifi_on', R.wifi, 'tick', {freq: 360, decay: 0.05, gain_db: -20}, '공유기 신호');
add('tower_on', R.tower, 'tick', {freq: 300, decay: 0.05, gain_db: -20}, '기지국 신호');
const nSteps = Math.floor((R.walk1 - R.walk0) * 2) + 1;
for (let i = 0; i < nSteps; i++) add(`step_${i}`, R.walk0 + i * 0.5, 'tick', {freq: 140, decay: 0.05, click: 0.1, gain_db: -24}, '걸음 하나');
add('app', R.app1 - 0.5, 'tick', {freq: 280, decay: 0.08, gain_db: -19}, '지도 앱에 점이 찍힘');
// indoor
const nF = M.FEATS.length, dm = (R.match1 - R.match0) / nF;
for (let i = 0; i < nF; i++) add(`match_${i}`, R.match0 + i * dm, 'tick', {freq: 380, decay: 0.04, click: 0.1, gain_db: -23}, '카메라 화면의 점 하나를 지도에 맞춤');
thud('pose', R.pose, -15, '선 자리와 방향이 정해짐');
// myth · close
acqTicks('myth', R.mAcq, -17); thud('myth_fix', R.mFix, -16);
acqTicks('close', R.cAcq, -17); thud('close_fix', R.cFix, -15);
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1, notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 model.mjs 의 같은 시계(plan)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래.', ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(ev.length, 'events');
