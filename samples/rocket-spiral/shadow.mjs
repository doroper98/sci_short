// 지구 그림자 단면도 — 높이를 과장한 판. 땅은 그림자 속인데 높은 곳의 알갱이만 햇빛을 받는 까닭.
//   SCISHORT_ROOT=$PWD node samples/rocket-spiral/shadow.mjs OUT.mp4 [--still T PNG]
// 2026-12-18 사용자(실제 축척 시안을 보고): "그림자 부분은 좀 과장이 필요할거 같아."
//   실제 축척에서는 240 km 가 지구 반지름의 4% 라 그림자 경계와 나선의 높이 차이가 거의 보이지 않았다.
// 과장 방법(관계는 지킨다): 모든 높이를 EX 배로 키운다. 그러면 '머리 위가 햇빛을 받기 시작하는 높이'도 EX 배가 되어야 하므로
//   해의 깊이(관측자와 해가 진 경계 사이의 각) θ' 를 1/cosθ' − 1 = EX·(1/cosθ − 1) 로 함께 키운다.
//   → 나선 높이 : 햇빛이 닿기 시작하는 높이 = 실제와 같은 비(약 240 : 168 km)로 남는다. 화면에 '높이 과장(약 6배)'을 적는다.
// 단위: 지구 반지름 = 1. 햇빛은 왼쪽(−x)에서 온다. 해가 진 경계(햇빛이 닿는 마지막 선) = y = 1 인 접선.
// 숫자: 고도 약 240 km(Keck 천문대 설명), 해 깊이 약 13°(마우나케아 2026-12-11 05:50 HST 무렵, NOAA 간이식 계산값).
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const ROOT = process.env.SCISHORT_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const kit = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/index.mjs')));
const {THREE, drawThree, glowMat} = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/three3d.mjs')));
const {createCanvas} = await import(pathToFileURL(path.join(ROOT, 'pipeline/render/node_modules/@napi-rs/canvas/index.js')));
import {P, particles, localPos, Splat} from './spiral.mjs';

export const S = {EX: 6, alt_km: 240, earth_km: 6371, dep_deg: 13, px_per_unit: 1300, left: -0.12, tangent_y_px: 900, duration: 10,
  // 단면도 속 나선(2026-12-18 사용자: "F에도 나선 애니메이션이 있으면 좋겠어"). 크기는 더 크게 과장한 그림이다.
  // 같은 날: "shadow spiral에 나선이 너무 누워있는 느낌이고 이동하는게 없긴 해" → 덜 눕히고(squash), 2단의 궤도(고도 240 km 의 원)를 따라 이동.
  // 지나간 방향은 확인한 자료가 없다 — 모형(왼쪽 → 관측자 머리 위 쪽).
  spiral: {from: 3.6, tp0: 2.2, rate: 0.85, px_per_unit: 13, squash: 0.74, roll_deg: -8, box: [300, 240], phi0_deg: 12, phi1_deg: 27}};
export function geometry(s = S) {
  const dep = s.dep_deg * Math.PI / 180, need = s.EX * (1 / Math.cos(dep) - 1);
  const depX = Math.acos(1 / (1 + need)), alt = s.EX * s.alt_km / s.earth_km;
  return {depX, alt, obs: [Math.sin(depX), Math.cos(depX)], cld: [(1 + alt) * Math.sin(depX), (1 + alt) * Math.cos(depX)],
    litFrom_km: s.earth_km * (1 / Math.cos(dep) - 1)};
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) {
  const out = path.resolve(process.argv[2] || 'shadow.mp4');
  const stage = kit.createStage({theme: 'film'}), {W, H} = stage;
  const g = geometry(), U = S.px_per_unit, VW = W / U, VH = H / U;
  const CX = S.left + VW / 2, CY = 1 + S.tangent_y_px / U - VH / 2;
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(VH / 2 / 50) * 180 / Math.PI, W / H, 1, 200);
  cam.position.set(CX, CY, 50); cam.lookAt(CX, CY, 0);
  const sm = kit.smooth, cl = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const sx = x => (x - S.left) * U, sy = y => (CY + VH / 2 - y) * U;

  // 지구: 바깥 띠(링). 표면 가까이만 낮·밤 색, 속은 어둡게.
  const ring = new THREE.RingGeometry(0, 1, 1800, 24), p = ring.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), cosz = -x / r;
    const day = sm(cl(cosz, -0.02, 0.05)) * cl(r, 0.955, 0.995) ** 1.5, k = 0.45 + 0.55 * cl(r, 0.9, 1);
    col[i * 3] = (0.022 + 0.20 * day) * k; col[i * 3 + 1] = (0.028 + 0.27 * day) * k; col[i * 3 + 2] = (0.045 + 0.26 * day) * k;
  }
  ring.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const em = new THREE.MeshBasicMaterial({vertexColors: true}); em.userData.unlit = true;
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(ring, em));
  // 햇빛 줄(접선 위) + 접선(햇빛이 닿는 마지막 선)
  const rays = [];
  for (let y = 1.06; y < CY + VH / 2; y += 0.085) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0028), glowMat('#FFD9A0', 0.6, {opacity: 0.35})); rays.push({m, y, tan: false}); scene.add(m);
  }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0045), glowMat('#FFE2B0', 2.0, {opacity: 0})); rays.push({m, y: 1, tan: true}); scene.add(m); }
  const SP = S.spiral, {list} = particles({...P, duration: SP.tp0 + SP.rate * (S.duration - SP.from) + 0.5});
  const [BW, BH] = SP.box, spl = new Splat(BW, BH, createCanvas), rl = SP.roll_deg * Math.PI / 180;
  // 단면도 속 나선: 2단 틀의 회전면을 비스듬히 본 모습(세로로 눌러 납작하게). 알갱이는 땅 시점과 같은 물리.
  function spiralLayer(t) {
    spl.clear();
    const tp = SP.tp0 + SP.rate * (t - SP.from), k = SP.px_per_unit;
    for (const pt of list) {
      const q = localPos(pt, tp); if (!q) { if (pt.tau > tp) break; continue; }
      const x = q.l[0] * k, y = -q.l[1] * k * SP.squash;
      spl.add(BW / 2 + x * Math.cos(rl) - y * Math.sin(rl), BH / 2 + x * Math.sin(rl) + y * Math.cos(rl), Math.max(0.8, q.size * k * 0.5), q.b * 0.9);
    }
    spl.add(BW / 2, BH / 2, 1.6, 6);     // 햇빛을 받은 2단(점)
    return spl.toLayer();
  }
  const xR = S.left + VW;

  function frame(t) {
    const ctx = stage.ctx;
    kit.filmBackground(stage, kit.loadLook({}));
    const sweep = sm(cl(t, 0.2, 2.0));
    // 햇빛이 닿는 공기(옅은 채움): 접선 위 + 낮 쪽. 접선 아래 밤 쪽의 어두운 쐐기가 지구 그림자.
    ctx.fillStyle = `rgba(255,214,150,${0.14 * sweep})`; ctx.fillRect(0, 0, W, sy(1)); ctx.fillRect(0, sy(1), sx(0), H - sy(1));
    ctx.fillStyle = `rgba(4,8,18,${0.55 * cl(t, 2.8, 3.6)})`; ctx.fillRect(sx(0), sy(1), W - sx(0), H - sy(1));
    for (const r of rays) {
      const L = (xR - S.left) * (r.tan ? sm(cl(t, 2.2, 3.2)) : sweep);
      r.m.scale.set(Math.max(L, 1e-4), 1, 1); r.m.position.set(S.left + L / 2, r.y, 0);
      if (r.tan) r.m.material.opacity = 0.9 * cl(t, 2.2, 2.6);
    }
    drawThree(stage, scene, cam, {quality: 'base'});
    const o = [sx(g.obs[0]), sy(g.obs[1])];
    const phi = (SP.phi0_deg + (SP.phi1_deg - SP.phi0_deg) * cl(t, SP.from, S.duration)) * Math.PI / 180, ra = 1 + g.alt;
    const c = [sx(ra * Math.sin(phi)), sy(ra * Math.cos(phi))];
    // 2단이 지나는 길(궤도의 한 토막, 점선) + 진행 방향 화살표
    const ap = cl(t, SP.from - 0.4, SP.from + 0.2);
    if (ap > 0) { ctx.save(); ctx.globalAlpha = 0.55 * ap; ctx.strokeStyle = '#BFE0FF'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 10]); ctx.beginPath();
      for (let d = 6; d <= 33; d += 0.5) { const f = d * Math.PI / 180, X = sx(ra * Math.sin(f)), Y = sy(ra * Math.cos(f)); d === 6 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
      ctx.stroke(); ctx.setLineDash([]); const f2 = 33 * Math.PI / 180, ex = sx(ra * Math.sin(f2)), ey = sy(ra * Math.cos(f2)), ang = Math.atan2(Math.sin(f2), Math.cos(f2));
      ctx.translate(ex, ey); ctx.rotate(ang); ctx.fillStyle = '#BFE0FF'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.restore(); }
    const sa = sm(cl(t, SP.from, SP.from + 0.5));
    if (sa > 0) { const L = spiralLayer(t); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      kit.lit(stage, k2 => { k2.save(); k2.globalAlpha = sa; k2.drawImage(L, c[0] - BW / 2, c[1] - BH / 2); k2.restore(); }, {gain: 0.6}); ctx.restore(); }
    const txt = (s, x, y, a, o2 = {}) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; stage.text(s, x, y, {size: 34, weight: 600, color: '#E8EEF8', ...o2}); ctx.restore(); };
    const a1 = cl(t, 3.6, 4.0);
    if (a1 > 0) { ctx.save(); ctx.globalAlpha = a1; ctx.fillStyle = '#E8EEF8'; ctx.beginPath(); ctx.arc(o[0], o[1], 10, 0, 7); ctx.fill(); ctx.restore(); }
    const a2 = cl(t, 5.4, 6.2);
    if (a2 > 0) { ctx.save(); ctx.globalAlpha = a2; ctx.strokeStyle = 'rgba(232,238,248,0.8)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); ctx.restore(); }
    txt('햇빛 →', 60, sy(1) - 330, cl(t, 0.6, 1.2), {color: '#FFD9A0'});
    txt('햇빛이 닿는 마지막 선', 60, sy(1) - 22, cl(t, 2.6, 3.1), {size: 30, color: '#FFE2B0'});
    txt('지구 그림자', sx(0.30), sy(1) + 62, cl(t, 3.0, 3.6), {size: 28, color: '#8FA0B8'});
    txt('나선 · 고도 약 240 km', 60, sy(1) - 145, cl(t, 4.4, 4.9), {size: 34, color: '#BFE0FF'});
    txt('2단과 함께 이동 · 햇빛 속', 60, sy(1) - 104, cl(t, 4.4, 4.9), {size: 30, color: '#BFE0FF'});
    txt('하와이 · 새벽 6시 조금 전', o[0] - 470, o[1] + 64, cl(t, 3.6, 4.1), {size: 30});
    txt('땅은 아직 그림자 속', o[0] - 470, o[1] + 104, cl(t, 3.6, 4.1), {size: 30, color: '#9FB0C8'});
    stage.text('새벽에만 보이는 까닭', 60, 300, {size: 40, weight: 700, color: '#E8EEF8'});
    stage.text('땅은 지구 그림자 속, 높은 곳만 아직 햇빛 속', 60, 356, {size: 28, weight: 500, color: '#9FB0C8'});
    stage.text('높이 약 6배·나선 크기 과장 · 실제 240 km 는 지구 반지름의 4%', 60, 1236, {size: 24, weight: 500, color: '#7F90A8'});
    kit.filmLook(stage, t, kit.loadLook({}));
  }

  const si = process.argv.indexOf('--still');
  if (si > 0) { const t = +process.argv[si + 1]; frame(t); fs.writeFileSync(process.argv[si + 2], stage.canvas.toBuffer('image/png')); console.log('still', t, JSON.stringify(geometry())); }
  else { const t0 = Date.now(); await kit.renderVideo({stage, duration: S.duration, frame, out, crf: 20}); console.log('done', (Date.now() - t0) / 1000); }
}
