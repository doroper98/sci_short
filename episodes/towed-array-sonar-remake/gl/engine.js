// 바다 무대 — three.js(WebGL). 물속의 빛 줄어듦, 수면의 반사와 굴절, 빛줄기, 번짐을 한곳에서 계산한다.
// 카메라 모드: 0 물 밖(수면이 불투명) · 1 물을 한 면으로 자른 모습(위는 공기, 아래는 물) · 2 물속
import * as THREE from 'three';
import {SEA_GLSL} from './sea.mjs';
export const W = 1080, H = 1920;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- 무늬: 잔물결(기울기), 물그림자(빛을 굴절시켜 바닥에 모은 것), 구름 잡음 ----------
function rippleField(N, seed) {
  const r = rng(seed), w = []; for (let i = 0; i < 70; i++) { const k = 2 + Math.floor(34 * r() ** 1.5), a = (r() - 0.5) * 2.3, kx = Math.round(k * Math.cos(a)), ky = Math.round(k * Math.sin(a)), m = Math.hypot(kx, ky) || 1; w.push([kx, ky, r() * 6.283, 1 / m ** 1.25]); }
  const gx = new Float32Array(N * N), gy = new Float32Array(N * N), q = 2 * Math.PI / N;
  for (const [kx, ky, p, a] of w) for (let y = 0; y < N; y++) { const b = q * ky * y + p; for (let x = 0; x < N; x++) { const c = Math.cos(q * kx * x + b) * a; gx[y * N + x] += c * kx; gy[y * N + x] += c * ky; } }
  let s = 0; for (let i = 0; i < N * N; i++) s += gx[i] ** 2 + gy[i] ** 2; s = Math.sqrt(s / (N * N)); for (let i = 0; i < N * N; i++) { gx[i] /= s; gy[i] /= s; } return [gx, gy];
}
const tex = (d, N, type = THREE.UnsignedByteType) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
function makeTextures() {
  const N = 512, [gx, gy] = rippleField(N, 11), [hx, hy] = rippleField(N, 29), a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), cl = v => Math.max(0, Math.min(255, v));
  for (let i = 0; i < N * N; i++) { a[4 * i] = cl(128 + gx[i] * 42); a[4 * i + 1] = cl(128 + gy[i] * 42); a[4 * i + 2] = cl(128 + hx[i] * 42); a[4 * i + 3] = cl(128 + hy[i] * 42); }
  // 물그림자: 격자점마다 기울기만큼 옮겨 떨어뜨리고 밀도를 센다(두 벌)
  const dens = (gx, gy, s) => { const d = new Float32Array(N * N), M = 2; for (let y = 0; y < N * M; y++) for (let x = 0; x < N * M; x++) { const i = (y / M | 0) * N + (x / M | 0), fx = ((x / M + gx[i] * s) % N + N) % N, fy = ((y / M + gy[i] * s) % N + N) % N, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N; d[y0 * N + x0] += (1 - u) * (1 - v); d[y0 * N + x1] += u * (1 - v); d[y1 * N + x0] += (1 - u) * v; d[y1 * N + x1] += u * v; } return d.map(v => v / (M * M)); };
  const blur = d => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += d[((y + j + N) % N) * N + (x + i + N) % N]; o[y * N + x] = s / 9; } return o; };
  const sm = (gx, n) => { let g = gx; for (let i = 0; i < n; i++) g = blur(g); return g; }, c1 = blur(dens(sm(gx, 5), sm(gy, 5), 9)), c2 = blur(dens(sm(hx, 5), sm(hy, 5), 9));
  // 구름 잡음(fbm, 이어 붙는 값 잡음)
  const r = rng(5), f = new Float32Array(N * N); for (let o = 2, am = 1; o <= 128; o *= 2, am *= 0.55) { const g = Array.from({length: o * o}, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * o, v = y / N * o, x0 = u | 0, y0 = v | 0, su = (u - x0) ** 2 * (3 - 2 * (u - x0)), sv = (v - y0) ** 2 * (3 - 2 * (v - y0)), G = (i, j) => g[(j % o) * o + i % o]; f[y * N + x] += am * ((G(x0, y0) * (1 - su) + G(x0 + 1, y0) * su) * (1 - sv) + (G(x0, y0 + 1) * (1 - su) + G(x0 + 1, y0 + 1) * su) * sv); } }
  let mn = 1e9, mx = -1e9; for (const v of f) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < N * N; i++) { b[4 * i] = cl(c1[i] * 52); b[4 * i + 1] = cl(c2[i] * 52); b[4 * i + 2] = cl(255 * (f[i] - mn) / (mx - mn)); b[4 * i + 3] = 255; }
  return {ripple: tex(a, N), mixed: tex(b, N)};
}

// ---------- 같이 쓰는 값과 식 ----------
export const U = {
  uT: {value: 0}, uAmp: {value: 1}, uMode: {value: 2}, uCam: {value: new THREE.Vector3()}, uCutP: {value: new THREE.Vector3()}, uCutN: {value: new THREE.Vector3(0, 0, 1)},
  uSun: {value: new THREE.Vector3(0.35, 0.82, 0.3).normalize()}, uBeta: {value: new THREE.Vector3(0.011, 0.0046, 0.0034)}, uKd: {value: new THREE.Vector3(0.03, 0.0125, 0.0085)},
  uShallow: {value: new THREE.Color(0.055, 0.33, 0.42)}, uDeep: {value: new THREE.Color(0.0035, 0.018, 0.042)}, uRipple: {value: null}, uMixed: {value: null}, uSky: {value: 1}, uCaus: {value: 1}, uSurfA: {value: 1}, uRip: {value: 1}, uObj: {value: 0}, uEnt: {value: new THREE.Vector4(0, 0, 0, 0)}, uWet: {value: 1},
};
export const COMMON = /* glsl */`
uniform int uMode; uniform vec3 uCam,uCutP,uCutN,uSun,uBeta,uKd,uShallow,uDeep; uniform sampler2D uRipple,uMixed; uniform float uSky,uCaus,uSurfA,uRip,uObj,uWet; uniform vec4 uEnt;
${SEA_GLSL}
vec3 skyCol(vec3 d){ float h=max(d.y,0.); vec3 c=mix(vec3(.40,.54,.64),vec3(.085,.20,.37),pow(h,.5)); c=mix(vec3(.52,.61,.66),c,smoothstep(0.,.13,h));
  vec2 q=d.xz/(h+.16); float n=texture2D(uMixed,q*.11+vec2(.1,.37)).b*.65+texture2D(uMixed,q*.31+vec2(uT*.0006,.1)).b*.35; float cl=smoothstep(.5,.78,n)*smoothstep(.02,.22,h); c=mix(c,vec3(.74,.79,.82),cl*.62);
  float s=max(dot(d,uSun),0.); c+=vec3(1.,.93,.80)*(pow(s,900.)*14.+pow(s,24.)*.22); return c*uSky; }
// 물속 어느 방향을 끝없이 볼 때의 색: 깊을수록, 아래를 볼수록 어둡다
vec3 inscat(vec3 p,vec3 d){ float up=d.y*.5+.5; vec3 l=exp(min(p.y,0.)*uKd*1.25); float s=pow(max(dot(d,uSun),0.),6.); return mix(uDeep,uShallow,clamp(pow(up,1.7)*.92+.10,0.,1.))*(.16+.84*l)*(1.+.9*s)+uDeep*.35; }
// 물속 길이: 시선이 물을 지나는 만큼. under = 이 화소가 물 쪽인가
float waterPath(vec3 w,out bool under,out vec3 entry){ vec3 v=w-uCam; float L=length(v); vec3 d=v/max(L,1e-4); entry=uCam; under=false;
  if(uMode==2){ under=true; if(w.y>0. ){ float s=d.y>1e-4?(0.-uCam.y)/d.y:L; return clamp(s,0.,L);} return L; }
  if(uMode==1){ float dn=dot(d,uCutN); float s=dn>1e-4?dot(uCutP-uCam,uCutN)/dn:-1.; if(s<0.) return 0.; vec3 P=uCam+d*s; entry=P; if(P.y<seaH(P.xz)){ under=true; float M=max(L-s,0.); if(w.y>0.&&d.y>1e-4){ float q=(0.-P.y)/d.y; M=min(M,max(q,0.)); } return M; } return 0.; }
  return 0.; }
vec3 caustic(vec3 p){ vec2 q=p.xz-uSun.xz/uSun.y*p.y; float a=texture2D(uMixed,q*.045+vec2(uT*.010,uT*.004)).r, b=texture2D(uMixed,q*.052-vec2(uT*.006,-uT*.009)).g; return vec3(min(a,b)*4.9); }
vec3 applyWater(vec3 c,vec3 w,vec3 n,float glow){ bool u; vec3 e; float L=waterPath(w,u,e);
  if(!u) { if(uMode!=3&&glow<.5&&uWet>0.){ float hh=w.y-seaH(w.xz)+(texture2D(uMixed,w.xz*.09+w.y*.05+uT*.02).b-.5)*.5; if(hh<1.&&w.y>-.6) c*=mix(vec3(1.),vec3(.46,.52,.56),smoothstep(.85,.1,hh)*uWet); if(uMode==0&&w.y<-1.) c=mix(c,vec3(.006,.060,.090),1.-exp((w.y+1.)*.011)); }
  if(uMode==0&&glow<.5){ float D=length(w-uCam); c=mix(vec3(.50,.595,.645)*uSky,c,exp(-D*.00022)); } return c; }
  float dep=min(w.y-seaH(w.xz),0.); if(glow<.5&&w.y<.0){ vec3 dn=max(exp(dep*uKd),vec3(.62,.9,1.)*uObj); float cu=uCaus*smoothstep(-70.,-1.,dep)*max(n.y,0.); c*=dn*mix(vec3(1.),vec3(.45)+caustic(w)*.85,clamp(cu,0.,1.)); }
  vec3 d=normalize(w-uCam); vec3 tr=exp(-uBeta*L); return c*tr+inscat(e+d*min(L*.5,140.),d)*(1.-tr); }
`;
/** 물체 재질. glow 가 있으면 스스로 빛나는 것(소리, 전파 표시) */
export function M(color, {rough = 0.55, metal = 0.0, glow = 0, map = null, bump = null, bumpScale = 1, opacity = 1, side = THREE.FrontSide, flat = false, add = false, vc = false, env = 1} = {}) {
  const o = {color, map, side, transparent: opacity < 1 || add, opacity, depthWrite: opacity >= 1 && !add, vertexColors: vc}; if (add) o.blending = THREE.AdditiveBlending;
  const m = glow ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial({...o, roughness: rough, metalness: metal, bumpMap: bump, bumpScale, flatShading: flat, envMapIntensity: env});
  if (glow) m.color.multiplyScalar(glow); m.fog = false; m.toneMapped = false; m.shadowSide = THREE.DoubleSide;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); m.userData.shader = s;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWp;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 _w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n _w=instanceMatrix*_w;\n#endif\n vWp=(modelMatrix*_w).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWp;\n${COMMON}\nvoid main() {\n if(uMode==1){ vec3 _v=vWp-uCam; if(dot(vWp-uCutP,uCutN)<0.) discard; }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n { vec3 _n=vec3(0.,0.,0.);\n ${glow ? '' : '_n=inverseTransformDirection(normal,viewMatrix);'}\n ${add ? 'bool _u; vec3 _e; float _L=waterPath(vWp,_u,_e); gl_FragColor.rgb*=exp(-uBeta.y*_L*.8);' : `gl_FragColor.rgb=applyWater(gl_FragColor.rgb,vWp,_n,${glow ? '1.' : '0.'});`} }`); };
  m.customProgramCacheKey = () => `w${glow ? 1 : 0}${add ? 1 : 0}`;
  return m;
}

// ---------- 수면 ----------
function oceanMesh() {
  const nr = 210, na = 300, pos = [], idx = []; const R = i => i === 0 ? 0 : 0.35 * Math.pow(1.0535, i) - 0.3;
  for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const a = j / na * 2 * Math.PI, r = R(i); pos.push(r * Math.cos(a), 0, r * Math.sin(a)); }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na, c = a + na, d = b + na; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {...U, uC: {value: new THREE.Vector2()}, uShip: {value: new THREE.Vector4(0, 0, 1, 0)}, uWake: {value: 0}, uShipL: {value: 122}},
    vertexShader: `varying vec3 vWp; uniform vec2 uC; ${SEA_GLSL}\nvoid main(){ vec3 p=position; p.xz+=uC; float r=length(position.xz); p.y=seaH(p.xz)*exp(-r/1800.); vWp=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vWp; uniform vec4 uShip; uniform float uWake,uShipL; ${COMMON}
    void main(){ bool u; vec3 e; if(uMode==1&&dot(vWp-uCutP,uCutN)<0.) discard; float L=waterPath(vWp-vec3(0.,.02,0.),u,e); vec3 v=normalize(vWp-uCam); float D=length(vWp-uCam);
      vec2 q=vWp.xz; vec4 a=texture2D(uRipple,q*.031+vec2(uT*.011,uT*.004)), b=texture2D(uRipple,q*.113-vec2(uT*.021,-uT*.013)), c=texture2D(uRipple,q*.0071+vec2(-uT*.002,uT*.003)); 
      float fade=uRip/(1.+D*.004); vec2 g=seaG(q)+((a.rg-.5)*.34/(1.+D*.0022)+(b.ba-.5)*.26/(1.+D*.012)+(c.rg-.5)*.24*exp(-D*.0022))*fade;
      // 배가 지나간 자리(항적): 배의 좌표로 옮겨, 뒤로 퍼지는 거품
      float foam=0.; if(uWake>0.){ vec2 r=q-uShip.xy; float s=dot(r,uShip.zw), w=abs(dot(r,vec2(-uShip.w,uShip.z))); float cr=dot(r,vec2(-uShip.w,uShip.z)); float n=texture2D(uMixed,mat2(.80,.60,-.60,.80)*vec2(s*.016+uT*.11,cr*.041)).b*.6+texture2D(uMixed,mat2(.28,.96,-.96,.28)*vec2(s*.033+uT*.23,cr*.071)+.37).b*.4, n2=texture2D(uMixed,mat2(.92,.39,-.39,.92)*q*.083+uT*.01).b;
        float back=-s-uShipL*.5; if(back>-3.){ float wd=6.2+max(back,0.)*.055; foam+=smoothstep(wd,wd*.25,w)*exp(-max(back,0.)/170.)*smoothstep(.16,.74,texture2D(uMixed,mat2(.6,-.8,.8,.6)*q*.034+uT*.004).r*.95+texture2D(uMixed,mat2(.94,.34,-.34,.94)*q*.083-uT*.006).g*.75+n*.30); }
        float fr=uShipL*.5-s; if(fr>0.&&fr<uShipL+40.){ float hb=7.6*(1.-pow(clamp(1.-fr/(uShipL*.42),0.,1.),2.)); float ed=w-hb; float sp=1.2+fr*.16; foam+=smoothstep(1.2+fr*.07,0.,abs(ed-sp+1.))*exp(-fr/26.)*smoothstep(.36,.66,n2)*1.2+smoothstep(1.5,0.,abs(ed))*.42*smoothstep(.42,.72,n2)*(.35+exp(-fr/50.)); }
        { float hw=5.9; foam+=smoothstep(hw+1.6,hw-.6,w)*smoothstep(-1.2,.2,back)*exp(-max(back,0.)/7.)*(.45+.75*smoothstep(.3,.62,n2*.55+n*.5)); }
        foam=clamp(foam*uWake,0.,1.); }
      if(uEnt.z>0.){ vec2 r=q-uEnt.xy; float l=length(r), n3=texture2D(uMixed,q*.21-uT*vec2(.05,.02)).b; float tr=dot(r,-uShip.zw), sd=abs(dot(r,vec2(-uShip.w,uShip.z))); foam=clamp(foam+uEnt.z*(smoothstep(.95,.15,l)+smoothstep(.25+tr*.16,0.,sd)*step(0.,tr)*exp(-tr/5.)*.8)*smoothstep(.2,.55,n3+.15),0.,1.); }
      vec3 n=normalize(vec3(-g.x,1.,-g.y)); vec3 col;
      if(v.y<0.&&!(uMode==2)){ // 위에서 본 수면: 하늘 비침 + 물빛
        if(u){ col=vec3(0.); } float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.); vec3 r=reflect(v,n); r.y=abs(r.y); vec3 body=vec3(.006,.050,.078)+vec3(.0,.036,.042)*max(seaH(q)*exp(-D*.0035)+.2,0.); col=mix(body*(.6+.6*uSky),skyCol(r),clamp(f,0.,1.)); 
        // 높은 하늘에서 본 바다: 되풀이가 보이지 않게 서로 돌린 무늬로 너울의 밝고 어두움과 드문 흰 물결을 얹는다
        float far=smoothstep(140.,520.,D); if(far>0.){ mat2 A=mat2(.83,.56,-.56,.83), B=mat2(.36,-.93,.93,.36); float n1=texture2D(uMixed,A*q*.00093+.31).b, n2=texture2D(uMixed,B*q*.0031+uT*.0006).b, n3=texture2D(uMixed,A*B*q*.0107-uT*.0011).b; vec2 r1=texture2D(uRipple,B*q*vec2(.0068,.0091)+uT*.0016).rg-.5, r2=texture2D(uRipple,A*q*.0187-uT*.0031).ba-.5; float sw=(r1.x+r1.y*.6)*.55+(r2.x*.7+r2.y)*.45; col*=mix(1.,(.66+.62*(n1*.5+n2*.3+n3*.2))*(1.+sw*1.15),far); col+=vec3(.016,.040,.046)*max(sw,0.)*far*1.6; float wc=texture2D(uMixed,A*q*vec2(.021,.047)+uT*.002).r*smoothstep(.50,.70,n3+.25*n2)*smoothstep(.10,.5,sw+.25); col=mix(col,vec3(.72,.82,.86)*uSky,smoothstep(.22,.62,wc)*.55*far); }
        if(uWake>0.){ vec2 r=q-uShip.xy+g*9.; float bk=-dot(r,uShip.zw)-uShipL*.5, w=abs(dot(r,vec2(-uShip.w,uShip.z))); float gz=pow(1.-clamp(-v.y,0.,1.),3.); col*=1.-.66*gz*smoothstep(-.5,.3,bk)*smoothstep(22.,1.,bk)*smoothstep(7.6,5.2,w-bk*.05); }
        vec3 fc=vec3(.80,.87,.89)*uSky; float sh=1.;
        if(uWake>0.){ vec2 r=q-uShip.xy; float bk=-dot(r,uShip.zw)-uShipL*.5, w=abs(dot(r,vec2(-uShip.w,uShip.z))); float near=smoothstep(70.,25.,D); // 고물 바로 밑: 배 그늘과, 결이 있는 흰 물
          float fx=texture2D(uMixed,mat2(.77,.64,-.64,.77)*q*.19+uT*vec2(.03,.05)).r*.6+texture2D(uMixed,mat2(.31,-.95,.95,.31)*q*.47-uT*vec2(.06,.02)).g*.55;
          float z=smoothstep(-1.5,0.,bk)*smoothstep(9.5,6.5,w)*near; fc*=mix(1.,.55+.55*smoothstep(.22,.62,fx),z*exp(-max(bk,0.)/16.)); sh=1.-z*(.62*exp(-max(bk,0.)/1.5)+.30*exp(-max(bk,0.)/7.)); foam*=1.-z*exp(-max(bk,0.)/12.)*.75*smoothstep(.52,.28,fx); }
        if(uEnt.z>0.){ float l=length((q-uEnt.xy)*vec2(1.,1.)); sh*=1.-uEnt.z*.5*smoothstep(1.5,.75,l)*smoothstep(.25,.7,l); foam=max(foam,uEnt.z*smoothstep(.62,.22,l)); fc=mix(fc,vec3(.97,1.,1.)*uSky,uEnt.z*smoothstep(.8,.3,l)); }
        col=mix(col,fc,foam*.85)*sh; col=mix(vec3(.50,.595,.645)*uSky,col,exp(-D*.00042*(1.-abs(v.y)*.97))); gl_FragColor=vec4(col,uSurfA); return; }
      // 물속에서 올려다본 수면: 굴절하면 하늘, 아니면 물이 되비친다
      vec3 nn=-n; float c1=max(-dot(v,nn),0.); vec3 t=refract(v,nn,1.333); vec3 ins=inscat(vec3(0.,-2.,0.),reflect(v,nn)); 
      if(dot(t,t)>.01){ float ct=dot(t,-nn); float rs=(1.333*c1-ct)/(1.333*c1+ct); float R=clamp(rs*rs,0.,1.); vec3 sk=skyCol(normalize(vec3(t.x,abs(t.y)+.02,t.z)))*vec3(.74,.97,1.)*1.12; col=mix(sk,ins,R); } else col=ins*1.05; 
      col=mix(col,vec3(.62,.86,.92)*uSky*(.55+.45*c1),foam*.8); vec3 tr=exp(-uBeta*L); col=col*tr+inscat(e+v*min(L*.5,140.),v)*(1.-tr); gl_FragColor=vec4(col,1.); }`});
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
// ---------- 바탕(하늘, 물속) ----------
function domeMesh() {
  const m = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {...U, uInv: {value: new THREE.Matrix4()}}, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `precision highp float; varying vec2 q; uniform mat4 uInv; ${COMMON}\n void main(){ vec4 f=uInv*vec4(q,1.,1.); vec3 d=normalize(f.xyz/f.w-uCam); bool u; vec3 e; waterPath(uCam+d*3000.,u,e); if(uMode==3){ vec2 k=q*vec2(.7,1.)-vec2(0.,.08); float g=exp(-dot(k,k)*1.5); gl_FragColor=vec4(vec3(.010,.017,.026)+vec3(.018,.036,.050)*g,1.); return; } if(u) gl_FragColor=vec4(inscat(e+d*min(140.,140.),d),1.); else gl_FragColor=vec4(d.y>0.?skyCol(d):vec3(.50,.595,.645)*uSky,1.); }`});
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = -1000; return o;
}
// ---------- 떠다니는 알갱이(깊이감) ----------
function snowPoints(n = 2600) {
  const r = rng(77), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[3 * i] = r(); p[3 * i + 1] = r(); p[3 * i + 2] = r(); s[i] = 0.4 + r() ** 3 * 1.6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {...U, uBox: {value: 60}, uA: {value: 1}, uPx: {value: H}},
    vertexShader: `attribute float s; uniform float uBox,uPx,uT; uniform vec3 uCam; varying float a; varying vec3 vWp; void main(){ vec3 p=fract(position+vec3(uT*.0011,-uT*.0008,uT*.0007)*(.5+s)-uCam/uBox)*uBox-uBox*.5+uCam; vWp=p; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; float z=s*uBox*.00042*uPx*projectionMatrix[1][1]/max(d,.4); gl_PointSize=clamp(z,1.,13.); a=min(z,1.)*smoothstep(uBox*.5,uBox*.2,length(p-uCam))*smoothstep(.5,2.5,d)*(1.-.75*smoothstep(4.,13.,z)); }`,
    fragmentShader: `precision highp float; varying float a; varying vec3 vWp; uniform float uA; ${COMMON}\n void main(){ if(uMode==1&&dot(vWp-uCutP,uCutN)<0.) discard; bool u; vec3 e; waterPath(vWp,u,e); if(!u||vWp.y>-.1) discard; float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.5,.78,.85)*exp(vWp.y*uKd.y)*a*uA*.5*smoothstep(1.,.1,r),1.); }`});
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 50; return o;
}

// ---------- 마무리: 빛줄기, 번짐, 톤 ----------
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const VS = 'varying vec2 uv_; void main(){ uv_=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, un) => new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: un, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 uv_;' + fs});
export class Stage3D {
  constructor(canvas, {scale = 1} = {}) {
    this.R = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true}); this.R.setPixelRatio(1); this.R.debug.checkShaderErrors = true; this.w = W * scale | 0; this.h = H * scale | 0; this.R.setSize(this.w, this.h, false); this.R.outputColorSpace = THREE.LinearSRGBColorSpace; this.R.toneMapping = THREE.NoToneMapping; this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFShadowMap;
    const T = makeTextures(); U.uRipple.value = T.ripple; U.uMixed.value = T.mixed;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(40, W / H, 0.25, 9000); this.dome = domeMesh(); this.ocean = oceanMesh(); this.snow = snowPoints(); this.scene.add(this.dome, this.ocean, this.snow);
    this.sun = new THREE.DirectionalLight('#fff3e0', 2.7); this.hemi = new THREE.HemisphereLight('#bcd6e6', '#16343f', 1.25); this.scene.add(this.sun, this.sun.target, this.hemi); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; this.shadowR = 80;
    const ht = {type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter}; this.rt = new THREE.WebGLRenderTarget(this.w, this.h, {...ht, samples: 4, depthTexture: new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType)});
    this.ray = [0, 1].map(() => new THREE.WebGLRenderTarget(this.w / 3 | 0, this.h / 3 | 0, ht)); this.bl = []; for (let i = 1; i <= 6; i++) this.bl.push(new THREE.WebGLRenderTarget(this.w >> i, this.h >> i, ht));
    this.pRay = pass(`uniform sampler2D tD; uniform mat4 uInv; uniform float uRay; ${COMMON}\n void main(){ float z=texture2D(tD,uv_).r; vec4 f=uInv*vec4(uv_*2.-1.,z*2.-1.,1.); vec3 w=f.xyz/f.w; bool u; vec3 e; float L=waterPath(w,u,e); if(!u){ gl_FragColor=vec4(0.); return; } vec3 d=normalize(w-uCam); L=min(L,190.); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 s=vec3(0.); float ds=L/14.; for(int i=0;i<14;i++){ float q=(float(i)+j)*ds; vec3 p=e+d*q; if(p.y>0.) continue; vec2 k=p.xz-uSun.xz/uSun.y*p.y; float c=texture2D(uMixed,k*.0135+vec2(uT*.004,uT*.0015)).r*texture2D(uMixed,k*.0171-vec2(uT*.0026,-uT*.0031)).g; s+=vec3(smoothstep(.025,.16,c))*exp(p.y*uKd*1.5)*exp(-uBeta*q*1.3); } float ph=.35+.9*pow(max(dot(d,uSun),0.),3.); gl_FragColor=vec4(s*ds*uBeta.y*ph*uRay*vec3(.55,.95,1.),1.); }`, {...U, tD: {value: this.rt.depthTexture}, uInv: {value: new THREE.Matrix4()}, uRay: {value: 1}});
    this.pBlur = pass('uniform sampler2D t; uniform vec2 d; void main(){ vec4 s=texture2D(t,uv_)*.204; s+=(texture2D(t,uv_+d*1.41)+texture2D(t,uv_-d*1.41))*.304*.66; s+=(texture2D(t,uv_+d*3.29)+texture2D(t,uv_-d*3.29))*.094*2.1; gl_FragColor=s; }', {t: {value: null}, d: {value: new THREE.Vector2()}});
    this.pDown = pass('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=(texture2D(t,uv_+px*vec2(-.5,-.5)).rgb+texture2D(t,uv_+px*vec2(.5,-.5)).rgb+texture2D(t,uv_+px*vec2(-.5,.5)).rgb+texture2D(t,uv_+px*.5).rgb)*.25; if(th>0.){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*1.8,m); c=min(c,vec3(9.)); } gl_FragColor=vec4(c,1.); }', {t: {value: null}, px: {value: new THREE.Vector2()}, th: {value: 0}});
    this.pUp = pass('uniform sampler2D a,b; uniform float k; void main(){ gl_FragColor=vec4(texture2D(a,uv_).rgb+texture2D(b,uv_).rgb*k,1.); }', {a: {value: null}, b: {value: null}, k: {value: 1}});
    this.up = []; for (let i = 1; i <= 5; i++) this.up.push(new THREE.WebGLRenderTarget(this.w >> i, this.h >> i, ht));
    this.pOut = pass(`uniform sampler2D tC,tR,tB,tD; uniform mat4 uInv; uniform float uExp,uBloom,uLine; ${COMMON}
      vec3 tone(vec3 x){ x*=uExp; x=max(x,0.); vec3 a=x*(2.51*x+.03), b=x*(2.43*x+.59)+.14; return clamp(a/b,0.,1.); }
      void main(){ vec3 c=texture2D(tC,uv_).rgb+texture2D(tR,uv_).rgb; c+=texture2D(tB,uv_).rgb*uBloom;
        if(uMode==1){ vec4 f=uInv*vec4(uv_*2.-1.,1.,1.); vec3 d=normalize(f.xyz/f.w-uCam); float s=dot(uCutP-uCam,uCutN)/dot(d,uCutN); if(s>0.){ vec3 P=uCam+d*s; float h=P.y-seaH(P.xz)-(texture2D(uRipple,P.xz*.35+uT*.05).r-.5)*uLine*1.2; float k=abs(h)/uLine; c=mix(c,vec3(.55,.80,.86)*.75*uSky,smoothstep(1.,.2,k)*.85); c*=1.-.5*smoothstep(1.,0.,abs(h+uLine*1.9)/(uLine*1.5)); } }
        c=tone(c); c=pow(c,vec3(1./2.2)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)/255.,1.); }`, {...U, tC: {value: this.rt.texture}, tR: {value: this.ray[1].texture}, tB: {value: null}, tD: {value: this.rt.depthTexture}, uInv: {value: new THREE.Matrix4()}, uExp: {value: 1.15}, uBloom: {value: 0.55}, uLine: {value: 0.05}});
    this.makeEnv();
  }
  makeEnv() { // 하늘을 반사로 쓴다(물체의 금속과 유리)
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({side: THREE.BackSide, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec3 d; ${COMMON}\n void main(){ vec3 v=normalize(d); gl_FragColor=vec4(v.y>0.?min(skyCol(v),vec3(2.5)):vec3(.05,.14,.17),1.); }`});
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m)); const p = new THREE.PMREMGenerator(this.R); this.scene.environment = p.fromScene(s, 0.02, 0.1, 50).texture; this.scene.environmentIntensity = 0.55;
  }
  run(mat, target) { quad.material = mat; this.R.setRenderTarget(target); this.R.render(qs, qc); }
  render(o = {}) {
    const c = this.cam; c.updateMatrixWorld(true); c.updateProjectionMatrix(); U.uCam.value.copy(c.position); const inv = new THREE.Matrix4().multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
    this.dome.material.uniforms.uInv.value.copy(inv); this.pRay.uniforms.uInv.value.copy(inv); this.pOut.uniforms.uInv.value.copy(inv); this.ocean.material.uniforms.uC.value.set(c.position.x, c.position.z); this.snow.visible = (U.uMode.value === 1 || U.uMode.value === 2) && (o.snow ?? 1) > 0; this.snow.material.uniforms.uA.value = o.snow ?? 1; this.snow.material.uniforms.uPx.value = this.h; this.snow.material.uniforms.uBox.value = o.snowBox ?? 60;
    const k = this.sun, tg = o.sunAt || new THREE.Vector3(); k.target.position.copy(tg); k.position.copy(tg).addScaledVector(U.uSun.value, 220); const sc = k.shadow.camera, r = o.shadowR ?? this.shadowR; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix(); k.castShadow = o.shadow !== false;
    this.R.setRenderTarget(this.rt); this.R.clear(); this.R.render(this.scene, c);
    const ray = o.ray ?? 1; this.pRay.uniforms.uRay.value = ray; if ((U.uMode.value === 1 || U.uMode.value === 2) && ray > 0) { this.run(this.pRay, this.ray[0]); const b = this.pBlur.uniforms; for (const s of [1, 2]) { b.t.value = this.ray[0].texture; b.d.value.set(s / this.ray[0].width, 0); this.run(this.pBlur, this.ray[1]); b.t.value = this.ray[1].texture; b.d.value.set(0, s / this.ray[0].height); this.run(this.pBlur, this.ray[0]); } this.pOut.uniforms.tR.value = this.ray[0].texture; } else { this.R.setRenderTarget(this.ray[0]); this.R.setClearColor(0, 0); this.R.clear(); this.pOut.uniforms.tR.value = this.ray[0].texture; }
    let src = this.rt.texture, sw = this.w, sh = this.h; for (let i = 0; i < 6; i++) { const u = this.pDown.uniforms; u.t.value = src; u.px.value.set(1 / sw, 1 / sh); u.th.value = i === 0 ? (o.thr ?? 1.25) : 0; this.run(this.pDown, this.bl[i]); src = this.bl[i].texture; sw = this.bl[i].width; sh = this.bl[i].height; }
    let acc = this.bl[5].texture; for (let i = 4; i >= 0; i--) { const u = this.pUp.uniforms; u.a.value = this.bl[i].texture; u.b.value = acc; u.k.value = 0.82; this.run(this.pUp, this.up[i]); acc = this.up[i].texture; }
    this.pOut.uniforms.tB.value = acc; this.pOut.uniforms.uExp.value = o.exp ?? 1.15; this.pOut.uniforms.uBloom.value = o.bloom ?? 0.3; this.pOut.uniforms.uLine.value = o.line ?? 0.05; this.run(this.pOut, null); this.R.getContext().finish();
  }
}
export {THREE, rng};
