#pragma once
#include <bits/stdc++.h>
using namespace std;
using F=float;
const F pi=3.141592654,tau=2*pi;
F sq(F x){return x*x;} F sat(F x){return min(1.f,max(0.f,x));}
F ler(F x,F y,F p){return x+(y-x)*p;}
F sm(F a,F b,F x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
F fr(F x){return x-floorf(x);}
F rnd(unsigned n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;return (n&16777215)*(1.f/16777216);}
F sgnr(int j){return 2*rnd(j)-1;}
struct V{
 F x=0,y=0,z=0;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator-()const{return{-x,-y,-z};}
 V operator*(F b)const{return{x*b,y*b,z*b};}
 V operator/(F b)const{return (*this)*(1/b);}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 V& operator+=(V b){return *this=*this+b;}
 V& operator*=(F b){return *this=*this*b;}
 F operator|(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 F len()const{return sqrtf(*this|*this);}
 V unit()const{return *this/max(.00001f,len());}
 V ry(F a)const {F c=cosf(a),s=sinf(a);return{c*x+s*z,y,c*z-s*x};}
 V rx(F a)const {F c=cosf(a),s=sinf(a);return{x,c*y-s*z,c*z+s*y};}
 V rz(F a)const {F c=cosf(a),s=sinf(a);return{c*x-s*y,s*x+c*y,z};}
};
V mix(V a,V b,F m){return a+(b-a)*m;}
V black={},white={1,1,1},cream={1,.85,.64},cyan={.33,.93,1},gold={1,.52,.12},red={1,.19,.047},violet={.38,.42,1};
V spherepoint(F i,F n,F off=0){F y=1-2*(i+.5f)/n,r=sqrtf(max(0.f,1-y*y)),a=2.39996323f*i+off;return {r*cosf(a),y,r*sinf(a)};}
const int N=512; F nt[N*N];
F noise(F u,F v){
 int x=floorf(u),y=floorf(v);u-=x;v-=y;
 u*=u*(3-2*u);v*=v*(3-2*v);
 int a=(y&511)*512,b=((y+1)&511)*512,c=x&511,d=(x+1)&511;
 return ler(ler(nt[a+c],nt[a+d],u),ler(nt[b+c],nt[b+d],u),v);
}
int W,H,ix;F T,P,L,D,K,expo=1,focus=7,fstop=.04,offX,offY;
bool solar;
vector<V> pix,lo,bloom,buf;
vector<F> depth;vector<unsigned char> video;
int BW,BH;
struct Rect{int x0,x1,y0,y1;};
Rect rect(F x,F y,F r,F ry=0){
 if(!ry)ry=r;return{max(0,int(x-r)),min(W,int(x+r+1)),max(0,int(y-ry)),min(H,int(y+ry+1))};
}
void ini(int width){
 W=width;H=W*16/9;BW=(W+3)/4;BH=(H+3)/4;
 for(int i=0;i<N*N;i++)nt[i]=rnd(i*713);
 pix.resize(W*H);depth.resize(W*H);lo.resize(BW*BH);
 bloom.resize(BW*BH);buf.resize(BW*BH);video.resize(3*W*H);
}
V eye,rr,uu,fw;
void cam(V e,V look,F fl=1.17f,F roll=0,F foc=-1,F lens=.048f,F rise=.475f){
 eye=e;fw=(look-e).unit();V right=fw.cross({0,1,0}).unit();
 rr=right*cosf(roll)+right.cross(fw)*sinf(roll);uu=rr.cross(fw);
 K=fl*W;offX=.5f*W;offY=H*rise;focus=foc<0?(look-eye).len():foc;fstop=lens;
}
V proj(V x){V v=x-eye;F z=v|fw;return{offX+K*(v|rr)/z,offY-K*(v|uu)/z,z};}
F blur(F z){return min(.17f,fstop*fabsf(1-focus/z))*W;}
void add(V a,F r,V c,F stretch=1){
 if(r<.3f)return;F rx=r*stretch;
 Rect R=rect(a.x,a.y,rx,r);F u=1/rx,v=1/r;
 for(int y=R.y0;y<R.y1;++y){F f=1-sq((y-a.y)*v);V* o=pix.data()+W*y;
 for(int x=R.x0;x<R.x1;++x){F m=max(0.f,f-sq((x-a.x)*u));o[x]+=c*(m*m*m);}}
}
void bokeh(V a,F r,V col,F alpha,F softness=.12f){
 if(r<.42f)return; Rect R=rect(a.x,a.y,r);F ir=1/r;
 for(int y=R.y0;y<R.y1;++y){F f=1-sq((y-a.y)*ir);int i=W*y;
 for(int x=R.x0;x<R.x1;++x){F m=f-sq((x-a.x)*ir);if(m<0)continue; pix[i+x]+=col*(sat(m/softness)*alpha*(.55f+.6f*sq(1-m)));}}
}
void star(V a,F r,V col,F strength){
 add(a,r*1.44,col*(.14f*strength));add(a,r*.48,col*(.44f*strength));add(a,r*.12,white*(1.35f*strength));
 add(a,max(.8f,r*.026f),col*(.68f*strength),48);add(a,r*.53,col*(.54f*strength),.031f);
}
void line(V a,V b,F r,V col,F alpha=1,bool asLight=false){
 F dx=b.x-a.x,dy=b.y-a.y,dd=dx*dx+dy*dy;
 int n=1+(int)(sqrtf(dd)/max(11.f,3.f*r));
 if(n>1){V v=(b-a)/n;for(int k=0;k<n;++k)line(a+v*k,a+v*(k+1),r,col,alpha,asLight);return;}
 Rect R=rect(.5f*(a.x+b.x),.5f*(a.y+b.y),r+1+.5f*fabsf(dx),r+1+.5f*fabsf(dy));
 F dv=1/max(.00001f,dd);
 for(int y=R.y0;y<R.y1;y++)for(int x=R.x0;x<R.x1;x++){
  F u=x-a.x,v=y-a.y,t=sat((u*dx+v*dy)*dv),h=sat(r+.5f-sqrtf(sq(u-t*dx)+sq(v-t*dy)));
  if(!h)continue; int j=y*W+x;
  if(asLight)pix[j]+=col*(alpha*h);else if(ler(a.z,b.z,t)<=depth[j]+.001f)pix[j]=mix(pix[j],col,h*alpha);
 }
}
void strand(V a,V b,F r,V col,F alpha=1){if(a.z>0&&b.z>0){line(a,b,max(.58f,r),col,alpha);}}
V sample(const vector<V>&o,F x,F y){
 x=min(max(0.f,x),BW-1.001f);y=min(max(0.f,y),BH-1.001f);int j=(int)y*BW+(int)x;
 return mix(mix(o[j],o[j+1],fr(x)),mix(o[j+BW],o[j+BW+1],fr(x)),fr(y));
}
template<class SH> void background(SH shader){
 fill(depth.begin(),depth.end(),1e7f);
 #pragma omp parallel for
 for(int y=0;y<BH;y++)for(int x=0;x<BW;x++)lo[y*BW+x]=shader(4.f*x/W-.5f,4.f*y/H);
 #pragma omp parallel for
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)pix[y*W+x]=sample(lo,.25f*x,.25f*y);
}
void sky(bool warm,F spin=0){
 F sunx=-.24f+sin(T*.32f)*.14f;
 background([=](F x,F y){
   F u=x+.5f,v=y+.04f*sinf(T*.35f);
   F mist=.5f*noise(u*4+T*.04f,v*4)+.33f*noise(u*8,v*10+T*.2f)+.17f*noise(u*24,v*26);
   F rr=x-sunx+.39f*y,mat=1/(1+9*rr*rr+sq(y*3-.72f));
   F s=(x+.76f)/(.66f+y)+.031f*spin;
   F ray=(.25f+noise(s*15-T*.056f,4)*.48f+.17f*noise(s*94+T*.1f,3)+.1f*noise(s*31,2));
   if(warm){
    F tor=(x*x+sq(1.78f*(y-.46f)));
    F glow=1/(1+tor*6);
    return V{.015,.018,.045}+V{.149,.044,.085}*(glow*2*mist)+V{.44,.17,.09}*(mat*mist*ray)+V{.09,.15,.26}*(noise(u*3+3,v*4-T*.07f)*sat(.55f+x));
   }
   V base=mix({.005,.039,.109},{.0,.39,.52},mat);
   return base*(.55f+mist*.8f)+V{.27,.74,.85}*(ray*ray*mat*1.28f)+V{.25,.096,.32}*(sq(u)*.65f*sm(.1,.8,y));
 });
}
void dust(int n,V a,F s=1,F k=1,int seed=101){
 for(int j=0;j<n;j++){
  int i=j+seed;F w=rnd(i*67),t=T*k;
  F x=fr(rnd(i+67)+.014f*sin(t*.47f+i)+t*(.014f*w-.005f)),y=fr(rnd(i+983)-.019f*t*(.3f+w)+.008f*sin(i+T*.51f));
  V v={x*W,y*H};F light=(.52f+.45f*cosf(i*13+t*1.6f));
  if(w>.90f){F r=W*(.004f+.028f*sq((w-.9f)*10))*s;bokeh(v,r,a,light*.105f,.55);add(v,r*2,a*(.04f*light));}
  else {F r=W*(.0008f+.0028f*w*w)*s;add(v,max(r,1.05f),a*(.71f*light));if(i%31==0)add(v,r*4,a*(.14f*light));}
 }
}
void smoothBuf(vector<V>&A,int radius,int stride,int n,int m){
 for(int j=0;j<m;j++){
   int offset=(stride==1?j*n:j);
   V q;
   for(int l=-radius;l<=radius;l++)q+=A[offset+stride*max(l,0)];
   for(int x=0;x<n;x++){
    buf[offset+x*stride]=q*(1.f/(2*radius+1));
    q+=A[offset+min(x+radius+1,n-1)*stride]-A[offset+max(0,x-radius)*stride];
   }
 }
 A.swap(buf);
}
void soften(int r){smoothBuf(bloom,r,1,BW,BH);smoothBuf(bloom,r,BW,BH,BW);}
F shoulder(F x){if(x<.73f)return x;F t=x-.73f;return .73f+.286f*t/(.286f+t);}
void post(F haze=.34f,F curtain=1){
 #pragma omp parallel for
 for(int y=0;y<BH;++y)for(int x=0;x<BW;++x){
  V q;
  for(int k=0;k<4;k++)for(int l=0;l<4;l++){V c=pix[min(H-1,y*4+k)*W+min(W-1,x*4+l)];F b=max(c.x,max(c.y,c.z));q+=c*(sat(1.26f*b-.57f));}
  bloom[y*BW+x]=q*.0625f;
 }
 soften(2);soften(2);lo=bloom;soften(max(4,W/74));soften(max(4,W/74));
 #pragma omp parallel for
 for(int y=0;y<H;y++){
  F v=sq(F(y)/H-.47f);
  for(int x=0;x<W;x++){
   int i=y*W+x;F u=sq(F(x)/W-.5f),vv=sat(1.09f-u*.83f-v*1.48f);
   V h=sample(bloom,x*.25f,y*.25f)+sample(lo,x*.25f,y*.25f)*.46f;
   V c=pix[i];
   if(x>0&&x<W-1){c.x=ler(c.x,pix[i+1].x,sat(u+v)*.91f);c.z=ler(c.z,pix[i-1].z,sat(u+v)*.93f);}
   c=(c+h*haze)*(expo*vv);
   F luma=(c.x*.26f+c.y*.66f+c.z*.08f);
   c=c*1.06f-white*(luma*.06f+.021f)+V{.014,.015,.03};
   F grain=(rnd((unsigned)i+unsigned(ix*73856093u))-.5f)*.017f;
   auto byte=[=](F v){return (unsigned char)(255.f*sat(curtain*(shoulder(max(0.f,v))+grain))+.5f);};
   video[i*3]=byte(c.x);video[i*3+1]=byte(c.y);video[i*3+2]=byte(c.z);
  }
 }
}
