#include "salt.h"
#if __has_include("light.h")
#include "light.h"
#else
void sunfilm(string s){sky(true);}
#endif
struct Cut {string name;F a,b;};
vector<Cut> cuts;
int main(int argc,char**argv){
 if(argc<6)return 2;
 string film=argv[1];solar=film=="light";
 int w=atoi(argv[2]);ini(w); ifstream marks(film+"/cuts");
 for(Cut c;marks>>c.name>>c.a>>c.b;)cuts.push_back(c);
 if(cuts.empty())return 3;
 int fps=atoi(argv[3]),start=atoi(argv[4]),end=atoi(argv[5]);
 if(end<0)end=int(ceil(cuts.back().b*fps));
 auto begin=chrono::steady_clock::now();
 for(int frame=start;frame<end;frame++){
  ix=frame;T=ix/F(fps);
  auto it=cuts.front();for(Cut &c:cuts)if(c.a<=T)it=c;
  L=T-it.a;D=it.b-it.a;P=sat(L/D);
  expo=1;
  if(solar)sunfilm(it.name);else dissolve(it.name);
  F curtain=sm(cuts.back().b+.04f,cuts.back().b-1.09f,T);
  post(solar?.39f:.32f,curtain);
  if(fwrite(video.data(),1,video.size(),stdout)!=video.size())return 5;
  if(frame%96==95||frame+1==end){
   double elapsed=chrono::duration<double>(chrono::steady_clock::now()-begin).count();
   cerr<<frame+1<<"/"<<end<<" "<<it.name<<"  "<<(frame-start+1)/elapsed<<" fps\n";
  }
 }
}
