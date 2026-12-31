// 구름: 되풀이되는 3차원 잡음 덩이를 광선 행진으로 그린다. cloud W H f0 f1 > rgb48le
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <omp.h>
using namespace std;
static uint32_t hs(int x,int y,int z,int s){uint32_t h=x*374761393u+y*668265263u+z*2246822519u+s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return h;}
static float r01(int x,int y,int z,int s){return (hs(x,y,z,s)&0xffffff)/16777215.f;}
static float vn(float x,float y,float z,int p,int s){int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=x-X,b=y-Y,c=z-Z;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);c=c*c*c*(c*(c*6-15)+10);auto M=[&](int q){return ((q%p)+p)%p;};float r=0;for(int e=0;e<8;e++)r+=((e&1)?a:1-a)*((e&2)?b:1-b)*((e&4)?c:1-c)*r01(M(X+(e&1)),M(Y+((e>>1)&1)),M(Z+(e>>2)),s);return r;}
static float wo(float x,float y,float z,int p,int s){int X=floorf(x),Y=floorf(y),Z=floorf(z);float m=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){auto M=[&](int q){return ((q%p)+p)%p;};int a=M(X+i),b=M(Y+j),c=M(Z+k);float dx=X+i+r01(a,b,c,s)-x,dy=Y+j+r01(a,b,c,s+1)-y,dz=Z+k+r01(a,b,c,s+2)-z;m=min(m,dx*dx+dy*dy+dz*dz);}return 1-min(1.f,sqrtf(m));}
const int N=128,M=48;static vector<float> A(N*N*N),B(M*M*M);
static float tex(const vector<float>&T,int n,float x,float y,float z){x=(x-floorf(x))*n;y=(y-floorf(y))*n;z=(z-floorf(z))*n;int X=x,Y=y,Z=z;x-=X;y-=Y;z-=Z;X%=n;Y%=n;Z%=n;int P=(X+1)%n,Q=(Y+1)%n,R=(Z+1)%n;auto g=[&](int i,int j,int k){return T[i+n*(j+n*k)];};return ((g(X,Y,Z)*(1-x)+g(P,Y,Z)*x)*(1-y)+(g(X,Q,Z)*(1-x)+g(P,Q,Z)*x)*y)*(1-z)+((g(X,Y,R)*(1-x)+g(P,Y,R)*x)*(1-y)+(g(X,Q,R)*(1-x)+g(P,Q,R)*x)*y)*z;}
static float dens(float x,float y,float z,float t){ // 높이 z 1.0~1.9 km
 float h=(z-1.0f)/.95f;if(h<0||h>1)return 0;float px=x+t*.055f,py=y+t*.02f;float cov=tex(A,N,px*.060f+.13f,py*.060f+.37f,.31f+t*.0015f);float a=tex(A,N,px*.17f,py*.17f,z*.17f+t*.004f);
 float prof=min(1.f,h*7.f)*powf(max(0.f,1-h),.55f);float d=(a*.62f+cov*.62f)*1.0f-.655f-(1-prof)*.42f;if(d<=0)return 0;float e=tex(B,M,px*.75f+t*.012f,py*.75f,z*.75f-t*.02f);d-=.16f*(1-e)*(1-min(1.f,d*3.5f));return max(0.f,d)*9.f;}
int main(int c,char**a){int W=atoi(a[1]),H=atoi(a[2]),f0=atoi(a[3]),f1=atoi(a[4]);
#pragma omp parallel for
 for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=i/(float)N,y=j/(float)N,z=k/(float)N;float p=0,am=.5f;for(int o=0;o<5;o++){int f=4<<o;p+=am*vn(x*f,y*f,z*f,f,o*7);am*=.5f;}float w=.60f*wo(x*5,y*5,z*5,5,50)+.27f*wo(x*11,y*11,z*11,11,60)+.13f*wo(x*22,y*22,z*22,22,70);A[i+N*(j+N*k)]=min(1.f,max(0.f,.52f*p+.62f*w));}
#pragma omp parallel for
 for(int k=0;k<M;k++)for(int j=0;j<M;j++)for(int i=0;i<M;i++){float x=i/(float)M,y=j/(float)M,z=k/(float)M;B[i+M*(j+M*k)]=.6f*wo(x*4,y*4,z*4,4,80)+.4f*wo(x*9,y*9,z*9,9,90);}
 float sun[3]={-.62f,.62f,.42f};float l=sqrtf(sun[0]*sun[0]+sun[1]*sun[1]+sun[2]*sun[2]);for(float&s:sun)s/=l;vector<uint16_t> o(W*H*3);
 for(int f=f0;f<f1;f++){float t=f/30.f*1.6f;
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float u=(x+.5f-W*.5f)/H,v=(H*.5f-y-.5f)/H;float d[3]={u*.62f,1,v*.62f+.235f};float L=sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);for(float&q:d)q/=L;
  float g=max(0.f,min(1.f,(d[2]-.02f)/.75f));float sky[3]={.235f*(1-g)+.045f*g,.330f*(1-g)+.095f*g,.440f*(1-g)+.205f*g};float cs=d[0]*sun[0]+d[1]*sun[1]+d[2]*sun[2];float T=1,C[3]={0,0,0};
  if(d[2]>.03f){float t0=1.0f/d[2],t1=min(1.95f/d[2],t0+9.f);int n=46;float h=(t1-t0)/n;float j=(hs(x,y,0,5)&255)/255.f;float ph=.28f+.75f*powf(max(0.f,.5f+.5f*cs),6.f);
   for(int i=0;i<n&&T>.02f;i++){float s=t0+(i+j)*h;float p[3]={d[0]*s,d[1]*s,d[2]*s};float q=dens(p[0],p[1],p[2],t);if(q<=.001f)continue;float od=0;for(int m=1;m<=5;m++){float z=.055f*m*m*.55f;od+=dens(p[0]+sun[0]*z,p[1]+sun[1]*z,p[2]+sun[2]*z,t)*.055f*m;}
    float li=expf(-od*2.6f)*.85f+expf(-od*.55f)*.24f;float hh=(p[2]-1.f)/.95f;float am=.17f+.20f*hh;float e=1-expf(-q*h*3.0f);float fg=expf(-s*.055f);
    float cc[3]={(li*1.02f*ph*1.55f+am*.80f),(li*.93f*ph*1.55f+am*.95f),(li*.82f*ph*1.55f+am*1.18f)};for(int m=0;m<3;m++)C[m]+=T*e*(cc[m]*fg+sky[m]*(1-fg));T*=1-e;}}
  for(int m=0;m<3;m++){float q=(C[m]+T*sky[m])*.62f;q=(q*(2.51f*q+.03f))/(q*(2.43f*q+.59f)+.14f);q=min(1.f,max(0.f,q));q=q<.0031308f?12.92f*q:1.055f*powf(q,1/2.4f)-.055f;o[(y*W+x)*3+m]=q*65535;}}
 fwrite(o.data(),2,o.size(),stdout);}}
