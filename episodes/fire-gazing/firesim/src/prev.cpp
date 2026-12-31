#include "vol.h"
int main(int c,char**a){Vol v;v.load(a[1]);int W=atoi(a[3]),H=W*16/9;Cam k;float e[3]={0,-2.6f,.62f},t[3]={0,0,.62f};k.set(e,t,37,W,H);vector<uint8_t> im(W*H*3);float ex=c>4?atof(a[4]):1;
#pragma omp parallel for schedule(dynamic,4)
for(int y=0;y<H;y++)for(int x=0;x<W;x++){float o[3],T;march(v,k,x+.5f,y+.5f,1e3,.5f,o,T);float l=(o[0]+o[1]+o[2])/3;for(int i=0;i<3;i++){float q=(o[i]*.88f+l*.12f)*ex;q=(q*(2.51f*q+.03f))/(q*(2.43f*q+.59f)+.14f);q=min(1.f,q);im[(y*W+x)*3+i]=255*powf(q,1/2.2f);}}
FILE*f=fopen(a[2],"wb");fprintf(f,"P6 %d %d 255\n",W,H);fwrite(im.data(),1,im.size(),f);fclose(f);}
