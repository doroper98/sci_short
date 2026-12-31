// 찬 공기의 자취: 불꽃 둘레 단면에 놓은 표시 알갱이를 계산한 속도장으로 옮겨 화면 좌표로 적는다. tracer simdir 프레임수 fps out.json (화면 1080x1920, scene/pool.json 카메라)
#include "vol.h"
#include <random>
#include <deque>
#include <array>
struct P{float x[3];deque<array<float,2>> h;float age,life;};
#include <array>
int main(int c,char**a){string dir=a[1];int N=atoi(a[2]);float dt=1/atof(a[3]);FILE*o=fopen(a[4],"w");float eye[3]={0,-6.3,1.25},tg[3]={0,0,.585};Cam k;k.set(eye,tg,36,1080,1920);
 mt19937 g(3);auto U=[&](){return uniform_real_distribution<float>(0,1)(g);};vector<P>ps;auto seed=[&](P&p,bool first){float s=U()<.5?-1:1;p.x[0]=s*(.30f+.42f*U());p.x[1]=-.12f+.24f*U();p.x[2]=.03f+1.0f*powf(U(),1.4f);p.h.clear();p.life=.9f+1.1f*U();p.age=first?p.life*U():0;};
 ps.resize(46);for(auto&p:ps)seed(p,true);fprintf(o,"{\"f\":{");const int SB=2;
 for(int f=0;f<N;f++){Vol v;char fn[512];snprintf(fn,512,"%s/f%05d.brk",dir.c_str(),f);if(!v.load(fn)){fprintf(stderr,"no %s\n",fn);return 1;}
  for(auto&p:ps){for(int s=0;s<SB;s++){float w[3],m[3],w2[3];v.velo(p.x[0],p.x[1],p.x[2],w);for(int i=0;i<3;i++)m[i]=p.x[i]+w[i]*dt/SB*.5f;v.velo(m[0],m[1],m[2],w2);for(int i=0;i<3;i++)p.x[i]+=w2[i]*dt/SB;}p.age+=dt;float X,Y,z;k.proj(p.x,X,Y,z);p.h.push_front({X,Y});if(p.h.size()>22)p.h.pop_back();if(p.age>p.life||Y<430||p.x[2]<.005f)seed(p,false);}
  if(f%2==0){fprintf(o,"%s\"%d\":[",f?",":"",f);bool q=false;for(auto&p:ps){if(p.h.size()<5)continue;auto A=p.h[0],M=p.h[p.h.size()/2],B=p.h.back();float K=min(1.f,min(p.age/.15f,(p.life-p.age)/.2f));{float r=sqrtf(p.x[0]*p.x[0]+p.x[1]*p.x[1]);K*=min(1.f,max(0.f,(r-.13f)/.10f));}/*불꽃 속으로 들어간 뒤는 흐리게*/if(K<.02f)continue;fprintf(o,"%s[%.1f,%.1f,%.1f,%.1f,%.1f,%.1f,%.2f]",q?",":"",A[0],A[1],2*M[0]-.5f*(A[0]+B[0]),2*M[1]-.5f*(A[1]+B[1]),B[0],B[1],K);q=true;}fprintf(o,"]");}}
 fprintf(o,"}}\n");fclose(o);}
