#include "macro.h"
void hydrate(V c,V d,int ion,F size,F angle,F op){
 V v=d.unit(),a=v.cross(abs(v.y)>.94f?V{0,0,1}:V{0,1,0}).unit();
 if(ion){
  V q=a*cosf(angle)+v.cross(a)*sinf(angle);
  bead(c,size,2,0,op);
  for(V dir:{-v,v*.25f+q*.968f})bead(c+dir*(1.31f*size),.615f*size,3,0,op);
 }else water(c,d,size,angle,op);
}
void lattice(string s){
 bool rim=s=="rim",eq=s=="equil",snap=s=="crumble";
 F r=sm(.38f,.85f,P);
 V target=rim?V{2.28f,2.28f,2.28f}+V{1.3,1.26,1}*r:eq?V{0,1.65,0}:V{};
 F d=rim?7.6f:eq?12.5:15.4f;
 F yaw=rim?.53f+.45f*P:snap?.29f+P*1.49f:eq?-.39f+.92f*P:-.93f+1.6f*P;
 F tilt=rim?-.36f:eq?-.29f-.28f*P:-.49f+.16f*sin(pi*P);
 cam(target+V{0,0,d}.rx(tilt).ry(yaw),target,rim?.77f:eq?.77f:snap?.66f+.18f*P:1.12f-.46f*P,0,-1,rim?.023:.016,.49);
 night(1.4,{.09,.26,.41});
 field(195,.25,.44);
 int n=(rim||snap)?6:eq?10:8;V corner={2.5,2.5,2.5};
 for(int i=0;i<n*n*n;i++){
  int x=i%n,y=i/n%n,z=i/(n*n),m=(x+y+z+1)%2;
  if(eq&&y>6)continue;
  V q=V{F(x),F(y),F(z)}-V{1,1,1}*(.5f*(n-1));
  V a=q;F op=1,g=0;
  if(snap){
   F b=max({abs(q.x),abs(q.y),abs(q.z)}),j=rnd(7*i+121);
   F drop=(b>2&&j<.66f)?.28f+.40f*j/.66f:.716f+.11f*rnd(i*947);
   F u=sm(drop,drop+.22f,P);
   V v=(q.unit()+spherepoint(i,n*n*n,.47f)*.55f).unit();
   a+=v*(u*(4.5f+4*j));g=.44f*sin(pi*u);op=1-.84f*sm(.22,1,u);
   if(u>.18f)hydrate(a-v*1.14f,-v,m,.22f,i+P,.74f*sin(pi*u));
  }
  if(rim&&i==n*n*n-1){
   a+=V{1.47f,2.18f,1.64f}*r;g=.18f+.19f*sin(pi*r);
   for(int j=0;j<6;j++){
    V v=spherepoint(j,6,.61f*P);
    F approach=sm(.08f+.061f*j,.51f+.05f*j,P);
    if((v|corner)<0)approach*=sm(.11f,.52f,r);
    if(approach>.001f)hydrate(a+v*(1.22f+(1-approach)*1.65f),v,m,.239f,P+j,approach);
   }
  }
  if(eq&&y==6){
   F l=rnd(i*9+12),e=l<.48f?sm(.0,.18,P)*(1-sm(.60f,.86f,P)):1-sm(.01f,.24f,P)+.95f*sm(.37f,.66f,P)*(1-sm(.72f,.96f,P));
   if(i%4==1)e=sm(.0,.31,P)*(1-sm(.34,.57,P));
   if(i%5==0)e=0;
   a+=V{sgnr(i)*.63f,1.9f+1.53f*l,sgnr(i+8)*.7f}*e;g=.15f*sin(pi*e);
  }
  
  if(snap||eq)op*=1-.6f*sm(4,6,a.z)*sm(-5,-7,a.x*fw.x+a.z*fw.z);
  a+=V{sin(i+T*4.3f),sin(i*11+T*6.7f),cos(i+T*5.2f)}*.011f;
  bead(a,m?.59f:.369f,m,g,op,i);
 }
 for(int i=0;i<104;i++){
  V dir=spherepoint(i,104,P*.48f);
  V c=dir*((n-1)*.5f/max({abs(dir.x),abs(dir.y),abs(dir.z)})+1.44f+rnd(i+28)*2.7f);
  if(eq)c=V{7*sgnr(i+112),2.57f+rnd(i)*3.4f+sm(.64,1,P)*9,6.8f*sgnr(i+404)};
  
  F trans=1-.90f*sm(-2.1f,-4.f,c|fw)*sm(3.6,2.34,abs(c|rr));
  if(rim)trans*=sm(3.0f,4.f,(c-corner).len());water(c+V{sin(T+i),cos(T*.86f+i*6),sin(i*8-T)}*.29f,dir.ry(T*.39f),.209f+.03f*rnd(i*3),i+T*.6f,.56f*trans);
 }
 flush();
}
void heliumVeil(F size,F amp){
 V a={offX,offY,0};F r=W*size;
 add(a,r*1.78f,{.051f*amp,.087f*amp,.21f*amp});
 for(int i=0;i<41000;i++){
  V v=spherepoint(i,41000);
  v=v.ry(T*.18f).rx(.23f*T);V p=a+V{v.x,v.y,0}*(r*(1+.003f*sgnr(i*19)));
  F l=amp*(.06f+.78f*sq(1-abs(v.z)))*(.3f+.63f*sq(v.x-.6f*v.y));
  add(p,max(1.16f,.0016f*W),mix(ice,cream,sat(.68f*v.y-.37f*v.x))*l);
 }
 star(a+V{-.707,-.707,0}*r,W*.11f,ice,amp*.56f);
}
void cluster(string s){
 bool he=s=="helium",contact=s=="contact",out=s=="boundary";
 F a=he?0:contact?sm(.29,.67,P):1;
 F spin=he?P*3.4f:contact?-.38f+P*.75f:out?1.88f+P*1.56f:.37f+P*1.51f;
 V A={-1.29f-1.41f*a,0,0},B={1.29f+1.52f*a,0,0};
 F fl=he?1.95f-1.21f*sm(.21,.76,P):contact?1.28f-.25f*P:out?.79f-.66f*sm(.02,1,P):1.03f-.24f*P;
 cam(V{0,0,23}.ry(spin).rx(.14f*sinf(T*.72f)),{},fl,.12f*sin(T*.51f),-1,.025,.46);
 offX=W*(he?.5f+.105f*sm(.11,.65,P):.605f);
 night(1.33,{.21,.26,.62});
 dust(1850,ice*.72f,.41,.54);
 F rad=he?.19f+.18f*(1-sm(.2,.92,P)):out?.30f*fl:.367f;
 heliumVeil(rad,he?sm(.19,.68,P):out?sm(.73,.24,P):.48);
 F signal=he||contact?1:out?0:sm(.56,.32,P);
 bead(A,.93,0,.19f*signal);bead(B,1.47f,1,.18f*signal);
 int n=he?5:contact?14:30;
 for(int j=0;j<n;j++){
  bool shell=j<13;int type=j%2;V cen=type?B:A;
  V v=spherepoint(j/2,type?6:7,.11f+.19f*sin(T*.53f));
  v.x=(type?1:-1)*(.15f+.85f*v.x);
  if(v.x*(type?1:-1)<-.25f)v.x*=-.98f;
  v=v.unit();
  F t=he?sm(.48f+.055f*j,.77f+.055f*j,P):contact?sm(.032f*(j-5),.032f*(j-5)+.248f,P):out||j<14?1:sm(.024f*(j-14),.024f*(j-14)+.19f,P);
  V c=cen+v*((type?3.18f:2.47f)+4.2f*(1-t));
  if(j==13){t=a;c=V{-.27f,5.8f*(1-a),.05f};v=V{1,0,0};type=0;}
  if(j>=14){
   v=spherepoint(j-14,16,.4f+T*.12f);
   c=v*(6.72f+3.11f*(1-t));
  }
  F op=t*(.89f-.44f*sm(1,4,c|(-fw)));
  if(j==13)water(c,{.612,.791,0},.588f,pi*.5f,t);
  else hydrate(c,v,type,.609f,j+.17f*T,op);
 }
 flush();
 if(!he&&!contact&&!out){
  for(int i=0;i<65;i++){
   F u=fr(i*.618f+T*.49f);
   V v=spherepoint(i,65,T*.16f);
   V q=proj(v*(5+u*7));
   add(q,W*.0027f,cream*(signal*sq(sin(u*pi))));
  }
 }
 if(out){
  F k=sm(.22,.96,P);
  for(int i=0;i<600;i++){
   F x=sgnr(i+233),y=sgnr(i*37+32);
   V c={x*72,y*51,sgnr(i*19)*13};if(c.len()<8)continue;
   water(c,spherepoint(i,600,T*.45f),.86,i+P,k*.55f);
  }flush();
 }
}
