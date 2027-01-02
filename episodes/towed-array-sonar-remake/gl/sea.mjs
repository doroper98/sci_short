// 바다의 모양 — 화면(GLSL)과 계산(JS, 배의 출렁임과 부표)이 같은 물결 식 하나를 쓴다. 단위는 m, s. y = 0 이 잔잔한 수면.
// 물결 하나 = [진폭, 물결 수 k(rad/m), 나아가는 쪽(rad), 위상]. 빠르기는 깊은 물의 식 ω = √(g k).
export const WAVES = [
  [0.34, 0.052, 0.35, 0.3], [0.24, 0.083, -0.25, 2.1], [0.16, 0.131, 0.75, 4.0], [0.115, 0.19, -0.6, 1.2], [0.075, 0.29, 0.2, 5.1],
  [0.05, 0.43, 1.1, 0.7], [0.034, 0.66, -0.9, 3.3], [0.024, 0.97, 0.5, 2.6],
];
const G = 9.81;
/** 수면의 높이. amp = 바다의 거칠기(1 = 보통) */
export function seaH(x, z, t, amp = 1) {
  let h = 0; for (const [a, k, d, p] of WAVES) h += a * Math.sin(k * (x * Math.cos(d) + z * Math.sin(d)) - Math.sqrt(G * k) * t + p);
  return h * amp;
}
export const SEA_GLSL = /* glsl */`
uniform float uT, uAmp;
float seaH(vec2 q){ float h=0.; ${WAVES.map(([a, k, d, p]) => `h+=${a.toFixed(4)}*sin(${k.toFixed(5)}*(q.x*${Math.cos(d).toFixed(5)}+q.y*${Math.sin(d).toFixed(5)})-${Math.sqrt(G * k).toFixed(5)}*uT+${p.toFixed(3)});`).join(' ')} return h*uAmp; }
vec2 seaG(vec2 q){ vec2 g=vec2(0.); ${WAVES.map(([a, k, d, p]) => `g+=vec2(${Math.cos(d).toFixed(5)},${Math.sin(d).toFixed(5)})*${(a * k).toFixed(6)}*cos(${k.toFixed(5)}*(q.x*${Math.cos(d).toFixed(5)}+q.y*${Math.sin(d).toFixed(5)})-${Math.sqrt(G * k).toFixed(5)}*uT+${p.toFixed(3)});`).join(' ')} return g*uAmp; }
`;
