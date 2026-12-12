import {atelier,PI,tau,sin,cos,frac,abs,round,min,max,floor,atan2,rnd,tint,mix,sm,step,sat,plane,proj} from './art.mjs';
const paper='#fff3dd',honey='#ffcc6e',verm='#ff6845',sky='#a9deee',ash='#d6c3b5',ink='#170f19';
const P={a:honey,w:paper,mute:ash,light:'#702e32',edge:'#843226',dust:'#f9c089',bg:['#140f19','#26131d','#100e19','#080c16'],
 mat:{red:['#800c22','#e44126','#ff9a46','#ffc388'],bone:['#745057','#dac0a2','#fff6d7','#fec677'],steel:['#102039','#436493','#c7e6ff','#66afff'],gold:['#7e290c','#ff9226','#ffe792','#ffae49']},
 mark:(x,y,c)=>{c.save();c.translate(x,y);c.strokeStyle=honey;c.lineWidth=2.6;for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,0,22,7,i*PI/3,0,tau);c.stroke()}c.restore()}};
export function illustration(st,tl){
 const {c,fade,group,linear,glow,ell,ring,arc,dot,path,line,rect,tx,label,arrow,halo,spark,orb,screen,motes,head,title,endcard,beat,cue,s,lit,save,canvas,cached}=atelier(st,tl,P);
 let t=0,p=0;
 function studio(){
  screen(t);
  const etch=cached('etch',()=>canvas(1080,1920,g=>{
   for(let i=0;i<52;i++){
    let r=400+i*11;
    g.beginPath();g.ellipse(511,846,r*1.047,r,-.4,.6,4.97);g.lineWidth=i%5===0?1.62:1;
    g.strokeStyle=tint(honey,.012+.049*(.5+.5*cos(i*.18)));g.stroke()
   }
   for(let j=0;j<1580;j++){
    let x=rnd(j+680)*1080,y=rnd(j+823)*1920;
    g.fillStyle=tint('#ffd59f',.02+.076*rnd(j+334));g.fillRect(x,y,1.5,1.5)
   }
  }));
  c.drawImage(etch,0,0);
  for(let i=0;i<3;i++)arc(522,886,617+43*i,t*.055+i*1.5,t*.055+.94+i*1.5,'#fcab6026',1.8);
  motes(t,66);
  const foot=cached('foot',()=>canvas(1080,480,g=>{
   glow(478,591,668,'#a44f32',.17,g);
   for(let i=0;i<25;i++){
    const pts=[];
    for(let j=0;j<100;j++){const x=j*11;pts.push([x,201+7*i+76*sin(x*.0043+i*.054)+.00009*(x-481)**2])}
    path(pts,null,tint(honey,.019+i*.0025),1.6,false,g)
   }
  }));c.drawImage(foot,0,1440)
 }
 function vesica(x,y,r,a=0,opacity=.8){
   fade(opacity,()=>{
    for(let i=0;i<4;i++){
     ring(x,y,r+7*i,tint(honey,i===0?.36:.10),i===0?1.8:1)
    }
    for(let i=0;i<108;i++){
      let v=i*tau/108+a;line(...plane(x,y,r+25,v),...plane(x,y,r+30+(i%9===0?14:i%3===0?7:0),v),tint(honey,i%9===0?.8:.35),1.65)
    }
   })
 }
 // A small volume of particles arranged in offset close-packed planes. It represents no nuclide.
 function kernel(x,y,r,n,phase,alpha=1,signal=0){
  if(r<=0)return;
  const pts=cached('lattice'+n,()=>{
   let q=[];
   for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)for(let d=-4;d<=4;d++){
     if((a+b+d)%2)continue;
     let z=a*a+b*b+d*d+.4*rnd(a*119+b*41+d);
     q.push([a,b,d,z])
   }
   q=q.sort((a,b)=>a[3]-b[3]).slice(0,n);
   let center=q.reduce((m,v)=>m.map((s,i)=>s+v[i]/n),[0,0,0]);
   const scale=Math.sqrt(q[n-1][3])+.73;
   return q.map(([a,b,d],i)=>[(a-center[0])/scale,(b-center[1])/scale,(d-center[2])/scale,.766/scale,(i*11%19)<8])
  });
  fade(alpha,()=>{
   let ordered=pts.map(([a,b,d,u,proton],i)=>{
    let f=.025*sin(t*2.2+i);
    let [X,Y,z,k]=proj(a+f,b+.019*sin(i*14+t),d,phase,.34*sin(phase*.64)+.15,5.8);
    return [x+X*r,y+Y*r,z,u*r*k,proton,i]
   }).sort((a,b)=>a[2]-b[2]);
   glow(x,y,r*1.5,'#ff6433',.28+signal*.21);
   for(let [X,Y,z,R,pos,i] of ordered){
    if(z<-.32&&abs(X-x)<r*.37&&abs(Y-y)<r*.37)continue;
    dot(X+.035*R,Y+.064*R,R*1.015,'#140815cc');
    orb(X,Y,R,pos?'red':'bone');
    if(z<.2)dot(X,Y,R,tint('#240718',.39*(.2-z)));
   }
  })
 }
 function trefoil(x,y,r){
   group(x,y,0,r,()=>{
     dot(0,0,1,linear(0,-1,0,1,['#ffdf6e','#ff9954','#f44726']));
     for(let i=0;i<3;i++){
      let a=i*tau/3;
      c.beginPath();c.arc(0,0,.914,a+PI+.015,a+PI+PI/3-.015);
      c.arc(0,0,.279,a+PI+PI/3-.015,a+PI+.015,true);c.closePath();c.fillStyle='#1a1016';c.fill()
     }
     dot(0,0,.19,'#1b1018');
     for(let j=0;j<90;j++){const b=-.98+j*.022;let x=Math.sqrt(1-b*b);line(-x,b,x,b,'#3009112e',.0036)}
   })
 }
 function orbit(x,y,r,a,u,col,width=2.7,h=.31){
   ell(x,y,r,r*h,null,col,width,a);
   let X=r*cos(u),Y=r*h*sin(u);
   return [x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a)]
 }
 function photon(x,y,dir,scale=1,rad=19){
   group(x,y,0,scale,()=>{
    const pts=[];for(let j=0;j<=66;j++){let f=j/66;pts.push([-dir*118*f,rad*sin(f*4*PI)*sin(PI*f)])}
    lit(g=>{path(pts,null,'#ffbd55',4,false,g);glow(0,0,55,'#ffab29',.66,g);dot(0,0,8,'#fffcd6',g)},.74)
   })
 }
 function intro(){
   let u=sm(t,0,1.66),f=sm(t,.19,1.65),sweep=sm(t,1.05,1.79),back=sm(t,2.26,3.23),pop=sm(t,1.64,2.01);
   let x=513,y=991-110*f,r=253+148*u;
   glow(x,y,685,'#eb4218',.66-.51*u);
   fade(1-sweep,()=>{
    vesica(x,y,r,-t*.16,.94);
    trefoil(x,y,r-14);
   });
   fade(1-sm(t,.51,.96),()=>title('0.7그램이 어떻게','화약 1만 5천 톤이 될까?','핵폭탄',honey,197));
   let sep=(1-back)*f;
   fade(sm(t,1.31,1.94)*(1-sm(t,2.30,3.12)),()=>{
     // Follow the energy as it leaves the centre. Keep the two tracks clear against a cool shadow.
     rect(0,0,1080,1920,0,linear(0,210,0,1550,['#0c1021bb','#060a16fe','#081021fe','#0b102199']));
     for(let k=0;k<8;k++)ell(x,859,361+32*k,182+19*k,null,tint('#5993bd',.27-.023*k),1.8,.24);
     for(let n of [-1,1]){
       for(let k=-5;k<=5;k++){
         const startY=864+k*15;
         const endY=864+n*(62+k*9)+k*15;
         const u=frac(t*1.3+.15*k);
         const len=180+54*sep;
         line(x+n*32,startY,x+n*len,endY,tint(honey,.25+.21*cos(k*.43)),3.2);
         dot(x+n*mix(32,len,u),mix(startY,endY,u),1.7+3.5*sin(PI*u),paper);
       }
       arrow(x+n*165,862+n*58-144,x+n*306,862+n*58-144,honey,5,19)
     }
   });
   fade(1-sm(t,.28,1.64),()=>{
     for(let i=0;i<3;i++){
       let a=PI/3*i-.27-t*.35,pt=orbit(x,y,315+u*90,a,t*2.3+i*1.9,'#fff5dca6',2.4,.34);
       if(pt[1]>=729)halo(...pt,37,iceTone,.42);
     }
   });
   if(f<.52)fade(1-sm(f,.12,.52),()=>kernel(x,y,91+97*f,44,t*.75));
   let a1=sm(f,.1,.46)*(1-sm(back,.47,.88));
   fade(a1,()=>{
    for(let n of [-1,1]){
     let X=x+n*(44+193*sep),Y=y+n*(10+58*sep);
     kernel(X,Y,114+(n<0?10:-10),n<0?24:18,n*.79+.38*t,1,.33);
     fade(1-back,()=>photon(X+n*148,Y-n*106,n,1.05))
    }
    for(let n of [-1,1])orb(x+n*84,y-n*193*sep,22,'bone');
   });
   fade(pop*(1-sm(back,.02,.45)),()=>{
    label('질량 차이',514,360,47,paper);
    tx('약 0.7 g',514,502,143,honey);
    tx('두 조각의 운동과 빛',514,1178,51,paper);
   });
   fade(sm(back,.42,1),()=>{
    label('같은 에너지의 크기',511,350,45,ash);
    tx('TNT 약 15,000 t',511,487,93,honey);
    vesica(511,876,263,-.1*t);
    for(let j=0;j<3;j++){let q=orbit(511,876,345,j*PI/3+.18*t,j*tau/3+t*1.1,'#f6be7ea7');halo(...q,32,iceTone,.43)}
    kernel(511,876,199,50,t*.35)
   })
 }
 const iceTone='#ffefb9';
 // Faceted paper crane. Fold creases stay locked to the wing tips.
 function crane(x,y,sz,ang,flap=0){
   group(x,y,ang,sz,()=>{
    const tip=[-345,-173+flap],ridge=[-78,-9],neck=[221,-191],beak=[297,-102],tail=[-323,54],base=[65,100],a=[70,-45],b=[-8,5],c0=[-46,50],wing=[88,-238-flap*.4];
    const face=(pts,p,q)=>path(pts,linear(pts[0][0],pts[0][1],pts[2][0],pts[2][1],[p,q]),'#fff7e67a',1.3);
    face([wing,b,a],'#fffdeb','#bd7d64');face([wing,[183,-66],a],'#fdaf7a','#ffcda1');
    face([tail,ridge,c0],'#fff9e9','#d79266');face([tail,c0,base],'#c7896e','#8b5650');
    face([neck,a,[128,34]],'#fff6d9','#de9669');face([neck,[128,34],[246,-176]],'#fce4bc','#f49f76');
    face([neck,[246,-176],beak],'#fff9e4','#f6bd82');face([[246,-176],[246,-137],beak],'#e49268','#ffce92');
    face([c0,a,base],'#e3a67c','#fff0c5');face([a,[128,34],base],'#fff9dc','#d89177');
    face([tip,ridge,b],'#ffd49e','#ffd9af');face([tip,b,c0],'#fffceb','#f6d7ae');
    face([tip,[-198,5],c0],'#eaaa84','#e4a071');
    face([b,a,c0],'#ffe6c6','#9d5c55');face([b,[-198,5],tip],'#fffae7','#ffe4bc');
    line(...tip,...b,'#fff6dd',2.3)
   })
 }
 function history(){
   let move=beat(t,3,-.08,.48),q=beat(t,4,-.05,.36);
   let x=510,y=871;
   head('히로시마',move<.36?'1945년 8월 6일':q<.4?'에너지를 비교하는 단위':'무엇과 무엇의 차이일까?','','역사적 추정');
   let sun=245-54*move;
   glow(x,y-75,425,'#c12821',.41);
   dot(x,y-75,sun,linear(0,592,0,1035,['#ff9250','#e6422a','#6f162c']));
   for(let j=0;j<46;j++){
    let u=(j-23)/23,w=sun*Math.sqrt(max(.001,1-u*u));line(x-w,y-75+sun*u,x+w,y-75+sun*u,'#44142562',1.3)
   }
   for(let i=0;i<17;i++){
    let f=frac(i/17+t*.032),h=22+f*65;
    ell(x,1089,76+f*448,h,null,tint(i%3===0?verm:honey,.43*(1-f)),1.9)
   }
   fade(1-sm(move,0,.5),()=>crane(529,864+sin(t*.8)*12,1.02,-.061+.044*sin(t*.51),13*sin(t*.91)));
   fade(sm(move,.5,1)*(1-sm(q,0,.41)),()=>{
    tx('TNT',510,753,66,paper);
    tx('15,000 t',510,881,139,paper);
    label('방출 에너지의 환산값',510,1180,39,honey)
   });
   fade(sm(q,.45,.92),()=>{
    tx('0.7 g',510,838,158,paper);
    label('비교의 기준은 어디일까?',510,1180,38,honey)
   })
 }
 function light(){
   const a=beat(t,5,.26,.71),u=cue(t,6,'양쪽',2.2),v=beat(t,7,.19,.71);
   head('아인슈타인의 사고 실험',u<.05?'빛을 내보내는 물체':'양쪽으로 같은 에너지를','','1905년');
   let x=512,y=846;
   vesica(x,y,251,t*.059,.61);
   for(let i=0;i<2;i++)ring(x,y,172+i*11,'#ffcd7152',2);
   dotsAxis(x,y);
   glow(x,y,345,'#ff8726',.39);
   let R=114-u*18;
   orb(x,y,R,'gold');
   for(let n of [-1,1]){
     fade(sm(u,0,.2),()=>{photon(x+n*(R+251*u),y,n,1.22);label('빛',x+n*320,y-102,39,honey)});
     fade(v,()=>arrow(x+181*n,y+89,x+39*n,y+89,sky,6,23))
   }
   fade(a*(1-sm(u,.01,.14)),()=>label('정지한 물체',510,1195,46,paper));
   fade(v,()=>label('반동은 서로 상쇄됩니다',510,1195,43,sky))
 }
 function dotsAxis(x,y){save(()=>{c.setLineDash([3,11]);line(x-429,y,x+429,y,'#fae1b78c',2.3);line(x,y-281,x,y+281,'#fae1b756',2.1)})}
 function scale(x,y,a,v){
   const r=86;
   const steel=linear(x-40,0,x+50,0,['#813d28','#efc991','#fff5d6','#aa6850','#673d3c']);
   rect(x-29,y-65,58,112,9,steel);
   rect(x-180,y+71,360,25,12,steel);
   path([[x-96,y+74],[x-57,y+3],[x+57,y+3],[x+96,y+74]],steel);
   rect(x-317,y-83,634,20,10,steel);
   dot(x,y,r+9,steel);dot(x,y,r,ink);
   for(let i=0;i<27;i++){let ang=PI*1.09+i*PI*.82/26;line(...plane(x,y,i%2?66:57,ang),...plane(x,y,73,ang),i<13?sky:honey,i%2?2:3)}
   const ang=-PI*.415-a*.62;
   fade(v,()=>{let a=-PI*.415;c.setLineDash([3,8]);line(x,y,...plane(x,y,74,a),'#fde2aeaf',3);c.setLineDash([])});
   line(x,y,...plane(x,y,64,ang),verm,6);dot(x,y,12,honey);
 }
 function weigh(){
   let a=cue(t,8,'에너지',1.55,.02),v=beat(t,9,-.1,.24),u=beat(t,9,.29,.87);
   head('저울에 올리는 범위',v<.48?'남은 물체만 잰다면':'상자 전체를 잰다면','','질량 차이 과장');
   let x=514,y=782;
   fade(v,()=>{
    rect(x-305,y-170,610,340,21,linear(x-305,0,x+304,0,['#93bed83d','#91deff09','#91deff26']),'#bceffa',4);
    rect(x-291,y-156,582,312,11,null,'#acd9ff72',2)
   });
   let lost=a*(1-v)+u;
   orb(x,y+(66+21*lost)*(1-v),102-21*lost,'gold');
   for(let n of [-1,1]){
    let d=(1-v)*(108+387*a)+v*(90+188*(1-abs(frac(u*1.48)*2-1)));
    fade((sm(a,0,.18)*(1-sm(a,.74,1))*(1-v)+sm(u,.01,.14)),()=>photon(x+n*d,y-3+(66+21*lost)*(1-v),n*(v>0&&frac(u*1.48)>.5?-1:1),.77));
   }
   scale(x,1036,a*(1-v),a*(1-v));
   label(v>.47?'물체와 빛을 합한 질량은 일정':a>.51?'빛이 나간 뒤 질량 감소':'빛을 내기 전',512,1200,40,v>.47?sky:honey)
 }
 function formula(){
   const z=beat(t,10,.09,.74),f=beat(t,11,.03,.68);
   head('질량과 에너지','빛의 속도를 두 번 곱합니다','','');
   let x=512,y=828;vesica(x,y,292,.053*t,.72);
   for(let i=0;i<3;i++){
     let pt=orbit(x,y,390+i*18,-.14+i*.14,t*(.43+.19*i)+i*2,'#ffce7440',1.7,.62+i*.02);
     if(pt[1]<720||pt[1]>920)halo(...pt,21,honey)
   }
   rect(104,723,816,209,0,linear(104,0,920,0,['#200f1500','#251520f7','#251520ff','#251520f7','#200f1500']));
   const q=sm(z,.56,1);
   fade(1-sm(q,0,.48),()=>{
    tx('Δm',mix(512,249,sm(z,0,.22)),831,101,paper,230);
    fade(sm(z,.19,.31),()=>tx('× c',524,831,101,honey,180));
    fade(sm(z,.28,.54),()=>tx('× c',753,831,101,honey,180))
   });
   fade(sm(q,.49,1),()=>{
    tx('E',244,830,143,honey,104);tx('=',371,830,96,ash,96);tx('Δm',548,830,121,paper,253);
    tx('c',742,830,128,honey,100);tx('2',806,776,69,honey,73);
   });
   label(f>.16?'c  ≈  3억 m/s':'Δm 은 줄어든 질량',512,1190,45,f>.16?honey:paper)
 }
 function inside(){
  const dive=beat(t,12,.2,.98),pop=beat(t,13,.2,.68);
  head('원자의 중심',dive<.5?'원자 안으로':'원자핵을 이루는 입자','','개념 모형 · 크기 과장');
  let x=514,y=844;
  fade(1-sm(dive,.21,.6),()=>{
    c.beginPath();c.rect(0,512,1080,722);c.clip();
    for(let j=0;j<6;j++){
     let a=j*PI/6+.12*t,span=(284+(j%2)*34)*(1+1.14*dive);
     let q=orbit(x,y,span,a,t*(1.7-.15*(j%3))+j*PI*.33,'#f1ca8979',2.5,.4);
     orb(...q,15,'steel');if(q[1]>528&&q[1]<1199)halo(...q,15,sky,.2)
    }
  });
  fade(dive*(1-pop),()=>vesica(x,y,278,.09*t));
  kernel(x,y,52+161*dive-44*pop,54,.26*t,1);
  if(pop>0)fade(pop,()=>{
    for(let i of [-1,1]){
      let xx=x+295*i,y1=y+73*sin(t*.73+i);
      line(x+134*i,y,xx,y1,'#ffe593bb',2);
      orb(xx,y1,58,i<0?'red':'bone');
      if(i<0){line(xx-13,y1,xx+13,y1,paper,5);line(xx,y1-13,xx,y1+13,paper,5)}
      label(i<0?'양성자':'중성자',xx,1116,43,i<0?'#ffa178':paper);
      label(i<0?'양전하':'전하 없음',xx,1189,31,ash)
    }
  });
 }
 function split(){
  const div=cue(t,14,'두 조각',2.18,-.36),u=beat(t,15,.08,.81);
  head('핵분열',u<.2?'하나의 핵에서 두 조각으로':'더 단단히 묶인 입자들','','입자 모형 · 시간축 없음');
  let x=515,y=828;
  fade(1-sm(div,.24,.64),()=>{vesica(x,y,246,t*.06);kernel(x,y,182,60,t*.19)});
  fade(sm(div,.08,.52),()=>{
    for(let i of [-1,1]){
     let b=div,X=x+i*(72+163*b),Y=y+i*40*b,R=(i<0?150:127);
     if(u>.01)fade(u,()=>{
       for(let j=0;j<3;j++)ring(X,Y,R+16+42*(1-u)+j*8,tint(honey,.72-.21*j),2.5);
     });
     kernel(X,Y,R*(1+.12*(1-u)),i<0?32:26,t*.22*i);
     const a=-PI/2+.32+(i>0?PI:0);
     let z=plane(x,y,33+240*b,a);
     orb(...z,30,'bone')
    }
   });
  fade(sm(div,.68,1)*(1-sm(u,0,.3)),()=>{
    line(422,1110,372,1164,ash,2);label('중성자',280,1172,38,paper)
  });
  fade(sm(u,.33,.88),()=>label('입자 하나당 결합 에너지 증가',512,1191,39,honey))
 }
 function bind(){
   const settle=beat(t,16,.08,.9),weigh=beat(t,17,.01,.74);
   head('결합과 에너지',weigh>.32?'각각의 질량을 더해 보면':'결합이 강해지면','','상대적 차이 과장');
   const y1=791,Y=791+196*settle;
   tx('반응 전',262,592,40,ash);tx('반응 후',755,592,40,ash);
   for(let j=0;j<11;j++){let y=676+42*j;line(94,y,923,y,'#e5af7b1d',1.2)}
   for(let j=0;j<2;j++){
    let x=j?755:262,y=j?Y:y1,col=j?honey:sky;
    rect(x-157,y,314,1120-y,4,linear(0,y,0,1120,[tint(col,.48),tint(col,.04)]));
    line(x-156,y,x+156,y,col,5);
    for(let k=0;k<7;k++){let v=(k+1)/8;line(x-154,mix(y,1120,v),x+153,mix(y,1120,v),tint(col,.21),1.6)}
   }
   kernel(263,y1-83,72,38,t*.22);
   for(let i of [-1,1]){kernel(755+66*i,Y-74,i<0?54:46,i*t*.25<0?18:16,i*t*.29);orb(755+i*18,Y-144,13,'bone')}
   fade(settle,()=>{
      save(()=>{c.setLineDash([8,7]);line(417,y1,610,y1,'#f8ddba8c',2.5);line(462,Y,598,Y,'#f8ddba8c',2.5)});
      arrow(503,y1+11,503,Y-10,verm,6,20);
      halo(503,Y-19,22,honey,.35)
   });
   label(weigh<.32?'내부 에너지가 낮아집니다':'반응 후의 정지 질량 합이 더 작습니다',510,1190,42,paper)
 }
 function motion(){
  const u=cue(t,18,'두 조각',2.25,-1.1),b=beat(t,19,.02,.75),x=512,y=834;
  head('운동 에너지',b<.13?'질량 차이는 어디로 갈까?':'움직임이 주변으로 퍼집니다','','모식도');
  for(let i=0;i<93;i++){
   let j=i%11,k=floor(i/11);
   let xx=55+94*j+(k%2)*45,yy=556+k*67;
   if(abs(xx-x)<318&&abs(yy-y)<156)continue;
   const d=Math.hypot(abs(xx-x)-250,yy-y),w=sm(b*560,d-96,d+78);
   let a=t*1.6+i*3.91+b*(17+i%3);
   let X=xx+(4+16*w)*sin(a),Y=yy+(4+18*w)*cos(a*1.13);
   fade(.46+.47*w,()=>{
    if(w>.4)glow(X,Y,40,verm,.35*w);
    orb(X,Y,13+rnd(i)*8,'steel');
    fade(w,()=>orb(X,Y,13+rnd(i)*8,'gold'))
   })
  }
  for(let i of [-1,1]){
    let X=x+i*(81+154*u+30*b),Y=y+i*29*u,z=1-b*.8;
    fade(u*z,()=>{
     for(let j=0;j<5;j++){
      const v=frac(t*1.03+j*.202),R=Y-58+29*j;
      line(x+i*12,R,X,R,tint(honey,.26),1.8);
      halo(mix(x+i*12,X,v),R,13*sin(PI*v),honey,.52)
     }
    });
    kernel(X,Y,92-26*b,i<0?23:18,i*.21*t,1);
    if(b<.5)fade(1-2*b,()=>arrow(X+34*i,Y-142,X+i*127,Y-142,honey,5,17))
  }
  label(b<.5?'두 조각이 빠르게 멀어집니다':'주변 입자의 불규칙한 운동 증가',510,1191,40,b<.5?paper:honey)
 }
 function account(){
   const a=beat(t,20,.32,.84),u=beat(t,21,.04,.81),d=beat(t,22,.0,.69);
   head('히로시마의 추정치',d>.2?'작은 차이를 모두 더하면':'빛의 속도로 두 번 나누면','','근삿값');
   const x=513;
   fade(1-sm(d,.05,.58),()=>{
    tx('TNT 15,000 t',x,610,71,paper);
    fade(a,()=>{
     line(187,698,839,698,'#ffce7b66',1.8);
     tx('약 63조 J',x,792,105,honey);
    });
    fade(sm(u,0,.22),()=>{tx('÷ c',419,937,54,sky);fade(sm(u,.21,.5),()=>tx('÷ c',598,937,54,sky))});
    fade(sm(u,.48,.94),()=>tx('약 0.7 g',x,1103,122,paper));
   });
   fade(sm(d,.48,.94),()=>{
     vesica(x,841,262,.065*t,.65);
     for(let j=0;j<146;j++){
      let a=j*2.39996+t*.12,r=193+frac(j*.618-t*.2)*175;
      let X=x+r*cos(a),Y=846+r*.86*sin(a);
      dot(X,Y,rnd(22+j)*3.6+1.3,tint(j%3?honey:paper,.45+.41*sin(t+j)**2))
     }
     tx('약 0.7 g',x,808,116,honey);
     label('질량 차이의 합',x,934,45,paper)
   })
 }
 function close(){
   let x=515,y=695;
   for(let j=0;j<3;j++){let q=orbit(x,y,299,j*.23-.21,t*.95+j*2.2,tint(honey,.4),2,.46);halo(...q,23,honey,.35)}
   kernel(324,y,82,28,t*.26);kernel(706,y,74,21,-t*.26);
   label('질량과 에너지',514,365,41,honey);
   tx('E = Δm c²',514,502,106,paper);
   endcard('작은 질량 차이에','빛의 속도를 두 번 곱합니다')
 }
 const scenes={hook:intro,history,light,weigh,formula,inside,split,bind,motion,account,close};
 return (time,id,u,local)=>{t=time;p=u;studio();scenes[id]()}
}
