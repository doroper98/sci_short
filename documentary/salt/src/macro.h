#include "quantum.h"
void sunset(){
 F sx=-.16f+.059f*P,h=.357+.012f*sin(.37f*T),sy=h-.059f;
 background([=](F x,F y){
  F u=x-sx,v=(y-sy)*.5625f;
  F haze=softstep(sqrtf(u*u+v*v)*5);
  F cloud=.5f*noise(x*7+T*.013f,y*28)+.3f*noise(x*16,y*43)+.2f*noise(x*27,y*98);
  V s=mix({.083,.21,.36},{1.0,.643,.4},sm(-.2f,h+.03f,y));
  s+=V{.93,.53,.28}*(.7f*haze)-V{.27,.25,.2}*(sm(.38,.8,cloud)*sm(.32,.15,y));
  for(int i=0;i<3;i++){
   F r=h+.005f-i*.012f-(.05f+.065f*i)*sat(2.1f*abs(x+.1f)-.26f)*(.68f*noise(x*7,.38f*i)+.22f*noise(x*21,.68f*i)+.1f*noise(x*68,1.48f*i));
   s=mix(s,V{.037,.102,.179}+V{.57,.34,.22}*(.63f*haze+.29f*i),sm(r-.008,r+.008,y)*(.8f-.14f*i));
  }
  if(y>h)s=mix(s,{.18,.32,.39},sm(h,h+.05f,y));
  return s;
 });
 add({W*(sx+.5f),H*sy},.14*W,V{1,.62,.25}*.42);
 bokeh({W*(sx+.5f),H*sy},W*.021,{2.1,1.7,1.27},2.39,.08);
 #pragma omp parallel for
 for(int y=int(h*H);y<H;y++){
  F Y=F(y)/H-h,deep=1.f/(.071f+Y),m=sm(0,.04,Y);
  for(int x=0;x<W;x++){
   F X=F(x)/W-.5f,u=X*deep*1.46f,v=deep*.78f;
   F a=noise(u*4+T*.16,v*19-T*.69f),b=noise(u*17-T*.3f,v*51+T*.79f);
   F r=noise(u*35+T*.34f,v*120-T*.8f);
   F f=.54f*a+.26f*b+.2f*r;
   F ridge=noise(u*6+.24f*b,v*21+.47f*r+T*.68f);
   F glint=softstep((X-sx+(f-.5f)*(.12f+Y*.76f))*12);
   F lum=sm(.33f,.94f,f+.19f*(ridge-.52f));
   V ocean=mix(V{.011,.062,.127},V{.20,.42,.57},.17f+.68f*lum+.22f*(1-Y));
   ocean+=V{.39,.37,.32}*(lum*(.96f-.85f*Y));
   ocean+=V{1,.59,.29}*(glint*(.08f+lum*.88f+sq(lum)*1.4f));
   ocean+=cream*(glint*sm(.62f,.74f,f)*3.7f);
   int i=y*W+x;pix[i]=mix(pix[i],ocean,m);
  }
 }
 for(int i=0;i<330;i++){
  F y=fr(rnd(i+77)+T*.023f),x=sx+sgnr(i+398)*(.068f+y*.24f),l=sq(sat(sin(i+T*1.8f)))*softstep(15*(x-sx));
  V p={(x+.5f)*W,(h+.68f*y)*H};
  bokeh(p,W*(.001f+.012f*y*y)*rnd(i+332),cream,l*.91f,.42f);
  if(i%12==0)star(p,.042f*W,cream,l);
 }
}
void macro(string s){
 bool end=s=="final",title=s=="title";
 if(s=="sea"){sunset();return;}
 F u=sm(.34,.74,P),z=end?4.4f+3.8f*P:title?7.4f:6.7f-1.8f*P;
 cam({0,0,z},{},.79f,0,z,.065,.485);
 night(title?.78:1.5,{.119,.36,.48});
 F shrink=end?.33f+.67f*sm(-.19,.72,P):title?1.f:1-.73f*sm(.61f,1,P);
 F alpha=title?.61f:end?1-sm(.72f,1,P):1-sm(.78,1,P);
 if(!title){
  add({W*.25f,H*.08f},W*.52f,V{.98,.63,.38}*.58f);
  for(int j=0;j<170;j++){
   F d=rnd(j+990),x=sgnr(j+141)*5.6f+(P-.5f)*(.44f+d*.68f);
   V p={x,-1.32f+sgnr(j+142)*.55f,3.4f-9.2f*d};
   F k=.06f+.44f*sq(rnd(j+831));
   if(abs(x)<1.55f&&p.z>0)continue;
   saltCube(p,k,j*.72f,.36f+.38f*rnd(j),.41f*sgnr(j*32),.29f+.63f*(1-d),j);
  }
 }
 F az=title?.69f+.53f*P:end?.85f-.79f*sm(0,1,P):.24f+.67f*P;
 F tilt=title?.54f:end?.49f-.45f*sm(0,1,P):.39f-.25f*P;
 V center=title?V{1.87f,.03f,0}:V{.13f,-.08f,0};
 F size=(title?1.97f:1.98f)*shrink;
 if(!title) add(proj(center),W*.36f,ice*.22f);
 saltCube(center,size,az,tilt,title?-.22f:.037f*sin(pi*P),alpha,7,true);
 if(!end&&!title){
  F v=sm(.23f,.61f,P),Y=-.38f+v*v*.71f;
  drop({.5f*W,Y*H},W*.081f*(1+.52f*u),1-sm(.6,.71,P),1.26f-.84f*sm(.55,.71,P));
  F k=sm(.54,.98,P);
  if(k>.001f){
   for(int i=0;i<600;i++){
    F a=rnd(i*77)*tau,rr=k*(.06f+.45f*rnd(i+12));
    V q={W*(.5f+cosf(a)*rr),H*(.32f+rr*sinf(a)*.51f-.64f*k*rnd(i+22)+1.22f*k*k)};
    add(q,W*(.001f+.004f*rnd(i+32)),white*(.79f*rnd(i+7)));
   }
   add({W*.5f,H*.38f},W*(.08f+k*.72f),ice*(.86f*sq(sin(pi*k))));
  }
 }
 dust(760,cream*.68,.54,.76);
}
void ionpair(){
 F k=sm(.09,.51,P),u=sm(.45,1,P);
 cam({0,.39f,7.8f},{},.99f-.42f*P,.074f-.14f*P,-1,.026,.46);
 night(1.25);field(210,.47,.55);
 V A={-.98f-.97f*k,0,0},B={1.13f+1.32f*k,0,0};
 bead(A,.81,0,.17f);bead(B,1.19,1,.11f);
 water({-.27f,3.6f*(1-k),0},{.611f,.792f,0},.386f,pi*.5f);
 for(int i=0;i<13;i++){
  V m=i%2?B:A,v=spherepoint(i/2,7,.2f).ry(P*1.44f);
  v.x=(i%2?1:-1)*abs(v.x);
  water(m+v*(2.43f+3*(1-u)),v*(i%2?-1:1),.373f,i+P,u);
 }
 flush();tag(A,.81,true,1);tag(B,1.19,false,1);
}
