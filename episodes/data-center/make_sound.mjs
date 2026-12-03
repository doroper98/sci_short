// 30 데이터 센터 — sound.json 을 model.mjs 의 같은 시계(plan)로 만든다. 실행: node episodes/data-center/make_sound.mjs
// 모두 합성한 설명용 소리(녹음 아님). 기본음·잡음 대역 모두 700 Hz 아래(사용자 규칙).
//  - 전기가 들어옴: 낮은 웅웅(부풀음) · 열이 차오름: 낮은 부풀음 · 되감기: 내려가는 쓸림
//  - 서버가 칸에 꽂힘: 칸마다 틱(그림과 같은 시각) · 신호: 조금 높은 틱 · kW 막대: 음(같은 높이, 세기만 다름)
//  - 공기 흐름: 낮은 대역 잡음 바탕 · 랙이 돎: 쓸림 · 빛의 왕복: 보냄 틱 · 돌아옴 틱(TRIP_SEC 간격 — 그림과 같은 시계)
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
import * as M from './model.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tl = loadTimeline(path.join(root, 'outputs/data-center/narration/timeline.json'));
const R = M.plan(tl), ev = [];
const r3 = x => Math.round(x * 1000) / 1000;
const add = (id, at, kind, params, means) => ev.push({id, at: r3(at), kind, params, means});
const tick = (id, at, freq, g, means, decay = 0.06) => add(id, at, 'tick', {freq, decay, click: 0.1, gain_db: g}, means);
const tone = (id, at, freq, dur, g, means, o = {}) => add(id, at, 'tone', {freq, dur, attack: 0.03, release: Math.min(0.4, dur / 2), harmonics: [1, 0.3], gain_db: g, ...o}, means);
const swell = (id, at, dur, freqs, g, means) => add(id, at, 'swell', {dur, freqs, attack: 0.4, cutoff: 600, gain_db: g}, means);
const sweep = (id, a, b, f0, f1, g, means) => add(id, a, 'whoosh', {dur: Math.max(0.2, b - a), f_start: f0, f_end: f1, gain_db: g}, means);
const bed = (id, a, b, lo, hi, g, means) => add(id, a, 'env_noise', {points: [[0, 0], [0.6, 1], [Math.max(0.7, b - a - 0.6), 1], [Math.max(0.8, b - a), 0]], low: lo, high: hi, gain_db: g}, means);
const sc = id => tl.scene(id);

// hook — 전기가 들어오고 열이 차오름(결과 먼저)
swell('power_on', 0.02, 1.4, [98, 147], -21, '전기가 들어옴(첫 소리 0.3초 안)');
tick('power_tick', 0.02, 300, -24, '전원', 0.05);
swell('heat_up', R.heat0 + 0.2, 1.8, [110, 165], -25, '홀의 공기가 열로 차오름');
sweep('rewind', R.rw0, R.rw1, 460, 150, -28, '되감기');
// origin
sweep('zoom_out', R.out0, R.out1, 420, 160, -30, '건물로 물러남');
tick('calc', R.calc, 360, -24, '계산'); tick('store', R.store, 330, -24, '저장'); tick('trade', R.trade, 400, -24, '주고받기');
tone('eniac_kw', R.kw150, 147, 0.8, -24, '에니악 150 kW');
// heat
sweep('zoom_chip', R.zoomC0, R.zoomC1, 180, 520, -30, '칩으로 확대');
bed('switching', R.sw, R.back0, 220, 600, -33, '스위치가 켜지고 꺼지는 바탕(표본 아님)');
tick('current', R.cur, 420, -23, '전류');
swell('heat_chip', R.hot, 1.4, [110, 165], -25, '열이 됨');
tick('signal', R.sig, 520, -24, '아주 약한 빛 신호', 0.04);
tone('equal', R.almost, 196, 0.6, -26, '들어간 전기 ≈ 나온 열');
sweep('zoom_back', R.back0, R.back1, 520, 180, -30, '홀로 돌아옴');
swell('vent', R.vent, 1.6, [98, 147], -25, '열을 밖으로');
// rack
sweep('zoom_rack', R.zoomR0, R.zoomR1, 180, 520, -30, '랙으로 확대');
tick('one_u', R.slot, 300, -24, '한 칸');
M.SLOTS.forEach((sl, i) => { if (i % 2) return; tick(`slot_${String(i + 1).padStart(2, '0')}`, R.fill0 + (R.fill1 - R.fill0) * i / M.SLOTS.length, 260 + (i % 6) * 10, -27, '서버가 칸에 꽂힘', 0.04); });
tick('net', R.net, 480, -24, '통신 장비'); tick('fiber', R.fiber, 520, -25, '광케이블 빛 신호', 0.04);
tone('substation', R.sub, 110, 0.7, -25, '변전 설비'); tone('ups', R.ups, 131, 0.6, -25, '배터리'); tick('rack_in', R.inn, 300, -24, '랙으로 들어옴');
tone('kw_avg', R.kwAvg, 165, 0.5, -30, '보통 랙 kW'); tone('kw_ai', R.kwAi, 165, 0.8, -23, '인공지능 랙 120 kW'); tone('kw_eniac', R.kwEn, 165, 0.8, -23, '에니악 150 kW');
// air
bed('airflow', R.hall0, sc('air').end, 120, 450, -31, '공기 흐름(설명용 바탕)');
sweep('flip', R.flip0, R.flip1, 300, 180, -28, '랙이 돌아 마주 봄');
tick('cold_aisle', R.coldA, 360, -24, '찬 통로'); tick('hot_aisle', R.hotA, 250, -24, '뜨거운 통로');
tone('crah', R.crah, 147, 0.6, -27, '냉각기');
// liquid
swell('pour', R.pour0, Math.max(0.6, R.pour1 - R.pour0), [98, 147], -27, '같은 열을 붓는다');
tone('ratio', R.ratio, 220, 0.6, -25, '물의 3,509배');
tick('plate_on', R.stick + 0.6, 280, -23, '냉각판이 붙음');
bed('water', R.carry - 0.6, sc('liquid').end, 150, 500, -31, '물이 흘러 열을 실어 감');
// pue
tone('total', R.total, 131, 0.7, -26, '전체 전기');
tick('it', R.it, 330, -24, 'IT 장비 몫');
tick('divide', R.div, 400, -23, '나눗셈');
tone('pue', R.name, 196, 0.6, -25, 'PUE');
tick('one', R.one, 300, -24, '값 1');
tone('avg', R.avg, 175, 0.6, -25, '세계 평균 약 1.5');
// place
sweep('outside', R.cold - 0.3, R.cold + 1.0, 400, 160, -28, '바깥 공기가 들어옴');
add('chiller_rest', R.cold - 0.3, 'tone', {freq: 147, glide_to: 110, dur: 1.3, attack: 0.1, release: 0.4, harmonics: [1, 0.3], gain_db: -27}, '냉동기가 쉼');
{ // 요청마다 왕복 한 번(그림과 같은 식) — 장면 끝까지
  const g0 = R.go - 0.2, per = M.TRIP_SEC + M.TRIP_GAP;
  for (let k = 0; g0 + k * per < tl.scene('place').end - 0.2; k++) {
    const t0 = g0 + k * per, tag = k ? `_${k + 1}` : '';
    tick(`send${tag}`, t0, 480, k ? -26 : -22, '빛 보냄', 0.04);
    if (t0 + M.TRIP_SEC / 2 < tl.scene('place').end) tick(`arrive${tag}`, t0 + M.TRIP_SEC / 2, 400, -27, '1,000 km 에 닿음', 0.04);
    if (t0 + M.TRIP_SEC < tl.scene('place').end) tick(`return${tag}`, t0 + M.TRIP_SEC, 480, k ? -26 : -22, '돌아옴(실제 약 0.01초)', 0.04);
  }
}
// close
swell('close', R.end0 + 0.5, 2.0, [98, 147], -27, '전기 → 계산 → 열을 밖으로');

const out = {version: 1, notes: '설명용 합성음(녹음 아님). make_sound.mjs 가 model.mjs 의 같은 시계(plan)로 만든다 — 손으로 고치지 말 것. 기본음·잡음 대역 모두 700 Hz 아래.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev.sort((a, b) => a.at - b.at)};
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`sound.json: ${ev.length} events, max freq ${Math.max(...ev.map(e => e.params.freq || e.params.f_start || e.params.high || Math.max(...(e.params.freqs || [0]))))} Hz`);
