#include "stage.h"
struct Skin{V inner,lit,rim,shadow;};
// sodium, chloride, oxygen, hydrogen, ember, pearl, gold, dark mirror, water, sun
Skin skins[]={
 {{.94,.36,.023},{1,.77,.22},{1,.98,.68},{.2,.046,.023}},
 {{.005,.56,.41},{.3,1,.61},{.8,1,1},{0,.13,.16}},
 {{.77,.036,.076},{1,.32,.21},{1,.84,.74},{.21,.0,.035}},
 {{.51,.71,.88},{1,.98,.94},{.66,.98,1},{.053,.19,.35}},
 {{.83,.106,.028},{1,.58,.19},{1,.85,.36},{.23,.031,.045}},
 {{.33,.33,.42},{1,.85,.74},{.73,.78,.96},{.086,.047,.10}},
 {{.98,.39,.01},{1,.76,.27},{1,.98,.72},{.18,.026,.008}},
 {{.041,.072,.23},{.237,.33,.54},{.68,.85,1},{.023,.016,.053}},
 {{.039,.29,.37},{.11,.78,.85},{.83,.98,1},{.001,.038,.117}},
 {{1,.62,.215},{1,.9,.66},{1,.7,.27},{.74,.19,.028}}};
struct Orb{V p;F r;int m;F power,opacity;int key;};
vector<Orb> balls;
void bead(V X,F r,int m,F g=0,F a=1,int key=0){
 if(r<=.0001||a<.004)return;V p=proj(X);if(p.z<r*.7f||p.z<.05f)return;
 F R=K*r/p.z;if(p.x+R*1.45f<0||p.x-R*1.45f>W||p.y+R*1.45f<0||p.y-R*1.45f>H)return;
 balls.push_back({p,R,m,g,a,key});
}
struct Bond {V a,b;F r;V c;F op;};
vector<Bond> bonds;
void water(V x,V out,F s,F twist,F op=1,F gl=0){
 V d=out.unit(),i=d.cross(fabs(d.y)<.93f?V{0,1,0}:V{0,0,1}).unit(),j=d.cross(i);
 V across=i*cosf(twist)+j*sinf(twist);
 for(int k:{-1,1}){
  V b=x+(d*.612f+across*(.791f*k))*1.31f*s;
  bead(b,s*.615f,3,gl*.17f,op,k+3);
  V a=proj(x),h=proj(b);
  if(a.z>0&&h.z>0)bonds.push_back({a,h,K*s*.22f/a.z,{.51,.74,.8},op});
 }
 bead(x,s,2,gl,op,3);
}
inline F softstep(F x){return 1.f/(1+x*x);}
void drawOrb(Orb o){
 V p=o.p; F r=o.r,g=o.power,alpha=o.opacity;
 int m=o.m;Skin s=skins[m];F def=blur(p.z),ir=1/r;
 if(def>r*1.5f ||r<1.35f){F d=r+def;
  bokeh(p,d,mix(s.inner,s.lit,.46),min(1.f,sq(r/d)*2.0f+g*.11f)*alpha,.47f);return;}
 F b=min(1.f,def/r),fx=sin(T*.74f+o.key),fy=sin(T*.44f+o.key);
 V lamp=V{-.47f+.17f*sinf(T*.24f),-.76f,.52f}.unit();
 F edge=min(.4f,(1.f+def*.28f)/r);
 F R=r*(1+b*.26f);
 F rz=r*p.z/K;
 F haze=sat((p.z-focus)/(focus*1.6f))*alpha;
 V fog=solar?V{.09,.04,.09}:V{.055,.25,.36};
 if(g>.01f)add(p,r*(2+g),s.lit*(g*.42f*alpha));
 Rect box=rect(p.x,p.y,R+1);
 for(int y=box.y0;y<box.y1;y++){
  F v=(y-p.y)/R,vy=v*v;
  for(int x=box.x0;x<box.x1;x++){
   F u=(x-p.x)/R,q=u*u+vy;if(q>=1)continue;
   F z=sqrtf(1-q),Z=p.z-z*rz;
   int k=y*W+x;if(Z>depth[k]+.001f)continue;
   F a=sat((1-q)/edge)*alpha;
   F nd=u*lamp.x+v*lamp.y+z*lamp.z;
   F fres=sq(1-z),ambient=sat(.44f+.64f*nd);
   F mottle=1,an=0;
   if(r>22 && b<.54f){
    F h=22*(u+.027f*T),w=22*(v-.043f*T);
    an=noise(h+z*6+fx,w+z*4)*.65f+.35f*noise(u*128+z*17+T*1.6f,v*128+z*21);
    mottle=(m>=4&&m<=7)?.8f+.4f*an:.95f+.094f*an;
   }
   F refl=softstep((u*lamp.y-v*lamp.x+.072f)*3.9f);
   F caustic=softstep((q-.65f+.22f*(u-.46f*v)+.019f*fx+.028f*an)*14)*sat(v+.66f*u);
   V c=mix(s.shadow,s.inner,ambient*.91f);
   c=mix(c,s.lit,sq(ambient)*.56f)*mottle;
   c+=s.lit*(.56f*caustic+.17f*sq(sat(u*.65f+v-.07f))+.21f*fres);
   F outside=abs(u+.59f*v-.04f*fx);
   c+=s.rim*(.75f*fres*(.21f+.96f*outside)+.23f*sq(sat(1-abs(z-.23f)*9))*sat(u+.24f));
   c+=s.lit*(g*(.25f+z*.66f+caustic*.15f));
   V light=V{-.32f+.121f*fx,-.691f+.05f*fy,.724f}.unit();
   F panel=sm(.30f,.24f,fabsf(u+.387f+v*.194f-.087f*fx))*sm(.075f,.013f,fabsf(v+.69f-u*.21f-u*u*.65f+.05f*fy));
   F hp=max(0.f,1-(light.x*u+light.y*v+light.z*z));
   F window=softstep(hp*32);F lobe=softstep(hp*610);
   F strip=softstep((z-.36f-.12f*v)*68)*sat(-u+.035f)*sat(-v+.73f);
   F spec=panel*.53f+window*.44f+lobe*1.13f+strip*.77f;
   if(m==8)c=mix(pix[k],c,.37f+.60f*fres);
   if(!solar && m<=1)c*=.69f+.26f*sat(.67f-z*v)+.05f*nd;
   c+=V{.83,.97,1}*(spec*(1-b*.78f)+.15f*sq(fres));
   c+=V{.32,.61,1}*(sq(sat(u*.82f-v*.28f))*sat(1-abs(z-.47f)*38)*.85f);
   if(b>.09f)c=mix(c,s.inner*.54f+s.lit*.35f,min(.9f,b*.81f));
   c=mix(c,fog,.66f*haze);a*=1-b*.28f;
   pix[k]=mix(pix[k],c,a);
   if(a>.62f)depth[k]=Z;
  }
 }
}
void flush(){
 for(auto bo:bonds)if(bo.r>.5f && bo.op>.88f && blur(bo.a.z)<bo.r*2.5f) strand(bo.a,bo.b,bo.r,bo.c,bo.op);
 bonds.clear();sort(balls.begin(),balls.end(),[](const Orb&a,const Orb&b){return a.p.z>b.p.z;});
 for(auto &i:balls)drawOrb(i);balls.clear();
}
void field(int n,F mixin,F drift=1){
 for(int i=0;i<n;i++){
  F a=rnd(i+728)*tau+T*.27f*drift;
  F z=1.3f+17*rnd(i*47+414);
  V x=eye+fw*z+rr*((sgnr(i*24+821)*.825f+.086f*sinf(a))*z*W/K)+uu*((.13f*cosf(a)+1.04f*sgnr(i*84+142))*z*H/K);
  F vis=mixin*min(1.f,abs(z-focus)/(focus*.4f));
  if(z<focus)vis*=.42f;
  if(vis<.02f)continue;
  water(x,{cosf(a),sinf(a),.44f},.045f+.11f*rnd(i+912),i*.52f+T*.46f,vis);
 }
}
void arc3(V cen,V up,V side,F r,F phase,F extent,V col,F A,F thick){
 V last;
 for(int j=0;j<=128;j++){
  F t=phase+extent*j/128;
  V v=proj(cen+(up*cosf(t)+side*sinf(t))*r);
  if(j)strand(last,v,thick,col,A*(.1f+.9f*j/128.f));last=v;
 }
}
void dashed(V a,V b,F rate,F intensity,V col){
 V x=proj(a),y=proj(b);if(x.z<.01||y.z<.01)return;
 for(int j=0;j<16;j++){
  F u=fr(rate+j/16.f);V t=mix(x,y,u);
  add(t,max(1.7f,W*.003f),col*(intensity*.78f));
 }
}
void tag(V a,F radius,bool plus,F alpha){
 V x=proj(a);F r=K*radius/x.z;
 x.z=.0001;
 if(!alpha||r<8)return;
 F b=r*.217f;
 for(int i=0;i<=int(plus);i++){
  V v=i?V{0,b,0}:V{b,0,0};
  line(x-v,x+v,b*.166f,V{.071,.032,.023},.87f*alpha);
  x.y-=1.3f;line(x-v,x+v,b*.088f,V{.08,.06,.04},alpha);x.y+=1.3f;
 }
}
template<class Shade>void triangle(V a,V b,V c,Shade shader,F opacity=1,bool write=true){
 if(min({a.z,b.z,c.z})<=.03f)return;
 int y0=max(0,int(min({a.y,b.y,c.y}))),y1=min(H-1,int(max({a.y,b.y,c.y}))+1);
 int x0=max(0,int(min({a.x,b.x,c.x}))),x1=min(W-1,int(max({a.x,b.x,c.x}))+1);
 F j=b.x-a.x,k=b.y-a.y,l=c.x-a.x,m=c.y-a.y,den=j*m-k*l;if(abs(den)<1e-5f)return;
 j/=den;k/=den;l/=den;m/=den;
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
  int h=y*W+x;
  F u=(x-a.x)*m-(y-a.y)*l,v=(y-a.y)*j-(x-a.x)*k,w=1-u-v;
  if(min(u,min(v,w))<-.000001f)continue;
  F z=a.z*w+b.z*u+c.z*v;if(z>depth[h]+1e-5f)continue;
  if(write&&opacity>.44f)depth[h]=z;
  pix[h]=mix(pix[h],shader(u,v,x,y,h),opacity);
 }
}
void glassPanel(V a,V b,V c,V d,V tint,F shine,F op){
 auto f=[&](V p,V q,V r,bool up){
  triangle(p,q,r,[&](F u,F v,int x,int y,int h){
    if(up){u=1-u;v=1-v;}
    F e=min(min(u,v),min(1-u,1-v));
    F w=u+v*.38f+shine;
    F ref=softstep((w-.47f)*20)+softstep((w-.27f)*59)*.6f;
    F edge=softstep(e*250)+.25f*softstep((e-.022f)*240);
    return pix[h]*V{.78,.90,.99}+tint*(.086f+.26f*ref+.47f*edge+.20f*sq(u));
  },op,false);
 };
 f(a,b,d,false);f(c,d,b,true);
}
