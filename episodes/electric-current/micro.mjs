// 88 전류 — 확대 무대(작업자 B): 구리 격자, 자유 전자의 제멋대로 운동과 밀려가는 흐름(결정적 시뮬레이션), 평균 위치 표식, 자.
// PLAN.md 4절 sea. scenes_b.mjs 가 이 파일을 쓴다. 모두 무광(lit 밖)이다 — 판 안에서 빛나는 것(힘 화살표)은 scenes_b 가 그린다.
//
// 격자(판 PANEL 안, 화면 좌표):
//   가로 간격 DX 96 px(= 원자 간격 0.256 nm → 1 px = 2.67 pm), 줄 간격 DY 80 px, 8줄(이웃 줄은 48 px 어긋남 → 대각 이웃 93 px).
//   가로는 주기 PER = 864 px(9칸)로 이어 붙인다(오른쪽으로 나간 전자는 왼쪽에서 들어온다 — 끝없는 전선의 한 토막).
//   격자는 점 (CX, CY) 에 대해 점대칭이고(줄 i ↔ 7−i, 짝수 줄 x = CX−24+96k, 홀수 줄 CX+24+96k), 스스로와 짝이 되는 원자는 없다.
//   원자마다 자유 전자 하나(72개). 전자는 짝(원자 짝의 점대칭 자리, 반대 속도)으로 만든다 — 위 네 줄의 전자가 '주인'이고
//   아래 네 줄의 짝은 주인의 점대칭 상태를 그대로 쓴다(따로 계산하면 부동소수 오차가 충돌마다 불어나 대칭이 깨진다).
//   그래서 힘이 없는 동안 무리의 평균 위치는 정확히 제자리다. 힘이 켜지면(sea s08) 그 순간의 대칭 상태에서 짝도 따로 계산한다.
// 운동: 일정한 빠르기로 직진하다 원자(반지름 ATOM_R + E_R)에 닿으면 반사 + 정해진 난수의 작은 꺾임. 위아래 벽은 튕김.
//   힘(가속 a, 오른쪽)이 있으면 충돌과 충돌 사이에 오른쪽으로 빨라지고, 충돌 때 빠르기를 처음 값으로 되돌린다(드루드 모형) →
//   무리 전체가 촘촘한 채로 오른쪽으로 밀려간다(이어 붙이기 때문에 한쪽에 쌓이지 않는다).
// 빠르기: 가장 빠른 전자 300 px/s(= 초속 1,570 km 를 약 2000조 배 느리게), 전자마다 300·u^(1/3)(페르미 구 안의 고른 분포 꼴),
//   그 결과 약 3/4 이 191 px/s(= 초속 1,000 km) 보다 빠르다(brief: 약 74%).
import {PAL, rgba, clamp, lerp, smooth, line, circle, rect, withAlpha, electronDot, atomBall, tracerRing, uText, so} from './kit.mjs';

export const PANEL = {x: 70, y: 450, w: 870, h: 690, r: 28};   // PLAN 은 y 430 — 위 읽을거리 줄의 작은 글(y 414)과 닿아 20 px 내림
export const CX = 505, CY = 795, DX = 96, DY = 80, ROWS = 8, PER = 864;
export const ATOM_R = 26, E_R = 7, HIT = ATOM_R + E_R;
// 위아래 전선 벽: 맨 바깥 원자 줄에 걸치게 둔다(벽과 원자 줄 사이에 틈이 있으면 전자가 그 틈을 따라 벽에 붙어 달린다).
export const Y_MIN = CY - 3.5 * DY - 22, Y_MAX = CY + 3.5 * DY + 22;
export const WALL = Y_MIN - E_R - 2 - PANEL.y;                  // 벽 띠의 두께(판 가장자리부터)
export const V_MAX = 300;                                       // px/s
export const DT = 1 / 60;

const rowY = i => CY + (i - 3.5) * DY;
const rowX0 = i => CX - 24 + (i % 2) * 48;
/** 주기 안으로: [CX − PER/2, CX + PER/2) */
export const wrapX = x => { const L = CX - PER / 2; return L + ((((x - L) % PER) + PER) % PER); };

// 원자: 줄마다 9개(주기 안). idx = i*9 + k. 짝 = 점대칭 원자.
export const ATOMS = [];
for (let i = 0; i < ROWS; i++) for (let k = 0; k < 9; k++) ATOMS.push({i, k, x: wrapX(rowX0(i) + (k - 4) * DX), y: rowY(i)});
const atomIndexAt = (x, y) => {
  let best = -1, bd = 1e9;
  ATOMS.forEach((a, j) => { const dx = wrapX(x - a.x + CX) - CX, d = Math.hypot(dx, y - a.y); if (d < bd) { bd = d; best = j; } });
  return best;
};
ATOMS.forEach(a => { a.partner = atomIndexAt(2 * CX - a.x, 2 * CY - a.y); });

/** 결정적 난수 [0, 1) */
export const hash = (...n) => { let h = 2166136261; for (const v of n) { h ^= Math.floor(v * 1000003) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1e6) / 1e6; };

// 전자: 원자마다 하나. 집(home) = 원자 둘레 — 위 네 줄은 오른쪽 위, 아래 네 줄(짝)은 왼쪽 아래(점대칭).
const HOME_OFF = 21;
export const ELECTRONS = ATOMS.map((a, j) => {
  const top = a.i < 4, s = top ? 1 : -1;
  return {atom: j, top, x: wrapX(a.x + s * HOME_OFF), y: a.y - s * HOME_OFF, partner: a.partner, primary: top};
});
// 주인 전자의 처음 방향·빠르기(짝은 반대 방향·같은 빠르기)
ELECTRONS.forEach((e, j) => {
  const m = e.primary ? j : e.partner, u = hash(m, 11.3), th = hash(m, 7.7) * Math.PI * 2;
  const v = V_MAX * Math.max(0.3, Math.cbrt(u));
  e.v0 = v; const sgn = e.primary ? 1 : -1;
  e.vx = sgn * v * Math.cos(th); e.vy = sgn * v * Math.sin(th);
});
export const N_E = ELECTRONS.length;
/** 판 안에서 처음에 가장 가운데 가까운 왼쪽 위 쪽 주인 전자 — 추적 전자(고리의 추적 표식과 같은 표식) */
export const TRACER = (() => { let b = 0, bd = 1e9; ELECTRONS.forEach((e, j) => { if (!e.primary) return; const d = Math.hypot(e.x - (CX - 150), e.y - (CY - 30)); if (d < bd) { bd = d; b = j; } }); return b; })();

/** 한 걸음(제자리에서 고침). st = {x(이어 붙이기를 푼 x), y, vx, vy, n(충돌 수)}, a = 오른쪽 가속(px/s²), key = 난수 열쇠 */
function step(st, v0, a, key) {
  st.vx += a * DT;
  st.x += st.vx * DT; st.y += st.vy * DT;
  if (st.y < Y_MIN) { st.y = 2 * Y_MIN - st.y; st.vy = Math.abs(st.vy); }
  if (st.y > Y_MAX) { st.y = 2 * Y_MAX - st.y; st.vy = -Math.abs(st.vy); }
  // 가까운 두 줄의 가장 가까운 원자
  const fi = (st.y - CY) / DY + 3.5;
  for (const i of [Math.floor(fi), Math.ceil(fi)]) {
    if (i < 0 || i >= ROWS) continue;
    const ay = rowY(i), x0 = rowX0(i), k = Math.round((st.x - x0) / DX), ax = x0 + k * DX;
    const dx = st.x - ax, dy = st.y - ay, d = Math.hypot(dx, dy);
    if (d < HIT && d > 1e-6) {
      const nx = dx / d, ny = dy / d, vn = st.vx * nx + st.vy * ny;
      if (vn < 0) {
        let vx = st.vx - 2 * vn * nx, vy = st.vy - 2 * vn * ny;
        st.n++;
        const del = (hash(key, st.n, 3.1) - 0.5) * 0.9, cs = Math.cos(del), sn = Math.sin(del);
        [vx, vy] = [vx * cs - vy * sn, vx * sn + vy * cs];
        // 꺾인 방향이 원자 안쪽이면 법선 쪽으로 돌려 세운다
        if (vx * nx + vy * ny < 0) { const t = vx * nx + vy * ny; vx -= 2 * t * nx; vy -= 2 * t * ny; }
        const sp = Math.hypot(vx, vy) || 1;
        st.vx = vx / sp * v0; st.vy = vy / sp * v0;      // 빠르기를 처음 값으로(힘이 없으면 원래 같은 값)
      }
      st.x = ax + nx * HIT; st.y = ay + ny * HIT;
    }
  }
}

/**
 * 시뮬레이션 한 토막. 장면 시작부터 고정 간격 DT 로 한 번만 계산한다(t 만의 함수로 찾아 쓰기 위해).
 * o: {t0, t1, release: j => 지연(초)(그동안 집에 붙어 있음), accel: t => px/s²(없으면 0), fieldOn: 힘이 켜지는 시각(그 전에는 짝 = 주인의 점대칭), seed}
 * → {t0, n, X: Float32Array[N_E * n], Y: …}  (X 는 이어 붙이기를 푼 x)
 */
export function simulate(o) {
  const {t0, t1, release = () => 0, accel = () => 0, fieldOn = Infinity, seed = 1} = o;
  const n = Math.max(2, Math.ceil((t1 - t0) / DT) + 2);
  const X = new Float32Array(N_E * n), Y = new Float32Array(N_E * n);
  const S = ELECTRONS.map((e, j) => ({x: e.x, y: e.y, vx: e.vx, vy: e.vy, n: 0, rel: release(e.primary ? j : e.partner), split: false}));
  for (let s = 0; s < n; s++) {
    const t = t0 + s * DT, a = accel(t), field = t >= fieldOn;
    for (let j = 0; j < N_E; j++) {
      const e = ELECTRONS[j], st = S[j];
      if (!e.primary && !st.split) {
        if (field) {
          // 힘이 켜지는 순간: 주인의 점대칭 상태에서 따로 계산을 시작
          const p = S[e.partner];
          st.x = 2 * CX - p.x + (e.x - (2 * CX - ELECTRONS[e.partner].x)); st.y = 2 * CY - p.y; st.vx = -p.vx; st.vy = -p.vy; st.n = p.n; st.split = true;
        } else continue;
      }
      if (t - t0 >= st.rel) step(st, e.v0, field ? a : 0, seed * 1000 + (e.primary ? j : 500 + j));
    }
    for (let j = 0; j < N_E; j++) {
      const e = ELECTRONS[j]; let x, y;
      if (!e.primary && !S[j].split) {
        // 짝: 주인의 점대칭(이어 붙이기를 푼 변위도 반대) — 집 x 는 주기 안의 값이라 변위로 옮긴다
        const p = S[e.partner], pe = ELECTRONS[e.partner];
        x = e.x - (p.x - pe.x); y = 2 * CY - p.y;
      } else { x = S[j].x; y = S[j].y; }
      X[j * n + s] = x; Y[j * n + s] = y;
    }
  }
  return {t0, n, X, Y};
}

/** 시각 t 의 전자 j: {ux(이어 붙이기를 푼 x), x(주기 안), y}. 선형 보간. */
export function posAt(sim, j, t) {
  const f = clamp((t - sim.t0) / DT, 0, sim.n - 1.001), s = Math.floor(f), q = f - s, b = j * sim.n + s;
  const ux = lerp(sim.X[b], sim.X[b + 1], q), y = lerp(sim.Y[b], sim.Y[b + 1], q);
  return {ux, x: wrapX(ux), y};
}
/** 무리의 평균 변위(px, 오른쪽 +) = 이어 붙이기를 푼 변위의 평균 */
export function meanDisp(sim, t) {
  let s = 0; for (let j = 0; j < N_E; j++) s += posAt(sim, j, t).ux - ELECTRONS[j].x;
  return s / N_E;
}
/** 지나온 길: [t − dur, t] 의 점들(주기 경계에서 끊어 여러 조각으로). */
export function trail(sim, j, t, dur, step = 2) {
  const out = []; let cur = [], lastX = null;
  const sEnd = Math.floor(clamp((t - sim.t0) / DT, 0, sim.n - 1)), sBeg = Math.max(0, Math.floor((t - dur - sim.t0) / DT));
  for (let s = sBeg; s <= sEnd; s += step) {
    const x = wrapX(sim.X[j * sim.n + s]), y = sim.Y[j * sim.n + s];
    if (lastX != null && Math.abs(x - lastX) > PER / 2) { if (cur.length > 1) out.push(cur); cur = []; }
    cur.push([x, y, (s - sBeg) / Math.max(1, sEnd - sBeg)]); lastX = x;
  }
  const p = posAt(sim, j, t); if (cur.length && Math.abs(p.x - lastX) < PER / 2) cur.push([p.x, p.y, 1]);
  if (cur.length > 1) out.push(cur);
  return out;
}

// ---------------------------------------------------------------------------------------------------
// 그리기(무광)
// ---------------------------------------------------------------------------------------------------
/** 판 안쪽 클립 경로(둥근 사각) */
export function panelPath(c, b = PANEL) {
  const {x, y, w, h} = b, r = Math.min(b.r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
/** 판 바탕과 위아래 벽(전선의 벽) */
export function drawPanelBase(c, a = 1, b = PANEL) {
  withAlpha(c, a, () => {
    panelPath(c, b); c.fillStyle = 'rgba(16,16,19,0.94)'; c.fill();
    c.save(); panelPath(c, b); c.clip();
    c.fillStyle = PAL.wireLo; c.fillRect(b.x, b.y, b.w, WALL); c.fillRect(b.x, b.y + b.h - WALL, b.w, WALL);
    c.fillStyle = PAL.wire; c.fillRect(b.x, b.y + WALL - 4, b.w, 4); c.fillRect(b.x, b.y + b.h - WALL, b.w, 4);
    c.restore();
  });
}
export function drawPanelRim(c, a = 1, b = PANEL) {
  withAlpha(c, a, () => { panelPath(c, b); c.strokeStyle = PAL.line; c.lineWidth = 4; c.stroke(); });
}
/** 주기 사본까지(판 가장자리에 걸친 것) */
export function copiesX(x, r = 30) { const out = [x]; if (x - PER > PANEL.x - r) out.push(x - PER); if (x + PER < PANEL.x + PANEL.w + r) out.push(x + PER); if (x - PANEL.x < r) out.push(x + PER); if (PANEL.x + PANEL.w - x < r) out.push(x - PER); return [...new Set(out)]; }
/** 원자들. o: {alpha, wipe(이 x 보다 왼쪽만 보임, 부드러운 끝 60 px), heat} */
export function drawAtoms(c, o = {}) {
  const a = o.alpha ?? 1, wipe = o.wipe ?? 1e9;
  for (const at of ATOMS) for (const x of copiesX(at.x, ATOM_R)) {
    const w = clamp((wipe - x) / 60 + 0.5);
    if (w > 0.01) atomBall(c, x, at.y, ATOM_R * lerp(0.6, 1, w), o.heat || 0, a * w);
  }
}
/** 전자 점(무광). pos(j) → {x, y}. o: {alpha, wipe, r} */
export function drawElectronsAt(c, pos, o = {}) {
  const a = o.alpha ?? 1, wipe = o.wipe ?? 1e9, r = o.r || E_R;
  for (let j = 0; j < N_E; j++) {
    const p = pos(j); if (!p) continue;
    for (const x of copiesX(p.x, r)) { const w = clamp((wipe - x) / 60 + 0.5); if (w > 0.01) electronDot(c, x, p.y, r * lerp(0.6, 1, w), a * w * (p.a ?? 1)); }
  }
}

/** 판 아래의 자: x0 ~ x0 + nm·375 px(1 nm = 375 px), 0.1 nm 눈금. y = 자의 선. */
export const PX_PER_NM = DX / 0.256;     // 375
export function drawRuler(stage, x0, y, nm, a = 1) {
  const c = stage.ctx; if (a <= 0.01) return;
  withAlpha(c, a, () => {
    line(c, [[x0, y], [x0 + nm * PX_PER_NM, y]], PAL.line, 3);
    for (let k = 0; k <= nm * 10 + 1e-6; k++) { const x = x0 + k * PX_PER_NM / 10, major = k % 10 === 0, half = k % 5 === 0; line(c, [[x, y], [x, y + (major ? 18 : half ? 12 : 7)]], PAL.line, major ? 3 : 2); }
    for (let k = 0; k <= nm; k++) uText(stage, `${k} nm`, x0 + k * PX_PER_NM, y + 44, {size: 28, weight: 700, color: PAL.line, align: 'center', ...so});
  });
}
/** 평균 위치 표식: 자 위의 한색 세모(아래를 가리킴 — 자 위에 얹힘) + 판 안의 세로 점선. ghost = 점선만(처음 자리) */
export function meanMarker(stage, x, yRuler, a = 1, o = {}) {
  const c = stage.ctx; if (a <= 0.01) return;
  withAlpha(c, a, () => {
    line(c, [[x, PANEL.y + WALL + 6], [x, PANEL.y + PANEL.h - WALL - 6]], rgba(o.ghost ? PAL.cool : PAL.coolHi, o.ghost ? 0.55 : 0.8), o.ghost ? 2 : 3, {dash: [10, 9]});
    if (!o.ghost) {
      c.beginPath(); c.moveTo(x, yRuler - 4); c.lineTo(x - 15, yRuler - 30); c.lineTo(x + 15, yRuler - 30); c.closePath();
      c.fillStyle = PAL.coolHi; c.fill(); c.strokeStyle = 'rgba(8,8,10,0.8)'; c.lineWidth = 2; c.stroke();
    } else {
      c.beginPath(); c.moveTo(x, yRuler - 4); c.lineTo(x - 12, yRuler - 24); c.lineTo(x + 12, yRuler - 24); c.closePath();
      c.strokeStyle = rgba(PAL.cool, 0.8); c.lineWidth = 2; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]);
    }
  });
}
/** 판의 왼쪽·오른쪽 끝 40 px 안에서 0 으로 줄어드는 알파(이어 붙이기의 경계에서 반쪽씩 두 번 보이지 않게) */
export const edgeFade = x => clamp(Math.min(x - PANEL.x, PANEL.x + PANEL.w - x) / 40);
/** 지나온 길(한색 가는 선, 오래된 쪽이 흐려짐, 판 끝에서 사라짐) */
export function drawTrail(c, segs, a = 1) {
  if (a <= 0.01) return;
  for (const seg of segs) for (let k = 1; k < seg.length; k++) {
    const q = seg[k][2] * Math.min(edgeFade(seg[k][0]), edgeFade(seg[k - 1][0])); if (q <= 0.02) continue;
    line(c, [seg[k - 1], seg[k]], rgba(PAL.coolHi, a * 0.75 * q), 2.5);
  }
}
export {tracerRing};
