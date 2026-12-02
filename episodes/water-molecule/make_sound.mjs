// 78 물 분자 — sound.json 을 model.mjs 의 같은 시계(plan)로 만든다. 실행: node episodes/water-molecule/make_sound.mjs
// 모두 합성한 설명용 소리(녹음 아님 — 전자 구름은 소리가 없다). 기본음·잡음 대역 모두 700 Hz 아래(사용자 규칙).
//  - 공이 부서져 구름으로 퍼짐: 낮은 부풀음(swell) · 되감기: 내려가는 쓸림
//  - 측정 한 번: 틱(처음 7번은 하나하나, 빠른 구간은 표본만 + 낮은 잡음 바탕)
//  - 전자쌍이 생김: 결합 쌍은 조금 높은 음, 비공유 쌍은 낮은 음 · 서로 밀어냄: 낮은 부풀음 · 각이 좁아짐: 내려가는 음
//  - 멀어지기: 내려가는 쓸림
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tl = loadTimeline(path.join(root, 'outputs/water-molecule/narration/timeline.json'));
const R = M.plan(tl), T = M.measTimes(R), ev = [];
const r3 = x => Math.round(x * 1000) / 1000;
const add = (id, at, kind, params, means) => ev.push({id, at: r3(at), kind, params, means});
const tick = (id, at, freq, g, means, decay = 0.06) => add(id, at, 'tick', {freq, decay, click: 0.1, gain_db: g}, means);
const tone = (id, at, freq, dur, g, means, o = {}) => add(id, at, 'tone', {freq, dur, attack: 0.03, release: Math.min(0.4, dur / 2), harmonics: [1, 0.3], gain_db: g, ...o}, means);
const swell = (id, at, dur, freqs, g, means) => add(id, at, 'swell', {dur, freqs, attack: 0.4, cutoff: 600, gain_db: g}, means);
const sweep = (id, a, b, f0, f1, g, means) => add(id, a, 'whoosh', {dur: Math.max(0.2, b - a), f_start: f0, f_end: f1, gain_db: g}, means);

// hook
swell('break', 0.02, 1.5, [110, 165], -21, '공이 점으로 부서져 전자 구름으로 퍼짐');
tick('break_tick', 0.02, 330, -24, '부서지기 시작', 0.05);
sweep('rewind', R.rw0, R.rw1, 460, 150, -28, '되감기(공-막대로)');
// school
tone('solid', R.solid0, 196, 0.6, -27, '공이 단단한 면을 잃음');
tick('stick_off', R.stickOff0, 260, -25, '막대가 사라짐');
// nucleus
sweep('zoom_atom', R.zoomA0, R.zoomA1, 180, 520, -30, '산소 원자로 확대');
tick('nucleus', R.nuc, 300, -22, '핵(작은 점)');
tone('ratio', R.ratio, 130, 0.7, -25, '약 2만 배');
tone('size', R.size, 165, 0.6, -28, '원자 경계 = 크기');
// cloud
tick('strike', R.strike, 220, -21, '정해진 길 지움', 0.08);
R.meas.forEach((m, i) => tick(`meas_${i + 1}`, m, 440, -19, `측정 ${i + 1}: 한 점에서 찾아짐`, 0.05));
{
  // 빠른 구간: 찍히는 시각에서 표본만(간격 0.13 s 이상), 뒤로 갈수록 작게
  let last = -1, k = 0;
  for (let i = R.meas.length; i < M.NMEAS; i++) {
    if (T[i] - last < 0.13) continue;
    last = T[i]; k++;
    const q = (T[i] - R.fast0) / (R.fast1 - R.fast0);
    tick(`rain_${String(k).padStart(2, '0')}`, T[i], 400 + 60 * ((k * 7) % 5) / 4, -23 - 9 * q, '측정이 빨라짐(표본)', 0.035);
  }
  add('rain_bed', R.fast0 + 0.25, 'env_noise', {points: [[0, 0], [1.5, 0.25], [R.fast1 - R.fast0 - 0.4, 0.6], [R.fast1 - R.fast0, 0]], low: 220, high: 650, gain_db: -30}, '수많은 측정이 쌓이는 바탕');
}
tick('box_near', R.near, 360, -21, '가까운 창: 점이 많음');
tick('box_far', R.far, 240, -24, '먼 창: 점이 적음');
// pairs
sweep('zoom_mol', R.zoomB0, R.zoomB1, 520, 180, -30, '분자 전체로');
tone('ten', R.ten, 220, 0.5, -26, '전자 10개');
tone('inner', R.inner, 247, 0.5, -26, '안쪽 1쌍');
tick('pair_up', R.pairUp, 330, -24, '둘씩 짝');
tone('bond', R.bond0, 262, 1.2, -25, '결합 전자쌍(한색) 생김');
tone('lone', R.lone0, 175, 1.2, -24, '비공유 전자쌍(난색) 생김');
// angle
swell('push', R.push, 1.6, [98, 147], -23, '네 쌍이 서로 밀어냄');
tick('tetra', R.tet, 300, -23, '정사면체');
tone('a109', R.a109, 220, 0.5, -26, '109.5°');
swell('swell_lone', R.swell0, 1.2, [87, 131], -23, '비공유 쌍이 더 넓게 퍼짐');
tick('shove', R.shove, 250, -22, '결합 쌍을 더 세게 밈');
add('close', R.close0, 'tone', {freq: 220, glide_to: 196, dur: R.close1 - R.close0, attack: 0.1, release: 0.4, harmonics: [1, 0.3], gain_db: -26}, '각이 109.5° → 104.5° 로 좁아짐');
tick('a104', R.close1, 330, -21, '104.5°');
// whole
swell('merge', R.whole0, 1.6, [110, 147], -25, '네 갈래가 한 덩어리로');
// polar
sweep('shift', R.shift0, R.shift1, 300, 150, -29, '결합 구름이 산소 쪽으로 쏠림');
tick('neg', R.neg, 200, -23, 'δ−(산소 쪽)');
tick('pos', R.pos, 380, -23, 'δ+(수소 쪽)');
[0, 0.18, 0.36].forEach((o, i) => tick(`hbond_${i + 1}`, R.hb + o, 300 - 30 * i, -23, '이웃 분자와 맞물림'));
// scale
sweep('zoom_out', R.zoomOut0, R.zoomOut1, 520, 120, -24, '물 한 방울까지 멀어짐');
tone('count', R.count, 147, 0.8, -24, '10²¹ 개보다 많이');

const out = {version: 1, notes: '설명용 합성음(녹음 아님 — 전자 구름은 소리가 없다). make_sound.mjs 가 model.mjs 의 같은 시계(plan)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev.sort((a, b) => a.at - b.at)};
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`sound.json: ${ev.length} events, max freq ${Math.max(...ev.map(e => e.params.freq || e.params.f_start || e.params.high || Math.max(...(e.params.freqs || [0]))))} Hz`);
