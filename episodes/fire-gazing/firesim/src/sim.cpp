// 모닥불 유체 계산: MAC 격자, 맥코맥 이류, 부력, 와도 보강, 멀티그리드 압력, 혼합분율 연소 + 그을음
// 사용: sim logs.txt events.txt out/ frames warmup [nx nz dx] ; 프레임마다 활성 벽돌(8^3)만 저장
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <cstring>
#include <cstdint>
#include <omp.h>
#include <chrono>
using namespace std; typedef vector<float> V;
static int NX=160,NY=160,NZ=256; static float DX=0.00625f;
static inline size_t ID(int i,int j,int k){return (size_t)i+(size_t)NX*(j+(size_t)NY*k);}
static float hashf(int x,int y,int z,int s){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u+s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static float vnoise(float x,float y,float z,int s){int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 float r=0;for(int d=0;d<8;d++){float w=((d&1)?a:1-a)*((d&2)?b:1-b)*((d&4)?c:1-c);r+=w*hashf(X+(d&1),Y+((d>>1)&1),Z+(d>>2),s);}return r;}
struct Log{float a[3],b[3],r0,r1,bc,bw;int seed,split;};
struct Ev{float t,s,x,y,z,dx,dy,dz;}; // 터짐: 시각 세기 위치 방향
// offset (ox,oy,oz) = 표본 위치(셀 단위), 배열 a 를 위치 p(셀 단위, 그 배열 기준)에서 읽기
static inline float tri(const float*a,float x,float y,float z){
 x=min(max(x,0.f),NX-1.001f);y=min(max(y,0.f),NY-1.001f);z=min(max(z,0.f),NZ-1.001f);
 int i=(int)x,j=(int)y,k=(int)z;float fx=x-i,fy=y-j,fz=z-k;size_t q=ID(i,j,k),A=NX,B=(size_t)NX*NY;
 float c00=a[q]+(a[q+1]-a[q])*fx,c10=a[q+A]+(a[q+A+1]-a[q+A])*fx,c01=a[q+B]+(a[q+B+1]-a[q+B])*fx,c11=a[q+A+B]+(a[q+A+B+1]-a[q+A+B])*fx;
 float c0=c00+(c10-c00)*fy,c1=c01+(c11-c01)*fy;return c0+(c1-c0)*fz;}
// 속도 성분: u[i] 는 셀 i 의 왼쪽 면 (x=i, y=j+.5, z=k+.5), 셀 중심 = (i+.5,...)
static V u,v,w,u1,v1,w1,t1,t2,t3; 
static inline void vel(float x,float y,float z,float&a,float&b,float&c){a=tri(u.data(),x,y-.5f,z-.5f);b=tri(v.data(),x-.5f,y,z-.5f);c=tri(w.data(),x-.5f,y-.5f,z);}
static void advect(const V&src,V&dst,float ox,float oy,float oz,float h,bool mac){ // h=dt/dx
 V&f=t1; V&bk=t2; const float*S=src.data();
 #pragma omp parallel for schedule(static)
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++){float*o=&f[ID(0,j,k)];
  #pragma omp simd
  for(int i=0;i<NX;i++){float x=i+ox,y=j+oy,z=k+oz,a,b,c;vel(x,y,z,a,b,c);float mx=x-.5f*h*a,my=y-.5f*h*b,mz=z-.5f*h*c;vel(mx,my,mz,a,b,c);
   o[i]=tri(S,x-h*a-ox,y-h*b-oy,z-h*c-oz);}}
 if(!mac){dst.swap(f);return;}
 #pragma omp parallel for schedule(static)
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++){float*o=&bk[ID(0,j,k)];const float*F=f.data();
  #pragma omp simd
  for(int i=0;i<NX;i++){float x=i+ox,y=j+oy,z=k+oz,a,b,c;vel(x,y,z,a,b,c);float mx=x+.5f*h*a,my=y+.5f*h*b,mz=z+.5f*h*c;vel(mx,my,mz,a,b,c);
   o[i]=tri(F,x+h*a-ox,y+h*b-oy,z+h*c-oz);}}
 V&D=t3;
 #pragma omp parallel for schedule(static)
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++){float*o=&D[ID(0,j,k)];const float*F=&f[ID(0,j,k)],*B=&bk[ID(0,j,k)],*S0=&src[ID(0,j,k)];
  #pragma omp simd
  for(int i=0;i<NX;i++){float x=i+ox,y=j+oy,z=k+oz,a,b,c;vel(x,y,z,a,b,c);float mx=x-.5f*h*a,my=y-.5f*h*b,mz=z-.5f*h*c;vel(mx,my,mz,a,b,c);
   float px=min(max(x-h*a-ox,0.f),NX-1.001f),py=min(max(y-h*b-oy,0.f),NY-1.001f),pz=min(max(z-h*c-oz,0.f),NZ-1.001f);
   size_t q=ID((int)px,(int)py,(int)pz);size_t A=NX,Bq=(size_t)NX*NY;
   float lo=min(min(min(S[q],S[q+1]),min(S[q+A],S[q+A+1])),min(min(S[q+Bq],S[q+Bq+1]),min(S[q+A+Bq],S[q+A+Bq+1])));
   float hi=max(max(max(S[q],S[q+1]),max(S[q+A],S[q+A+1])),max(max(S[q+Bq],S[q+Bq+1]),max(S[q+A+Bq],S[q+A+Bq+1])));
   float r=F[i]+.5f*(S0[i]-B[i]);o[i]=(r<lo||r>hi)?F[i]:r;}}
 dst.swap(D);
}
// 멀티그리드: 옆·위 p=0, 바닥 노이만
struct Lv{int x,y,z;V p,r,t;};static vector<Lv> mg;
static void smooth(Lv&L,int it,float h2){int X=L.x,Y=L.y,Z=L.z;size_t A=X,B=(size_t)X*Y;
 for(int s=0;s<it*2;s++)
 #pragma omp parallel for schedule(static) if(Z>8)
 for(int k=0;k<Z;k++)for(int j=0;j<Y;j++){float*p=&L.p[B*k+A*j];const float*r=&L.r[B*k+A*j];int c=(s+j+k)&1;
  const float*jm=j?p-A:nullptr,*jp=j<Y-1?p+A:nullptr,*km=k?p-B:nullptr,*kp=k<Z-1?p+B:nullptr;
  static thread_local V zero;if((int)zero.size()<X)zero.assign(X,0.f);const float*z0=zero.data();
  float dg=6-(k==0?1:0)+(k==Z-1?1:0)+(j==0?1:0)+(j==Y-1?1:0);const float*KM=km?km:z0;if(!jm)jm=z0;if(!jp)jp=z0;if(!kp)kp=z0;float inv=1/dg,inve=1/(dg+1);
  if(c==0){float R=X>1?p[1]:0;p[0]=(R+jm[0]+jp[0]+KM[0]+kp[0]-h2*r[0])*inve;}
  #pragma omp simd
  for(int i=2-c;i<X-1;i+=2)p[i]=(p[i-1]+p[i+1]+jm[i]+jp[i]+KM[i]+kp[i]-h2*r[i])*inv;
  int i=X-1;if((i&1)==c&&i>0)p[i]=(p[i-1]+jm[i]+jp[i]+KM[i]+kp[i]-h2*r[i])*inve;}}
static void resid(Lv&L,float h2){int X=L.x,Y=L.y,Z=L.z;size_t A=X,B=(size_t)X*Y;float ih=1/h2;
 #pragma omp parallel for schedule(static) if(Z>8)
 for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t q=B*k+A*j+i;float c=L.p[q];
  float s=(i?L.p[q-1]:-c)+(i<X-1?L.p[q+1]:-c)+(j?L.p[q-A]:-c)+(j<Y-1?L.p[q+A]:-c)+(k?L.p[q-B]:c)+(k<Z-1?L.p[q+B]:-c)-6*c;L.t[q]=L.r[q]-s*ih;}}
static void vcyc(int l,float h2){Lv&L=mg[l];if(l==(int)mg.size()-1){smooth(L,30,h2);return;}
 smooth(L,2,h2);resid(L,h2);Lv&C=mg[l+1];size_t A=L.x,B=(size_t)L.x*L.y;
 #pragma omp parallel for schedule(static) if(C.z>8)
 for(int k=0;k<C.z;k++)for(int j=0;j<C.y;j++)for(int i=0;i<C.x;i++){size_t q=B*2*k+A*2*j+2*i;C.r[(size_t)C.x*C.y*k+C.x*j+i]=.125f*(L.t[q]+L.t[q+1]+L.t[q+A]+L.t[q+A+1]+L.t[q+B]+L.t[q+B+1]+L.t[q+B+A]+L.t[q+B+A+1]);}
 fill(C.p.begin(),C.p.end(),0.f);vcyc(l+1,h2*4);
 #pragma omp parallel for schedule(static) if(L.z>8)
 for(int k=0;k<L.z;k++)for(int j=0;j<L.y;j++)for(int i=0;i<L.x;i++){float x=(i-.5f)*.5f,y=(j-.5f)*.5f,z=(k-.5f)*.5f;int a=floorf(x),b=floorf(y),c=floorf(z);float fx=x-a,fy=y-b,fz=z-c,s=0;
  for(int d=0;d<8;d++){int I=a+(d&1),J=b+((d>>1)&1),K=c+(d>>2);float sg=1;if(I<0){I=0;sg=-sg;}if(J<0){J=0;sg=-sg;}if(I>=C.x){I=C.x-1;sg=-sg;}if(J>=C.y){J=C.y-1;sg=-sg;}if(K>=C.z){K=C.z-1;sg=-sg;}if(K<0)K=0;s+=sg*((d&1)?fx:1-fx)*((d&2)?fy:1-fy)*((d&4)?fz:1-fz)*C.p[(size_t)C.x*C.y*K+C.x*J+I];}
  L.p[B*k+A*j+i]+=s;}
 smooth(L,2,h2);}
static float Tex(float Z,float Zs){return Z<Zs?Z/Zs:max(0.f,(1-Z)/(1-Zs));} // 0..1 정규화한 온도 초과
int main(int c,char**av){
 string lf=av[1],ef=av[2],out=av[3];int frames=atoi(av[4]);float warm=atof(av[5]);if(c>6){NX=NY=atoi(av[6]);NZ=atoi(av[7]);DX=atof(av[8]);}
 float FPS=getenv("OFPS")?atof(getenv("OFPS")):30;const float POOL=getenv("POOL")?atof(getenv("POOL")):0;const float WIND=getenv("WIND")?atof(getenv("WIND")):1;int SUB=c>9?atoi(av[9]):3;float dt=1/(FPS*SUB);size_t N=(size_t)NX*NY*NZ;
 vector<Log> L;{FILE*f=fopen(lf.c_str(),"r");char b[512];while(fgets(b,512,f)){if(b[0]=='#')continue;Log g;if(sscanf(b,"%f%f%f%f%f%f%f%f%f%f%d%d",g.a,g.a+1,g.a+2,g.b,g.b+1,g.b+2,&g.r0,&g.r1,&g.bc,&g.bw,&g.seed,&g.split)==12)L.push_back(g);}fclose(f);}
 vector<Ev> E;{FILE*f=fopen(ef.c_str(),"r");char b[512];if(f){while(fgets(b,512,f)){Ev e;if(sscanf(b,"%f%f%f%f%f%f%f%f",&e.t,&e.s,&e.x,&e.y,&e.z,&e.dx,&e.dy,&e.dz)==8)E.push_back(e);}fclose(f);}}
 for(V*p:{&u,&v,&w,&u1,&v1,&w1,&t1,&t2,&t3})p->assign(N,0.f);V Z(N,0.f),S(N,0.f),sol(N,0.f),fu(N,0.f),cx(N),cy(N),cz(N),cm(N);
 {int x=NX,y=NY,z=NZ;while(1){Lv l;l.x=x;l.y=y;l.z=z;size_t n=(size_t)x*y*z;l.p.assign(n,0);l.r.assign(n,0);l.t.assign(n,0);mg.push_back(move(l));if((x|y|z)&1||min(x,min(y,z))<=6)break;x/=2;y/=2;z/=2;}}
 float ox=-.5f*NX*DX,oy=-.5f*NY*DX;
 // 고체와 연료 지도
 #pragma omp parallel for
 for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float x=ox+(i+.5f)*DX,y=oy+(j+.5f)*DX,z=(k+.5f)*DX,best=1e9,burn=0;size_t q=ID(i,j,k);
  for(auto&g:L){float d[3]={g.b[0]-g.a[0],g.b[1]-g.a[1],g.b[2]-g.a[2]},e[3]={x-g.a[0],y-g.a[1],z-g.a[2]};float t=(d[0]*e[0]+d[1]*e[1]+d[2]*e[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);float tc=min(max(t,0.f),1.f);
   float px=e[0]-tc*d[0],py=e[1]-tc*d[1],pz=e[2]-tc*d[2];float s=sqrtf(px*px+py*py+pz*pz)-(g.r0+(g.r1-g.r0)*tc);if(s<best){best=s;float a=(tc-g.bc)/g.bw;burn=expf(-a*a*1.2f);}}
  float r=sqrtf(x*x+y*y),mound=.045f*expf(-r*r/(.17f*.17f))-z;if(POOL>0)mound=-9;if(best<0||mound>0)sol[q]=1;
  float f=0;if(best>0&&best<1.6f*DX)f=burn;if(mound<0&&mound>-1.6f*DX&&r<.24f)f=max(f,.75f*expf(-r*r/(.15f*.15f)));// 맨 앞 장작의 앞면과 그 앞 숯: 넓게 번지는 얇은 불 대신, 드문드문한 자리에서만 가는 불꽃이 오른다
  if(!L.empty()){auto&g=L[0];float tt=(x-g.a[0])/(g.b[0]-g.a[0]);float ya=g.a[1]+tt*(g.b[1]-g.a[1]),za=g.a[2]+tt*(g.b[2]-g.a[2]);
   if(y<ya&&z<za+.6f*g.r0){float pn=vnoise(x*34+11,y*34+5,3.7f,9);float m=min(1.f,max(0.f,(pn-.66f)*7.f));f*=getenv("FRONT")?atof(getenv("FRONT"))*m:m;}}
  fu[q]=sol[q]?0:f;}
 const float Zs=.13f;auto EV=[](const char*n,float d){const char*q=getenv(n);return q?(float)atof(q):d;};const float FUEL=EV("FUEL",6),BUOY=EV("BUOY",1.4f),EXPA=EV("EXPA",2.2f),VC0=EV("VORT",.10f),NTH=EV("NTH",.36f);const int NV=EV("NV",2),PR=EV("PR",0);float G=9.8f;auto T0=chrono::steady_clock::now();int warmF=warm*FPS;float time=-warm;
 for(int fr=-warmF;fr<frames;fr++){for(int sb=0;sb<SUB;sb++,time+=dt){float h=dt/DX;
  // 이류
  advect(Z,cx,.5f,.5f,.5f,h,true);advect(S,cy,.5f,.5f,.5f,h,true);
  advect(u,u1,0,.5f,.5f,h,true);advect(v,v1,.5f,0,.5f,h,true);advect(w,w1,.5f,.5f,0,h,true);
  Z.swap(cx);S.swap(cy);u.swap(u1);v.swap(v1);w.swap(w1);
  // 연료, 연소, 그을음, 확산(분자 + 아격자)
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t q=ID(i,j,k);float z=Z[q];float lap=0;
   if(i&&j&&k&&i<NX-1&&j<NY-1&&k<NZ-1)lap=Z[q-1]+Z[q+1]+Z[q-NX]+Z[q+NX]+Z[q-(size_t)NX*NY]+Z[q+(size_t)NX*NY]-6*z;
   z+=min(.12f,2.2e-4f*dt/(DX*DX))*lap;
   if(fu[q]>.02f){float x=ox+(i+.5f)*DX,y=oy+(j+.5f)*DX,zz=(k+.5f)*DX;float n=vnoise(x*16+7,y*16,zz*16-time*.55f,3)*.65f+vnoise(x*38,y*38+3,zz*38-time*1.3f,5)*.35f;
     float rate=fu[q]*max(0.f,(n-NTH)*3.4f);z+=(1-z)*min(1.f,rate*dt*FUEL);}
   if(sol[q]>.5f)z*=.9f;
   // 둥근 버너: 바닥에서 연료가 고르게 새어 나온다
   if(POOL>0&&k<2){float x=ox+(i+.5f)*DX,y=oy+(j+.5f)*DX;if(x*x+y*y<POOL*POOL){float n=vnoise(x*30,y*30,time*1.5f,4);z=max(z,.80f+.2f*n);}}
   float t=Tex(z,Zs);float s=S[q];float form=(z>Zs*1.02f&&z<Zs*4.2f)?t*t*min(1.f,(z/Zs-1.02f)*3.f):0;s+=dt*30.f*form*(1.2f-s);if(z<Zs*1.12f){float a=min(1.f,(1.12f-z/Zs)*3.4f);s-=s*min(1.f,dt*(7.f+75.f*a)*(.25f+t));}
   float zt=max(0.f,z-dt*.010f);zt*=(1-dt*.25f);cz[q]=zt;S[q]=max(0.f,s);}
  Z.swap(cz);
  // 터짐: 연료 덩이 + 분사
  for(auto&e:E)if(time>=e.t&&time<e.t+.05f&&e.s>.25f){int R=2+(int)(3*e.s);int I=(e.x-ox)/DX,J=(e.y-oy)/DX,K=e.z/DX;for(int k=max(1,K-R);k<=min(NZ-2,K+R);k++)for(int j=max(1,J-R);j<=min(NY-2,J+R);j++)for(int i=max(1,I-R);i<=min(NX-2,I+R);i++){float d2=((i-I)*(i-I)+(j-J)*(j-J)+(k-K)*(k-K))/(float)(R*R);if(d2>1)continue;size_t q=ID(i,j,k);float a=(1-d2);if(sol[q]<.5f)Z[q]+=(1-Z[q])*min(.6f,a*e.s*dt*28);u[q]+=a*e.dx*e.s*dt*55;v[q]+=a*e.dy*e.s*dt*55;w[q]+=a*e.dz*e.s*dt*55;}}
  // 부력, 바람, 와도 보강
  #pragma omp parallel for schedule(static)
  for(int k=1;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t q=ID(i,j,k),d=q-(size_t)NX*NY;float T=.5f*(Tex(Z[q],Zs)+Tex(Z[d],Zs));w[q]+=dt*G*BUOY*T;}
  #pragma omp parallel for schedule(static)
  for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){size_t q=ID(i,j,k),B=(size_t)NX*NY;
   #define UC(q) (.5f*(u[q]+u[(q)+1]))
   #define VC(q) (.5f*(v[q]+v[(q)+NX]))
   #define WC(q) (.5f*(w[q]+w[(q)+B]))
   if(k>NZ-3||j>NY-3||i>NX-3||i<2||j<2||k<2){cx[q]=cy[q]=cz[q]=cm[q]=0;continue;}
   float a=WC(q+NX)-WC(q-NX)-VC(q+B)+VC(q-B),b=UC(q+B)-UC(q-B)-WC(q+1)+WC(q-1),c=VC(q+1)-VC(q-1)-UC(q+NX)+UC(q-NX);cx[q]=a;cy[q]=b;cz[q]=c;cm[q]=sqrtf(a*a+b*b+c*c);}
  #pragma omp parallel for schedule(static)
  for(int k=2;k<NZ-2;k++)for(int j=2;j<NY-2;j++)for(int i=2;i<NX-2;i++){size_t q=ID(i,j,k),B=(size_t)NX*NY;float gx=cm[q+1]-cm[q-1],gy=cm[q+NX]-cm[q-NX],gz=cm[q+B]-cm[q-B];float l=1/(sqrtf(gx*gx+gy*gy+gz*gz)+1e-4f);gx*=l;gy*=l;gz*=l;
   float hot=min(1.f,Z[q]*12.f);float e=dt*.5f/DX*VC0*(DX/.0104f)*hot;u1[q]=e*(gy*cz[q]-gz*cy[q]);v1[q]=e*(gz*cx[q]-gx*cz[q]);w1[q]=e*(gx*cy[q]-gy*cx[q]);}
  float wx=.10f*(vnoise(time*.45f,3,1,11)-.5f)+.05f*(vnoise(time*1.7f,1,1,12)-.5f),wy=.08f*(vnoise(time*.4f,9,1,13)-.5f);
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t q=ID(i,j,k);if(i>1&&j>1&&k>1&&i<NX-2&&j<NY-2&&k<NZ-2){u[q]+=.5f*(u1[q]+u1[q-1]);v[q]+=.5f*(v1[q]+v1[q-NX]);w[q]+=.5f*(w1[q]+w1[q-(size_t)NX*NY]);}
   float z=(k+.5f)*DX;u[q]+=WIND*dt*wx*6*min(1.f,z*2.f);v[q]+=WIND*dt*wy*6*min(1.f,z*2.f);
   int e=min(min(i,NX-1-i),min(j,NY-1-j));if(e<8){float d=1-dt*6*(8-e)/8.f;u[q]*=d;v[q]*=d;}
   if(k>NZ-14)w[q]=max(0.f,w[q]);if(sol[q]>.5f){u[q]=v[q]=w[q]=0;}if(k==0){float x=ox+(i+.5f)*DX,y=oy+(j+.5f)*DX;w[q]=(POOL>0&&x*x+y*y<POOL*POOL)?.05f:0;}}
  // 압력
  Lv&P=mg[0];float idx=1/DX;
  // 오른쪽·뒤쪽 끝 면의 속도를 따로 둔다: 없으면 그쪽으로는 공기가 들어오지 못해 바람처럼 한쪽으로 쏠린다
  static V uR,vR;if(POOL>0){if(uR.empty()){uR.assign((size_t)NY*NZ,0.f);vR.assign((size_t)NX*NZ,0.f);}
   for(int k=0;k<NZ;k++){for(int j=0;j<NY;j++){float&r=uR[(size_t)NY*k+j];float a=u[ID(NX-1,j,k)];r+=min(1.f,h*max(0.f,r))*(a-r);r*=1-dt*6;}for(int i=0;i<NX;i++){float&r=vR[(size_t)NX*k+i];float a=v[ID(i,NY-1,k)];r+=min(1.f,h*max(0.f,r))*(a-r);r*=1-dt*6;}}}
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t q=ID(i,j,k);float ur=i<NX-1?u[q+1]:POOL>0?uR[(size_t)NY*k+j]:u[q],vr=j<NY-1?v[q+NX]:POOL>0?vR[(size_t)NX*k+i]:v[q],wr=k<NZ-1?w[q+(size_t)NX*NY]:w[q];
   float T=Tex(Z[q],Zs);float burn=(Z[q]>Zs*.75f&&Z[q]<Zs*1.5f)?EXPA:0.f;P.r[q]=(ur-u[q]+vr-v[q]+wr-w[q])*idx-(sol[q]>.5f?0:burn*T);}
  for(int it=0;it<NV;it++)vcyc(0,DX*DX);if(PR){resid(P,DX*DX);double a=0,b=0;for(size_t q=0;q<N;q++){a+=P.t[q]*P.t[q];b+=P.r[q]*P.r[q];}printf("res %.4f of %.4f\n",sqrt(a/N),sqrt(b/N));}
  #pragma omp parallel for schedule(static)
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t q=ID(i,j,k);float p=P.p[q];u[q]-=(p-(i?P.p[q-1]:-p))*idx;v[q]-=(p-(j?P.p[q-NX]:-p))*idx;if(k)w[q]-=(p-P.p[q-(size_t)NX*NY])*idx;else if(POOL<=0)w[q]=0;if(sol[q]>.5f){u[q]=v[q]=w[q]=0;}if(POOL>0){if(i==NX-1)uR[(size_t)NY*k+j]+=2*p*idx;if(j==NY-1)vR[(size_t)NX*k+i]+=2*p*idx;}}
 }
 if(fr>=0){ // 벽돌 저장: Z,S(uint16) + 속도(int8, 4^3 평균)
  char fn[512];snprintf(fn,512,"%s/f%05d.brk",out.c_str(),fr);FILE*f=fopen(fn,"wb");int bx=NX/8,by=NY/8,bz=NZ/8;int hd[4]={NX,NY,NZ,0};float dd=DX;vector<uint8_t> act(bx*by*bz,0);
  #pragma omp parallel for
  for(int b=0;b<bx*by*bz;b++){int X=b%bx,Y=b/bx%by,K=b/bx/by;float m=0;for(int k=max(0,K*8-1);k<min(NZ,K*8+9);k++)for(int j=max(0,Y*8-1);j<min(NY,Y*8+9);j++)for(int i=max(0,X*8-1);i<min(NX,X*8+9);i++)m=max(m,max(S[ID(i,j,k)]*.5f,Z[ID(i,j,k)]>Zs*.35f?1.f:0.f));act[b]=m>.01f;}
  for(auto a:act)hd[3]+=a;fwrite(hd,4,4,f);fwrite(&dd,4,1,f);fwrite(act.data(),1,act.size(),f);vector<uint16_t> buf(1024);
  for(int b=0;b<bx*by*bz;b++)if(act[b]){int X=b%bx,Y=b/bx%by,K=b/bx/by;int n=0;for(int k=0;k<8;k++)for(int j=0;j<8;j++)for(int i=0;i<8;i++){size_t q=ID(X*8+i,Y*8+j,K*8+k);buf[n]=(uint16_t)(min(1.f,max(0.f,Z[q]))*65535);buf[512+n]=(uint16_t)(min(1.f,S[q]*.5f)*65535);n++;}fwrite(buf.data(),2,1024,f);}
  // 거친 속도장(4칸 평균) : 불똥과 움직임 흐림에 씀
  int cxn=NX/4,cyn=NY/4,czn=NZ/4;vector<int16_t> vb((size_t)cxn*cyn*czn*3);
  #pragma omp parallel for
  for(int k=0;k<czn;k++)for(int j=0;j<cyn;j++)for(int i=0;i<cxn;i++){float a=0,b=0,cc=0;for(int d=0;d<8;d++){size_t q=ID(i*4+1+(d&1),j*4+1+((d>>1)&1),k*4+1+(d>>2));a+=u[q];b+=v[q];cc+=w[q];}size_t o=((size_t)cxn*(j+(size_t)cyn*k)+i)*3;auto Q=[](float x){return (int16_t)max(-32000.f,min(32000.f,x*.125f*3000));};vb[o]=Q(a);vb[o+1]=Q(b);vb[o+2]=Q(cc);}
  fwrite(vb.data(),2,vb.size(),f);fclose(f);}
 if(fr%(getenv("PV")?atoi(getenv("PV")):30)==0||fr==-warmF){float mw=0,ms=0,top=0;for(size_t q=0;q<N;q+=3){mw=max(mw,w[q]);ms=max(ms,S[q]);if(S[q]>.15f)top=max(top,(q/((size_t)NX*NY))*DX);}
  printf("fr %d  wmax %.2f Smax %.2f top %.2f  %.1fs\n",fr,mw,ms,top,chrono::duration<float>(chrono::steady_clock::now()-T0).count());fflush(stdout);}}
}
