#include "salt.h"
template<class A>vector<A> readbin(string file){
 ifstream f("science/"+file,ios::ate|ios::binary);if(!f)throw runtime_error(file);
 vector<A> a((size_t)f.tellg()/sizeof(A));f.seekg(0);f.read((char*)a.data(),a.size()*sizeof(A));return a;
}
V ice={.29,.68,1},amber={1,.62,.22},jade={.08,.92,.76};
void night(F t=1,V tint={.12,.32,.55}){
 background([=](F x,F y){
   F h=y-.46f,u=x-.16f,v=x*.77f+h*.55f;
   F n=noise(5*x+4+.04f*T,3*y)*.53f+.32f*noise(x*10-T*.023f,y*9)+noise(x*23,y*17+.033f*T)*.15f;
   F shaft=softstep((v+.11f)*6)*(.55f+.33f*noise(v*16+.04f*T,2)+.12f*noise(v*82,1));
   return V{.012,.018,.028}+tint*(t*(.23f*shaft*n+.19f*softstep(7*u)*softstep(3*h)+.38f*softstep(9*(x+.4f))*sm(.8f,0,y)*n)) +V{.11,.05,.02}*(t*sq(y)*n);
 });
 dust(345,ice*.32,.52,.33);
}
struct Cloud{V x;F d;};
struct Node{V x,n;F v;};
struct Face{int a,b,c;};
V O={},H1={.75695,-.585882,0},H2={-.75695,-.585882,0},Na={0,2.36,0},Cl={2.491,-1.928,0};
void pin(V p,V c,F r,F a=1){
 V s=proj(p);F b=W*r;add(s,b*6,c*(.19*a));add(s,b*1.7,c*(1.26*a));add(s,b*.86,white*(1.5*a));
}
void vol(string id,F opacity,F plane=8){
 if(opacity<.003)return;
 static map<string,vector<Cloud>> clouds;
 auto& pts=clouds[id];if(pts.empty())pts=readbin<Cloud>(id+".pts");
 F scalar=opacity*sq(K/(focus*185))*(id=="water"?.27f:.43f);
 for(auto &i:pts){
  V a=proj(i.x);if(a.x<1||a.x>=W-2||a.y<1||a.y>=H-2||i.x.z>plane)continue;
  int x=a.x,y=a.y,j=y*W+x;
  F u=a.x-x,v=a.y-y,b=sm(-2.1f,-.05f,i.d);
  V color=mix({.055,.36,.96},{.82,.94,1},b);
  F s=scalar*sat(.65f+.42f*i.x.z)*(.73f+.21f*b);
  V c=color*s;
  pix[j]+=c*((1-u)*(1-v));pix[j+1]+=c*(u*(1-v));
  pix[j+W]+=c*((1-u)*v);pix[j+W+1]+=c*(u*v);
 }
}
void mesh(string id,int mode,F a,V tint=ice,F gate=5){
 if(a<=.002)return;
 static map<string,vector<Node>> data;static map<string,vector<Face>> tris;
 auto& m=data[id];auto &f=tris[id];if(m.empty()){m=readbin<Node>(id+".bin");f=readbin<Face>(id+".tri");}
 vector<V>scr(m.size()),cols(m.size());
 V lamp=V{-.53,.77,.44}.unit(),shine=(lamp-fw).unit();
 for(int i=0;i<m.size();++i){
  Node p=m[i];V n=p.n;F k=sat(n|(eye-p.x).unit()),nd=sat(.39f+.61f*(n|lamp));
  F rim=sq(1-k),spec=softstep(57*(1-(n|shine)));
  F edge=softstep(94*(k-.21f))*.65f;
  V paint=tint;
  if(mode==1)paint=mix({.81,.79,.72},p.v<0?V{1,.068,.018}:V{.028,.29,1},sm(.0001,.045,abs(p.v)));
  if(mode==0)cols[i]=tint*(.018f+.085f*nd+rim*.58f+edge*.67f+.16f*spec);
  else cols[i]=paint*(.24f+.73f*nd+.68f*rim)+white*(.05f*nd+.58f*spec+edge*.31f+rim*.20f)+ice*(.18*sq(sat(n.x*.75f-n.y*.67f)));
  scr[i]=proj(p.x);
 }
 for(auto [j,k,l]:f){
  V A=scr[j],B=scr[k],C=scr[l];
  if((m[j].n|(eye-m[j].x))<-.055f)continue;
  V q=cols[j],b=cols[k]-q,c=cols[l]-q;
  triangle(A,B,C,[&](F u,F v,int x,int y,int h){
   V col=q+b*u+c*v;
   F d=m[j].x.x*(1-u-v)+m[k].x.x*u+m[l].x.x*v;
   if(mode==0)return pix[h]+col;
   return mix(pix[h],col+cream*(.6f*softstep((d-gate)*75)),sm(gate+.065f,gate-.065f,d));
  },a,mode!=0);
 }
}
void section(){
 static auto v=readbin<F>("water_rho.bin");
 F z=1.44f*(1-sm(.03,.69,P)),res=W*(.152f+.043f*P);
 F w=(z+2.53f)/.043f;int k=w;
 auto rho=[&](int x,int y){int h=(x*133+y)*119+k;return ler(v[h],v[h+1],w-k);};
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  F X=(x-.61f*W)/res,Y=(.429f*H-y)/res-.19f;
  F u=(X+3.28695f)/.043f,b=(Y+3.115882f)/.043f;
  int i=u,j=b;if(u<0||b<0||i>=153||j>=132)continue;
  F d=ler(ler(rho(i,j),rho(i+1,j),u-i),ler(rho(i,j+1),rho(i+1,j+1),u-i),b-j);
  F t=log10f(d+.00000001f),l=sm(-4.5f,-.52f,t);
  V c=mix(V{.008,.045,.149},V{.06,.61,.79},l*l);
  c=mix(c,{.995,.89,.59},sm(-1.22f,.15f,t));
  c+=white*sm(-.07f,1.25f,t);
  F j1=abs(fr(t*2+.5f)-.5f);
  F contour=softstep(j1*32);
  int h=y*W+x;pix[h]=mix(pix[h],c+V{.42,.84,1}*(.65*contour),sm(-5,-2.95,t));
 }
 for(V r:{O,H1,H2}){
  V q={.61f*W+r.x*res,.429f*H-(r.y+.19f)*res};F r0=W*.006;
  line(q-V{r0,0},q+V{r0,0},1.1,black,sm(.61,.74,P));
  line(q-V{0,r0},q+V{0,r0},1.1,black,sm(.61,.74,P));
 }
}
void quantum(string id){
 night(.79);
 if(id=="slice"){section();return;}
 bool waterShot=id=="water",esp=id=="potential"||id=="dipole";
 if(id=="sodium"||id=="chloride"||id=="delta"){
  bool d=id=="delta",cl=id=="chloride";V ion=cl?Cl:Na;
  F roll=cl?-.658f:pi*.5f;V center=ion*(d?.23f:.52f);
  F yaw=(P-.5f)*(d?2.54f:1.2f);
  cam(center+V{0,0,9}.rx(yaw),center,d?.91f+.16f*P:1.02f+.16f*P,roll,-1,.01,.45);
  offX=W*(d?.59f:.567f);
  F a=sm(0,.26,P);
  vol(cl?"cl":"na",d?.41f:1.72f);
  mesh(cl?"cllayer":"nalayer",0,d?.27f:.91f);
  if(d){mesh("pol1",2,a,amber);mesh("pol-1",2,a,jade);}
  for(V q:{O,H1,H2,ion})pin(q,cream,.005f,d?.45f:.9f);
  return;
 }
 F angle=waterShot?ler(1.16f,-.46f,sm(-.1,1,P)):id=="cloud"?-.46f+1.83f*sin(P*3.1415f)-.20f*P:esp?(id=="dipole"?-.7f+P*3.1f:.12f-.82f*P):0;
 V center={0,-.24,0};
 F fl=waterShot?.59f+.61f*sm(-.2f,1,P):id=="cloud"?1.2f+.31f*P:.83f+.07f*sin(pi*P);
 cam(center+V{0,0,8}.ry(angle).rx(.21f*sinf(P*tau)),center,fl,.075f*sin(P*tau),-1,.017,.45f);
 offX=W*(waterShot?.50f+.07f*sm(0,1,P):.57f);
 F fade=waterShot?sm(.33,.99,P):1;
 if(waterShot){
  field(200,.45f*sm(.78,.27,P),.47);
  F op=sm(.92,.28,P);
  for(V h:{H1,H2}){bead(h,.217f,3,.06,op);strand(proj(O),proj(h),W*.007f,ice,.72f*op);}
  bead(O,.36,2,.08,op);flush();
 }
 vol("water",fade*(esp?.52f:1.32f));
 if(!esp){
  mesh("esp",0,.27f*fade);
  for(int j=0;j<3;j++)mesh("layer"+to_string(j),0,fade*(.4f+.135f*j),j==2?cream:ice);
  for(V q:{O,H1,H2})pin(q,cream,.006f,fade);
 }else{
  mesh("esp",1,1,ice,id=="dipole"?5.f:-2.6f+5.2f*sm(0,.47,P));
 }
}
