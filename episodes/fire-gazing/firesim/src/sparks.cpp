// 불똥: 사건표 + 유체 속도장. 출력 spk.bin: 프레임마다 n, n*(x0..z0,x1..z1,T,크기)
#include "vol.h"
#include <random>
#include <array>
struct P{float x[3],v[3],T,r,life,age,seed;};
int main(int c,char**a){string dir=a[1];FILE*ef=fopen(a[2],"r");FILE*o=fopen(a[3],"wb");int N=atoi(a[4]);struct Ev{float t,s,p[3],d[3];};vector<Ev>E;char b[512];while(fgets(b,512,ef)){Ev e;if(sscanf(b,"%f%f%f%f%f%f%f%f",&e.t,&e.s,e.p,e.p+1,e.p+2,e.d,e.d+1,e.d+2)==8)E.push_back(e);}
 mt19937 g(5);auto U=[&](){return uniform_real_distribution<float>(0,1)(g);};auto NN=[&](){return normal_distribution<float>(0,1)(g);};vector<P>ps;fwrite(&N,4,1,o);FILE*lf=fopen((string(a[3])+".lum").c_str(),"w");const int SB=6;float dt=1/30.f/SB;size_t ei=0;
 for(int f=0;f<N;f++){Vol v;char fn[512];snprintf(fn,512,"%s/f%05d.brk",dir.c_str(),f);if(!v.load(fn)){fprintf(stderr,"no %s\n",fn);return 1;}
  double L=0;for(size_t q=0;q<v.d.size();q+=6)if(v.d[q]>ZS*.6f){float e3[3],ab;emit(v.d[q],v.d[q+1],e3,ab);L+=e3[0];}fprintf(lf,"%.5g\n",L*v.dx*v.dx*v.dx*3);
  if(U()<.30f){float r=.17f*sqrtf(U()),q=6.283f*U();P p{{r*cosf(q),r*sinf(q),.07f+.05f*U()},{.1f*NN(),.1f*NN(),.6f+.5f*U()},1250+150*U(),.35f+.35f*U(),.7f+1.3f*U(),0,U()*100};ps.push_back(p);}
  vector<array<float,8>> out;for(int s=0;s<SB;s++){float t=(f+s/(float)SB)/30;while(ei<E.size()&&E[ei].t<=t){auto&e=E[ei++];int n=e.s<.12f?0:(int)(1+e.s*7+e.s*e.s*12+U()*2);for(int i=0;i<n;i++){P p;float sp=(.7f+2.6f*e.s)*(.35f+.9f*U());float l=0;for(int k=0;k<3;k++){p.v[k]=e.d[k]+.55f*NN();l+=p.v[k]*p.v[k];}l=sp/sqrtf(l+1e-6f);for(int k=0;k<3;k++){p.v[k]*=l;p.x[k]=e.p[k]+e.d[k]*.006f;}p.v[2]+=.3f*sp;p.T=1330+250*U();p.r=.4f+.75f*U()*(.5f+e.s);p.life=.35f+1.5f*U()*U()+.4f*e.s;p.age=0;p.seed=U()*100;ps.push_back(p);}}
   for(auto&p:ps){float w[3];v.velo(p.x[0],p.x[1],p.x[2],w);float x0[3]={p.x[0],p.x[1],p.x[2]};float k=1-expf(-dt*(3.2f/p.r));for(int i=0;i<3;i++)p.v[i]+=(w[i]-p.v[i])*k;p.v[2]-=dt*9.8f*.35f*p.r;float wob=9*dt;p.v[0]+=wob*sinf(p.seed+p.age*23)*.35f;p.v[1]+=wob*cosf(p.seed*1.7f+p.age*19)*.35f;for(int i=0;i<3;i++)p.x[i]+=p.v[i]*dt;if(p.x[2]<.005f){p.x[2]=.005f;p.v[2]=fabsf(p.v[2])*.3f;p.v[0]*=.5f;p.v[1]*=.5f;}p.age+=dt;float q=p.age/p.life;float T=p.T*(1-.36f*q*q)-60*q;if(s<4)out.push_back({x0[0],x0[1],x0[2],p.x[0],p.x[1],p.x[2],T,p.r*(1-.5f*q)});}
   ps.erase(remove_if(ps.begin(),ps.end(),[](const P&p){return p.age>=p.life;}),ps.end());}
  int n=out.size();fwrite(&n,4,1,o);fwrite(out.data(),32,n,o);}
 fclose(o);fclose(lf);}
