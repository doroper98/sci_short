// 95 쌍둥이자리 유성우 — 첫 2초 시안(제작 세션, 2026-12-09). 서울에서 복사점을 따라가는 눈: 1초에 1시간으로 밤이 깊어지며 복사점이 떠오르고 땅(산등성이)이 내려간다.
// 한 시간치 별똥별 자취가 하늘에 붙어 겹쳐 쌓인다. 0·1·2·3초 프레임을 쓴다. 잰 값(270×480 회색, 차이 16/255 초과): 1초 15.8%, 2초 38.7%(문턱 10%·20%).
//   node episodes/geminids/tools/proto_hook.mjs [OUT_DIR] ['{"scale":1000,"cy":860}']   — sky.mjs(PLAN 2-2)의 출발점. 완성본에는 쓰이지 않는다.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = process.env.SCISHORT_ROOT || path.resolve(HERE, '../..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'outputs/geminids/dev/proto_hook')); fs.mkdirSync(OUT, {recursive: true});
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const K = await import(pathToFileURL(path.join(ROOT, 'episodes/geminids/kit.mjs')));
const M = await import(pathToFileURL(path.join(ROOT, 'episodes/geminids/model.mjs')));
const stars = JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes/geminids/stars.json'), 'utf8')).stars;
const opt = JSON.parse(process.argv[3] || '{}');
const scale = opt.scale ?? 1000, cy = opt.cy ?? 860, h0 = opt.h0 ?? 20.5, rate = opt.rate ?? 1, glow = opt.glow ?? '#4C4A52', glowH = opt.glowH ?? 560;
const theme = kit.resolveTheme('film'), stage = kit.createStage({theme});
const look = kit.loadLook({background: {cx: 0.5, cy: cy / 1920}});
const J0 = M.jd(2026, 12, 14, h0 - 9);
const BLOCKS = [];
for (let b = -2; b < 8; b++) BLOCKS.push(M.meteors(150, b + 10).map(m => ({...m, T: b + m.u, keep: M.rnd(m.i + b * 977, 9)})));
const ALL = BLOCKS.flat();
const ridgeDeg = az => 1.5 + 1.0 * Math.sin(az * 0.21 + 1) + 0.55 * Math.sin(az * 0.57 + 2) + 0.3 * Math.sin(az * 1.31 + 0.4);
const ridge2Deg = az => 0.5 + 0.7 * Math.sin(az * 0.33 + 4) + 0.35 * Math.sin(az * 0.9 + 1);
function ridgePath(c, cam, fn) {
  const F = cam.F, pts = [];
  for (let d = -75; d <= 75; d += 1.5) {
    const az = (cam.az + d) * M.D2R, a = fn(cam.az + d) * M.D2R;
    const u = [0, 1, 2].map(k => Math.cos(a) * (Math.cos(az) * F.N[k] + Math.sin(az) * F.E[k]) + Math.sin(a) * F.Z[k]);
    const p = M.camXY(u, cam); if (p.front) pts.push([p.x, p.y]);
  }
  c.beginPath(); c.moveTo(pts[0][0], 2200); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(pts[pts.length - 1][0], 2200); c.closePath();
}
function frame(t) {
  const hrs = t * rate, J = J0 + hrs / 24, cam = M.horizonCam(J, M.RADIANT, {scale, cx: 540, cy});
  kit.filmBackground(stage, look);
  const c = stage.ctx;
  // 지평선 가까운 하늘의 옅은 밝기(무광 그라디언트)
  const g = c.createLinearGradient(0, cam.horizonY - glowH, 0, cam.horizonY);
  g.addColorStop(0, kit.rgba(glow, 0)); g.addColorStop(1, kit.rgba(glow, 1));
  c.fillStyle = g; c.fillRect(0, cam.horizonY - glowH, 1080, glowH + 4);
  const skyClip = k => { k.save(); k.beginPath(); k.rect(0, 0, 1080, Math.max(0, cam.horizonY - 4)); k.clip(); };
  kit.lit(stage, k => {
    skyClip(k);
    for (const s of stars) { const p = M.camXY(M.unitOf(s.ra, s.dec), cam); if (p.front && p.x > -20 && p.x < 1100 && p.y > -20 && p.y < 1940) K.starDot(k, p.x, p.y, s.mag, Math.min(1, p.alt / 8)); }
    for (const m of ALL) {
      const age = hrs - (m.T - 0);      // 시간(하늘 시간) — 0 에 나타나 1시간 뒤 사라짐
      if (age < 0 || age > 1) continue;
      const Jm = J0 + m.T / 24;
      if (m.keep > M.seenRate(Jm) / 150) continue;
      const grow = Math.min(1, age / (rate * 3 / 30));                 // 3프레임에 걸쳐 그어짐
      const a = M.camXY(M.meteorDir(m, 0), cam), b = M.camXY(M.meteorDir(m, grow), cam);
      if (!a.front || !b.front) continue;
      const br = Math.max(0.35, Math.min(1, (6.5 - m.mag) / 4 + 0.35)), fade = Math.min(1, (1 - age) / 0.25);
      K.meteorTrail(k, a.x, a.y, b.x, b.y, 7 * (0.55 + 0.45 * br), br * fade);
    }
    k.restore();
  });
  ridgePath(c, cam, ridgeDeg); c.fillStyle = '#151518'; c.fill();
  ridgePath(c, cam, ridge2Deg); c.fillStyle = '#0B0B0D'; c.fill();
  K.unlitRect(stage, 0, Math.max(0, cam.horizonY - 40), 1080, 1920, 1);
  K.captionBand(c); K.unlitRect(stage, 0, 1236, 1080, 684, 1);
  K.posterTitle(stage, 0);
  kit.filmLook(stage, t, look);
  return cam;
}
for (const t of (opt.times ?? [0, 1, 2, 3])) { kit.clearGain(stage); const cam = frame(t); fs.writeFileSync(path.join(OUT, `f${t}.jpg`), await stage.canvas.encode('jpeg', 92)); console.log(t, 'horizonY', cam.horizonY.toFixed(0), 'alt', cam.alt.toFixed(1), 'az', cam.az.toFixed(1)); }
