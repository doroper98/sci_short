void lake(){
 F sx=.18f*cosf(T*.3f),sy=.354f;
 background([&](F x,F y){
 F v=y-.462f,w=noise(x*7+T*.08f,y*48),q=noise(x*14+T*.2f,32/(.18f+fabsf(v)));
 bool water=v>0;
 if(water){x+=(q-.5f)*.21f;y=.46f-v*.65f+.05f*(w-.5f);}
 F r=sqrtf(sq(x-sx)+sq(1.78f*(y-sy)));
 V c=mix({.067,.06,.19},{.99,.343,.15},sm(.01,.454,y));
 c+=V{.51,.22,.13}*(w*.18f+softstep(5*r));
 c+=cream*(sm(.103,.098,r)*1.63f);
 for(int j=0;j<4;j++){
 F h=.35f+.033f*j-.116f*abs(x)*noise(x*6+j*9,3)-.017f*noise(x*21,j*4)-.006f*noise(x*90,j*11);
 c=mix(c,mix({.52,.194,.208},{.061,.035,.106},j*.29f),sm(h,h+.005f,y));}
 if(water)c=mix(c,V{.036,.054,.11},.37f+.54f*sm(0,.51,v)) + cream*(sq(softstep(9*(x-sx)))*sm(.51,.98,q)*1.45f);
 return c;});
 for(int i=0;i<134;i++){F x=sgnr(54+i)*.54f,y=rnd(i+7)*.41f;
 add({W*(.5f+x),H*(.47f+y)},W*.003f,cream*(softstep((x-sx)*7)*sq(sinf(T+i))*.64f),11);}
 F x=W*(.48f+.07f*sinf(.61f*T)),y=H*(.58f+.014f*sinf(1.8f*T)),r=W*(.48f+.19f*sm(0,7,T)-.12f*sm(7,12,T));
 if(T>80)r=W*(.65f-.38f*P);
 for(int j=0;j<8;j++){
 F u=fr(T*.34f+j*.125f);V prev;
 for(int i=0;i<=144;i++){
 F a=i*tau/144;V h={x+r*(u+.22f)*cosf(a),y+r*(.10f*u+.023f)*sinf(a)+2*sinf(13*a+T),1};
 if(i)line(prev,h,1,cream,.38f*(1-u));prev=h;}}
 auto face=[&](V a,V b,V c,V tint){
 for(int j=1;j>=0;j--){
 auto pr=[&](V p){p=p.ry(.36f*sinf(T*.43f)).rz(.039f*sinf(T*.91f));return V{x+r*p.x,y+(j?1:-1)*r*(p.y+.13f*p.z),2-p.z};};
 triangle(pr(a),pr(b),pr(c),[&](F u,F v,int X,int Y,int k){
 return tint*(.77f+.21f*u+.13f*noise(X*.57f,Y*.53f)+.09f*noise(X*.06f,Y*.06f))+cream*(.32f*sm(.015,0,min({u,v,1-u-v})));},j?.15f:1,!j);}};
 V h={.02,0,.06},a={-.24,.073,.03},b={.17,.093,.03},k={-.026,.20,0},tip={-.56,.29,0},wing={-.24,.55,.29},other={.28,.45,-.29},neck={.36,.46,0},bill={.48,.35,0};
 face(a,b,other,{1,.52,.29});face(a,k,tip,{1,.71,.44});face(h,k,tip,{1,.91,.74});face(k,b,neck,{1,.84,.58});face(h,b,neck,{1,.56,.30});face(neck,{.32,.39,.01},bill,{1,.73,.48});face(h,k,b,{.83,.32,.21});face(h,k,wing,{1,.65,.37});face(a,h,wing,{1,.9,.71});face(a,h,k,{1,.71,.49});
 dust(231,cream,.84,.6);
}
void atom(V p,F R,int count,F spin,F g){
 for(int i=0;i<count;i++){
 V q=spherepoint(i,count).ry(spin).rx(spin*.49f)*R;
 bead(q+p,R*(count>20?.331f:.465f),i%2?4:5,g,1,i);}
}
void sunfilm(string id){
 if(id=="crane"||id=="date"||id=="water"){lake();return;}
 sky(true);dust(940,cream,.77f,.87f);
 F a=.37f*sinf(T*.44f),b=.17f*cosf(T*.37f);
 cam(V{0,0,6.6f}.rx(-.23f+b).ry(a),{},1.1,.062f*sinf(.54f*T));
 if(T>=23.198f&&T<46.302f){
 F u=sm(27.9,30,T),e=sm(42.38,43.6,T);
 V c[8];
 for(int i=0;i<8;i++)c[i]=proj({i&1?1.84f:-1.84f,i&2?1.49f:-1.49f,i&4?1.51f:-1.51f});
 for(int i=0;i<8;i++)for(int j:{1,2,4})if(!(i&j)){
 V l=c[i],r=c[i+j];if(j!=1){l.y-=((i&1)?1:-1)*e*W*.21f;r.y-=((i&1)?1:-1)*e*W*.21f;}
 strand(l,r,W*.0023f,cyan,.84f);add(l,W*.034f,cyan*.51f);}
 glassPanel(c[0],c[1],c[3],c[2],cyan,a,.42);
 bead({},.64f-.079f*u,6,1.23f-u);flush();
 glassPanel(c[4],c[5],c[7],c[6],cyan,a,.38);
 for(int side:{-1,1})for(int j=0;j<6;j++){
 F p=(T-27.8f)*.58f-.038f*j;
 if(p<0)continue;
 F q=1-abs(fr(p*.5f)*2-1);
 F x=(.55f+1.24f*q)+e*(1.62f+max(0.f,T-43.6f));
 V pt=proj({x*side,.12f*sinf(12*p+j),.16f*cosf(11*p)});
 if(j==0)star(pt,.12f*W,cream,1.55f);
 add(pt,.086f*W,gold*.64f);
 for(int i=0;i<82;i++){
 F f=i/82.f;V h=proj({(x-.8f*f)*side,.104f*sinf(12*p+j-10*f),.16f*cosf(11*p)});
 add(h,W*.0068f,cream*((1-f)*.53f));}}
 if(T>=34.45){
 V ctr={W*.5f,H*.717f,.01};
 for(int i=-48;i<=48;i++){F t=i*.028f;V v={sinf(t),-cosf(t),0};strand(ctr+v*(W*.135f),ctr+v*(W*(i%6?.145f:.164f)),1.4,cream,.81f);}
 V v={sinf(.32f-e*.93f),-cosf(.32f-e*.93f),0};
 strand(ctr,ctr+v*(W*.138f),W*.003f,gold);star(ctr,W*.033f,cream,.91f);}
 }else if(T>=50.419f&&T<68.131f){
 F d=sm(54.5,57.8,T),travel=sm(63.25,67,T),dist=d*(1.18f+.92f*travel);
 if(d<.04f)atom({},.92f,38,T*.51f,.12f);
 else for(int i:{-1,1}){
 V p={i*dist,i*.57f*d,0};atom(p,.75f-.19f*d,18,T*.57f*i,.22f);
 bead({.45f*i,2.2f*i*d,.27},.18,5);
 for(int j=0;j<290;j++){
 F f=fr(j*.617f+T*.71f);
 V h=proj(p*f+V{0,.22f*sgnr(j+8),.44f*sgnr(j+29)});add(h,W*.006f,gold*(f*.5f));}
 add(proj(p),W*.37f,gold*.17f);}
 for(int i=0;i<520;i++){
 F j=rnd(411+i)*6.28f+T*.15f;F r=2.2f+rnd(i+77)*3.76f;
 V p={r*cosf(j),r*sinf(j),sgnr(i+900)*1.88f};bead(p,.062f,7,travel*.37,.61f);}
 flush();
 }else{
 bool hero=id=="ball";
 if(hero){bead({},.93f,6,.56f);flush();}
 F s=hero?1.26f:2.1f;
 for(int i=0;i<26;i++){
 F j=i*.525f+.211f*T;
 V x=V{1,0,0}.ry(j*.46f),y=V{0,1,0}.rx(.27f*sinf(i+T*.41f));
 arc3({},x,y,s+i*.013f,j,tau,i%3?gold:cyan,.31f,.73f);
 V tip=proj((x*cosf(j)+y*sinf(j))*(s+i*.013f));
 add(tip,W*.009f,cream);if(i%4==0)star(tip,W*.073f,cream,.93f);}
 for(int i=0;i<1800;i++){
 F a=rnd(i+84)*tau+T*(.14f+.087f*rnd(i+114)),r=s+.85f*sq(rnd(i+952));
 V p=proj({r*cosf(a),r*sinf(a),sgnr(368+i)*1.27f});
 add(p,W*(.0017f+.005f*rnd(731+i)),i%3?gold*.78f:cream*.72f);}
 }
 dust(240,gold,1.27f,.84f);
}
