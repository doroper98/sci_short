// 땅에서 올려다본 나선 — 나선 전체가 2단과 함께 하늘을 가로지르며 커진다(별·산등성이는 제자리).
//   SCISHORT_ROOT=$PWD node samples/rocket-spiral/ground.mjs OUT.mp4 [--still T PNG]
// 2026-12-18 사용자(샘플 A 를 보고): "저 나선 파티클만 보면 로켓이 제자리에서 뱅글뱅글 도는것처럼 보이잖아. 이동하는거 아니었어?"
//   → 맞다. 샘플 A 는 2단을 따라가는 시점이었다. 이 장면은 땅의 시점이고, 따라가는 시점은 오른쪽 작은 원(인셋)으로 함께 보인다.
// 같은 날 사용자(땅 시점 첫 판을 보고): "시작할때 나선이 너무 작게 보여" → 나선이 이미 자란 때부터 시작, 더 가까운 하늘, 좁은 화각, 회전면을 시선 쪽으로.
// 세계 단위는 km. 관측자는 원점(마우나케아 높이는 무시), y 가 위.
// 확인한 값: 고도 약 240 km(150마일)·속도 초속 약 8 km(5마일) — Keck 천문대 John O'Meara(PetaPixel 2026-12-15, KHON2 인용).
// 확인하지 못한 값: 나선이 하늘을 지나간 방향과 걸린 시간, 나선의 실제 크기, 배출 속도 → 화면에 숫자로 쓰지 않는다.
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {P, particles, localPos, Splat, sky, ridge, stageAxisLocal} from './spiral.mjs';
const ROOT = process.env.SCISHORT_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const {THREE} = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/three3d.mjs')));
const {createCanvas} = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/node_modules/@napi-rs/canvas/index.js')));

export const G = {
  duration: 10,
  t0_s: 4.4,            // 나선이 이미 자란 때부터 시작(2026-12-18 사용자: "시작할때 나선이 너무 작게 보여")
  alt_km: 240,          // Keck 설명(약 150마일)
  x0_km: 520,           // 처음 자리(관측자 앞쪽 하늘, 고도각 약 25°)
  x1_km: 250,           // 끝 자리(고도각 약 44°)
  z0_km: 90, z1_km: -30,    // 옆 방향 자리(오른쪽 아래 → 왼쪽 위로 비스듬히 지나게, 모형)
  scale_km: 13,         // 모형 단위 1 = 13 km(나선 크기는 확인한 값이 없다 — 모형)
  face_deg: 35,         // 회전면이 관측자 시선과 이루는 기울기(0 = 정면, 90 = 옆면). 방향은 확인한 자료 없음 — 모형
  pitch_deg: 42, vfov_deg: 62,
  flux: 4.0, dref_km: 300,
  inset: null,          // 2026-12-18 사용자: "2단을 따라가며 보면 이라는 동그란 부분은 없어도 될거 같고" → 끔. 켜려면 {x, y, size, from, to}
};
const smooth = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };

/** 시각 t(초)의 2단 자리(세계, km). 궤도 속도로 곧게 지나간다 — 일정한 빠르기(땅에서 보면 가까워질수록 빨라 보인다). */
export function centerAt(t, g = G) { const q = t / g.duration; return [g.x0_km + (g.x1_km - g.x0_km) * q, g.alt_km, g.z0_km + (g.z1_km - g.z0_km) * q]; }
/** 2단 틀(회전면 xy, 법선 z) → 세계. 회전면을 클립 가운데 시각의 시선에 대해 face_deg 만 기울인다(나선이 둥글게 읽히도록). */
export function planeBasis(g = G) {
  const m = centerAt(g.duration / 2, g), n = Math.hypot(...m), s = m.map(v => -v / n);          // 시선의 반대(관측자 쪽)
  let e1 = [s[2], 0, -s[0]]; const n1 = Math.hypot(...e1); e1 = e1.map(v => v / n1);              // 옆(수평)
  const e2 = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]]; // 시선에 수직인 위쪽
  const a = g.face_deg * Math.PI / 180, b2 = e2.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)), nn = s.map((v, i) => v * Math.cos(a) - e2[i] * Math.sin(a));
  return [e1, b2, nn];
}
export function toWorldGround(l, c, g = G, B = planeBasis(g)) {
  return [0, 1, 2].map(i => c[i] + g.scale_km * (l[0] * B[0][i] + l[1] * B[1][i] + l[2] * B[2][i]));
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) {
  const out = path.resolve(process.argv[2] || 'ground.mp4');
  const stage = kit.createStage({theme: 'film'}), {W, H} = stage;
  const bg = createCanvas(W, H); sky(bg.getContext('2d'), W, H);
  const {list, w} = particles({...P, duration: G.t0_s + G.duration});
  const B = planeBasis(G);
  const cam = new THREE.PerspectiveCamera(G.vfov_deg, W / H, 1, 5000);
  cam.position.set(0, 0, 0);
  const pitch = G.pitch_deg * Math.PI / 180;
  cam.lookAt(Math.cos(pitch), Math.sin(pitch), 0.0);
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const f = (H / 2) / Math.tan(G.vfov_deg / 2 * Math.PI / 180);
  const main = new Splat(W, H, createCanvas);
  const IS = G.inset ? G.inset.size : 2, ins = new Splat(IS, IS, createCanvas);
  const v3 = new THREE.Vector3();

  function drawMain(t) {
    main.clear();
    const c = centerAt(t), tp = t + G.t0_s;
    for (const pt of list) {
      const q = localPos(pt, tp); if (!q) { if (pt.tau > tp) break; continue; }
      const wp = toWorldGround(q.l, c, G, B);
      v3.set(wp[0], wp[1], wp[2]).applyMatrix4(cam.matrixWorldInverse);
      const depth = -v3.z; if (depth < 1) continue;
      v3.applyMatrix4(cam.projectionMatrix);
      const sx = (v3.x * 0.5 + 0.5) * W, sy = (1 - (v3.y * 0.5 + 0.5)) * H;
      if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
      const dist = Math.hypot(wp[0], wp[1], wp[2]), elev = Math.asin(wp[1] / dist);
      const air = 0.45 + 0.55 * smooth((elev * 180 / Math.PI - 8) / 14);          // 낮은 하늘은 공기를 길게 지나 조금 흐리다
      const sig = q.size * G.scale_km * f / depth * 0.6;
      main.add(sx, sy, sig, q.b * G.flux * air * (G.dref_km / dist) ** 2 * (1 + 0.6 * Math.min(1, sig / 3)));
    }
    // 햇빛을 받은 2단 몸체: 작은 점(멀어서 원통으로 보이지 않는다)
    v3.set(c[0], c[1], c[2]).project(cam);
    main.add((v3.x * 0.5 + 0.5) * W, (1 - (v3.y * 0.5 + 0.5)) * H, 1.2, 9);
    return main.toLayer();
  }

  // 인셋: 2단을 따라가는 시점(샘플 A 와 같은 물리, 회전면을 정면에서)
  function drawInset(t) {
    ins.clear();
    const s = IS / 2 / 11.5, tp = t + G.t0_s;   // 모형 단위 → px (반지름 11.5 단위가 창 가장자리)
    for (const pt of list) {
      const q = localPos(pt, tp); if (!q) { if (pt.tau > tp) break; continue; }
      ins.add(IS / 2 + q.l[0] * s, IS / 2 - q.l[1] * s, Math.max(0.8, q.size * s * 0.6), q.b * 1.3);
    }
    return ins.toLayer();
  }

  function frame(t) {
    const ctx = stage.ctx;
    ctx.drawImage(bg, 0, 0);
    const layer = drawMain(t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    kit.lit(stage, k => k.drawImage(layer, 0, 0), {gain: 0.6});
    ctx.restore();
    ridge(ctx, W, H);
    // 인셋
    const a = G.inset ? smooth((t - G.inset.from) / 0.5) * (1 - smooth((t - G.inset.to + 0.3) / 0.3)) : 0;
    if (a > 0) {
      const {x, y, size} = G.inset, cx = x + size / 2, cy = y + size / 2;
      ctx.save(); ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, 7); ctx.fillStyle = 'rgba(6,9,18,0.92)'; ctx.fill();
      ctx.save(); ctx.clip();
      const il = drawInset(t);
      ctx.globalCompositeOperation = 'lighter';
      kit.lit(stage, k => { k.save(); k.globalAlpha = a; k.drawImage(il, x, y); k.restore(); }, {gain: 0.5});
      ctx.globalCompositeOperation = 'source-over';
      // 2단(가운데, 회전하는 짧은 원통의 옆모습 — 시안은 2D, 본편은 three.js 원통)
      const ax = stageAxisLocal(w, t + G.t0_s);
      ctx.translate(cx, cy); ctx.rotate(-Math.atan2(ax[1], ax[0]));
      ctx.fillStyle = '#8C8A84'; ctx.fillRect(-20, -5, 26, 10);
      ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(200,215,235,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, 7); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.globalAlpha = a;
      stage.text('2단을 따라가며 보면', x + 10, y - 58, {size: 30, weight: 700, color: '#E8EEF8'});
      stage.text('제자리에서 도는 나선', x + 10, y - 18, {size: 26, weight: 500, color: '#9FB0C8'});
      ctx.restore();
    }
    stage.text('땅에서 올려다보면', 60, 300, {size: 40, weight: 700, color: '#E8EEF8'});
    stage.text('나선 전체가 2단과 함께 하늘을 가로지르며 커집니다', 60, 356, {size: 28, weight: 500, color: '#9FB0C8'});
    stage.text('설명 모형 · 시간 압축 · 지나간 방향은 확인한 자료 없음', 60, 404, {size: 24, weight: 500, color: '#7F90A8'});
    kit.filmLook(stage, t, kit.loadLook({}));
  }

  const si = process.argv.indexOf('--still');
  if (si > 0) { const t = +process.argv[si + 1]; frame(t); fs.writeFileSync(process.argv[si + 2], stage.canvas.toBuffer('image/png')); console.log('still', t); }
  else { const t0 = Date.now(); await kit.renderVideo({stage, duration: G.duration, frame, out, crf: 20}); console.log('done', (Date.now() - t0) / 1000); }
}
