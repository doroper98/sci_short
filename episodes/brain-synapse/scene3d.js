// 79 뇌의 용량과 시냅스 — 3D 시냅스 층(three.js, 헤드리스 크롬). PLAN.md 3·5절.
// 무광 재질 한 벌(직접 쓴 ShaderMaterial): 앞면 = 반구광 + 부드러운 주광 + 가장자리 어둡게, 뒷면 = 단면색(자른 점토 띠). 반사·하이라이트 없음.
// 모든 상태는 window.frame(p) 의 인자에서 나온다(model.mjs 의 state). 시간에 기대는 코드 없음.
// 그림 두 장: 색(1080×1920, MSAA 4배, 투명 바탕) + 빛 지도(540×960, 빛나는 것만). 한 개의 Blob 으로 POST /frame?id=… 한다.
import * as THREE from 'three';
import * as M from './model.mjs';

THREE.ColorManagement.enabled = false;
const W = 1080, H = 1920, MW = 540, MH = 960;
const renderer = new THREE.WebGLRenderer({canvas: document.getElementById('c'), antialias: false, alpha: true, depth: true, stencil: false});
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0x000000, 0);
renderer.sortObjects = true;   // 불투명끼리 앞 → 뒤(renderOrder 안에서) — 이른 깊이 검사로 겹쳐 그리기를 줄인다
{ const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_clip_cull_distance');
  if (!ext) throw new Error('WEBGL_clip_cull_distance 가 없습니다');
  gl.enable(ext.CLIP_DISTANCE0_WEBGL); gl.enable(ext.CLIP_DISTANCE1_WEBGL); }
const rtC = new THREE.WebGLRenderTarget(W, H, {samples: 4, depthBuffer: true, colorSpace: THREE.NoColorSpace});
const rtM = new THREE.WebGLRenderTarget(MW, MH, {depthBuffer: true, colorSpace: THREE.NoColorSpace});
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, W / H, 10, 20000);

// ---------------------------------------------------------------- 팔레트(PLAN 5.1 — 시안에서 고친 값은 README/보고에 적는다)
const hex = h => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
export const PAL = {
  preOut: '#A8664C', preIn: '#6E4334', preSec: '#D29A7C',
  postOut: '#56779A', postIn: '#35506C', postSec: '#8FAAC6',
  ves: '#D9B08C', vesSec: '#EBD0B4', vesIn: '#8A6048',
  ca: '#D8C6B0', rec: '#B7C3CF', mito: '#7E5248', mitoSec: '#A87A6C',
  scaffold: '#4F6C8B', scaffoldSec: '#7F98B2', filament: '#55708E', tubule: '#74493A', tubuleSec: '#9C705C', strut: '#9A9088',   // v2-2
  nt: '#FFB347', ion: '#8FD6FF', glow: '#FFC670', fog: '#1C1B1F',
};
const LIGHT = {sky: 0.62, ground: 0.24, dif: 0.66, wrap: 0.30, rim: 0.62, dir: new THREE.Vector3(-0.45, 0.75, 0.50).normalize(),
  fogNear: -120, fogFar: 1000, fogMax: 0.78, glowK: 0.42, maskK: 0.17, maskMax: 0.2, cleftAo: 0.5, postK: 0.55, secGlow: 0.75,
  // v2-3: 속을 향한 면이 받는 막 빛(받는 쪽 0.12 → 0.55, 깊이 320 nm 로 감쇠), 단백질 층·섬유는 그 0.6배. 그릇 명암·붙은 주머니 그늘.
  preInK: 0.12, postInK: 0.55, detailInK: 0.33, inDepth: 320, outDepth: 600, backK: 0.55, shadowR: 30, shadowK: 0.75, maxCol: 240 / 255,
  // 받는 쪽 막 빛은 더하지 않고 따뜻한 색 쪽으로 섞는다(파란 면에 난색을 더하면 흰색·회색이 되어 '따뜻하게'로 읽히지 않는다)
  warmTone: 0.74, warmMixIn: 1.9, warmMixOut: 0.8, depthAo: 0.62};

// ---------------------------------------------------------------- 재질
const U = {   // 모든 재질이 같은 객체를 나눠 쓴다
  uCutZ: {value: 1e5}, uMask: {value: 0}, uFog: {value: hex(PAL.fog)}, uFogNear: {value: LIGHT.fogNear}, uFogFar: {value: LIGHT.fogFar}, uFogMax: {value: LIGHT.fogMax},
  uCamDist: {value: 1000}, uSky: {value: LIGHT.sky}, uGround: {value: LIGHT.ground}, uDif: {value: LIGHT.dif}, uWrap: {value: LIGHT.wrap}, uRim: {value: LIGHT.rim},
  uLight: {value: LIGHT.dir}, uGlowColor: {value: hex(PAL.glow)}, uGlowK: {value: LIGHT.glowK}, uMaskK: {value: LIGHT.maskK},
  uPores: {value: [0, 1, 2, 3].map(() => new THREE.Vector4())}, uShadow: {value: Array.from({length: 10}, () => new THREE.Vector4())},
  uBackK: {value: LIGHT.backK}, uMaxCol: {value: LIGHT.maxCol}, uWarmTone: {value: LIGHT.warmTone}, uDepthAo: {value: LIGHT.depthAo}, uGrow: {value: 0}, uPreGlow: {value: 0}, uPreFront: {value: -100}, uPostGlow: {value: 0}, uCleftAo: {value: LIGHT.cleftAo},
};
// 명암·안개·막 빛은 정점에서 계산한다(SwiftShader 에서는 조각 셰이더의 계산이 그리기 시간의 큰 몫이다). 면이 촘촘해 무광 명암에는 충분하다.
const VS = `
uniform float uGrow, uCutZ, uFogNear, uFogFar, uFogMax, uCamDist, uDim, uMask;
uniform vec3 uFog;
#ifdef PARTICLE
uniform vec3 uColor;
#else
uniform vec3 uAlbedo, uSection, uLight, uGlowColor;
uniform float uAo, uSky, uGround, uDif, uWrap, uRim, uGlowK, uMaskK, uPreGlow, uPreFront, uPostGlow, uCleftAo, uInK, uInDepth, uBackK, uMaxCol, uWarmTone, uWarmMix, uDepthAo;
#endif
varying vec3 vW; varying vec3 vCol; varying vec3 vSec; varying float vGlowM; varying float vGlowS;
#ifdef INST_AO
attribute float aAo;
#endif
void main() {
  mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 wp = m * vec4(position, 1.0);
  vec3 n = inverse(transpose(mat3(m))) * normal;
#ifdef GROW
  float f = 1.0 + 0.28 * uGrow * smoothstep(-420.0, -300.0, wp.y);
  wp.xz *= f; n.xz /= f;
#endif
  n = normalize(n);
#ifdef DEND_BLEND
  // 목의 나팔을 가지돌기 몸통(X축 원기둥, 중심 y −1330, 반지름 450)의 윗면으로 내려 붙인다
  { float w = smoothstep(120.0, 270.0, length(wp.xz)) * step(wp.y, -700.0);
    float zc = clamp(wp.z, -440.0, 440.0), ys = -1330.0 + sqrt(450.0 * 450.0 - zc * zc) - 15.0;
#ifdef INNER
    ys -= 6.0;
#endif
    wp.y = mix(wp.y, min(wp.y, ys), w);
    vec3 cn = normalize(vec3(0.0, wp.y + 1330.0, wp.z));
#ifdef INNER
    cn = -cn;
#endif
    n = normalize(mix(n, cn, w * smoothstep(0.0, 300.0, abs(wp.z)) * 0.8)); }
#endif
  vec3 v = normalize(cameraPosition - wp.xyz);
  float fog = smoothstep(uFogNear, uFogFar, length(cameraPosition - wp.xyz) - uCamDist) * uFogMax;
  fog = max(fog, smoothstep(-650.0, -1250.0, wp.y) * 0.55);   // 가지돌기 몸통 쪽은 조금 물러나게(주인공은 시냅스)
#ifdef PARTICLE
  vCol = mix(uColor * uDim * (0.75 + 0.25 * max(dot(n, v), 0.0)), uFog, fog * 0.6);
  vSec = vCol; vGlowM = 1.0; vGlowS = 1.0;
#else
  float hemi = n.y * 0.5 + 0.5;
  float amb = mix(uGround, uSky, hemi);
  float dif = max((dot(n, uLight) + uWrap) / (1.0 + uWrap), 0.0);
  float rim = mix(uRim, 1.0, pow(max(dot(n, v), 0.0), 0.6));
  float ao = uAo;
#ifdef INST_AO
  ao = aAo;
#endif
#ifdef INNER
  // v2-3 그릇 명암: 잘린 면 쪽 가장자리는 밝고 깊은 뒤쪽은 어둡게. 보내는 쪽은 바닥이 천장보다 밝게, 받는 쪽은 꼭대기가 밝고 목으로 갈수록 어둡게.
  { float back = smoothstep(0.15, 0.95, -wp.z / max(length(wp.xz), 1.0));
    ao *= mix(1.0, uBackK, back);
#ifdef PREGLOW
    ao *= mix(1.30, 0.75, smoothstep(30.0, 430.0, wp.y));
#endif
#ifdef POSTGLOW
    ao *= mix(1.35, 0.55, smoothstep(-30.0, -560.0, wp.y));
#endif
  }
#endif
#ifdef DEPTH_AO
  ao *= mix(1.0, uDepthAo, smoothstep(10.0, 170.0, -wp.z));   // 속의 것: 잘린 면에서 멀수록(깊을수록) 어둡게
#endif
#ifdef CLEFT_AO
  // 틈 안쪽(막과 막이 마주 보는 좁은 곳)은 빛이 덜 든다 — 틈이 어두운 띠로 읽히게
  ao *= 1.0 - (1.0 - uCleftAo) * (1.0 - smoothstep(160.0, 300.0, length(wp.xz))) * (1.0 - smoothstep(12.0, 45.0, abs(wp.y)));
#endif
  float glow = 0.0;
#ifdef PREGLOW
  glow = uPreGlow * smoothstep(uPreFront - 70.0, uPreFront + 10.0, wp.y);
#endif
  float gIn = glow * uInK;    // 속을 향한 면·속의 것은 uInK 배(보내는 쪽 안쪽면 0.12 — 막 자체, 곧 잘린 띠와 겉면이 빛난다)
#ifdef POSTGLOW
  float pd = max(0.0, -10.0 - wp.y);
  glow = min(1.2, uPostGlow) * exp(-pd / 600.0);
  gIn = min(1.2, uPostGlow) * exp(-pd / uInDepth) * uInK;   // v2-3: 받는 쪽 속이 EPSP 에 따라 따뜻하게(깊을수록 빨리 잦아듦)
#endif
  float shade = amb + uDif * dif;
  vec3 base = uAlbedo * uDim * shade * rim * ao;
#ifdef POSTGLOW
  vec3 warm = uGlowColor * uWarmTone * uDim * (0.5 + 0.42 * shade) * rim * mix(1.0, ao, 0.5);
  vec3 lit = mix(base, warm, clamp(gIn * uWarmMix, 0.0, 0.9));
  vec3 sec = mix(uSection * uDim, uGlowColor * uWarmTone * 1.12 * uDim, clamp(glow * uWarmMix * 0.85, 0.0, 0.9));
#else
  vec3 lit = base + uGlowColor * gIn * uGlowK;
  vec3 sec = uSection * uDim + uGlowColor * glow * uGlowK * 0.75;
#endif
  vCol = min(mix(lit, uFog, fog), vec3(uMaxCol));
  vSec = min(mix(sec, uFog, fog), vec3(uMaxCol));
  // 막 빛은 면이 넓다 — 빛 지도에는 최대 0.2 만 찍는다(2026-12-03 제작 세션: HDR 판·filmLook 번짐이 넓게 깔리지 않게). 입자는 1.0 그대로(위 vGlowM = 1.0).
  vGlowM = clamp(gIn * uMaskK * (1.0 - fog), 0.0, 0.2);
  vGlowS = clamp(glow * 0.75 * uMaskK * (1.0 - fog), 0.0, 0.2);
#endif
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  // 자르기는 하드웨어 자르기 거리로 한다(조각 셰이더의 discard 는 SwiftShader 의 이른 깊이 검사를 꺼 느려진다)
#ifdef CUT
  gl_ClipDistance[0] = uCutZ - wp.z;
#else
  gl_ClipDistance[0] = 1.0;
#endif
#ifdef CLIPBELOW
  gl_ClipDistance[1] = wp.y - 10.0;
#else
  gl_ClipDistance[1] = 1.0;
#endif
}`;
const FS = `
uniform float uMask;
uniform vec4 uPores[4];
uniform vec4 uShadow[10];
varying vec3 vW; varying vec3 vCol; varying vec3 vSec; varying float vGlowM; varying float vGlowS;
void main() {
#ifdef PORES
  if (vW.y < 22.0) { for (int i = 0; i < 4; i++) { vec4 p = uPores[i]; if (p.w > 0.5 && distance(vW.xz, p.xy) < p.z) discard; } }
#endif
#ifdef UNION_NECK
  if (vW.y < -870.0 && length(vec2(vW.y + 1330.0, vW.z)) < 447.0) discard;
#endif
#ifdef UNION_DEND
  if (vW.y > -1330.0 && length(vW.xz) < 190.0) discard;
#endif
  if (uMask > 0.5) { gl_FragColor = vec4(vec3(gl_FrontFacing ? vGlowM : vGlowS), 1.0); return; }
#ifdef SHADOWS
  // v2-3: 붙은 주머니 밑 바닥의 닿은 그늘(보내는 쪽 안쪽 바닥만)
  if (gl_FrontFacing && vW.y < 40.0) { float k = 1.0;
    for (int i = 0; i < 10; i++) { vec4 s = uShadow[i]; if (s.z > 0.0) k *= mix(s.w, 1.0, smoothstep(s.z * 0.3, s.z, distance(vW.xz, s.xy))); }
    gl_FragColor = vec4(vCol * k, 1.0); return; }
#endif
#ifdef DEND_BLEND
  if (vW.y < -845.0) { gl_FragColor = vec4(vCol, 1.0); return; }   // 내려 붙인 나팔은 접히는 곳이 있어 뒷면도 앞면 색으로
#endif
  gl_FragColor = vec4(gl_FrontFacing ? vCol : vSec, 1.0);
}`;
const groups = {};   // 무리 이름 → [재질] (dim 용)
function reg(group, m) { (groups[group] ||= []).push(m); m.userData.group = group; return m; }
function matte(group, {albedo, section = albedo, ao = 1, inK = 1, defines = {}}) {
  if (defines.INNER && inK === 1) inK = defines.POSTGLOW ? LIGHT.postInK : LIGHT.preInK;
  return reg(group, new THREE.ShaderMaterial({
    uniforms: {...U, uAlbedo: {value: hex(albedo)}, uSection: {value: hex(section)}, uAo: {value: ao}, uDim: {value: 1}, uInK: {value: inK},
      uInDepth: {value: inK === 1 ? LIGHT.outDepth : LIGHT.inDepth}, uWarmMix: {value: inK === 1 ? LIGHT.warmMixOut : LIGHT.warmMixIn}},
    vertexShader: VS, fragmentShader: FS, defines, side: THREE.DoubleSide, extensions: {clipCullDistance: true},
  }));
}
function particleMat(group, color) {
  return reg(group, new THREE.ShaderMaterial({uniforms: {...U, uColor: {value: hex(color)}, uDim: {value: 1}}, defines: {PARTICLE: 1}, vertexShader: VS, fragmentShader: FS, side: THREE.FrontSide, extensions: {clipCullDistance: true}}));
}

// ---------------------------------------------------------------- 기하
/** 윤곽 [[y, r, ny, nr]](바깥 법선) 을 Y축으로 돌린 면. front = 'out' 이면 바깥을 보는 면이 앞면, 'in' 이면 안쪽. */
function latheShell(prof, segs, front) {
  const sgn = front === 'out' ? 1 : -1, pos = [], nor = [], idx = [];
  for (const p of prof) for (let j = 0; j <= segs; j++) {
    const a = 2 * Math.PI * j / segs, s = Math.sin(a), c = Math.cos(a);
    pos.push(p[1] * s, p[0], p[1] * c); nor.push(sgn * p[3] * s, sgn * p[2], sgn * p[3] * c);
  }
  const R = segs + 1;
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < segs; j++) { const a = i * R + j, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return orient(g);
}
/** 삼각형 감김을 정점 법선과 맞춘다(앞면 = 법선 쪽). */
function orient(g) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, v = i => new THREE.Vector3().fromBufferAttribute(P, i);
  let score = 0;
  for (let t = 0; t < I.length; t += 3 * 37) {
    const a = v(I[t]), b = v(I[t + 1]), c = v(I[t + 2]), fn = b.clone().sub(a).cross(c.clone().sub(a));
    if (fn.lengthSq() < 1e-9) continue;
    score += Math.sign(fn.dot(new THREE.Vector3().fromBufferAttribute(N, I[t])));
  }
  if (score < 0) { const A = g.index.array; for (let t = 0; t < A.length; t += 3) { const k = A[t + 1]; A[t + 1] = A[t + 2]; A[t + 2] = k; } g.index.needsUpdate = true; }
  return g;
}
/** 안쪽을 보는 면(법선 뒤집기 + 감김 맞춤). */
function inward(g) { const N = g.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; return orient(g); }
const STATIC = [];   // hide 로 끄고 켜는 그물(무리 이름은 재질의 userData.group)
const add = (geo, mat, parent = scene, order = 0) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; parent.add(m); STATIC.push(m); return m; };
/** 윤곽을 y 로 둘로 나눈다(경계 점은 양쪽에) — 구멍·이음매 discard 가 필요한 좁은 띠만 따로 그리려고. */
const splitAt = (prof, test) => { let k = prof.findIndex(p => !test(p)); if (k < 0) k = prof.length; return [prof.slice(0, Math.min(prof.length, k + 1)), prof.slice(Math.max(0, k))]; };
const O = {particles: 0, blobs: 1, hero: 2, ves: 3, inner: 4, outer: 5, far: 6};   // 그리는 차례(앞 → 뒤)

const PR = M.profiles(), L = M.layout(), Gm = M.G;
// 막(보내는 쪽: 끝 + 축삭, 받는 쪽: 머리 + 목, 가지돌기 몸통)
const SEG = 96;
{
  const side = face => (face === 'in' ? {INNER: 1} : {CLEFT_AO: 1});
  const mk = (albedo, ao, prof, face) => { const [lo, hi] = splitAt(prof, p => p[0] < 30);
    add(latheShell(lo, SEG, face), matte('pre', {albedo, section: PAL.preSec, ao, defines: {CUT: 1, PORES: 1, PREGLOW: 1, ...side(face), ...(face === 'in' ? {SHADOWS: 1} : {})}}), scene, face === 'in' ? O.inner : O.outer);
    add(latheShell(hi, SEG, face), matte('pre', {albedo, section: PAL.preSec, ao, defines: {CUT: 1, PREGLOW: 1, ...side(face)}}), scene, face === 'in' ? O.inner : O.outer); };
  mk(PAL.preOut, 1, PR.preN, 'out'); mk(PAL.preIn, 0.62, PR.preIn, 'in');
  const mp = (albedo, ao, prof, face) => { const [hi, lo] = splitAt(prof, p => p[0] > -835);
    add(latheShell(hi, SEG, face), matte('post', {albedo, section: PAL.postSec, ao, defines: {CUT: 1, GROW: 1, POSTGLOW: 1, ...side(face)}}), scene, face === 'in' ? O.inner : O.outer);
    add(latheShell(lo, SEG, face), matte('post', {albedo, section: PAL.postSec, ao, defines: {CUT: 1, GROW: 1, POSTGLOW: 1, UNION_NECK: 1, DEND_BLEND: 1, ...side(face)}}), scene, O.far); };
  mp(PAL.postOut, 1, PR.postN, 'out'); mp(PAL.postIn, 0.62, PR.postIn, 'in');
}
{
  const D = Gm.DEND, mk = r => { const g = new THREE.CylinderGeometry(r, r, D.len, 160, 1, true); g.rotateZ(Math.PI / 2); g.translate(0, D.y, 0); return g; };
  add(orient(mk(D.r)), matte('post', {albedo: PAL.postOut, section: PAL.postSec, defines: {CUT: 1, POSTGLOW: 1, UNION_DEND: 1}}), scene, O.far);
  add(inward(mk(D.r - Gm.MEM)), matte('post', {albedo: PAL.postIn, section: PAL.postSec, ao: 0.62, defines: {CUT: 1, POSTGLOW: 1, UNION_DEND: 1, INNER: 1}}), scene, O.far);
}
// 미토콘드리아
let mitoMesh = null;
{
  const m = Gm.MITO, g = new THREE.CapsuleGeometry(m.r, m.len - 2 * m.r, 10, 32);
  g.rotateZ(-(90 - m.tilt) * Math.PI / 180); g.translate(...m.c);
  mitoMesh = add(g, matte('mito', {albedo: PAL.mito, section: PAL.mitoSec, defines: {CUT: 1}}), scene, O.ves);
}
// 보통 주머니(InstancedMesh, 이웃 수로 ao). 삼각형 수가 그리기 시간을 정하므로(SwiftShader) 화면 크기에 따라 세 벌 중 하나를 쓰고,
// 화면 밖의 주머니는 프레임마다 빼고 넣는다(결정적: 카메라에서만 나온다).
const VES_LOD = [[2.4, 22, 14], [1.2, 16, 10], [0, 10, 7]].map(([minScale, ws, hs]) => {
  const geo = new THREE.SphereGeometry(Gm.VES_R, ws, hs), n = L.vesicles.length;
  geo.setAttribute('aAo', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const mesh = new THREE.InstancedMesh(geo, matte('vesicles', {albedo: PAL.ves, section: PAL.vesSec, defines: {INST_AO: 1}}), n);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = O.ves; scene.add(mesh);
  return {minScale, mesh, geo};
});
const frustum = new THREE.Frustum(), sph = new THREE.Sphere(), pv = new THREE.Matrix4();
function placeVesicles(scale, hideInside) {
  const lod = VES_LOD.find(l => scale >= l.minScale);
  pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
  const ao = lod.geo.attributes.aAo; let n = 0;
  for (const l of VES_LOD) l.mesh.visible = false;
  if (hideInside) return;
  for (const v of L.vesicles) {
    sph.center.set(v.x, v.y, v.z); sph.radius = Gm.VES_R + 1;
    if (!frustum.intersectsSphere(sph)) continue;
    lod.mesh.setMatrixAt(n, mtx.makeScale(v.rs, v.rs, v.rs).setPosition(v.x, v.y, v.z)); ao.array[n] = v.ao * v.br; n++;
  }
  lod.mesh.count = n; lod.mesh.visible = n > 0; lod.mesh.instanceMatrix.needsUpdate = true; ao.needsUpdate = true;
}
// 잘린 주머니(주인공 셋 + 잘려 보이기만 하는 셋): 바깥 구(r 20) + 안쪽 구(r 15, 안쪽을 봄)
const heroOutGeo = new THREE.SphereGeometry(Gm.VES_R, 40, 26), heroInGeo = inward(new THREE.SphereGeometry(Gm.VES_IN_R, 32, 20));
const vesOutMat = matte('vesicles', {albedo: PAL.ves, section: PAL.vesSec, defines: {CUT: 1, CLIPBELOW: 1}});
const vesInMat = matte('vesicles', {albedo: PAL.vesIn, section: PAL.vesSec, ao: 0.85, defines: {CUT: 1, CLIPBELOW: 1}});
const slicedVes = p => { const g = new THREE.Group(); add(heroOutGeo, vesOutMat, g, O.hero); add(heroInGeo, vesInMat, g, O.hero); g.position.set(p.x, p.y, p.z); scene.add(g); return g; };
const heroG = Gm.HERO.map(h => slicedVes({x: h.x, y: Gm.HERO_Y, z: 0}));
L.sliced.forEach(s => slicedVes(s));
// 칼슘 통로·수용체: 구멍 둘레의 덩이 넷(InstancedMesh)
const blobGeo = new THREE.SphereGeometry(1, 12, 8);
const caMesh = new THREE.InstancedMesh(blobGeo, matte('channels', {albedo: PAL.ca}), L.caChannels.length * 4);
const recMesh = new THREE.InstancedMesh(blobGeo, matte('receptors', {albedo: PAL.rec}), L.receptors.length * 4);
for (const m of [caMesh, recMesh]) { m.frustumCulled = false; m.renderOrder = O.blobs; scene.add(m); }
// 입자(빛나는 것)
const mkParticles = (group, r, color, n) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), particleMat(group, color), n); m.count = 0; m.frustumCulled = false; m.renderOrder = O.particles; scene.add(m); return m; };
const ntMesh = mkParticles('nt', Gm.NT_R, PAL.nt, 640), caPMesh = mkParticles('ca', Gm.ION_R, PAL.ion, 160), ionMesh = mkParticles('ions', Gm.ION_R, PAL.ion, 960);
for (const m of [caMesh, recMesh, ntMesh, caPMesh, ionMesh]) STATIC.push(m);

// ---------------------------------------------------------------- v2-2 속의 자세한 것(무광, 낮은 대비)
/** 여러 BufferGeometry(위치·법선·색인)를 하나로 잇는다. */
function merge(list) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g of list) {
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
    if (g.index) for (const i of g.index.array) idx.push(i + off); else for (let i = 0; i < P.length / 3; i++) idx.push(i + off);
    off += P.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
// 단백질 층: 울퉁불퉁한 덩이(한 벌의 기하를 덩이마다 다르게 늘이고 돌린다)
{
  const g = new THREE.SphereGeometry(1, 10, 7), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.13 * Math.sin(3.1 * x + 1.7 * y) * Math.cos(2.3 * z - 0.9 * y) + 0.07 * Math.sin(5.3 * y + 2.1 * z);
    P.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  const n = L.scaffold.length;
  g.setAttribute('aAo', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const mesh = new THREE.InstancedMesh(g, matte('scaffold', {albedo: PAL.scaffold, section: PAL.scaffoldSec, inK: LIGHT.detailInK, defines: {CUT: 1, GROW: 1, POSTGLOW: 1, INST_AO: 1, DEPTH_AO: 1}}), n);
  const eu = new THREE.Euler(), qq = new THREE.Quaternion(), mm = new THREE.Matrix4();
  L.scaffold.forEach((b, i) => {
    eu.set(b.rot[0], b.rot[1], b.rot[2]); qq.setFromEuler(eu);
    mesh.setMatrixAt(i, mm.compose(new THREE.Vector3(b.x, b.y, b.z), qq, new THREE.Vector3(b.r * b.sx, b.r * b.sy, b.r * b.sz)));
    g.attributes.aAo.array[i] = b.br * (1 - 0.22 * M.clamp((-18 - b.y) / 32));   // 아래(막에서 먼 것)는 조금 어둡게
  });
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.uniformsNeedUpdate = true; scene.add(mesh); STATIC.push(mesh);
}
// 뼈대 섬유: 굽은 대롱(끝은 가늘게 닫힌다)
{
  const parts = L.filaments.map(f => {
    const curve = new THREE.CatmullRomCurve3(f.pts.map(p => new THREE.Vector3(...p)), false, 'centripetal');
    const ts = f.neck ? 28 : 16, g = new THREE.TubeGeometry(curve, ts, f.r, 6, false);
    const caps = [0, 1].map(t => { const c = curve.getPointAt(t), s = new THREE.SphereGeometry(f.r, 6, 4); s.translate(c.x, c.y, c.z); return s; });   // 끝을 둥글게 닫는다
    return [g, ...caps];
  }).flat();
  const fm = matte('filaments', {albedo: PAL.filament, ao: 0.85, inK: LIGHT.detailInK, defines: {CUT: 1, GROW: 1, POSTGLOW: 1, DEPTH_AO: 1}});
  fm.uniforms.uDepthAo = {value: 0.82};   // 섬유는 깊어도 덜 어둡게(검은 실처럼 보이지 않게)
  add(merge(parts), fm, scene, 3);
}
// 축삭 속의 긴 대롱(곧게)
{
  const parts = L.tubules.map(t => { const g = new THREE.CapsuleGeometry(t.r, t.y1 - t.y0 - 2 * t.r, 4, 10); g.translate(t.x, (t.y0 + t.y1) / 2, t.z); return g; });
  add(merge(parts), matte('tubules', {albedo: PAL.tubule, section: PAL.tubuleSec, ao: 0.9, defines: {CUT: 1}}), scene, 3);
}
// 틈을 가로지르는 가는 기둥
{
  const parts = L.struts.map(t => { const g = new THREE.CylinderGeometry(t.r, t.r, t.y1 - t.y0, 6, 1, false); g.translate(t.x, (t.y0 + t.y1) / 2, t.z); return g; });
  add(merge(parts), matte('struts', {albedo: PAL.strut, defines: {CUT: 1, CLEFT_AO: 1}}), scene, 1);
}

// ---------------------------------------------------------------- 한 프레임
const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), vP = new THREE.Vector3(), vS = new THREE.Vector3();
function setBlobs(mesh, base, x, y, z, d, rad, s, spin, tilt) {
  for (let k = 0; k < 4; k++) {
    const a = spin + k * Math.PI / 2, ox = Math.cos(a), oz = Math.sin(a);
    vP.set(x + ox * d * s, y, z + oz * d * s);
    e.set(oz * tilt, 0, -ox * tilt); q.setFromEuler(e);   // 열리면 덩이 위쪽이 바깥으로 조금 기운다
    vS.set(rad[0] * s, rad[1] * s, rad[2] * s);
    mesh.setMatrixAt(base + k, mtx.compose(vP, q, vS));
  }
}
function setParticles(mesh, list) {
  const n = Math.min(list.length, mesh.instanceMatrix.count);
  for (let i = 0; i < n; i++) { const p = list[i]; vP.set(p.x, p.y, p.z); vS.setScalar(Math.max(1e-3, p.s)); mesh.setMatrixAt(i, mtx.compose(vP, q.identity(), vS)); }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
}
function setCamera(c) {
  const sc = c.scale, dist = (H / 2) / (sc * Math.tan(12 * Math.PI / 180)), az = c.az * Math.PI / 180, el = c.el * Math.PI / 180, t = c.target || [0, 0, 0];
  cam.position.set(t[0] + dist * Math.sin(az) * Math.cos(el), t[1] + dist * Math.sin(el), t[2] + dist * Math.cos(az) * Math.cos(el));
  cam.up.set(0, 1, 0); cam.lookAt(t[0], t[1], t[2]);
  cam.near = Math.max(5, dist - 3200); cam.far = dist + 4500;
  cam.setViewOffset(W, H, W / 2 - (c.cx ?? W / 2), H / 2 - (c.cy ?? H / 2), W, H);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  U.uCamDist.value = dist;
  return dist;
}
const bufC = new Uint8Array(W * H * 4), bufM = new Uint8Array(MW * MH * 4), maskR = new Uint8Array(MW * MH);
const smooth01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** p: {id, cam:{target,az,el,scale,cx,cy}, cut, tau, fires, grow, phase, dim:{amount, keep:[…]}, hide:[무리…], anchors:[…]} → {anchors, pxPerNm, ms}
 *  무리: pre, post, vesicles, channels, receptors, mito, nt, ca, ions, scaffold, filaments, tubules, struts */
window.frame = async p => {
  const t0 = performance.now();
  const grow = p.grow || 0, st = M.state(p.tau ?? -1, p.fires || [], grow, p.phase || 0);
  setCamera(p.cam);
  const cutZ = Gm.CUT_FAR * (1 - smooth01(p.cut ?? 1));
  U.uCutZ.value = cutZ; U.uGrow.value = grow;
  const hide = new Set(p.hide || []);   // v2-1: 그리지 않을 무리(빛 지도에서도)
  for (const m of STATIC) m.visible = !hide.has(m.material.userData.group);
  placeVesicles(p.cam.scale, cutZ > Gm.CUT_FAR - 1 || hide.has('vesicles'));   // 자르지 않으면 끝 속의 주머니는 보이지 않는다
  U.uCleftAo.value = hide.has('pre') ? 1 : LIGHT.cleftAo;   // 보내는 쪽을 치우면 틈이 아니다
  U.uPreGlow.value = st.preGlow; U.uPreFront.value = st.preFront; U.uPostGlow.value = st.postGlow * LIGHT.postK;   // 기본 전달 꼭대기 ≈ 0.55, 강화 뒤 ≈ 1.1 — 두 배 차이가 보이게
  U.uPores.value.forEach((v, i) => { const r = st.pores[i]; if (r) v.set(r.x, r.z, r.r, 1); else v.set(0, 0, 0, 0); });
  // 무리 어둡게
  const dim = p.dim || {amount: 0, keep: []};
  for (const [name, mats] of Object.entries(groups)) { const k = (dim.keep || []).includes(name) ? 1 : 1 - 0.45 * (dim.amount || 0); for (const m of mats) m.uniforms.uDim.value = k; }
  // 붙은 주머니 밑의 그늘(보내는 쪽 바닥): 바닥에 붙은 보통 주머니 + 주인공 자리
  { const sh = U.uShadow.value; let k = 0;
    for (const v of L.vesicles) if (v.docked && k < 10) sh[k++].set(v.x, v.z, LIGHT.shadowR * v.rs, LIGHT.shadowK);
    for (const h of st.hero) if (k < 10) { const lift = h.visible ? M.smoothstep(70, 36, h.y) * Math.min(1, h.squash * 1.5) * h.scale : 0; sh[k++].set(h.x, h.z, LIGHT.shadowR, 1 - (1 - LIGHT.shadowK) * lift); }
    while (k < 10) sh[k++].set(0, 0, 0, 1); }
  // 주인공 주머니
  st.hero.forEach((h, i) => { const g = heroG[i]; g.visible = h.visible && h.scale > 0.01; g.position.set(h.x, h.y, h.z); g.scale.set(h.spread * h.scale, h.squash * h.scale, h.spread * h.scale); });
  // 통로·수용체
  L.caChannels.forEach((c, i) => setBlobs(caMesh, i * 4, c.x, Gm.CA_Y, c.z, Gm.CA_D[0] + (Gm.CA_D[1] - Gm.CA_D[0]) * st.caOpen[i], Gm.CA_BLOB, 1, M.hash01(31, i) * 1.57, 0.30 * st.caOpen[i]));
  st.rec.forEach((r, i) => setBlobs(recMesh, i * 4, r.x, Gm.REC_Y, r.z, Gm.REC_D[0] + (Gm.REC_D[1] - Gm.REC_D[0]) * r.open, Gm.REC_BLOB, r.s, M.hash01(37, i) * 1.57, 0.26 * r.open));
  caMesh.instanceMatrix.needsUpdate = true; recMesh.instanceMatrix.needsUpdate = true;
  setParticles(ntMesh, st.nt); setParticles(caPMesh, st.ca); setParticles(ionMesh, st.ions);
  // 1) 색
  U.uMask.value = 0; renderer.setRenderTarget(rtC); renderer.clear(true, true, false); renderer.render(scene, cam);
  // 2) 빛 지도
  // 보통 주머니·미토콘드리아는 빛나는 것을 가리지 않는다(모두 끝 속, 입자보다 뒤) — 빛 지도에서는 빼서 시간을 던다
  const vesVis = VES_LOD.map(l => l.mesh.visible); VES_LOD.forEach(l => { l.mesh.visible = false; }); mitoMesh.visible = false;
  U.uMask.value = 1; renderer.setRenderTarget(rtM); renderer.clear(true, true, false); renderer.render(scene, cam);
  VES_LOD.forEach((l, i) => { l.mesh.visible = vesVis[i]; }); mitoMesh.visible = !hide.has('mito');
  renderer.readRenderTargetPixels(rtC, 0, 0, W, H, bufC);
  renderer.readRenderTargetPixels(rtM, 0, 0, MW, MH, bufM);
  for (let i = 0, j = 0; i < maskR.length; i++, j += 4) maskR[i] = bufM[j];
  renderer.setRenderTarget(null);
  const t1 = performance.now();
  await fetch('/frame?id=' + p.id, {method: 'POST', body: new Blob([bufC, maskR])});
  const t2 = performance.now();
  // 화면 자리
  const anchors = {};
  for (const a of p.anchors || []) {
    const key = typeof a === 'string' ? a : a.name, w = M.anchor(typeof a === 'string' ? a : a.at, st);
    if (!w) { anchors[key] = [0, 0, 0]; continue; }
    vP.set(w[0], w[1], w[2]).project(cam);
    const x = (vP.x + 1) / 2 * W, y = (1 - vP.y) / 2 * H, on = vP.z > -1 && vP.z < 1 && x >= 0 && x <= W && y >= 0 && y <= H && w[2] <= cutZ + 0.5;
    anchors[key] = [x, y, on ? 1 : 0];
  }
  return {anchors, pxPerNm: p.cam.scale, ms: {render: t1 - t0, post: t2 - t1}};
};
window.__dbg = {renderer, scene, cam, rtC, rtM, THREE, U};   // 개발용(three3d.mjs 의 evaluate 로 시간 재기)
window.ready = true;
