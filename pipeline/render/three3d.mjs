// 3D 층(2026-12-14 사용자: "파이프라인에 threejs를 정식으로 추가 하고, 압전소자도 리메이크 하자").
//
// 장면 그래프·기하·카메라는 보통의 three.js 로 만들고, 그리기는 soft3d.mjs(소프트웨어 래스터라이저)가 한다. 브라우저도
// WebGL 도 쓰지 않으므로 node 와 npm install(three 0.187.0, @napi-rs/canvas) 만 있으면 밤 제작 환경에서 그대로 돈다.
// (64 기상 레이더·브레인 시냅스는 헤드리스 Chromium 으로 그렸다 — 그 길은 그 편들에만 남긴다.)
//
//   import {THREE, drawThree, mat} from '../../pipeline/render/three3d.mjs';
//   const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.1, 100);
//   scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat('#C9B48A', {roughness: 0.6})));
//   ... 장면 함수 안에서:
//   cam.position.set(...); cam.lookAt(0, 0, 0);
//   const v = drawThree(stage, scene, cam);       // 지금까지 그린 2D 화면 위에 3D 를 얹는다
//   const p = v.project(new THREE.Vector3(0, 1, 0));   // 3D 점 → 화면 px (이름표 자리)
//
// 규칙(영상미 문법과 같다):
//  - 물체는 무광 덩어리(roughness 0.5 이상 권장). 빛나는 것(에너지·신호)만 glowMat() — 더해지는 빛(additive)으로 그리고,
//    그 자리는 HDR 빛 지도에 자동으로 찍힌다(lit() 와 같은 뜻). 다른 재질은 빛 지도에 찍히지 않는다.
//  - drawThree 는 화면 픽셀을 직접 합성하므로 stage.ctx 의 변환(translate·scale)·clip·globalAlpha 를 따르지 않는다.
//    투명도는 {alpha} 로 준다. 글자·자막·계기는 3D 뒤에 2D 로 그린다(3D 안에 글자를 만들지 않는다).
//  - 결정적이다: 같은 장면·카메라면 같은 픽셀(Math.random 을 장면 함수에서 쓰지 않는다 — 시드 rng 는 draw.mjs).
//  - 속도: 1080×1920 2배 초표본에서 한 프레임 수백 ms(고급 경로 기본, 옛 경로보다 약 1.6배). 3D 가 화면 일부면 {rect:[x,y,w,h]} 로 그 띠만 그린다.
import * as THREE from 'three';
import {createRenderer} from './soft3d.mjs';
import {ensureGain} from './hdr.mjs';

export {THREE, createRenderer};

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 무광 재질(MeshStandardMaterial). color 는 CSS 색. */
export function mat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({color: new THREE.Color(color), roughness: o.roughness ?? 0.7, metalness: o.metalness ?? 0,
    transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vertexColors});
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; }
  return m;
}

/** 빛나는 재질: 화면에 더해지고(밝은 심 + 색), HDR 빛 지도에 찍힌다. intensity 는 선형 밝기 배수. */
export function glowMat(color, intensity = 1, o = {}) {
  const m = new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(intensity), transparent: true, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.DoubleSide, depthWrite: false});
  m.userData.additive = true;
  return m;
}

/** 빛을 받지 않는 평평한 색(선·눈금 같은 것). */
export function flatMat(color, o = {}) {
  const m = new THREE.MeshBasicMaterial({color: new THREE.Color(color), transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, side: o.side ?? THREE.DoubleSide});
  m.userData.unlit = true;
  return m;
}

function rendererFor(stage, w, h, ss, hq) {
  const cache = (stage._three ||= new Map()), key = `${w}x${h}x${ss}${hq ? 'hq' : ''}`;
  if (!cache.has(key)) cache.set(key, createRenderer(w, h, ss, {hq}));
  return cache.get(key);
}

/**
 * three.js 장면을 stage 화면 위에 그린다(지금 화면 = 바탕, 3D = 위 층).
 * o.alpha (0..1)  층 전체의 투명도.            o.gain (0..1, 기본 1)  빛나는 재질이 빛 지도에 찍히는 세기(0 = 안 찍음).
 * o.ss (기본 2)   초표본 배수(1 = 빠르고 거침).  o.rect [x, y, w, h]  화면의 이 사각형만 그린다(카메라는 그 띠에 맞춰 자른다).
 * o.dof (기본 1)  초점 흐림 세기 배수(0 = 끔).  o.focus  초점 거리(카메라부터 세계 단위, 없으면 z = 0 면).
 * 돌려주는 값: {project(vec3) → {x, y, z, ok}}  — 화면 px(전체 화면 기준).
 */
export function drawThree(stage, scene, camera, o = {}) {
  // 품질(2026-12-18 사용자: "개선한 렌더 방식을 채택할께"): 기본은 고급 경로(soft3d hq: GGX·그림자·AO·DoF·AgX) 2배 초표본.
  // 옛 경로는 o.quality 'base' 또는 SCI3D_QUALITY=base. 초표본은 o.ss 또는 SCI3D_SS(3 이면 더 매끈, 렌더 약 1.6배 더).
  const hq = (o.quality ?? process.env.SCI3D_QUALITY ?? 'hi') !== 'base';
  const ss = o.ss ?? (+process.env.SCI3D_SS || 2), alpha = clamp01(o.alpha ?? 1);
  const [rx, ry, rw, rh] = (o.rect || [0, 0, stage.W, stage.H]).map(Math.round);
  if (camera.isPerspectiveCamera) {
    camera.aspect = stage.W / stage.H;
    if (o.rect) camera.setViewOffset(stage.W, stage.H, rx, ry, rw, rh); else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  const project = p => {
    const v = p.clone().project(fullCam(camera, stage));
    return {x: (v.x * 0.5 + 0.5) * stage.W, y: (1 - (v.y * 0.5 + 0.5)) * stage.H, z: v.z, ok: v.z > -1 && v.z < 1};
  };
  if (alpha <= 0) return {project};
  const R = rendererFor(stage, rw, rh, ss, hq), res = R.render(scene, camera, {dof: o.dof ?? 1, focus: o.focus ?? null});
  const ctx = stage.ctx, img = ctx.getImageData(rx, ry, rw, rh);
  R.composite(img.data, res, alpha);
  ctx.putImageData(img, rx, ry);
  const gain = clamp01(o.gain ?? 1) * alpha;
  if (gain > 0) markGain(stage, res, rx, ry, rw, rh, gain);
  return {project};
}

// 빛 지도(절반 해상도)에 더해진 빛의 밝기를 찍는다: 기존 값과 큰 쪽을 남긴다.
function markGain(stage, {glow}, rx, ry, rw, rh, gain) {
  const g = ensureGain(stage), s = g.scale;
  const gx0 = Math.floor(rx * s), gy0 = Math.floor(ry * s), gx1 = Math.min(g.w, Math.ceil((rx + rw) * s)), gy1 = Math.min(g.h, Math.ceil((ry + rh) * s));
  const gw = gx1 - gx0, gh = gy1 - gy0;
  if (gw <= 0 || gh <= 0) return;
  let any = false;
  const vals = new Float32Array(gw * gh), step = 1 / s;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    // 이 빛 지도 화소가 덮는 화면 화소들의 평균
    let acc = 0, n = 0;
    const sx0 = Math.max(0, Math.floor((gx0 + x) * step) - rx), sy0 = Math.max(0, Math.floor((gy0 + y) * step) - ry);
    for (let dy = 0; dy < step; dy++) { const yy = sy0 + dy; if (yy >= rh) break;
      for (let dx = 0; dx < step; dx++) { const xx = sx0 + dx; if (xx >= rw) break;
        const k = (yy * rw + xx) * 3; acc += Math.max(glow[k], glow[k + 1], glow[k + 2]); n++; } }
    const v = n ? clamp01(acc / n) * gain : 0;
    if (v > 0.004) { vals[y * gw + x] = v; any = true; }
  }
  if (!any) return;
  const id = g.ctx.getImageData(gx0, gy0, gw, gh), d = id.data;
  for (let i = 0; i < gw * gh; i++) {
    const v = Math.round(vals[i] * 255);
    if (v > d[i * 4]) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  }
  g.ctx.putImageData(id, gx0, gy0);
  g.dirty = true;
}

// rect 로 자른 카메라도 project() 는 전체 화면 좌표를 돌려주도록, 자르지 않은 복제본으로 계산한다.
function fullCam(camera, stage) {
  if (!camera.view || !camera.view.enabled) return camera;
  const c = camera.clone(); c.clearViewOffset(); c.aspect = stage.W / stage.H; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  return c;
}
