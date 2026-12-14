// 100 우리은하 원반의 출렁임 — 위상 섞임(phase mixing) 모형. 장면이 모두 이 한 모형에서 별의 자리를 얻는다(같은 시계).
//
// 그림의 두 축: 가로 = 높이 z(원반 가운데 면에서 위가 +), 세로 = 위아래 속도 vz(위로 가면 +). 둘 다 정규화한 값(그림용).
// 별 하나는 이 그림에서 고리를 그리며 돈다(z = A cos θ, vz = −A sin θ → 시계 방향).
// 핵심: 한 바퀴 시간(주기)이 진폭 A 가 클수록 길다 — 원반 밖으로 멀리 나가면 당기는 힘이 거리만큼 세지지 않기 때문(비조화 퍼텐셜).
//   ω(A) = ω0 / (1 + ANH·A). ω0 은 주기 P0 = 60 Myr, ANH = 0.45 → A = 1 에서 주기 87 Myr.
//   실제 태양 근처의 위아래 주기는 수천만 년(대략 6천만~9천만 년)이지만 이 수치는 그림용 어림이다(brief.md 단순화 메모).
// 떠밀림(kick): 모든 별의 vz 에 같은 값 DV 를 더한다 → 고르던 분포가 한쪽으로 치우친다 → 안쪽 별이 앞질러 나선으로 감긴다.
// 흐트러짐(fade 장면): 별마다 작은 무작위 걸음을 누적해 나선을 흐린다(가스 구름 등의 작은 당김을 나타낸 그림).
// 결정적: Math.random() 을 쓰지 않는다(lit 이 두 번 부르고, 프레임마다 같은 별이어야 한다).
export const P0 = 60, ANH = 0.45, W0 = 2 * Math.PI / P0;
// 고른 분포의 폭과 떠밂의 크기(정규화). 떠밂을 폭보다 크게 잡아 나선이 또렷하게 보이게 했다 — 실제 가이아 나선은 고른 바탕 위의 옅은 무늬다(화면 쪽지 "모형").
export const SIGMA = 0.3, DV = 0.7;
export const omega = A => W0 / (1 + ANH * A);
export const period = A => 2 * Math.PI / omega(A);

const rnd = i => { const a = Math.sin(i * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };
function gauss(i) { const u = Math.max(1e-6, rnd(i * 2 + 1)), v = rnd(i * 2 + 2); return [Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v), Math.sqrt(-2 * Math.log(u)) * Math.sin(6.2832 * v)]; }

/** 별 무리. sigma = 고르게 퍼진 분포의 폭, dv = 떠밀림 크기(세로축 방향, +는 위). */
export function makeStars(n = 2600, {sigma = SIGMA, dv = DV, seed = 1} = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const [gx, gy] = gauss(i * 7 + seed * 1000);
    const z = gx * sigma, v = gy * sigma;                 // 떠밀리기 전(고른 분포)
    const z1 = z, v1 = v + dv;                             // 떠밀린 직후
    const A0 = Math.hypot(z, v), th0 = Math.atan2(-v, z);
    const A1 = Math.hypot(z1, v1), th1 = Math.atan2(-v1, z1);
    out.push({i, A0, th0, A1, th1, jx: gauss(i * 13 + 5)[0], jy: gauss(i * 17 + 9)[1]});
  }
  return out;
}
/** 떠밀리기 전 별의 그림 좌표(정규화). tau = 모형 시각(Myr). */
export function calm(s, tau) { const th = s.th0 + omega(s.A0) * tau; return [s.A0 * Math.cos(th), -s.A0 * Math.sin(th)]; }
/** 떠밀린 뒤 별의 그림 좌표. tau = 떠밀린 뒤 지난 시간(Myr). blur = 흐트러짐 세기(0 = 없음). */
export function kicked(s, tau, blur = 0) {
  const th = s.th1 + omega(s.A1) * tau, A = s.A1 * (1 + blur * 0.18 * s.jx);
  const th2 = th + blur * 0.9 * s.jy;
  return [A * Math.cos(th2), -A * Math.sin(th2)];
}
/** 별 하나(진폭 A, 처음 각 th)의 높이 — 원반 옆모습에서 쓰는 값. */
export const heightOf = (A, th, tau) => A * Math.cos(th + omega(A) * tau);
/** 진폭 A 인 별이 tau 동안 돈 바퀴 수. */
export const laps = (A, tau) => omega(A) * tau / (2 * Math.PI);
/** 끌어당기는 힘(그림용): 가운데 면 근처는 거리에 비례, 멀어지면 덜 늘어남. */
export const force = z => Math.tanh(z / 0.45) * 0.45;
