// 97 — 공용 부품의 생김새를 확인하는 시험 그림(장면 코드 전). node episodes/quantum-jump/tools/proto.mjs
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(HERE, '../..');
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const K = await import(pathToFileURL(path.join(HERE, 'kit.mjs'))); const M = K.M;
const theme = kit.resolveTheme('film'), stage = kit.createStage({theme});
const lookOpt = kit.loadLook({background: {cx: 0.36, cy: 0.41}});
const s = Math.SQRT1_2;
const shots = [
  ['1s', () => { K.drawCloud(stage, M.weights([1, 0, 0])); K.nucleus(stage.ctx); K.ladder(stage, {pop: [1, 0, 0]}); }],
  ['2p', () => { K.drawCloud(stage, M.weights([0, 1, 0])); K.nucleus(stage.ctx); K.ladder(stage, {pop: [0, 1, 0], arrows: [{from: 1, to: 2, q: 1}], gapText: {from: 1, to: 2, text: '10.2 eV'}}); K.bigNumber(stage, '+10.2 eV', 390, 1150, {sub: '흡수한 빛의 에너지'}); }],
  ['3d', () => { K.drawCloud(stage, M.weights([0, 0, 1])); K.nucleus(stage.ctx); K.ladder(stage, {pop: [0, 0, 1], levels: 6}); K.stripRow(stage, 0, '수소', M.BALMER.map(b => [b.nm, 1])); K.stripAxis(stage); }],
  ['mix-up', () => { K.drawCloud(stage, M.weights([s, s, 0], 0)); K.nucleus(stage.ctx); kit.lit(stage, c => K.lightWave(c, {kind: 'uv', t: 1.0, env: K.envIn(1.0, 0, 2.4)})); K.ladder(stage, {pop: [0.5, 0.5, 0]}); K.chip(stage, '아주 느리게 · 파장과 출렁임 횟수는 줄임', 390, 1200); }],
  ['mix-down', () => { K.drawCloud(stage, M.weights([s, s, 0], Math.PI)); K.nucleus(stage.ctx); kit.lit(stage, c => K.lightWave(c, {kind: 'uv', t: 1.2, env: K.envIn(1.2, 0, 2.4)})); K.ladder(stage, {pop: [0.5, 0.5, 0]}); }],
  ['emit-red', () => { K.drawCloud(stage, M.weights([0, s, s], 0, 0)); K.nucleus(stage.ctx); kit.lit(stage, c => K.lightWave(c, {kind: 'red', t: 3.0, env: K.envOut(3.0, 0, 4.5), x0: 390, x1: 1080})); K.ladder(stage, {pop: [0, 0.5, 0.5], arrows: [{from: 3, to: 2, q: 0.6}], gapText: {from: 3, to: 2, text: '1.89 eV'}});
    K.stripRow(stage, 0, '수소', [[656.28, 1]]); K.stripRow(stage, 1, '네온', M.NEON.map(([nm, I]) => [nm, 0.45 + 0.55 * Math.min(1, I / 300)]), {lamp: M.LAMP.ne}); K.stripRow(stage, 2, '나트륨', M.SODIUM.map(([nm]) => [nm, 1]), {lamp: M.LAMP.na}); K.stripAxis(stage); }],
  ['bohr', () => { const c = stage.ctx; for (const n of [1, 2, 3]) K.bohrRing(c, n); const [x, y] = M.ringPos(2, 0.7); K.electronBall(c, x, y); K.nucleus(c); K.ladder(stage, {pop: [0, 1, 0]}); K.head(stage, '1913년 · 보어의 그림', '정해진 궤도, 그 사이의 도약'); }],
  ['tube1', () => { K.tube(stage, 1, 1, 1); K.posterTitle(stage, 0, 0.5); }],
  ['tube3', () => { K.tube(stage, 3.2, 1, 1); K.posterTitle(stage, 0, 0.72); }],
  ['tube10', () => { K.tube(stage, 10, 1, 1); K.posterTitle(stage, 0, 0.72); }],
];
const times = shots.map((x, i) => ({t: i, label: x[0]}));
async function frame(t) {
  kit.filmBackground(stage, lookOpt);
  stage.ctx.save(); shots[Math.round(t)][1](); stage.ctx.restore();
  K.captionBand(stage.ctx); K.unlitRect(stage, 0, 1236, 1080, 684, 1);
  kit.filmLook(stage, t, lookOpt);
}
const out = path.join(ROOT, 'outputs/quantum-jump/proto');
await kit.renderStills({stage, times, frame, outDir: out, prefix: 'p', cols: 5});
console.log('→', out);
