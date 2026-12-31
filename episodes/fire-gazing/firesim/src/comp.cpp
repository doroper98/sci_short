// 합성: 바닥판(불빛 기저) + 불꽃 광선 행진 + 불똥 → 톤 → rgb48le 표준출력
// comp plate.bin simdir spk.bin events.txt f0 f1 exposure [mode] > raw
#include "vol.h"
#include <array>
static float vn1(float x,int s){int i=floorf(x);x-=i;x=x*x*(3-2*x);auto h=[&](int n){uint32_t q=n*374761393u+s*668265263u;q=(q^(q>>13))*1274126177u;q^=q>>16;return (q&0xffff)/65535.f;};return h(i)*(1-x)+h(i+1)*x;}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int hd[8];if(fread(hd,4,8,f)!=8)return 1;int W=hd[0],H=hd[1],NL=hd[2],NE=hd[3];float cam[8];if(fread(cam,4,8,f)!=8)return 1;vector<float> lp(NL*3);if(fread(lp.data(),4,NL*3,f)==0)return 1;size_t NP=(size_t)W*H;vector<float> pos(NP*4);/*2x2 거리*/if(fread(pos.data(),4,NP*4,f)==0)return 1;int NB=1+NE+NL;vector<float> B((size_t)NB*NP*3);if(fread(B.data(),4,B.size(),f)!=B.size())return 1;fclose(f);
 Cam k;k.set(cam,cam+3,cam[6],W,H);float fnum=cam[7];(void)fnum;string dir=a[2];int f0=atoi(a[5]),f1=atoi(a[6]);float ex=atof(a[7]);bool raw=c>8&&a[8][0]=='f';
 struct Ev{float t,s,p[3],d[3];};vector<Ev>E;{FILE*e=fopen(a[4],"r");char b[512];while(e&&fgets(b,512,e)){Ev v;if(sscanf(b,"%f%f%f%f%f%f%f%f",&v.t,&v.s,v.p,v.p+1,v.p+2,v.d,v.d+1,v.d+2)==8)E.push_back(v);}if(e)fclose(e);}
 vector<vector<array<float,8>>> SP;{FILE*s=fopen(a[3],"rb");int n;if(s){if(fread(&n,4,1,s)==1){SP.resize(n);for(auto&q:SP){int m;if(fread(&m,4,1,s)!=1)break;q.resize(m);if(m&&fread(q.data(),32,m,s)==0)break;}}fclose(s);}}
 const char*sh=getenv("SHUT");float shut=sh?atof(sh):.010f;const char*amb_=getenv("AMB");float AMB=amb_?atof(amb_):.022f;const char*eg=getenv("EMB");float EMB=eg?atof(eg):1;const float GRN=getenv("GRAIN")?atof(getenv("GRAIN")):1.8f;const float LSIG=getenv("LSIG")?atof(getenv("LSIG")):.075f;const bool STARS=getenv("STARS");const float BLM=getenv("BLOOM")?atof(getenv("BLOOM")):1;const float FOGD=getenv("FOGD")?atof(getenv("FOGD")):2.7f;const char*lg_=getenv("LG");float LG=lg_?atof(lg_):4.f;
 vector<float> gr(NP);{vector<float> n0(NP);for(size_t i=0;i<NP;i++){uint32_t h=(uint32_t)i*2654435761u;float s=0;for(int j=0;j<4;j++){h^=h<<13;h^=h>>17;h^=h<<5;s+=(h&0xffff)/65535.f;}n0[i]=(s-2)*1.73f;}for(int y=0;y<H;y++)for(int x=0;x<W;x++){float s=0,q=0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float g=expf(-.7f*(i*i+j*j));s+=g*n0[(size_t)min(max(y+j,0),H-1)*W+min(max(x+i,0),W-1)];q+=g*g;}gr[(size_t)y*W+x]=s/sqrtf(q);}}
 vector<float> im(NP*3),fl(NP*3),bl;vector<uint16_t> o16(NP*3);
 for(int fr=f0;fr<f1;fr++){Vol v;char fn[512];snprintf(fn,512,"%s/f%05d.brk",dir.c_str(),fr);if(!v.load(fn)){fprintf(stderr,"no %s\n",fn);return 1;}float t=fr/30.f;
  // 불빛 세기: 셀 발광을 가까운 기저 등에 나눔
  vector<double> w(NL*3,0.);
  #pragma omp parallel
  {vector<double> lw(NL*3,0.);
   #pragma omp for schedule(dynamic,2)
   for(int bi=0;bi<v.bx*v.by*v.bz;bi++)if(v.act[bi]){int X=bi%v.bx,Y=bi/v.bx%v.by,K=bi/v.bx/v.by;double s[3]={0,0,0},cx=0,cy=0,cz=0,m=0;for(int z=0;z<8;z+=2)for(int y=0;y<8;y+=2)for(int x=0;x<8;x+=2){size_t q=((size_t)v.nx*((Y*8+y)+(size_t)v.ny*(K*8+z))+X*8+x)*2;if(v.d[q]<ZS*.6f)continue;float e[3],ab;emit(v.d[q],v.d[q+1],e,ab);for(int i=0;i<3;i++)s[i]+=e[i];m+=e[0];cx+=e[0]*(X*8+x+1);cy+=e[0]*(Y*8+y+1);cz+=e[0]*(K*8+z+1);}
    if(m<=0)continue;float p[3]={(float)(cx/m*v.dx+v.ox),(float)(cy/m*v.dx+v.oy),(float)(cz/m*v.dx)};float g[64],G=1e-9f;for(int l=0;l<NL;l++){float d=0;for(int i=0;i<3;i++)d+=(p[i]-lp[l*3+i])*(p[i]-lp[l*3+i]);g[l]=expf(-d/(2*LSIG*LSIG))+1e-6f/(d+.01f);G+=g[l];}
    float vol=8*v.dx*v.dx*v.dx*10/.796f;for(int l=0;l<NL;l++)for(int i=0;i<3;i++)lw[l*3+i]+=s[i]*vol*g[l]/G;}
   #pragma omp critical
   for(int i=0;i<NL*3;i++)w[i]+=lw[i];}
  vector<float> bw(NB*3);for(int i=0;i<3;i++)bw[i]=AMB;for(int e=0;e<NE;e++){float q=EMB*(.62f+.55f*vn1(t*.55f+e*3.3f,e+1)+.22f*vn1(t*2.6f+e,e+40));bw[(1+e)*3]=q;bw[(1+e)*3+1]=q*(.55f+.45f*q);bw[(1+e)*3+2]=q*(.4f+.6f*q);}for(int i=0;i<NL*3;i++)bw[(1+NE)*3+i]=w[i]*LG;
  #pragma omp parallel for schedule(static)
  for(int y=0;y<H;y++){float*o=&im[(size_t)y*W*3];memset(o,0,W*12);for(int b=0;b<NB;b++){const float*p=&B[((size_t)b*NP+(size_t)y*W)*3];float r=bw[b*3],g=bw[b*3+1],q=bw[b*3+2];for(int x=0;x<W;x++){o[x*3]+=p[x*3]*r;o[x*3+1]+=p[x*3+1]*g;o[x*3+2]+=p[x*3+2]*q;}}}
  #pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++)if(pos[((size_t)y*W+x)*4]>900){float dx=(x-.5f*W)/W,dy=(y-.62f*H)/H;float g=expf(-(dx*dx*3.2f+dy*dy*7.f));float*o=&im[((size_t)y*W+x)*3];o[0]=.0052f+.0105f*g;o[1]=.0054f+.0085f*g;o[2]=.0066f+.0080f*g;if(STARS&&y<.40f*H){int CX=x/46,CY=y/46;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){uint32_t h=(CX+a)*374761393u+(CY+b)*668265263u+77;h=(h^(h>>13))*1274126177u;h^=h>>16;if((h&255)>120)continue;float sx=(CX+a+((h>>8)&255)/255.f)*46,sy=(CY+b+((h>>16)&255)/255.f)*46,m=powf(((h>>24)&255)/255.f,5.f);float d=((x-sx)*(x-sx)+(y-sy)*(y-sy));float tw=1+.18f*sinf(t*(2+m*3)+h%100);float I=(.010f+.16f*m)*tw*expf(-d/(1.1f+1.3f*m))*min(1.f,(.40f*H-y)/(.12f*H));o[0]+=I*.92f;o[1]+=I*.95f;o[2]+=I*1.05f;}}}
  #pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float D=pos[((size_t)y*W+x)*4];if(D>FOGD&&D<900){float dx=(x-.5f*W)/W,dy=(y-.62f*H)/H;float g=expf(-(dx*dx*3.2f+dy*dy*7.f));float a=1-expf(-(D-FOGD)*.55f);float*o=&im[((size_t)y*W+x)*3];float s[3]={.0052f+.0105f*g,.0054f+.0085f*g,.0066f+.0080f*g};for(int m=0;m<3;m++)o[m]=o[m]*(1-a)+s[m]*a;}}
  // 불꽃
  int NT=shut>0?3:1;const float KA=ex*2.2f;static const float FG=getenv("FG")?atof(getenv("FG")):.55f;
  #pragma omp parallel for schedule(dynamic,2)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t q=(size_t)y*W+x;const float*D=&pos[q*4];float mn=min(min(D[0],D[1]),min(D[2],D[3])),mx=max(max(D[0],D[1]),max(D[2],D[3]));float s[3]={0,0,0},T=0;
   uint32_t h=x*374761393u+y*668265263u;h=(h^(h>>13))*1274126177u;h^=h>>16;float jit=(h&0xffff)/65536.f;
   if(mx-mn<.02f){march(v,k,x+.5f,y+.5f,D[0],jit,s,T);for(int i=0;i<3;i++)s[i]*=FG;}else{for(int m=0;m<4;m++){float u[3],R;march(v,k,x+.25f+.5f*(m&1),y+.25f+.5f*(m>>1),D[m],jit,u,R);for(int i=0;i<3;i++)u[i]*=FG;for(int i=0;i<3;i++){float z=im[q*3+i]*R+u[i];s[i]+=.25f*z/(1+KA*z);}}
    for(int i=0;i<3;i++)im[q*3+i]=s[i]/max(1e-3f,1-KA*s[i]);continue;}
   for(int i=0;i<3;i++){fl[q*3+i]=s[i];im[q*3+i]=im[q*3+i]*T+s[i];}}(void)NT;
  // 터지는 자리의 번쩍임
  for(auto&e:E){float d=t-e.t;if(d<-.017f||d>.16f)continue;float px,py,z;if(!k.proj(e.p,px,py,z))continue;float R=(.006f+.012f*e.s)/z*k.f*H*.5f;float A=e.s*2.2f*expf(-max(d,0.f)*24);int X=px,Y=py,r=R*3;for(int j=max(0,Y-r);j<=min(H-1,Y+r);j++)for(int i=max(0,X-r);i<=min(W-1,X+r);i++){float q=((i-px)*(i-px)+(j-py)*(j-py))/(R*R);size_t n=(size_t)j*W+i;if(pos[n*4]<z-.03f)continue;float g=A*expf(-q*1.6f);im[n*3]+=g*1.6f;im[n*3+1]+=g*.62f;im[n*3+2]+=g*.16f;}}
  // 불똥
  if(fr<(int)SP.size())for(auto&s:SP[fr]){float ax,ay,az,bx,by,bz;if(!k.proj(&s[0],ax,ay,az)||!k.proj(&s[3],bx,by,bz))continue;float r=max(1.35f*W/1080,s[7]*.0011f/az*k.f*H*.5f);float len=hypotf(bx-ax,by-ay);float col[3];bb.get(s[6],col);float area=max(len,.5f)*2*r;float I=s[7]*s[7]*1900.f*(W/1080.f)*(W/1080.f)/max(area,1.f)/4/(az*az/4);int n=max(2,(int)(len*1.5f));int X0=min(ax,bx)-3*r-1,X1=max(ax,bx)+3*r+1,Y0=min(ay,by)-3*r-1,Y1=max(ay,by)+3*r+1;(void)n;float dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy+1e-6f;for(int j=max(0,Y0);j<=min(H-1,Y1);j++)for(int i=max(0,X0);i<=min(W-1,X1);i++){size_t q=(size_t)j*W+i;if(pos[q*4]<az)continue;/*이어지는 토막끼리 겹쳐 밝아지지 않게 길이 방향으로 적분한다*/float L=sqrtf(L2),a=((i+.5f-ax)*dx+(j+.5f-ay)*dy)/L,b=((i+.5f-ax)*dy-(j+.5f-ay)*dx)/L;float g=I*expf(-b*b/(r*r))*.5f*(erff(a/r)-erff((a-L)/r));for(int m=0;m<3;m++){im[q*3+m]+=g*col[m];}}}
  // 밝은 곳 둘레의 옅은 번짐(렌즈): 1/8 축소 가우시안 두 겹
  int w8=W/8,h8=H/8;vector<float> s8((size_t)w8*h8*3,0.f),t8=s8,acc=s8;
  #pragma omp parallel for
  for(int y=0;y<h8;y++)for(int x=0;x<w8;x++)for(int m=0;m<3;m++){float s=0;for(int j=0;j<8;j++)for(int i=0;i<8;i++)s+=min(im[((size_t)(y*8+j)*W+x*8+i)*3+m],12.f);s8[((size_t)y*w8+x)*3+m]=s/64;}
  float sg[2]={W/1080.f*2.2f,W/1080.f*9.f},wt[2]={.050f*BLM,.030f*BLM};for(int p=0;p<2;p++){int r=ceilf(sg[p]*3);vector<float> kn(2*r+1);float s=0;for(int i=-r;i<=r;i++)s+=kn[i+r]=expf(-.5f*i*i/(sg[p]*sg[p]));for(auto&q:kn)q/=s;
   #pragma omp parallel for
   for(int y=0;y<h8;y++)for(int x=0;x<w8;x++)for(int m=0;m<3;m++){float q=0;for(int i=-r;i<=r;i++)q+=kn[i+r]*s8[((size_t)y*w8+min(max(x+i,0),w8-1))*3+m];t8[((size_t)y*w8+x)*3+m]=q;}
   #pragma omp parallel for
   for(int y=0;y<h8;y++)for(int x=0;x<w8;x++)for(int m=0;m<3;m++){float q=0;for(int i=-r;i<=r;i++)q+=kn[i+r]*t8[((size_t)min(max(y+i,0),h8-1)*w8+x)*3+m];acc[((size_t)y*w8+x)*3+m]+=q*wt[p];}}
  #pragma omp parallel for
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float gx=(x+.5f)/8-.5f,gy=(y+.5f)/8-.5f;gx=min(max(gx,0.f),w8-1.001f);gy=min(max(gy,0.f),h8-1.001f);int i=gx,j=gy;gx-=i;gy-=j;float o[3];for(int m=0;m<3;m++){float g=(acc[((size_t)j*w8+i)*3+m]*(1-gx)+acc[((size_t)j*w8+i+1)*3+m]*gx)*(1-gy)+(acc[((size_t)(j+1)*w8+i)*3+m]*(1-gx)+acc[((size_t)(j+1)*w8+i+1)*3+m]*gx)*gy;o[m]=(im[((size_t)y*W+x)*3+m]*(1-.08f*BLM)+g)*ex;}
   float l=(o[0]+o[1]+o[2])/3;for(int m=0;m<3;m++){float q=o[m]*.90f+l*.10f;q=(q*(2.51f*q+.03f))/(q*(2.43f*q+.59f)+.14f);q=min(max(q,0.f),1.f);q=q<.0031308f?12.92f*q:1.055f*powf(q,1/2.4f)-.055f;q+=gr[(size_t)y*W+x]*(GRN/255)*(1-.65f*q);o16[((size_t)y*W+x)*3+m]=(uint16_t)(min(max(q,0.f),1.f)*65535);}}
  fwrite(o16.data(),2,o16.size(),stdout);(void)raw;}
}
