// 79 뇌의 용량과 시냅스 — 3D 층을 스테이지에 그리는 한 곳(PLAN.md 13절).
// 장면 코드는 three3d·layer3d 를 직접 부르지 않고 이 모듈만 쓴다. 카메라 구도(CAM)도 여기 하나뿐이다(tools/look3d.mjs 가 가져다 쓴다).
//   import {CAM, HIDE_PRE, camMix, synapse, close3d} from './syn.mjs';
//   const {anchors, pxPerNm} = await synapse(stage, p, {alpha, desat, gain});   // p = three3d frame() 인자(plan.at() 이 만든 것 그대로)
import {open3d} from './three3d.mjs';
import {drawLayer} from './layer3d.mjs';

// v2-1: 단면을 비스듬히, 속을 내려다보게(시안에서 고른 값). hook 은 2부 15절(scale 1.15, 틈이 y 1010), em 은 origin s05 의 흑백 단면.
export const CAM = {
  wide: {target: [0, -60, 0], az: -30, el: 17, scale: 0.72, cx: 540, cy: 880},
  mid: {target: [20, 0, 0], az: -24, el: 15, scale: 1.5, cx: 540, cy: 860},
  zoom: {target: [40, 6, 0], az: -16, el: 13, scale: 3.2, cx: 540, cy: 1090},     // 틈이 화면 세로 약 57%
  recv: {target: [30, -14, 0], az: -16, el: 13, scale: 4.2, cx: 540, cy: 731},     // 틈이 화면 세로 약 35%
  top: {target: [10, -10, -90], az: -20, el: 34, scale: 2.4, cx: 540, cy: 680},
  hook: {target: [30, 0, 0], az: -12, el: 13, scale: 2.0, cx: 540, cy: 1010},   // 2부 15절의 1.15 에서 키움 — 0초에 쏟아지는 물질·받는 쪽이 보이게(첫 순간)
  em: {target: [0, 0, 0], az: -4, el: 6, scale: 0.9, cx: 540, cy: 864},
};
export const HIDE_PRE = ['pre', 'vesicles', 'channels', 'mito', 'nt', 'ca', 'tubules', 'struts'];

const L = (a, b, q) => a + (b - a) * q;
/** 두 카메라 사이(target·az·el·cx·cy 는 선형, scale 은 로그). k 는 이미 easing 한 값. */
export function camMix(a, b, k) {
  return {target: a.target.map((v, i) => L(v, b.target[i], k)), az: L(a.az, b.az, k), el: L(a.el, b.el, k),
    scale: Math.exp(L(Math.log(a.scale), Math.log(b.scale), k)), cx: L(a.cx, b.cx, k), cy: L(a.cy, b.cy, k)};
}

let R = null, BUF = null;
async function renderer() { if (!R) R = await open3d(); return R; }

/** 3D 층 하나를 그린다. desat 0..1 = 채도를 뺀 정도(색 층 사본에서), gain false = 빛 지도에 넣지 않음. → {anchors, pxPerNm} */
export async function synapse(stage, p, {alpha = 1, desat = 0, gain = true} = {}) {
  const r = await renderer(), Lr = await r.frame(p);
  let layer = Lr;
  if (desat > 0) {
    if (!BUF) BUF = new Uint8ClampedArray(Lr.color.length);
    const s = Lr.color, d = BUF;
    for (let i = 0; i < s.length; i += 4) {
      const y = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
      d[i] = s[i] + (y - s[i]) * desat; d[i + 1] = s[i + 1] + (y - s[i + 1]) * desat; d[i + 2] = s[i + 2] + (y - s[i + 2]) * desat; d[i + 3] = s[i + 3];
    }
    layer = {...Lr, color: d};
  }
  if (alpha > 0) drawLayer(stage, layer, {alpha, gain});
  return {anchors: Lr.anchors || {}, pxPerNm: Lr.pxPerNm};
}
/** render.mjs 끝에서 부른다(scenes.mjs 의 export close). */
export async function close3d() { if (R) { const r = R; R = null; await r.close(); } }
