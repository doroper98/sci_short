// 격자 선이 허공에서 끝나는 곳을 찾는다: 이어지지 않은 끝인데 아직 밝고, 화면 안이고, 물체(지구·사과·시계) 뒤도 아닌 점.
// node episodes/spacetime/tools/line_ends.mjs [간격초=0.2]   (그림은 그리지 않아 빠르다)
import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), root = path.resolve(here, '../..');
const kit = await import(pathToFileURL(path.join(root, 'pipeline/render/index.mjs'))), ep = await import(pathToFileURL(path.join(here, 'scenes.mjs'))), W = await import(pathToFileURL(path.join(here, 'world3d.mjs')));
const tl = kit.loadTimeline(process.env.TL || path.join(root, 'outputs/spacetime/preview.json')), stage = kit.createStage({theme: kit.resolveTheme(ep.theme)}), step = Number(process.argv[2] || 0.2);
let T = 0, bad = []; const V = W.vec;
W.PROBE.on = (L, cam) => { const E = new Map(), m = [...W.PROBE.mask], floor = L.floor;
  for (let i = 0; i < L.k; i++) for (const e of [0, 1]) { const o = i * 12 + e * 6, p = [0, 1, 2].map(j => (L.pos[o + j] + L.pos[o + 3 + j]) / 2), key = p.map(v => v.toFixed(3)).join(), c = L.nor[o], q = E.get(key); if (q) q.n++; else E.set(key, {n: 1, p, c}); }
  const all = [...E.values()], lo = 0, hi = 1; if (tl.sceneAt(T).id === 'path') return {};   // path 의 선은 판 가장자리에서 끝나는 것이 맞다
  const one = all.filter(q => q.n === 1);
  for (const q of one) { if (one.some(o => o !== q && Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1], o.p[2] - q.p[2]) < 0.006)) continue;   // 반올림으로 갈린 같은 점
    const b = (q.c - lo) / (hi - lo || 1); if (b < 0.02) continue; const [x, y] = W.project(V(...q.p)); if (x < 4 || x > 1076 || y < 4 || y > 1916) continue;
    const d = V(...q.p).sub(cam.position), l = d.length(); if (m.some(([k, r]) => { const v = k.clone().sub(cam.position), s = v.length(), g = d.dot(v) / l / s; return 1 - g * g < (r / s) ** 2; })) continue; bad.push([tl.sceneAt(T).id, T.toFixed(2), Math.round(x), Math.round(y), b.toFixed(2)]); }
  return {}; };
let n = 0; for (T = 0; T < tl.duration; T += step, n++) { const scene = tl.sceneAt(T); stage.ctx.save(); ep.scenes[scene.id](stage, T, scene.p, {tl, events: tl.events([]), theme: ep.theme, scene, local: scene.local, kit}); stage.ctx.restore(); }
const by = {}; for (const b of bad) (by[b[0]] ??= []).push(b); console.log('frames', n, 'open ends', bad.length); for (const k in by) console.log(k, by[k].length, JSON.stringify(by[k].slice(0, 6)), 'max', Math.max(...by[k].map(b => b[4])), JSON.stringify(by[k].sort((a, b) => b[4] - a[4]).slice(0, 4)));
