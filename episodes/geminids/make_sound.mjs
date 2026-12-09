// 95 쌍둥이자리 유성우 — sound.json 을 같은 시계(plan.mjs)에서 만든다(PLAN.md 7절).
//   node episodes/geminids/make_sound.mjs [--timeline F]
// 모두 합성한 설명용 소리(녹음 아님 — 별똥별은 땅에서 소리가 들리지 않는다). 기본음 700 Hz 아래(높은 tick 은 짧게), 음악 없음, 내레이션보다 작게.
//  작업자 A 의 장면(plan.sounds): hook 첫 소리 swell(0.05초)·밝은 별똥별 tick·"한 점에서" tone, name 의 별똥별 스침 chirp·어원 tick,
//    radiant 의 머리 tick(눈이 옮겨 가는 동안은 비움)·눈 이동 chirp·모임 tone, year 의 달넘이 tone·절정 tick·도시 chirp.
//  작업자 B(history·essence·path·cross·close)·C(entry·parent·sparse)의 장면: scenes_b.mjs 의 soundsB(tl), scenes_c.mjs 의 soundsC(tl)(있으면) 그대로.
// 이 파일이 쓰는 sound.json 은 생성물이다 — 손으로 고치지 말 것.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const argv = process.argv, arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const {loadTimeline} = await import(pathToFileURL(path.join(root, 'pipeline/render/timeline.mjs')));
const tlFile = path.resolve(arg('--timeline', path.join(root, 'outputs/geminids/narration/timeline.json')));
const tl = loadTimeline(tlFile);
const {plan, sounds} = await import('./plan.mjs');
const ev = sounds(plan(tl)), n = {A: ev.length, B: 0, C: 0};
for (const [file, fn, who] of [['./scenes_b.mjs', 'soundsB', 'B'], ['./scenes_c.mjs', 'soundsC', 'C']]) {
  try {
    const m = await import(file);
    if (m[fn]) { const e = m[fn](tl) || []; n[who] = e.length; ev.push(...e); }
  } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND') console.warn(`[make_sound] ${file} 가 아직 없습니다 — 작업자 ${who} 장면 소리 없이 씁니다`);
    else console.warn(`[make_sound] ${file} 를 읽지 못했습니다 — 작업자 ${who} 장면 소리 없이 씁니다:`, e.message);
  }
}
const ids = new Set(); for (const e of ev) { if (ids.has(e.id)) throw new Error(`소리 사건 id 가 겹칩니다: ${e.id}`); ids.add(e.id); }
const tAt = e => (typeof e.at === 'number' ? e.at : tl.at(e.at));
for (const e of ev) { const x = tAt(e); if (!(x >= 0 && x < tl.duration)) throw new Error(`소리 사건 ${e.id} 의 시각 ${x} 가 0~${tl.duration} 밖입니다`); }
ev.sort((a, b) => tAt(a) - tAt(b));
fs.writeFileSync(path.join(here, 'sound.json'), JSON.stringify({version: 1,
  notes: '설명용 합성음(녹음 아님 — 별똥별은 땅에서 소리가 들리지 않는다). make_sound.mjs 가 plan.mjs 의 같은 시계(hook·name·radiant·year)와 scenes_b.mjs 의 soundsB(history·essence·path·cross·close), scenes_c.mjs 의 soundsC(entry·parent·sparse)로 만든다 — 손으로 고치지 말 것. 기본음 700 Hz 아래, 음악 없음.',
  ambient: {enabled: false}, music: {enabled: false}, events: ev}, null, 1) + '\n');
console.log(`[make_sound] ${ev.length}개(A ${n.A}, B ${n.B}, C ${n.C}) → episodes/geminids/sound.json (타임라인 ${path.relative(root, tlFile)})`);
