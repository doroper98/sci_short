// Original vector, optical and projected geometry primitives. Units are physical canvas pixels.
import {createRequire} from 'node:module';
import {lit} from '../../pipeline/render/index.mjs';
const {createCanvas}=createRequire(new URL('../../pipeline/render/package.json',import.meta.url))('@napi-rs/canvas');
export const PI=Math.PI,tau=2*PI,{sin,cos,sqrt,abs,pow,floor,round,atan2,min,max}=Math;
export const sat=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u,step=(x,a=0,b=1)=>sat((x-a)/(b-a)),ease=u=>u*u*(3-2*u),sm=(x,a=0,b=1)=>ease(step(x,a,b)),frac=x=>x-floor(x),rnd=i=>frac(sin(i*729.42+63.8)*12321.87);
export const plane=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)];
export const tint=(col,a)=>col.slice(0,7)+round(255*sat(a)).toString(16).padStart(2,'0');
export function proj(x,y,z,a,b,d=1e5){
 let xx=cos(a)*x-sin(a)*z,zz=sin(a)*x+cos(a)*z,yy=y*cos(b)-zz*sin(b),dep=zz*cos(b)+y*sin(b),k=d/(d-dep);
 return [xx*k,yy*k,dep,k]
}
export function atelier(st,tl,P){
 const c=st.ctx,white=P.w,accent=P.a,cache=new Map(),W=1080,H=1920;
 function save(f){c.save();f();c.restore()}
 function group(x,y,ang,s,f){save(()=>{c.translate(x,y);if(ang)c.rotate(ang);if(s!==1)c.scale(s,s);f()})}
 function fade(a,f){if(a<.002)return;c.save();c.globalAlpha*=sat(a);f();c.restore()}
 function linear(x,y,X,Y,colors,ctx=c){let g=ctx.createLinearGradient(x,y,X,Y); colors.forEach((v,i)=>{if(Array.isArray(v))g.addColorStop(...v);else g.addColorStop(i/(colors.length-1),v)});return g}
 function glow(x,y,r,col,a=1,ctx=c){
   if(r<=.1||a<.002)return;
   let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint(col,a));g.addColorStop(.38,tint(col,a*.47));g.addColorStop(1,tint(col,0)); ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function stroke(ctx,s,w){if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}}
 function shape(ctx,fill,s,w){if(fill){ctx.fillStyle=fill;ctx.fill()}stroke(ctx,s,w)}
 function ell(x,y,r,h,fill=null,s=null,w=1,ang=0,ctx=c){if(r<.05||h<.05)return;ctx.beginPath();ctx.ellipse(x,y,r,h,ang,0,tau);shape(ctx,fill,s,w)}
 function dot(x,y,r,col,ctx=c){ell(x,y,r,r,col,null,1,0,ctx)}
 function ring(x,y,r,col,w=1,ctx=c){ell(x,y,r,r,null,col,w,0,ctx)}
 function arc(x,y,r,a,b,col,w=2,ctx=c){ctx.beginPath();ctx.arc(x,y,r,a,b);stroke(ctx,col,w)}
 function path(pts,fill=null,s=null,w=1,closed=true,ctx=c){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);if(closed)ctx.closePath();shape(ctx,fill,s,w)}
 function line(x,y,X,Y,col,w=2,ctx=c){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);stroke(ctx,col,w)}
 function rect(x,y,w,h,r,col,s=null,l=1,ctx=c){ctx.beginPath();ctx.roundRect(x,y,w,h,r);shape(ctx,col,s,l)}
 function tx(str,x,y,size,col=white,mw=830,align='center',role='display',weight=700,tracking){
   return st.text(str,x,y,{size,align,maxWidth:mw,color:col,role,weight,tracking})
 }
 function label(str,x,y,size=36,col=white,mw=775){return tx(str,x,y,size,col,mw,'center','body',700)}
 function arrow(x,y,X,Y,col,lw=5,h=17){
   let a=atan2(Y-y,X-x);line(x,y,X-h*.42*cos(a),Y-h*.42*sin(a),col,lw);
   path([[X,Y],plane(X,Y,h,a+2.6),plane(X,Y,h*.72,a+PI),plane(X,Y,h,a-2.6)],col,col,1)
 }
 function halo(x,y,r,col,amt=.6){lit(st,g=>{glow(x,y,r,col,.56,g);dot(x,y,r*.121,'#fffde8',g)}, {gain:amt})}
 function spark(x,y,r,col='#ecffff',gain=.53){
    lit(st,g=>{glow(x,y,r*1.35,col,.44,g);path([[x,y-r],[x+r*.073,y-r*.13],[x+r*.7,y],[x+r*.073,y+r*.13],[x,y+r],[x-r*.073,y+r*.13],[x-r*.7,y],[x-r*.073,y-r*.13]],col,null,0,true,g);dot(x,y,r*.074,'#ffffff',g)},{gain})
 }
 function canvas(w,h,fn){let cn=createCanvas(w,h);fn(cn.getContext('2d'));return cn}
 function cached(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
 // Shaded sphere impostors with a reflected softbox, lower bounce, Fresnel limb and self-colour.
 function orb(x,y,r,mat,level=1){
  if(r<.8)return;
  const k=r>105?432:r>48?224:r>22?112:58;
  const sprite=cached(mat+'@'+k,()=>canvas(k,k,g=>{
   let cols=P.mat[mat].map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
   let im=g.createImageData(k,k),d=im.data;
   for(let j=0;j<k;j++)for(let i=0;i<k;i++){
    let X=(i+.5-k*.5)/(k*.5-1),Y=(j+.5-k*.5)/(k*.5-1),R=X*X+Y*Y;
    if(R>=1.02)continue;
    let z=sqrt(max(0,1-R)),u=sat(.31+.64*(-.52*X-.72*Y+.44*z)-.12*Y+.13*z),l=u*2,a=min(1,floor(l));
    let rim=pow(1-z,2.35)*(.64+.34*X),under=pow(max(0,.78*Y+.55*X+.17*z),9)*.55;
    const sh=(X+.36)-.35*(Y+.45),sv=(Y+.45)+.35*(X+.36);
    const spec=.62*Math.exp(-sh*sh*14-sv*sv*55)+.32*Math.exp(-((X+.37)**2+(Y+.46)**2)*15)+.56*pow(max(0,-.855*X+.45*Y+.255*z),18);
    for(let h=0;h<3;h++){
     let b=mix(cols[a][h],cols[a+1][h],l-a);
     d[(j*k+i)*4+h]=mix(mix(b,cols[3][h],sat(under+rim)),255,sat(spec))
    }
    d[(j*k+i)*4+3]=round(255*sat(.5+(1-R)*k/4));
   }g.putImageData(im,0,0)
  }));
  if(level<1)c.globalAlpha*=level;c.drawImage(sprite,x-r,y-r,r*2,r*2);if(level<1)c.globalAlpha/=level||1;
 }
 function screen(t){
   const bg=cached('bg',()=>canvas(W,H,g=>{
     g.fillStyle=linear(0,0,130,H,P.bg,g);g.fillRect(0,0,W,H);
     glow(452,852,789,P.light,.51,g);glow(1100,125,570,P.edge,.29,g);glow(-10,1650,640,P.edge,.13,g);
     // Fixed print texture. No frame noise or strobing.
     let im=g.getImageData(0,0,W,H),d=im.data,s=913;
     for(let j=0;j<d.length;j+=4){s=(s*16807)%2147483647;let v=(s/2147483647-.5)*4.5;for(let h=0;h<3;h++)d[j+h]+=v}
     g.putImageData(im,0,0)
   }));c.drawImage(bg,0,0)
 }
 function motes(t,n=62){
  for(let i=0;i<n;i++){
    let a=rnd(i+31),x=1100*rnd(i)-10+14*sin(i+t*.14),y=2010*frac(rnd(i+983)-t*(.002+.006*a))-40;
    let v=(.22+.09*sin(t*1.2+i*3))*(1-.84*sm(y,1120,1330));
    if(i%13===0)glow(x,y,13+19*a,P.dust,v*.57);
    else dot(x,y,1+a*a*2.5,tint(P.dust,v*(.3+.7*a)))
  }
 }
 function head(k,main,sub='',right=''){
   const x=95;P.mark?.(x+15,338,c);
   tx(k,x+52,337,32,accent,490,'left','body',700,1.2);
   if(right)tx(right,931,337,29,P.mute,332,'right','body',500);
   tx(main,x-3,439,76,white,837,'left','display',700,-2.4);
   if(sub)tx(sub,x,534,36,P.mute,833,'left','body',500,-.3)
 }
 function title(a,b,s,col,sz=198){
    const x=514;
    tx(a,x,354,57,white,843);tx(b,x,431,57,white,843);
    tx(s,x,597,sz,col,835,'center','display',700,-sz*.036);
 }
 function endcard(a,b){
    tx(a,518,960,68,white,835);tx(b,518,1053,68,accent,835);
    line(462,1129,574,1129,tint(accent,.7),3);
    label('다음 원리도 이어서 — 과학쑛츠',518,1194,36,white)
 }
 const s=i=>tl?.sentences[i-1];
 function beat(t,i,a=0,b=1){if(!tl)return .5;const r=s(i);return sm(t,mix(r.start,r.end,a),mix(r.start,r.end,b))}
 function cue(t,i,word,dt=.84,off=0){if(!tl)return .5;let tt=tl.wordStart(s(i).id,word)+off;return sm(t,tt,tt+dt)}
 return {st,c,tl,save,fade,group,linear,glow,ell,ring,arc,dot,path,line,rect,tx,label,arrow,halo,spark,canvas,cached,orb,screen,motes,head,title,endcard,beat,cue,s,lit:(fn,v=.5)=>lit(st,fn,{gain:v})}
}
