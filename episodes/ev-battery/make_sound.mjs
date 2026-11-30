// 39 전기차 배터리 — sound.json 을 model.mjs 의 같은 시계(plan)에서 만든다. 실행: node episodes/ev-battery/make_sound.mjs
// 모두 합성한 설명용 소리(녹음 아님). 기본음·잡음 대역 모두 700 Hz 아래(사용자 규칙).
//  - 팩을 채움: 셀 100개가 찰 때마다 틱(원통 쪽 330 Hz — 잦음, 각형 쪽 220 Hz — 한 번), 다 차면 낮은 둥 · 되감기: 낮은 쓸림
//  - 두 길: 전자가 모터를 지날 때 낮은 틱(180 Hz), 이온이 분리막을 지날 때 다른 높이의 틱(300 Hz) — 방전·충전 모두
//  - 직렬로 이음: 이을 때마다 짧은 틱, 음높이가 전압에 따라 오름(200 → 500 Hz)
//  - 되먹임: 고리를 한 바퀴 돌 때마다 틱(냉각이 약하면 점점 잦아지고, 충분하면 느리게 고름)
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const tl = JSON.parse(fs.readFileSync(path.join(root, 'outputs/ev-battery/narration/timeline.json'), 'utf8'));
const R = M.plan(tl), ev = [];
const r3 = x => Math.round(x * 1000) / 1000;
const add = (id, at, kind, params, means) => ev.push({id, at: r3(at), kind, params, means});
const thud = (id, at, g = -15, means = '다 참') => add(id, at, 'custom', {layers: [{kind: 'tone', params: {freq: 87, dur: 0.5, attack: 0.01, release: 0.4, harmonics: [1, 0.5, 0.25], gain_db: g}}]}, means);
const tick = (id, at, freq, g, means, decay = 0.05) => add(id, at, 'tick', {freq, decay, click: 0.12, gain_db: g}, means);

function fillTicks(key, t0, t1, g = -20) {
  for (let n = M.TICK_EVERY; n <= M.N_CYL; n += M.TICK_EVERY) tick(`fill_${key}_c${n}`, M.fillTimeCyl(n, t0, t1), 330, g, `원통형 셀 ${n}개째가 참`, 0.03);
  for (let n = M.TICK_EVERY; n <= M.N_PRI; n += M.TICK_EVERY) tick(`fill_${key}_p${n}`, M.fillTimePri(n, t0, t1), 220, g + 2, `각형 셀 ${n}개째가 참`, 0.08);
  thud(`${key}_full`, t1, -15, `같은 ${M.PACK_WH / 1000} kWh 가 다 참(원통형 ${M.N_CYL}개 · 각형 ${M.N_PRI}개)`);
}
function flowTicks(key, run, g = -21) {
  run.forEach(f => { tick(`el_${key}_${f.k}`, f.motor, 180, g, '전자가 모터(또는 충전기)를 지남', 0.06); tick(`ion_${key}_${f.k}`, f.sep, 300, g - 1, '리튬 이온이 분리막을 지남', 0.04); });
}
// hook
fillTicks('hook', R.hook.f0, R.hook.f1, -19);
add('rewind', R.hook.rw0, 'whoosh', {dur: R.hook.rw1 - R.hook.rw0, f_start: 480, f_end: 150, gain_db: -25}, '되감기 — 빈 틀로');
// origin
tick('cannon', R.cannon, 120, -18, '줄지어 선 대포', 0.12);
tick('jar', R.jar, 240, -19, '라이덴병', 0.08);
add('charge', R.charge, 'tone', {freq: 150, dur: 1.0, attack: 0.4, release: 0.5, harmonics: [1, 0.3], gain_db: -26}, '이은 단지에 전기가 참(설명용 지속음)');
tick('cells', R.cells + 0.3, 300, -19, '리튬 이온 전지', 0.08);
tick('year', R.year, 220, -18, '1991', 0.1);
// essence · cell · close: 두 길
flowTicks('ess', R.flow);
flowTicks('dis', R.dis, -23);
flowTicks('chg', R.chg, -23);
flowTicks('cl', R.cflow);
// wind
add('winding', R.w0, 'whoosh', {dur: R.w1 - R.w0, f_start: 160, f_end: 260, gain_db: -28}, '띠를 둥글게 맒');
tick('can', R.can, 200, -17, '금속 캔', 0.12);
add('flatwind', R.flat0, 'whoosh', {dur: R.flat1 - R.flat0, f_start: 160, f_end: 260, gain_db: -28}, '띠를 납작하게 감음');
tick('box', R.box, 170, -17, '금속 상자', 0.12);
// pack
R.linkT.forEach((t, i) => tick(`link_${i}`, t, 200 + 300 * i / (M.SERIES - 1), -24, `셀 ${i + 1}개째를 직렬로 이음(전압 ${(M.CYL.V * (i + 1)).toFixed(1)} V)`, 0.03));
tick('module', R.module, 240, -18, '모듈', 0.1);
tick('pack_frame', R.packT, 200, -18, '팩', 0.1);
add('to_car', R.car, 'whoosh', {dur: 1.2, f_start: 300, f_end: 140, gain_db: -26}, '팩이 차 바닥으로');
// compare
tick('energy', R.energy, 260, -17, `각형 하나 = 원통형 하나의 ${M.RATIO.toFixed(1)}배`, 0.1);
fillTicks('cmp', R.fill0, R.fill1, -21);
tick('gap', R.gapHi, 280, -18, `틈 ${M.GAP_PCT.toFixed(1)}%`, 0.08);
tick('flush', R.flush, 220, -18, '각형은 틈 거의 없음', 0.08);
tick('core', R.core, 260, -18, `가운데 → 겉면 ${M.CYL_CORE} / ${M.PRI_CORE} mm`, 0.08);
tick('plate', R.plate, 180, -17, '냉각판', 0.12);
add('bulge', R.bul0, 'tone', {freq: 95, dur: R.frame - R.bul0 + 0.3, attack: 0.4, release: 0.4, harmonics: [1, 0.4], gain_db: -26}, '평평한 벽이 부풂(설명용 지속음)');
thud('frame', R.frame + 0.3, -16, '틀이 눌러 줌');
add('links', R.links0, 'whoosh', {dur: R.links1 - R.links0, f_start: 200, f_end: 420, gain_db: -28}, '이을 곳을 셈');
tick('pouch', R.pouch, 240, -19, '파우치형', 0.08);
tick('pframe', R.pframe, 170, -17, '바깥 틀', 0.12);
// runaway
R.lapsWeak.forEach((t, i) => tick(`lap_w_${i}`, t, 260, -20, '되먹임 한 바퀴(냉각이 약할 때 — 점점 잦아짐)', 0.04));
R.lapsStrong.forEach((t, i) => tick(`lap_s_${i}`, t, 200, -21, '되먹임 한 바퀴(냉각이 충분할 때 — 고름)', 0.05));
tick('sensors', R.sensors, 300, -19, '셀마다 온도를 잼', 0.06);
ev.sort((a, b) => a.at - b.at);
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1, notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 model.mjs 의 같은 시계(plan)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래.', ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(ev.length, 'events');
