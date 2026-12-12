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
void grainScene(string id){
 bool rev=id=="rewind",ret=id=="back"||id=="end";
 F s=rev?1-sm(.08f,.79f,P):ret?(id=="end"?1:sm(.08f,.92f,P)):sm(.035f,.43f,P);
 F push=id=="bloom"?sm(.05f,1,P):rev?1-sm(0,1,P):id=="end"?1-sm(0,1,P):sm(0,1,P);
 background(tide); glints(.79f);
 F x=W*(.48f+.048f*sinf(T*.35f)),y=H*(.46f+.029f*sinf(T*.4f));
 F r=W*(.378f-s*.31f);
 for(int i=0;i<31;i++){
  V p={W*rnd(431+i),H*(.423f+.285f*rnd(i*452+548))};
  if(abs(p.x-x)<W*.26&&abs(p.y-y)<H*.12)continue;
  drop(p,W*(.004f+.039f*sq(rnd(21+i))),(.3f+.7f*(1-s)),.49f);
 }
 F y1=y+H*.118f;
 for(int j=max(0,int(y1-H*.068f));j<min(H,int(y1+H*.15f));j++)for(int i=0;i<W;i++){
  F v=(j-y1)/W,u=(i-x)/W;
  F shadow=1-sat(sq(u/.42f)+sq(v/.114f));
  pix[j*W+i]*=1-.74f*shadow;
  F q=sqrtf(sq(u)+sq(v*4.6f)+.00001f);
  pix[j*W+i]+=V{.38,.86,.91}*((1-s)*.55f*softstep(260*(q-.238f))+.065f*softstep(193*(q-.31f)));
 }
 add({x,y+H*.116f},W*.128f,cyan*.24f,3);
 drop({x,y+.088f*s*H},r,1-sm(.49,1,s),.72f);
 for(int i=0;i<18;i++){
  F a=i*2.399f,c=sqrtf(rnd(675+i))*.81f;
  V u={x+r*cosf(a)*c,y+r*sinf(a)*c*.63f};
  bokeh(u,(.003f+.009f*rnd(36+i))*W,white,(1-s)*.37f);
 }
 F dive=rev?sm(.57f,1,P):0;
 F az=.154f*T;
 cam({0,1.66f-1.3f*dive,6.7f-push*1.37f-4.32f*dive},{0,0,0},1.26f,-.018f, -1,.12f);
 for(int i=0;i<100;i++){
  F a=2.4f*i,dist=1.26f+3.8f*rnd(i*48+36),size=.069f+.74f*powf(rnd(72+i*17),3);
  V p={cosf(a+az*.21f)*dist,-1+size*.49f,sinf(a+az*.21f)*dist};
  if(p.z>3.7f)continue;
  F sc=sm(.02f,.95f,s*1.3f-.44f*rnd(14+i));
  saltCube(p,size*sc,a,.23f*sgnr(i),.19f*sgnr(72+i),.94f*sc,i);
 }
 F e=rev?1-sm(.84f,1,P):sm(.02f,.86f,s);
 if(rev){sky(false);dust(480,cyan);e=1-sm(.78f,1,P);}
 V p={.06f*sinf(T*.7f),-.83f*(1-e)+.062f*sinf(T*1.2f),0};
 F size=1.65f*(rev?1:e);
 saltCube(p,size,.53f+.23f*sinf(T*.58f)+1.06f*dive,.034f+.09f*cosf(T*.42f)+.42f*dive,.058f*sinf(1.76f*T)+dive*.22f,e,17,true);
 if(rev){
  for(int i=0;i<150;i++){F a=i*2.4f;tau;V u=V{sgnr(i+231)*.9f,sgnr(634+i)*.84f,.7f+sgnr(41+i)*.08f};
    bead(u*(1+.41f*dive),.013f+.039f*rnd(i+4),i%2,.16f,sat(dive*2.3f));}
  flush();add({W*.5f,H*.453f},dive*dive*W*1.04f,cyan*sm(.81f,.99f,P));
 }
 dust(170,V{.6,.96,.95},.86,.48);
}
V gravel(int i,F tt){
 F a=tau*rnd(i*7+7)+.23f*tt;
 return V{cosf(a),sinf(a),sgnr(701+i)}.unit();
}
void shell(V p,F rad,int kind,F phase,F u,F op=1,int n=6,F sz=.41f){
 for(int i=0;i<n;i++){
  V q=spherepoint(i,n,phase).rx(.62f+.22f*sinf(T*.59f+i)).rz(.22f*T);
  F theta=1.65f*(1-u)*sgnr(675+i)+.1f*sinf(T*2+i);
  V d=kind==0?q:-q;d=d.ry(theta).rz(theta*.6f);
  V a=p+q*(rad*(ler(3.31,1.94,u)+.06f*sinf(T*2+i)));
  water(a,d,sz*rad,phase+i*2.1f,op);
  if(u>.44f)dashed(p+q*rad,a-q*sz*.68f*rad,.17f*T,.49f*u*op,kind?cyan:cream);
 }
}
void cubicScene(bool entry){
 F f=entry?sm(0,1,P):1;
 V p={0,0,0};
 F a=entry?.24f+.39f*P:.63f+1.37f*P;
 F r=entry?9.5f-3.24f*f:6.26f+1.3f*sinf(P*pi)-1.36f*P;
 cam(V{0,0,r}.rx(-.31f+.11f*sinf(T*.72f)).ry(a),p,1.12f,.13f*cosf(T*.34f),r-1.14f,.069f);
 field(166,.42);
 for(int x=-3;x<3;x++)for(int y=-3;y<3;y++)for(int z=-3;z<3;z++){
  V u={(x+.5f)*.664f,(y+.5f)*.664f,(z+.5f)*.664f};
  int m=(x+y+z+13)%2;
  F g=entry?sm(.06f,.7f,P):sm(.025f,.2f,P)-sm(.26f,.51f,P);
  if(m)g=entry?0:sm(.23f,.42f,P)-sm(.50f,.76f,P);
  F sc=.94f+.042f*sinf(T*2+u.x+u.y*2+u.z*1.3f);
  F b=m?.347f:.273f;
  bead(u,b*sc,m,g*.57f,entry?sm(-.04f,.27f,P):1);
  if(!entry&&P>.53f)for(int l=0;l<3;l++)if((l==0?x:l==1?y:z)<2){
   V v=u;(&v.x)[l]+=.664f;strand(proj(u),proj(v),.008f*W,cream,.66f*sm(.5,.78,P));}
 }
 flush();
 if(!entry){
   for(int x=-3;x<3;x++)for(int y=-3;y<3;y++)for(int z=-3;z<3;z++){
    V v={(x+.5f)*.664f,(y+.5f)*.664f,(z+.5f)*.664f};
    V b=proj(v);if(b.x<5||b.x>=W-5||b.y<4||b.y>=H-4)continue;
    int m=(x+y+z+13)%2;
    F g=m?sm(.21f,.34f,P)-sm(.47f,.61f,P):sm(.005f,.075f,P)-sm(.19f,.32f,P);
    F d=depth[int(b.y)*W+int(b.x)];
    if(b.z-d<.42f && b.z-d>.2f && g>.01f)tag(v,m?.35f:.29f,!m,g*.9f);
   }
 }
 if(entry)add({W*.5f,H*.46f},W*1.47f,cyan*(1-sm(0,.31,P)));
}
void ripple(V here,F r0,F a,F g,V tint){
 for(int k=0;k<4;k++){F v=fr(a+k*.25f);V last;
  for(int i=0;i<=180;i++){
   F ang=i*tau/180,rad=r0*(v+.18f)*(1+.017f*sinf(ang*8-T*.8f));
   V p={here.x+rad*cosf(ang),here.y+rad*sinf(ang),.01f};
   if(i)line(last,p,.65f,tint,g*sq(sinf(pi*v))*.56f);last=p;
  }}
}
void movingWater(){
 V center={0,.06f,0};F a=.5f*sin(T*.5f)+.75f;
 cam({0,.12f,4.66f+.66f*cosf(P*tau)},{0,0,0},1.15f,.1f*sinf(T*.7f),4.48f,.054f);
 field(289,.58f);
 F v=sm(.02f,.51f,P),r=.28f+.57f*v;
 V dir=V{0,-1,0}.rz(.25f*sinf(P*tau)).rx(.28f*sinf(1.5f*T));
 water(center,dir,r,1.9f*(1-v)+.32f*sinf(1.6f*T),1,.18f);
 ripple(proj(center),W*.69f,T*.23f,.44f,cyan);
 flush();
 for(int k=0;k<46;k++){F w=fr(rnd(147+k)+.32f*T);V p=center+spherepoint(k,46,T*.5f).rx(T*.13f)*(1.78f+.94f*w);
  V u=proj(p);if(u.z>4.4f)continue; add(u,W*.006f,cyan*(.44f*sinf(pi*w)));}
}
void surface(string id){
 bool taking=id=="pull",riding=id=="ride",back=id=="return",eq=id=="equil";
 F u=taking?sm(.15f,1,P):1,sep=taking?.08f*sm(.74f,1,P):riding?.08f+.92f*sm(.01f,.72f,P):back?sm(.06f,.33f,P)-sm(.64f,.96f,P):0;
 F s=eq?sm(.01f,.5f,P):0;
 V here={0,sep*2.62f,0};
 V center=here*(riding?.79f:.29f)+V{0,.13f,0};
 F a=taking?.78f-.91f*P:riding?-.13f-.92f*P:back?.33f-.67f*P:.41f*cosf(T*.57f);
 F r=taking?6.21f-2.91f*P:riding?3.3f+.71f*P:back?6.2f:7.2f+s*1.1f;
 if(back||eq)center.y=.85f;
 cam(center+V{0,0,r}.rx(-.22f-.123f*cosf(T*.64f)).ry(a),center,1.14f,.11f*sinf(.69f*T),r,.087f);
 field(210,.44f);
 for(int i=-7;i<=7;i++)for(int j=-4;j<=0;j++)for(int k=-7;k<=0;k++){
   if(!j&&!k&&(!i||(eq&&abs(i)==2)))continue;
   int m=(i+j+k+22)%2;V point={.682f*i,.682f*j,.682f*k};
   point+=V{.005f*sinf(T*3+j+k),.009f*cosf(T*2+i+j),0};
   bead(point,m?.37f:.297f,m,0,1,12+i+j);
 }
 if(taking||riding){
  for(int i=0;i<6;i++){
   F theta=(i+.5f)*pi/6;
   V n=V{cosf(theta),sinf(theta),.49f*cosf(i*2.48f+T*.65f)}.unit();
   F v=sm(.05f*i,.67f+.06f*i,u);
   n=mix(n,spherepoint(i,6,T*.57f).rz(T*.37f),riding?sm(.075,.69,P):0).unit();
   V pos=here+n*(ler(1.59f+.45f*rnd(i+72),.87f,v)+.042f*sinf(i+T*2));
   water(pos,n.ry(1.77f*(1-v)).rz(2.13f*(1-v)+.11f*sinf(T*3+i)),.161f,T*.77f+i*.92f);
   if(v>.47f)dashed(here+n*.32f,pos-n*.113f,.24f*T,v*.76f,cream);
  }
  bead(here,.298f,0,.21f+.14f*sinf(T*2));
  flush();tag(here,.28f,true,.72f);
 }else{
  if(back){
   here.x=.61f*sep*sinf(P*tau);here.z=-.22f*sep;
   for(int j=0;j<32;j++){F p=max(0.f,P-.0042f*j);F h=sm(.06f,.33f,p)-sm(.64f,.96f,p);
    add(proj({.61f*h*sinf(p*tau),h*2.62f,-.22f*h}),W*.025f,gold*((1-j/32.f)*.35f));}
   shell(here,.32f,0,T*.57f,.98f,sm(.06f,.46f,sep),5,.37f);
   bead(here,.306f,0,.56f);
  }else{
   bead({},.298f,0);
   for(int j=0;j<2;j++){
    F v=.5f-.5f*cosf(P*tau*1.66f);if(j)v=1-v;
    V p={(j?1:-1)*1.364f+.22f*sinf(T*1.52f)*v,2.86f*v,.06f*sinf(T*1.5f)};
    bead(p,.297f,0,.43f);shell(p,.297f,0,T*.8f+j,.99f,sm(.14f,.49f,v),5,.39f);
    for(int k=0;k<44;k++){F u=k/44.f;
     add(proj({(j?1:-1)*1.364f+.22f*sinf(T*1.52f)*u,2.86f*u,.064f}),.006f*W,cream*(.38f+.37f*sinf(18*u-5*T)));}
   }
  }
  for(int i=0;i<31;i++){V p={sgnr(i*5+8)*5,2.12f+rnd(i*25+141)*4,-1.66f-rnd(i*9+76)*5};
   p.y+=.31f*sinf(T+i);p.x+=.32f*cosf(T*.54f+i);
   bead(p,.248f,i%2,.0f,.43f);shell(p,.25f,i%2,T*.62f+i,.94f,.38f,4,.4f);}
  flush();
 }
}
void dissolve(string id){
 if(id=="bloom"||id=="rewind"||id=="back"||id=="end"){grainScene(id);return;}
 sky(false);
 if(id=="cubic"||id=="dive")cubicScene(id=="dive");
 else if(id=="h2o")movingWater();
 else if(id=="pull"||id=="ride"||id=="return"||id=="equil")surface(id);
 else if(id=="opposite"){
  cam(V{0,0,4.1f+.68f*cosf(P*tau)}.ry(T*.62f),{},1.07f,.13f);
  field(233,.51f);shell({},.609f,1,T*.19f,sm(-.04f,.58f,P),1,8,.41f);bead({},.609f,1,.13f);flush();tag({},.609f,false,.9f);
 }else{
   cam({.52f*sinf(T*.7f),.85f*sinf(T*.53f),7.7f-10*P},{.1f,.19f,-11},1.03f,.32f*sinf(T*.74f),4.23f,.042f);
   field(400,.67f);
   for(int i=0;i<268;i++){
    V p={sgnr(i*191+17)*7,sgnr(i*37+11)*9,5.f-18*rnd(i*13+73)};
    p.x+=.56f*sinf(T+i);p.z+=.31f*cosf(.61f*T+i);p.y+=.49f*sinf(.83f*T+i*1.2f);
    if(abs(p.x)<.73f&&abs(p.y)<.78f)p.x+=p.x<0?-1:1;
    F z=(p-eye)|fw;if(z<.5f||abs(p.x)>z+.75f)continue;
    F sc=.211f+.076f*(i%2);
    bead(p,sc,i%2,.04f);shell(p,sc,i%2,i+T*.31f,.96f,1,5,.4f);
   }
   flush();
 }
 dust(440,V{.66,.98,1},.94f,.81f);
}
