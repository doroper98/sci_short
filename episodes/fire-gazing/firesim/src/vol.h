#pragma once
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <cstring>
#include <cstdint>
#include <omp.h>
using namespace std;
struct Vol{int nx=0,ny=0,nz=0;float dx=0,ox=0,oy=0;vector<float> d; // 교차 저장 Z,S
 vector<uint8_t> act;int bx,by,bz;vector<float> vel;int cx,cy,cz;
 bool load(const string&fn){FILE*f=fopen(fn.c_str(),"rb");if(!f)return false;int h[4];if(fread(h,4,4,f)!=4)return false;nx=h[0];ny=h[1];nz=h[2];if(fread(&dx,4,1,f)!=1)return false;ox=-.5f*nx*dx;oy=-.5f*ny*dx;bx=nx/8;by=ny/8;bz=nz/8;
  vector<uint8_t> a(bx*by*bz);if(fread(a.data(),1,a.size(),f)!=a.size())return false;d.assign((size_t)nx*ny*nz*2,0.f);vector<uint16_t> buf((size_t)h[3]*1024);if(fread(buf.data(),2,buf.size(),f)!=buf.size())return false;
  vector<int> idx(a.size(),-1);int n=0;for(size_t b=0;b<a.size();b++)if(a[b])idx[b]=n++;
  #pragma omp parallel for
  for(int b=0;b<(int)a.size();b++)if(idx[b]>=0){int X=b%bx,Y=b/bx%by,K=b/bx/by;const uint16_t*p=&buf[(size_t)idx[b]*1024];int m=0;for(int k=0;k<8;k++)for(int j=0;j<8;j++)for(int i=0;i<8;i++,m++){size_t q=((size_t)nx*((Y*8+j)+(size_t)ny*(K*8+k))+X*8+i)*2;d[q]=p[m]/65535.f;d[q+1]=p[512+m]/32767.5f;}}
  act=a; // 이웃까지 넓힘
  for(int b=0;b<(int)a.size();b++)if(a[b]){int X=b%bx,Y=b/bx%by,K=b/bx/by;for(int k=max(0,K-1);k<=min(bz-1,K+1);k++)for(int j=max(0,Y-1);j<=min(by-1,Y+1);j++)for(int i=max(0,X-1);i<=min(bx-1,X+1);i++)act[i+bx*(j+by*k)]=1;}
  cx=nx/4;cy=ny/4;cz=nz/4;vector<int16_t> v((size_t)cx*cy*cz*3);vel.assign(v.size(),0.f);if(fread(v.data(),2,v.size(),f)==v.size())for(size_t i=0;i<v.size();i++)vel[i]=v[i]/3000.f;fclose(f);return true;}
 // 이차 B-스플라인(27점) 표본: 매끈한 등치면
 inline void samp(float x,float y,float z,float&Z,float&S)const{ // 셀 단위(중심 = 정수+.5)
  x=min(max(x,1.01f),nx-1.02f);y=min(max(y,1.01f),ny-1.02f);z=min(max(z,1.01f),nz-1.02f);
  int i=(int)x,j=(int)y,k=(int)z;float a=x-i-.5f,b=y-j-.5f,c=z-k-.5f;
  float wx[3]={.5f*(.5f-a)*(.5f-a),.75f-a*a,.5f*(.5f+a)*(.5f+a)},wy[3]={.5f*(.5f-b)*(.5f-b),.75f-b*b,.5f*(.5f+b)*(.5f+b)},wz[3]={.5f*(.5f-c)*(.5f-c),.75f-c*c,.5f*(.5f+c)*(.5f+c)};
  float A=0,B=0;for(int K=0;K<3;K++)for(int J=0;J<3;J++){const float*p=&d[((size_t)nx*((j+J-1)+(size_t)ny*(k+K-1))+i-1)*2];float w=wz[K]*wy[J];A+=w*(wx[0]*p[0]+wx[1]*p[2]+wx[2]*p[4]);B+=w*(wx[0]*p[1]+wx[1]*p[3]+wx[2]*p[5]);}Z=A;S=B;}
 inline void velo(float X,float Y,float Zz,float*o)const{float x=(X-ox)/(4*dx)-.5f,y=(Y-oy)/(4*dx)-.5f,z=Zz/(4*dx)-.5f;o[0]=o[1]=o[2]=0;if(x<0||y<0||x>cx-1.01f||y>cy-1.01f||z>cz-1.01f)return;z=max(z,0.f);int i=x,j=y,k=z;x-=i;y-=j;z-=k;for(int e=0;e<8;e++){float w=((e&1)?x:1-x)*((e&2)?y:1-y)*((e&4)?z:1-z);const float*p=&vel[((size_t)cx*((j+((e>>1)&1))+(size_t)cy*(k+(e>>2)))+i+(e&1))*3];for(int m=0;m<3;m++)o[m]+=w*p[m];}}
};
static float g1(float x,float m,float a,float b){float t=(x-m)/(x<m?a:b);return expf(-.5f*t*t);}
struct BB{float t[256][3];BB(){for(int n=0;n<256;n++){float T=800+n*6.f;double X=0,Y=0,Z=0;for(float l=390;l<=780;l+=5){double p=pow(600./l,5)*(exp(1.43878e7/(600*1800.))-1)/(exp(1.43878e7/(l*T))-1);X+=p*(1.056*g1(l,599.8,37.9,31)+.362*g1(l,442,16,26.7)-.065*g1(l,501.1,20.4,26.2));Y+=p*(.821*g1(l,568.8,46.9,40.5)+.286*g1(l,530.9,16.3,31.1));Z+=p*(1.217*g1(l,437,11.8,36)+.681*g1(l,459,26,13.8));}
  X/=21.4;Y/=21.4;Z/=21.4;t[n][0]=max(0.,3.2406*X-1.5372*Y-.4986*Z);t[n][1]=max(0.,-.9689*X+1.8758*Y+.0415*Z);t[n][2]=max(0.,.0557*X-.204*Y+1.057*Z);}}
 inline void get(float T,float*o)const{float x=min(max((T-800)/6,0.f),254.9f);int i=x;x-=i;for(int c=0;c<3;c++)o[c]=t[i][c]*(1-x)+t[i+1][c]*x;}};
static const BB bb;
static const float ZS=.13f;
static inline float TexR(float Z){return Z<ZS?Z/ZS:max(0.f,(1-Z)/(1-ZS));}
// 한 점의 발광 계수(1/m)와 흡수: 그을음 흑체 + 밑동의 옅은 푸른빛
static inline void emit(float Z,float S,float*e,float&ab){
 float r=Z/ZS;float edge=min(max((r-.93f)/.16f,0.f),1.f);edge=edge*edge*(3-2*edge);
 float s=S*edge;float t=min(1.f,TexR(Z)*1.08f);float T=1130+640*t*t;float c[3];bb.get(T,c);float k=s*26.f;for(int i=0;i<3;i++)e[i]=c[i]*k;ab=s*2.2f;
 float bl=expf(-(r-1.f)*(r-1.f)/.012f)*max(0.f,1-S*4.f);e[0]+=.0030f*bl;e[1]+=.0065f*bl;e[2]+=.022f*bl;}
struct Cam{float e[3],R[3],U[3],F[3],f;int W,H; // f: 화면 세로 절반당 초점비
 void set(const float*eye,const float*tg,float fovv,int w,int h){W=w;H=h;float l=0;for(int i=0;i<3;i++){e[i]=eye[i];F[i]=tg[i]-eye[i];l+=F[i]*F[i];}l=1/sqrtf(l);for(int i=0;i<3;i++)F[i]*=l;R[0]=F[1];R[1]=-F[0];R[2]=0;l=1/sqrtf(R[0]*R[0]+R[1]*R[1]);R[0]*=l;R[1]*=l;U[0]=R[1]*F[2]-R[2]*F[1];U[1]=R[2]*F[0]-R[0]*F[2];U[2]=R[0]*F[1]-R[1]*F[0];f=1/tanf(fovv*.5f*M_PI/180);}
 inline void ray(float px,float py,float*d)const{float x=(2*px/W-1)*W/H/f,y=(1-2*py/H)/f;float l=0;for(int i=0;i<3;i++){d[i]=F[i]+x*R[i]+y*U[i];l+=d[i]*d[i];}l=1/sqrtf(l);for(int i=0;i<3;i++)d[i]*=l;}
 inline bool proj(const float*p,float&px,float&py,float&z)const{float q[3]={p[0]-e[0],p[1]-e[1],p[2]-e[2]};z=q[0]*F[0]+q[1]*F[1]+q[2]*F[2];if(z<.05f)return false;float x=(q[0]*R[0]+q[1]*R[1]+q[2]*R[2])/z*f,y=(q[0]*U[0]+q[1]*U[1]+q[2]*U[2])/z*f;px=(x*H/W+1)*.5f*W;py=(1-y)*.5f*H;return true;}};
// 광선 행진. dist = 가릴 물체까지 거리(없으면 큰 값)
static void march(const Vol&v,const Cam&c,float px,float py,float dist,float jit,float*out,float&Tr){float d[3];c.ray(px,py,d);float o[3]={(c.e[0]-v.ox)/v.dx,(c.e[1]-v.oy)/v.dx,c.e[2]/v.dx};float t0=0,t1=dist/v.dx;float hi[3]={(float)v.nx,(float)v.ny,(float)v.nz};for(int i=0;i<3;i++){float a=(0-o[i])/d[i],b=(hi[i]-o[i])/d[i];if(a>b)swap(a,b);t0=max(t0,a);t1=min(t1,b);}
 out[0]=out[1]=out[2]=0;Tr=1;if(t0>=t1)return;const float h=.55f;float t=t0+jit*h;/*마지막 조각은 물체 표면까지의 길이만큼만 더한다*/while(t<t1+h*.5f){float wt=min(1.f,(t1-t)/h+.5f);if(t>t1)t=t1;float x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t;int X=min(max((int)(x/8),0),v.bx-1),Y=min(max((int)(y/8),0),v.by-1),K=min(max((int)(z/8),0),v.bz-1);
  if(!v.act[X+v.bx*(Y+v.by*K)]){float e=1e9;int B[3]={X,Y,K};for(int i=0;i<3;i++){float w=d[i]>0?(B[i]+1)*8.f:B[i]*8.f;float s=(w-(o[i]+d[i]*t))/d[i];if(s>=0)e=min(e,s);}t+=max(e,0.f)+.02f;if(t>=t1)break;continue;}
  float Z,S;v.samp(x,y,z,Z,S);if(Z>ZS*.6f){float em[3],ab;emit(Z,S,em,ab);float l=h*wt*v.dx;float a=expf(-ab*l*10);for(int i=0;i<3;i++)out[i]+=Tr*em[i]*l*10;Tr*=a;}if(wt<1)break;t+=h;}}
