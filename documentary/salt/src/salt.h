#include "matter.h"
V tide(F x,F y){
 F py=y-.332f, horizon=sm(-.15f,.01f,py);
 F X=x/(.13f+abs(py)),Y=.59f/(.13f+abs(py));
 F m=noise(X*11,Y*27+.75f*T)*.5f+noise(X*28+.37f*T,Y*80)*.3f+noise(X*5-T*.3f,Y*12)*.20f;
 F j=.10f*(m-.52f)*horizon*sat(py*6),t=Y*2.42f+T*.81f;
 F b=x+.19f+.13f*cosf(T*.21f)+.085f*py;
 F gl=softstep((b+j)*9);
 F sun=softstep((py-.07f+j)*5)*gl;
 V sky=mix({.012,.043,.148},{.12,.63,.78},sm(.04f,.39f,y)*(.3f+.7f*noise(x*3+T*.07f,1)));
 sky+=V{.73,.81,.74}*sun*.77f;
 V a=V{.004,.065,.102}+V{.036,.25,.35}*(m+.41f)*sm(.83f,.12f,y);
 a+=V{.19,.82,.98}*(.38f*powf(m+.02f,3)*(.2f+gl*.77f));
 a+=V{.8,.94,.97}*(gl*(powf(max(.01f,m+.21f),6)*.73f+.06f+.14f*sin(t+5*m)));
 a+=V{.16,.3,.43}*softstep((x-.41f+j)*9.5f)*(.3f+m);
 return mix(sky,a,sm(-.034,.053,py+j));
}
void glints(F strength){
 for(int i=0;i<215;i++){
  F x=W*(rnd(i+4)*1.23f-.12f),y=H*(.27f+.56f*rnd(i*47+892));
  F a=powf(.5f+.5f*sinf(i+T*(.6f+rnd(i+82)*1.15f)),4)*strength*(.39f+softstep((x/W-.28f)*7)*.72f);
  F r=(.002f+.025f*sq(rnd(i*22+157)))*W;
  if(y>H*.48f)r*=.54f;
  bokeh({x,y},r,cyan,a*.38f,.50f);
  add({x,y},r*1.64f,white*(a*.31f));
  if(i%19==0)star({x,y},r*3,white,a*.85f);
 }
}
void drop(V p,F R,F alpha,F stretch){
 if(alpha<.001f||R<1)return;F rx=R,ry=R*stretch;
 Rect r=rect(p.x,p.y,rx,ry);
 #pragma omp parallel for if(R>200)
 for(int y=r.y0;y<r.y1;y++){
  F v=(y-p.y)/ry;
  for(int x=r.x0;x<r.x1;x++){
   F u=(x-p.x)/rx,q=u*u+v*v;if(q>1)continue;int k=y*W+x;
   F z=sqrtf(1-q),rim=1-z,w=noise(T*.07f+u*3,v*4);
   F X=.5f+u*.16f/(z+.25f),Y=.32f-v*.092f/(z+.13f)+.021f*sinf(T*.56f+u*3);
   V env=sample(lo,X*BW,Y*BH);
   V c=mix(pix[k],env,.62f)*V{.38,.86,.95};
   F base=softstep(36*(z-.36f+.13f*v));
   c+=V{.28,.89,.95}*(.48f*base*sat(v+.55f*u)+.19f*rim);
   F l=softstep(17*(u-.29f))*softstep(43*(v-.65f));
   F pane=sm(.58f,.28f,sq((v+.54f-u*.31f-u*u*.68f)*5.8f)+sq((u+.38f)*1.7f));
   F caust=softstep((z-.42f-.12f*u)*25)*sat(v+.62f*u);
   c+=V{.52,.93,1}*(caust*.81f+sq(rim)*.62f);
   c+=white*(1.65f*l+.94f*pane+.52f*softstep((z-.31f)*107)*sat(-u-v)+.12f*sm(-.5f,-.98f,v));
   c+=cyan*(.52f*softstep((z-.11f)*31));
   c+=V{.8,.95,1}*softstep((q-.983f)*136)*.63f;
   c+=V{.07,.16,.24}*softstep((z-.62f+.09f*u)*17)*sat(u-.02f);
   pix[k]=mix(pix[k],c,alpha*sm(1,.986,q));
  }
 }
 star({p.x-R*.63f,p.y-ry*.64f},.21f*R,cyan,alpha*.88f);
}
void saltCube(V p,F side,F az,F tilt,F roll,F opacity,int seed,bool hero=false){
 if(side<.004f||opacity<.005f)return;V corners[8],vs[8];
 auto turn=[&](V a){return a.ry(az).rx(tilt).rz(roll);};
 F b=side*.5f;
 for(int i=0;i<8;i++){
  V q=turn({(i&1)?b:-b,(i&2)?b:-b,(i&4)?b:-b});vs[i]=q;corners[i]=proj(p+q);
  if(corners[i].z<=.05f)return;
 }
 V ctr=proj(p); F siz=K*side/ctr.z;
 F def=blur(ctr.z); if(!hero&&def>siz*.55f){bokeh(ctr,max(siz*.62f,def),V{.59,.96,1},opacity*.33f,.66);return;}
 V light={-.54,.82,.26};F shadow=opacity;
 int mask[6][4]={{0,2,6,4},{1,3,7,5},{0,1,5,4},{2,3,7,6},{0,1,3,2},{4,5,7,6}};
 for(int i=0;i<6;i++){
  int *f=mask[i];V p1=corners[f[0]],p2=corners[f[1]],p3=corners[f[2]],p4=corners[f[3]];
  V norm=(vs[f[0]]+vs[f[2]]).unit();
  if((norm|(eye-p))<b)continue;
  F n=norm|light,ll=sat(.42f+n*.53f),h=abs((norm|fw));
  V material=mix({.015,.17,.33},{.53,.87,.96},ll);
  V refl=mix({.07,.57,.7},{1,.98,.84},ll);
  auto half=[&](V a,V b0,V c,bool flip){
   triangle(a,b0,c,[&](F u,F v,int x,int y,int k){
    if(flip){u=1-u;v=1-v;}
    F e=min(min(u,1-u),min(v,1-v)),fid=seed*.38f+i*.2f;
    F n1=noise(u*55+fid,v*55+fid),n2=noise(u*109+fid,v*6+fid);
    F terr=e+.007f*noise(u*7+fid,v*8+fid);
    F facet=sm(.78f,1,fr(terr*24+fid))*.17f+.11f*sm(.9f,1,fr(terr*46));
    F flame=softstep(14*(e-.045f))+.38f*softstep(45*(e-.35f));
    F edge=softstep(163*e)+.45f*softstep((e-.019f)*360)+.42f*softstep((e-.039f)*230);
    F glint=softstep(13*(u-.43f+.38f*v+.41f*sinf(T*.56f+i+seed)));
    V col=material*(.50f+.34f*n1+.17f*n2+.22f*ll+facet+.17f*flame);
    col+=refl*(.10f+glint*.41f+.26f*sq(1-h));
    col+=V{.4,.74,.89}*(facet*.72f+.08f*sm(.5f,.3f,abs(u-v)));
    col+=V{.94,1,1}*(.69f*edge+.48f*sm(.91f,1,n1)+.55f*sm(.92f,1,n2));
    return col;
   },opacity);
  };
  half(p1,p2,p4,false);half(p3,p4,p2,true);
  for(int j=0;j<4;j++)strand(corners[f[j]],corners[f[(j+1)%4]],max(.33f,siz*.0024f),white,.7f*opacity);
 }
 if(hero||siz>36){
  int high=0;for(int i=0;i<8;i++)if(corners[i].y<corners[high].y)high=i;
  star(corners[high],siz*(hero?.36f:.23f),white,opacity*(.37f+.56f*sq(sinf(T*1.53f+seed))));
 }
}
