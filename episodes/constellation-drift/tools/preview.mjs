// 미리 보기 그림: 별자리마다 여러 시각을 같은 투영 중심·같은 축척으로 그린 묶음 그림.
//   SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/preview.mjs
// 결과: outputs/constellation-drift/preview/*.png  (화면용이 아니라 점검용)
import path from 'node:path'; import fs from 'node:fs'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
import * as M from '../model.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.SCISHORT_ROOT || path.resolve(HERE, '../../..');
const {createCanvas, GlobalFonts} = createRequire(path.join(ROOT, 'pipeline/render/package.json'))('@napi-rs/canvas');
const OUT = path.join(ROOT, 'outputs/constellation-drift/preview');
fs.mkdirSync(OUT, {recursive: true});
for (const f of ['NotoSansKR-Regular.ttf', 'NotoSansKR-Bold.ttf']) {
  const p = path.join(ROOT, 'assets/fonts', f); if (fs.existsSync(p)) GlobalFonts.registerFromPath(p, 'Noto Sans KR');
}
const FONT = (px, w = 400) => `${w} ${px}px "Noto Sans KR", sans-serif`;
const S = M.load(JSON.parse(fs.readFileSync(path.join(HERE, '../stars.json'), 'utf8')));
const D2R = Math.PI / 180;

const label = t => t === 0 ? '지금' : `${t > 0 ? '+' : '−'}${Math.abs(t) >= 10000 ? (Math.abs(t) / 10000) + '만' : Math.abs(t)} 년`;
const radius = mag => Math.max(0.8, 6.2 - 1.15 * mag);

// 별자리 선 별들의 지금 방향 평균 → 투영 중심, 그린 모든 시각에서 가장 먼 별까지의 각 → 축척
function frame(hips, margin = 1.45, times = [0]) {
  const u = [0, 0, 0];
  for (const h of hips) { const p = M.at(S.byHip.get(h), 0).unit; for (let i = 0; i < 3; i++) u[i] += p[i]; }
  const c = M.radecOf(u);
  const cu = M.unitOf(c.ra, c.dec);
  const r = Math.max(...hips.flatMap(h => times.map(t => M.sep(cu, M.at(S.byHip.get(h), t).unit))));   // 모든 시각의 별이 화면 안에
  return {center: c, halfDeg: r * margin};
}

function panel(ctx, x0, y0, W, H, {center, halfDeg}, group, t, {showNames = true} = {}) {
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, W, H); ctx.clip();
  ctx.fillStyle = '#111317'; ctx.fillRect(x0, y0, W, H);
  const scale = (Math.min(W, H) / 2) / (2 * Math.tan(halfDeg * D2R / 2));
  const P = u => M.proj(center, u, {scale, cx: x0 + W / 2, cy: y0 + H / 2});
  const cu = M.unitOf(center.ra, center.dec);
  // 배경 별
  for (const s of S.all) {
    const now = M.at(s, 0);
    if (M.sep(cu, now.unit) > halfDeg * 2.2) continue;
    const p = M.at(s, t); const q = P(p.unit);
    if (q.x < x0 - 10 || q.x > x0 + W + 10 || q.y < y0 - 10 || q.y > y0 + H + 10) continue;
    ctx.fillStyle = 'rgba(200,205,215,0.55)';
    ctx.beginPath(); ctx.arc(q.x, q.y, radius(p.mag) * 0.8, 0, 7); ctx.fill();
  }
  if (group.lines) {
    // 지금의 선: 옅은 점선 잔상
    ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(150,160,180,0.45)'; ctx.lineWidth = 1.5;
    for (const [a, b] of group.lines) { const pa = P(M.at(S.byHip.get(a), 0).unit), pb = P(M.at(S.byHip.get(b), 0).unit); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); }
    ctx.setLineDash([]);
    if (t !== 0) {   // 지금 → t 의 이동 자취
      ctx.strokeStyle = 'rgba(120,170,255,0.55)'; ctx.lineWidth = 1;
      for (const st of group.stars) { const s = S.byHip.get(st.hip); ctx.beginPath(); for (let k = 0; k <= 20; k++) { const q = P(M.at(s, t * k / 20).unit); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); }
    }
    ctx.strokeStyle = 'rgba(255,190,110,0.9)'; ctx.lineWidth = 2;
    for (const [a, b] of group.lines) { const pa = P(M.at(S.byHip.get(a), t).unit), pb = P(M.at(S.byHip.get(b), t).unit); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); }
  }
  for (const st of group.stars) {
    const s = S.byHip.get(st.hip), p = M.at(s, t), q = P(p.unit);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, radius(p.mag) + 0.5, 0, 7); ctx.fill();
    if (showNames) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = FONT(13); ctx.fillText(st.ko.split(' (')[0], q.x + 7, q.y - 6); }
  }
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = FONT(22, 700); ctx.fillText(label(t), x0 + 12, y0 + 30);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
}

function sheet(file, group, times, {cols = times.length, size = 520, margin} = {}) {
  const fr = frame(group.stars.map(s => s.hip), margin, times);
  const rows = Math.ceil(times.length / cols);
  const cv = createCanvas(cols * size, rows * size + 56), ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#ddd'; ctx.font = FONT(24, 700);
  ctx.fillText(`${group.ko} — 중심 적경 ${fr.center.ra.toFixed(1)}° 적위 ${fr.center.dec.toFixed(1)}°, 반폭 ${fr.halfDeg.toFixed(1)}°, 입체 투영, 북쪽 위·동쪽 왼쪽, 점선 = 지금의 선`, 14, 36);
  times.forEach((t, i) => panel(ctx, (i % cols) * size, 56 + Math.floor(i / cols) * size, size, size, fr, group, t));
  fs.writeFileSync(path.join(OUT, file), cv.toBuffer('image/png'));
  console.log(file);
}

const T5 = [-100000, -50000, 0, 50000, 100000];
for (const g of S.featured.constellations) sheet(`${g.id}.png`, g, T5);
const dip = S.featured.constellations.find(g => g.id === 'big-dipper');
sheet('big-dipper-detail.png', dip, [-100000, -50000, -20000, 0, 20000, 50000, 100000, 200000], {cols: 4, size: 560, margin: 1.2});

// 북두칠성을 위에서 본 거리 평면도: 지구가 아래, 세로 = 시선 방향 거리(광년), 가로 = 하늘에서 좌우(그 거리에서의 광년).
{
  const W = 1200, H = 1000, cv = createCanvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, 0, W, H);
  const fr = frame(dip.stars.map(s => s.hip));
  const c = M.unitOf(fr.center.ra, fr.center.dec);
  const east = [-Math.sin(fr.center.ra * D2R), Math.cos(fr.center.ra * D2R), 0];
  const ly = v => v * M.PC_TO_LY;
  const X = r => -ly(r[0] * east[0] + r[1] * east[1] + r[2] * east[2]);   // 하늘에서 보는 좌우(동쪽 왼쪽)
  const Y = r => ly(r[0] * c[0] + r[1] * c[1] + r[2] * c[2]);
  const sx = 7, sy = 7, ox = W / 2, oy = H - 60;
  ctx.strokeStyle = '#333'; ctx.fillStyle = '#888'; ctx.font = FONT(15);
  for (let d = 0; d <= 130; d += 20) { ctx.beginPath(); ctx.moveTo(40, oy - d * sy); ctx.lineTo(W - 40, oy - d * sy); ctx.stroke(); ctx.fillText(`${d} 광년`, 44, oy - d * sy - 4); }
  ctx.fillStyle = '#6cf'; ctx.beginPath(); ctx.arc(ox, oy, 7, 0, 7); ctx.fill(); ctx.fillText('지구(태양)', ox + 12, oy + 5);
  for (const st of dip.stars) {
    const s = S.byHip.get(st.hip);
    const r0 = M.at(s, 0), r1 = M.at(s, 100000);
    const p0 = r0.unit.map(v => v * r0.dist_pc), p1 = r1.unit.map(v => v * r1.dist_pc);
    const x0 = ox + X(p0) * sx, y0 = oy - Y(p0) * sy, x1 = ox + X(p1) * sx, y1 = oy - Y(p1) * sy;
    ctx.strokeStyle = 'rgba(120,140,170,0.35)'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x0, y0); ctx.stroke();
    const core = ![54061, 67301].includes(st.hip);
    ctx.strokeStyle = core ? 'rgba(255,190,110,0.9)' : 'rgba(120,180,255,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x0, y0, 5, 0, 7); ctx.fill();
    ctx.font = FONT(16); ctx.fillText(`${st.ko} ${ly(r0.dist_pc).toFixed(0)}`, x0 + 8, y0 - 6);
  }
  ctx.fillStyle = '#ccc'; ctx.font = FONT(20, 700);
  ctx.fillText('북두칠성을 위에서 본 모습 — 세로: 지구에서의 거리(광년), 가로: 하늘의 좌우(동쪽 왼쪽)', 30, 36);
  ctx.font = FONT(16); ctx.fillText('선 = 10만 년 동안의 공간 이동(태양 기준). 주황 = 큰곰자리 운동 무리 다섯, 파랑 = 두베·알카이드', 30, 62);
  fs.writeFileSync(path.join(OUT, 'big-dipper-distance.png'), cv.toBuffer('image/png'));
  console.log('big-dipper-distance.png');
}

// 세차: 천구 북극의 자취와 북극성·베가·투반
{
  const W = 1000, H = 1000, cv = createCanvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, 0, W, H);
  const center = M.radecOf(M.ECLIPTIC_POLE);
  const scale = 400 / (2 * Math.tan(30 * D2R / 2));
  const P = u => M.proj(center, u, {scale, cx: W / 2, cy: H / 2});
  for (const s of S.stars) { const q = P(M.at(s, 0).unit); if (q.x < 0 || q.x > W || q.y < 0 || q.y > H || !q.front) continue; ctx.fillStyle = 'rgba(200,205,215,0.5)'; ctx.beginPath(); ctx.arc(q.x, q.y, radius(s.mag) * 0.7, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,190,110,0.8)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let t = 0; t <= M.PRECESSION_PERIOD_YR; t += 100) { const q = P(M.poleAt(t).unit); t ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke();
  ctx.font = FONT(15); ctx.fillStyle = '#fc8';
  for (const y of [-4000, -2000, 0, 2000, 4000, 6000, 8000, 10000, 12000, 14000, 16000, 18000, 20000]) { const q = P(M.poleAt(y - 2000).unit); ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, 7); ctx.fill(); ctx.fillText(y < 0 ? `BC ${-y}` : `${y}`, q.x + 6, q.y + 4); }
  for (const [h, n] of [[11767, '북극성'], [91262, '베가'], [68756, '투반'], [87937, '']]) { if (!n) continue; const q = P(M.at(S.byHip.get(h), 0).unit); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, 7); ctx.fill(); ctx.font = FONT(18, 700); ctx.fillText(n, q.x + 8, q.y - 8); }
  ctx.fillStyle = '#ccc'; ctx.font = FONT(20, 700); ctx.fillText('세차: 천구 북극의 자취(약 25,772년), 중심 = 황도의 북극', 24, 34);
  fs.writeFileSync(path.join(OUT, 'precession.png'), cv.toBuffer('image/png'));
  console.log('precession.png');
}
