import {atelier,tau,PI,sin,cos,frac,abs,round,floor,min,max,atan2,rnd,tint,mix,sm,sat,plane,proj} from './art.mjs';
const milk='#f3fcff',ice='#84f7ff',lemon='#e3ff7a',gold='#ffca63',sea='#75fcca',muted='#aed8e9',red='#ff846b';
const P={w:milk,a:ice,mute:muted,light:'#145ca5',edge:'#008db4',dust:'#97ffee',bg:['#061433','#06214a','#06122d','#020a1b'],
 mat:{na:['#962f10','#ff8c26','#ffe479','#ffdb6c'],cl:['#004554','#00bca9','#97ffca','#35efff'],o:['#7f1036','#ff4356','#ff9d83','#fea365'],h:['#4363a3','#b4e7ff','#f9ffff','#75edff']},
 mark:(x,y,c)=>{for(let i=0;i<4;i++){c.fillStyle=i%3?sea:gold;c.beginPath();c.arc(x+(i%2-.5)*17,y+(Math.floor(i/2)-.5)*17,i%3?7.4:5.8,0,tau);c.fill()}}};
export function illustration(st,tl){
 const A=atelier(st,tl,P),{c,fade,group,linear,glow,ell,ring,arc,dot,path,line,rect,tx,label,arrow,halo,spark,orb,screen,motes,head,title,endcard,beat,cue,s,lit,save,canvas,cached}=A;
 let t=0,p=0;
 function ocean(){
  screen(t);
  // Oblique shafts at the surface and a gently travelling caustic field along the margins.
  for(let i=0;i<13;i++){
   let x=-120+108*i+42*sin(i+0.24*t),w=22+140*rnd(i);
   path([[x,0],[x+w,0],[x-404+w*2.18,1160],[x-404,1160]],linear(x,0,x-430,1020,['#59f6ff0f','#3693ff00']))
  }
  for(let n=0;n<9;n++){
   let pts=[];for(let x=-10;x<=1110;x+=24)pts.push([x,110+4.8*n+29*sin(.008*x+.41*t+n*.12)+12*cos(x*.013-.46*t+n*.3)]);
   path(pts,null,tint(ice,.025+.005*n),1.5+3*(n===4),false)
  }
  motes(t,72);
  // Shallow focal plane. Diffuse caustics fall below the caption stage.
  const bokeh=cached('bottom',()=>canvas(1080,460,g=>{
   glow(1040,469,565,'#09639c',.39,g);glow(0,465,520,'#005f96',.27,g);
   for(let k=0;k<16;k++){
    const x=rnd(k+92)*1100,y=84+345*rnd(k+85),r=30+62*rnd(k+53);
    glow(x,y,r,'#43ccff',.04+.08*rnd(k+23),g);
    ell(x,y,r*.56,r*.56,null,'#76e7ff0d',1.5,0,g)
   }
   for(let n=0;n<18;n++){
     let pts=[];for(let j=0;j<=70;j++){let x=16*j;pts.push([x,359+n*6+42*cos(.006*x+n*.022)+16*sin(.015*x+n*.05)])}
     path(pts,null,tint('#69e6ff',.025+n*.002),1.2,false,g)
   }
  })); c.drawImage(bokeh,0,1462);
  
  for(let i=0;i<21;i++){
   let x= (i%2===0?78:998)+95*sin(i*8+t*.2), y=1770*frac(i*.618-t*(.013+.006*rnd(i))),r=2+17*rnd(i);
   fade(.18+.12*sin(i+t*.7),()=>{ring(x,y,r,'#96eefa',1.4);arc(x,y,r*.8,3.5,4.7,'#c2ffff',2.3);dot(x-r*.43,y-r*.46,r*.14,milk)})
  }
 }
 // A convex cubic crystal projected from three dimensions. Layered facets simulate internal terraces.
 function crystal(x,y,S,angle,b=.43,roll=-.14,glint=false){
  if(S<1)return;
  group(x,y,roll,S,()=>{
   let v=Array.from({length:8},(_,j)=>proj((j&1)-.5,((j>>1)&1)-.5,((j>>2)&1)-.5,angle,b,7));
   const faces=[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,3,7,6]].map((a,k)=>({q:a.map(i=>v[i]),z:a.reduce((s,i)=>s+v[i][2],0),k})).sort((a,b)=>a.z-b.z);
   for(let {q,k} of faces.slice(-3)){
    const center=q.reduce((o,w)=>[o[0]+w[0]/4,o[1]+w[1]/4],[0,0]);
    let color=k>=4?['#ffffff','#e4f8ff','#94dafa']:k<2?['#c5faff','#95d4ff','#4d92e3']:['#abedff','#4ca4e8','#3266bd'];
    let q0=q[0],q2=q[2];
    path(q,linear(q0[0],q0[1],q2[0],q2[1],color),'#eaffff',.014);
    if(S>42){
     for(let j=0;j<8;j++){
       const u=.95-j*.079,h=q.map(pt=>[mix(center[0],pt[0],u),mix(center[1],pt[1],u)]);
       path(h,j===0?'#49aeef1a':null,j%3?'#ffffff4a':'#1970a52f',.003+j*.00045)
     }
     for(let j=0;j<24;j++){
      let u=rnd(j+12),v=rnd(j+37),X=q[0][0]+(q[1][0]-q[0][0])*u+(q[3][0]-q[0][0])*v,Y=q[0][1]+(q[1][1]-q[0][1])*u+(q[3][1]-q[0][1])*v;
      ell(X,Y,.003+.015*rnd(j+122),.001+.006*rnd(j+74),'#ffffff7f',null,0,angle)
     }
     path([q0,q[1],[q2[0]*.32+q[1][0]*.68,q2[1]*.32+q[1][1]*.68],center],'#f4ffff2c');
    }
   }
  });
  if(glint)spark(x-.1*S,y-.58*S,S*(.1+.16*powPulse(t)),milk,.44)
 }
 function powPulse(v){return Math.pow(.5+.5*sin(3.2*v),4)}
 function ion(x,y,r,pos=true,charge=true){
  orb(x,y,r,pos?'na':'cl');
  if(charge&&r>=19){
   let col=pos?'#5d2a0b':'#003a4c',b=r*.32;line(x-b,y,x+b,y,col,r*.12);if(pos)line(x,y-b,x,y+b,col,r*.12)
  }
 }
 // Angle is the bisector pointing FROM oxygen TO the two H atoms. The H–O–H angle is 104.5°.
 function water(x,y,r,a,highlight=false){
   let h=[plane(x,y,1.18*r,a-.912),plane(x,y,1.18*r,a+.912)];
   for(let [X,Y] of h){line(x,y,X,Y,'#c8edff',.43*r);orb(X,Y,r*.635,'h')}
   orb(x,y,r,'o');
   if(highlight){let j=plane(x,y,.67*r,4.07);spark(...j,r*.29)}
 }
 function hydrate(x,y,r,pos,n=5,u=1,spin=0){
   let ws=[];
   for(let j=0;j<n;j++){
    let a=spin+j*tau/n+.052*sin(t*1.7+j*5),dist=r*((pos?1.76:2.1)+(1-u)*.78+.066*sin(2.1*t+j));
    let X=x+dist*cos(a), Y=y+dist*sin(a),rot=a+(pos?0:PI)+(!pos?(j%2?.62:-.62):.0)+.12*sin(t*3+j*4)+(1-u)*2;
    ws.push([X,Y,r*(pos?.47:.403),rot]);
    if(r>42&&u>.2)fade(.44*u,()=>{c.setLineDash([4,9]);line(...plane(x,y,r*.95,a),X,Y,pos?gold:ice,3);c.setLineDash([])})
   }
   ion(x,y,r,pos);for(let args of ws)water(...args)
 }
 function haze(n,alp=.34){
  fade(alp,()=>{for(let i=0;i<n;i++){
   let x=13+1070*rnd(i+341)+32*sin(t*.64+i*3.7),y=575+595*rnd(i+908)+32*cos(.8*t+i*.53);
   water(x,y,7+12*rnd(i),t*.63+i*2+.34*cos(i+t))
  }})
 }
 function planeWave(y,k,amp){
  let pts=[];for(let x=-20;x<1120;x+=10)pts.push([x,y+amp*(sin(x*.009+t*2.4+k)+.45*sin(x*.018-1.2*t+k*1.8))]);return pts
 }
 function beaker(X,Y,K,fill,grains=0,n=14,top=false){
  group(X,Y,0,K,()=>{
   const yl=228-414*fill;
   glow(0,0,425,'#0a94ce',.38);
   ell(0,243,338,36,'#00091b94');
   ell(0,238,297,35,null,'#89ffff65',5);
   c.beginPath();c.moveTo(-286,-252);c.lineTo(-283,184);c.quadraticCurveTo(-278,260,0,251);c.quadraticCurveTo(278,260,283,184);c.lineTo(286,-252);c.closePath();
   c.fillStyle=linear(-290,0,290,0,['#9bfcff60','#3e96ba10','#46a2e320','#92ecff0f','#bff7ff77']);c.fill();
   c.save();c.clip();
   let waterline=[[-284,yl]];for(let i=-280;i<=280;i+=7)waterline.push([i,yl+sin(t*2+i*.017)*3.4]);waterline.push([284,yl]);
   path([...waterline,[290,262],[-290,262]],linear(0,yl,0,240,['#61e3ffbd','#1bade39c','#0856b0cf','#387dddcc']));
   ell(0,yl,282,32,'#4df1ff40','#cdfbffbb',3);
   ell(0,yl+6,263,29,null,'#c7ffff5c',2);
   ell(0,207,272,35,'#0a419755','#98e5ff88',2);
   for(let i=0;i<26;i++)dot(-243+rnd(i)*481+7*sin(i+t),mix(198,yl+29,frac(t*.09+i*.629)),1+2.6*rnd(i+11),'#ceffff85');
   for(let i=0;i<Math.ceil(n);i++){
    let x=-215+432*frac(i*.618)+14*sin(i+t*1.05),y=mix(yl+45,176,rnd(i+34))+16*cos(i+t*.83);fade(sat(n-i),()=>ion(x,y,(i%2===0?10:14)*(.7+.4*rnd(i+7)),i%2===0,false))
   }
   for(let i=0;i<34;i++){
    let r=16+21*rnd(97+i),x=(rnd(32+i)-.5)*382, y=207-abs(1-x*x/45000)*rnd(i)*41;
    crystal(x,y,r*sat((grains-i/39)*7),.44+i*.1,.42,sin(i))
   }
   for(let x of [-260,-243,235,266]){let w=x===-260?18:6;rect(x,-236,w,421,w*.5,linear(0,-234,0,192,['#ffffff77','#ffffff14','#ffffff4f']))}
   c.restore();
   for(let i of [-1,1]){
     line(i*286,-254,i*283,186,'#c3faffbb',5);
     line(i*278,-232,i*275,185,'#82ebff86',2);
   }
   if(!top)for(let j=0;j<13;j++)line(219,-163+25*j,219-(j%3===0?53:26),-163+25*j,'#eefaff98',3.5);
   c.beginPath();c.moveTo(-283,184);c.quadraticCurveTo(-278,260,0,251);c.quadraticCurveTo(278,260,283,184);c.strokeStyle='#caffffa3';c.lineWidth=7;c.stroke();
   ell(0,-251,295,34,'#9af3ff0c','#b2f3ffbd',5);
   ell(0,-251,285,30,null,'#d2ffff86',3);
   spark(-233,-268,21+9*powPulse(t)); spark(226,222,15+11*powPulse(t+1))
  })
 }
 function hook(){
   let dive=sm(t,0,1.02),out=sm(t,2.22,3.67),d=dive*(1-out),z=sm(t,0,1.36),w=sm(t,1.58,1.97);
   glow(501,962,638,'#009cfa',.48);
   fade(1-sm(t,.77,1.38),()=>title('소금은 어떻게 녹고,','물 100 g에 왜 36 g까지만 녹을까?','용해',lemon,207));
   let y=941-261*d;
   path([...planeWave(y-23,1,17),[1130,1930],[-22,1930]],linear(0,y,0,1770,['#3ceeff8e','#188ce044','#0634ab03']));
   path([...planeWave(y+12,3,17),[1130,1930],[-22,1930]],linear(0,y,0,1450,['#3af4ff79','#0651c09e','#06265810']));
   for(let i=0;i<6;i++)path(planeWave(y-14+i*3,i*.18,16),null,tint(milk,i===0?.85:.14),i===0?5:2,false);
   for(let i=0;i<34;i++){
    let x=34+rnd(68+i)*1030,Y= y+22+frac(rnd(12+i)-.21*t)*350,r=3+13*rnd(i);ring(x,Y,r,'#cdffff79',1.6);dot(x-r*.35,Y-r*.52,.22*r,milk);
   }
   for(let i=0;i<14;i++){
    let x=44+952*rnd(i+6),Y=728+frac(rnd(i)+t*.37)*490;
    fade((1-d)*(1-out)*.88,()=>crystal(x,Y,18+51*rnd(i+6),.67+i+t*.21,.39,i*.25))
   }
   let size=264*(1-.91*sm(t,.13,1.54)),cy=937+z*130;
   fade(1-sm(t,.86,1.38),()=>crystal(507,cy,size,.72+.58*t,.44,-.14+.21*t,true));
   for(let i=0;i<12;i++){
    let v=sm(t,.04+.05*i,.88+.08*i)*(1-out);
    if(v>.001){
     let a=i*tau/12+t*.10,X=512+((i%4-1.5)*203+33*sin(2*t+a*2.4)+51*(rnd(i+219)-.5))*v,Y=975+((floor(i/4)-1)*148+22*cos(i*13+t*2)+22*(rnd(i+32)-.5))*v;
     fade(v,()=>hydrate(X,Math.max(Y,y+84),(i%2?28:24)*(.65+.35*v),!(i%2),4,v,i+t*.32))
    }
   }
   fade(out,()=>{
    rect(0,663,1080,950,0,linear(0,663,0,1613,['#061d4000',[.23,'#06214afa'],[.53,'#061a37ff'],'#03173100']));
    beaker(512,934,.96,.7,.0,22);
   });
   fade(w,()=>{
     tx('물 100 g',518,358,59,milk);tx('약 36 g',518,506,148,lemon);
     label('20 °C',516,617,39,milk)
   });
 }
 function drop(){
   const u=beat(t,2,.12,.9),v=beat(t,3,.10,.85);
   head('소금물 한 방울','마른 자리에 남은 네모','', '증발 모형 · 100배속');
   let R=327-173*u-151*v;
   for(let j=0;j<6;j++)ell(510,864,370+13*j,259+9*j,null,tint('#a8eafe',.16-j*.016),2,-.18);
   fade(1-v,()=>{
     ell(511,858,R,R*.702,linear(0,602,0,1111,['#65e0ffa3','#056bc9b9','#062189bf','#06498abf','#5ad9ffb0']),'#a0f6ff',4,-.18);
     ell(510-R*.23,845-R*.36,R*.52,R*.094,'#ceffff65',null,1,-.48);
     ell(510-R*.37,850-R*.32,R*.22,R*.034,'#f3ffffdd',null,1,-.47);
     for(let j=0;j<17;j++){
      let a=j*2.4,rv=(.43+.43*rnd(j+1))*R;
      dot(511+rv*cos(a+t*.1),855+rv*.68*sin(a+t*.1),3+5*rnd(j+12),'#c8faff78')
     }
     for(let j=0;j<11;j++){
      let x=215+577*rnd(j+48),f=frac(t*.45+j*.618);
      fade(.55*sin(f*PI),()=>water(x+16*sin(6*f+j),720-185*f,10+rnd(j+1)*10,t+j))
     }
   });
   for(let j=0;j<26;j++){
    let a=2.399*j,rr=151+rnd(j+45)*188;
    let b=sm(u+v*.55,.12+.79*rnd(j),.41+.88*rnd(j));
    crystal(510+cos(a)*rr,844+sin(a)*rr*.73,b*(24+49*rnd(j+31)),.25+rnd(j)*.64,.33,j*.38)
   }
   crystal(508,862,185*sm(u+v,.94,1.9),.71-.21*v,.51,-.04-.18*v,true);
   fade(v,()=>label('다시 모인 소금 결정',517,1197,39,lemon))
 }
 function lattice(){
   let open=beat(t,4,0,.81),turn=beat(t,5,.08,.95),zoom=beat(t,6,.1,.82);
   head('결정 구조','한 칸마다 바뀌는 전하','', '입자 모형 · 시간축 없음');
   fade(1-sm(open,.28,.81),()=>crystal(509,837,361-20*open,.57+.33*open,.43,-.08,true));
   let rot=(.625+sin(t*.28)*.14-turn*.38)*(1-zoom)+.02*zoom,tilt=.39-.25*turn-.15*zoom, D=84+13*turn+12*zoom;
   const q=[];
   for(let j=0;j<64;j++){
    let x=j%4-1.5,y=((j>>2)%4)-1.5,z=(j>>4)-1.5,plus=((x+y+z+4.5)%2)===0;
    let [X,Y,Z,k]=proj(x*D,y*D,z*D,rot,tilt,1180);
    q.push([512+X,826+Y,Z,k,plus,z])
   }
   fade(sm(open,.29,.78),()=>q.sort((a,b)=>a[2]-b[2]).forEach(([x,y,z,k,pos,v])=>{
    let dim=(pos?1:.25+.75*sm(turn,.38,.64));
    fade((.8+.2*sm(z,-120,40))*(v<1?.97-.92*zoom:1)*mix(1,dim,sm(turn,0,.2)),()=>ion(x,y,k*D*(pos?.374:.531),pos,v>1&&open>.63))
   }));
   if(zoom>.01)fade(zoom,()=>{
    for(let i=0;i<3;i++){
      let x=516+(i-1)*128,y=1121;
      arrow(x-58,y,x-6,y,milk,3,11);arrow(x+58,y,x+6,y,milk,3,11)
    }
   });
   fade(beat(t,5,-.05,.21),()=>label('나트륨 이온  +',293,1192,41,gold));
   fade(beat(t,5,.4,.65),()=>label('염화 이온  −',733,1192,41,sea));
 }
 function molecule(){
   head('물 분자의 극성','한 분자 안의 두 방향','','입자 모형');
   const u=beat(t,7,.1,.93),v=beat(t,8,.15,.45),w=beat(t,8,.6,.84),a=PI/2+sin(t*.63)*.085,yy=785+6*sin(t*1.6);
   haze(40,.18);
   glow(514,762,334,'#ff5472',.22*u);glow(514,979,355,'#43dcff',.31*u);
   ell(514,841,328,289,null,'#acddff59',2);
   water(514,yy,175,a,true);
   fade(u,()=>{tx('δ−',514,yy+6,75,milk);for(let i of [-1,1]){
    let q=plane(514,yy,175*1.18,a+i*.912);tx('δ+',...q,51,'#173f73')
   }});
   fade(v,()=>{label('산소 · 약한 음전하',243,582,33,'#ffb69b');line(221,637,335,737,'#ffb69b',2);dot(335,737,5,'#ffd0b3')});
   fade(w,()=>{label('수소 · 약한 양전하',793,1096,33,ice);line(812,1048,771,1006,ice,2);dot(771,1006,5,ice)});
   label('분자 전체의 전하  0',510,1190,39,milk)
 }
 function orient(){
   let u=beat(t,9,.13,.88),v=beat(t,10,.08,.8);
   head('전기적 인력','어느 쪽이 가까워질까?','','입자 모형');
   haze(25,.23);
   let x=mix(508,294,sm(v,0,.65)),r=91-22*sm(v,0,.65);
   hydrate(x,837,r,true,5,u,t*.19);
   fade(u,()=>label('산소 쪽이 안으로',x,1172,39,gold));
   fade(sm(v,0,.6),()=>{hydrate(738,837,70,false,5,v,.5-t*.17);label('수소 쪽이 안으로',738,1172,39,sea)});
 }
 function peel(){
   let u=cue(t,11,'에너지',1.44,-.63),v=beat(t,12,.03,.88),w=beat(t,13,.02,.7);
   head('결정의 표면',w>.3?'이온을 감싸는 물':v>.16?'떨어진 이온을 붙잡다':'이웃을 떠나려면','','입자 모형');
   haze(28,.22);
   let base=968+32*w;
   for(let j=0;j<21;j++){
    let x=514+95*((j%7)-3),y=base+94*floor(j/7),pos=j%2===1;
    if(j===3)continue;ion(x,y, pos?39:52,pos,true)
   }
   let x=514+11*sin(t*1.6)*(u+v)/2,y=base-u*82-v*152;
   fade(1-sm(v,0,.34),()=>{
    for(let [X,Y] of [[419,base],[609,base],[514,base+94]]){
     c.setLineDash([6,6]);line(x,y,X,Y,gold,2.8);c.setLineDash([]);
    }
    arrow(625,842,625,744,lemon,5,17);
    label('에너지 필요',758,795,33,lemon)
   });
   let r=39+24*v;
   for(let j=0;j<5;j++){
    let aa=j*tau/5-.29+w*.7+.07*sin(t*1.5+j),a=aa+1.8*(1-v)+.1*sin(t*4+j);
    let B=plane(x,y,1.78*r,aa);
    let Y=mix(610+sin(t+j)*24+j%2*45,B[1],v),X=mix(147+j*180+cos(t+j)*13,B[0],v);
    if(v>.25)fade(v,()=>{c.setLineDash([4,8]);line(x,y,X,Y,ice,3);c.setLineDash([])});
    water(X,Y,r*.52,a)
   }
   ion(x,y,r,true);
   fade(sm(v,.62,.93)*(1-sm(w,0,.45)),()=>{label('에너지 방출',778,675,34,lemon);for(let i=0;i<3;i++)halo(x+193*cos(t+i*2.09),y+193*sin(t+i*2.09),18,lemon,.35)});
   fade(sm(w,.55,1),()=>{tx('수화',797,736,61,ice,187);line(685,737,719,737,ice,3);ring(x,y,167,ice,2.3)})
 }
 function spread(){
   const u=beat(t,14,.03,.96),v=beat(t,15,.02,.77);
   head('물속의 이온',v>.2?'처음에는 녹는 쪽이 우세':'흩어지면 늘어나는 경우의 수','','입자 모형');
   haze(56,.31);
   let pts=[[-292,-163],[-93,-190],[116,-143],[315,-147],[-359,31],[-155,-4],[55,25],[256,22],[-259,214],[-42,181],[132,210],[342,186]];
   for(let i=0;i<12;i++){
    let [X,Y]=pts[i],pos=!!((i+floor(i/4))%2);
    let e=sm(u,0,.78+.22*rnd(i)), x=514+mix((i%4-1.5)*95,X+29*sin(t*.91+i*5),e),y=838+mix((floor(i/4)-1)*95,Y+28*cos(t*.78+i*1.7),e);
    if(i===6&&v>.02){x=mix(x,514,v);y=mix(y,1155,v)}
    else if(v>0){y=mix(y,556+floor(i/4)*175+12*sin(i+t),v)}
    if(e<.5)ion(x,y,pos?38:52,pos);
    else if(i===6&&v>0.68)ion(x,y,mix(30,39,sm(v,.68,1)),pos);
    else hydrate(x,y,(pos?35:41)-6*e-5*v,pos,4,e,i+t*.36)
   }
   fade(v,()=>{
    for(let j=0;j<7;j++){if(j!==3) ion(514+(j-3)*95,1155,j%2?39:51,!!(j%2))}
    for(let j=0;j<3;j++){
     let x=[229,385,796][j],dt=sm(v,j*.08,.64+j*.17);
     arrow(x,1086,x,1086-dt*95,lemon,5,15)
    }
   })
 }
 function back(){
   let bal=beat(t,17,-.09,.64),satd=cue(t,18,'포화',.5,-.54);
   head('포화와 평형',bal>.52?'오가는 양이 같아지면':'다시 붙는 이온이 늘어납니다','','입자 모형');
   haze(34,.23);
   for(let i=0;i<12;i++){
    let x=151+144*(i%6)+26*sin(t*.69+i),y=554+75*floor(i/6)+8*sin(t+i);
    fade(.29+(.42+.16*bal)*sm(p,.003,.28),()=>ion(x,y,i%2?26:31,i%2))
   }
   for(let j=0;j<14;j++){
    if([1,5].includes(j))continue;
    ion(514+102*(j%7-3),973+102*floor(j/7),j%2?41:55,!!(j%2))
   }
   // Keep the site vacancies visible. The two trajectories become simultaneous at equilibrium.
   const phase=(t-(s(16)?.start||0)+.4)/3.0;
   for(let i=0;i<2;i++){
    let r=i===0?frac(phase):frac(phase-(1-bal)*.27),
        v=sm(r,.13,.82),a=sin(v*PI);
    let x=i===0?310:718,yy=i===0?mix(973,717,v):mix(717,973,v);
    let op=(i===0?1:mix(.42,1,bal))*(.46+.54*sm(r,0,.13)*(1-sm(r,.87,1)));
    fade(op,()=>{ion(x+22*a,yy,41,true)});
    let col=i===0?lemon:ice;
    arrow(x-70,i===0?900:751,x-70,i===0?751:900,col,6,20);
    label(i===0?'녹음':'붙음',x-142,825,34,col);
   }
   // Shift the words into a clear band, away from moving representations.
   if(bal<.5)label('농도가 높아집니다',517,1190,40,milk);
   else if(satd<.4)tx('녹는 양  =  다시 붙는 양',514,1190,43,lemon);
   else tx('포화 용액',514,1190,54,lemon)
 }
 function measure(add){
   let b=add?1:beat(t,19,.38,.76),q=add?1:beat(t,20,.28,.8),pour=add?cue(t,21,'백그램',1.98,-.46):0,gone=add?beat(t,22,.05,.88):0;
   head('20 °C에서의 용해도',add?'물을 더 넣으면':'물 100 g에 녹는 소금', '', '양의 비교');
   let fill=.414+.078*q+.367*pour;
   beaker(511,856,.94,fill,.9*q*(1-gone),18+gone*2);
   if(add){
    fade(sm(pour,0,.1)*(1-sm(pour,.79,1)),()=>{
     const y=856+.94*(228-414*fill);
     let k=.5+.5*sin(t*23);path([[701,518],[737,518],[685+k*4,y],[654,y]],linear(654,0,727,0,['#66c1ff66','#b7ffffc9','#54a6fa68']));
     for(let j=0;j<3;j++)ell(670,y+5,40+28*frac(t*1.1+j/3),6+10*frac(t*1.1+j/3),null,'#d4ffffa8',3)
    })
   }
   let v=round(100+100*pour);
   tx('물 '+v+' g',510,545,50,ice,445);
   if(!add&&q<.25){
     fade(b,()=>{tx('35.9 g',508,746,102,lemon);label('약 36 g까지 녹습니다',512,1188,41,milk)});
   }else{
    
    if(add&&gone>.95)tx('40 g 모두 용해',514,1187,49,lemon);
    else{
     fade(1-sm(gone,.08,.37),()=>{label('넣은 소금  40 g',300,1190,39,milk);label('남은 소금  약 4 g',733,1190,39,lemon)});
     if(add&&gone>.4)fade(sm(gone,.40,.61)*(1-sm(gone,.8,.95)),()=>label('남은 결정이 녹습니다',514,1190,42,lemon));
    }
    if(!add)tx('녹은 양  35.9 g',510,739,51,lemon);
   }
 }
 function close(){
   head('용해','움직임 속의 균형');
   fade(.85,()=>{hydrate(302,714,62,true,5,1,t*.2);hydrate(743,714,61,false,5,1,-.16*t)});
   arrow(474,690,554,690,milk,4,15);arrow(554,734,474,734,milk,4,15);
   endcard('녹는 양과 붙는 양이','같아지면 포화됩니다')
 }
 const scene={hook,drop,lattice,water:molecule,orient,peel,spread,return:back,limit:()=>measure(false),dilute:()=>measure(true),close};
 return (time,id,u,local)=>{
   t=time;p=u;ocean();scene[id]();
   if(id!=='hook'&&id!=='close'){
    const a=sm(local,0,.52);
    fade(1-a,()=>{let q=1180*a;path([[q-630,0],[q-335,0],[q+50,1919],[q-245,1919]],linear(q-590,0,q-300,0,['#57d8ff00','#5cecfb18','#7ef2ff00']))})
   }
 }
}
