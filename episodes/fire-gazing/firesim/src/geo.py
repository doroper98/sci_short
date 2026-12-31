"""장작·숯·돌·땅 모양을 수식으로 만든다(내려받은 모델 없음). 결과: scene/geo.npz (정점, 면, 색, 숯/불씨/재 지도)"""
import numpy as np, sys
rng=np.random.default_rng(7)
def h3(i,j,k,s):
    h=(i.astype(np.uint32)*np.uint32(374761393)+j.astype(np.uint32)*np.uint32(668265263)+k.astype(np.uint32)*np.uint32(2246822519)+np.uint32(s*1274126177&0xffffffff))
    h=(h^(h>>np.uint32(13)))*np.uint32(1274126177); h^=h>>np.uint32(16); h=(h^(h>>np.uint32(11)))*np.uint32(2654435761); return (h>>np.uint32(8)).astype(np.float32)/16777215.
def vn(p,s=0):
    f=np.floor(p); d=(p-f).astype(np.float32); i=f.astype(np.int64); d=d*d*d*(d*(d*6-15)+10); r=0
    for c in range(8):
        a,b,e=c&1,(c>>1)&1,c>>2
        w=(d[...,0] if a else 1-d[...,0])*(d[...,1] if b else 1-d[...,1])*(d[...,2] if e else 1-d[...,2])
        r=r+w*h3(i[...,0]+a,i[...,1]+b,i[...,2]+e,s)
    return r*2-1
def fbm(p,o=5,s=0,g=.5,l=2.03):
    r=0;a=1;t=0
    for n in range(o): r=r+a*vn(p,s+n*17); t+=a; a*=g; p=p*l+13.7
    return r/t
def ridge(p,o=4,s=0):
    r=0;a=1;t=0
    for n in range(o): r=r+a*(1-np.abs(vn(p,s+n*17))); t+=a; a*=.5; p=p*2.1+5.1
    return r/t
def worley(p,s=0,jit=.9):  # F1,F2, 칸 번호 난수
    f=np.floor(p); i=f.astype(np.int64); d=p-f; F1=np.full(p.shape[:-1],9.,np.float32);F2=F1.copy();idr=np.zeros_like(F1)
    for x in (-1,0,1):
        for y in (-1,0,1):
            for z in (-1,0,1):
                a,b,c=i[...,0]+x,i[...,1]+y,i[...,2]+z
                q=np.stack([x+.5+jit*(h3(a,b,c,s+1)-.5)-d[...,0],y+.5+jit*(h3(a,b,c,s+2)-.5)-d[...,1],z+.5+jit*(h3(a,b,c,s+3)-.5)-d[...,2]],-1)
                r=np.sqrt((q*q).sum(-1)); m=r<F1; F2=np.where(m,F1,np.minimum(F2,r)); idr=np.where(m,h3(a,b,c,s+4),idr); F1=np.where(m,r,F1)
    return F1,F2,idr
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
C=lambda *c:np.array(c,np.float32)
def srgb(h): v=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32); return np.where(v<.04045,v/12.92,((v+.055)/1.055)**2.4)
out=[]
def add(name,V,F,col,em,ash,rough=None): out.append((name,V.astype(np.float32),F.astype(np.int32),col.astype(np.float32),em.astype(np.float32),ash.astype(np.float32))); print(name,len(V))
def grid(nu,nv,wrap):
    a=np.arange(nu*nv).reshape(nu,nv); b=np.roll(a,-1,1) if wrap else a
    if wrap: q=np.stack([a[:-1],a[1:],b[1:],b[:-1]],-1)
    else: q=np.stack([a[:-1,:-1],a[1:,:-1],a[1:,1:],a[:-1,1:]],-1)
    return q.reshape(-1,4)
def log(row,NU=1000,NV=500,scale=1.):
    a=np.array(row[0:3]);b=np.array(row[3:6]);r0,r1,bc,bw=row[6:10];seed=int(row[10]);split=int(row[11])
    L=np.linalg.norm(b-a);d=(b-a)/L;up=np.array([0,0,1.]);sx=np.cross(d,up);sx/=np.linalg.norm(sx);sy=np.cross(sx,d)
    # 길이 방향: 양 끝에 마구리(단면) 고리 추가
    cap=90;u=np.concatenate([np.zeros(cap),np.linspace(0,1,NU-2*cap),np.ones(cap)]);rad=np.concatenate([np.linspace(0,1,cap,endpoint=False),np.ones(NU-2*cap),np.linspace(1,0,cap)])
    th=np.linspace(0,2*np.pi,NV,endpoint=False);U,T=np.meshgrid(u,th,indexing='ij');RR=np.repeat(rad[:,None],NV,1)
    isside=(RR>=1);r=r0+(r1-r0)*U; ct,st=np.cos(T),np.sin(T)
    s=U*L
    # 단면: 통나무는 살짝 찌그러진 원, 쪼갠 장작은 한쪽이 평평한 쐐기
    prof=1+.07*vn(np.stack([ct*1.3+seed*5,st*1.3,s*3],-1),seed)+.05*vn(np.stack([ct*2.6+seed*3,st*2.6,s*7],-1),seed+5)
    flat=np.zeros_like(U)
    if split:
        ang0=.7+seed;
        for off,dd in ((0,.30),(1.75,.42)):
            c=np.cos(T-ang0-off); lim=np.where(c>.05,dd/np.maximum(c,.05),9); k=ss(0,.16,prof-lim); prof=np.minimum(prof,lim)+.0*k; flat=np.maximum(flat,k)
    bend=.012*np.stack([vn(np.stack([U*1.7+seed,U*0,U*0],-1),seed+9),vn(np.stack([U*1.7,U*0+seed,U*0],-1),seed+10)],-1)
    R=r*prof
    P0=a+d*s[...,None]+sx*(R*RR*ct+bend[...,0])[...,None]+sy*(R*RR*st+bend[...,1])[...,None]
    # 표면 좌표: 결 방향(s)으로 길게
    arc=T*r0; q=np.stack([ct*r0*RR,st*r0*RR,s],-1)
    grain=np.stack([q[...,0]*95,q[...,1]*95,q[...,2]*9],-1)+seed*3.1
    w1=fbm(grain*.5,3,seed+20)
    fur=ridge(grain*np.array([.62,.62,.8])+w1[...,None]*.6,4,seed+30)       # 껍질 골
    plate=worley(np.stack([q[...,0]*70,q[...,1]*70,q[...,2]*22],-1)+w1[...,None]*.35+seed,seed+40)
    fibre=fbm(np.stack([q[...,0]*420,q[...,1]*420,q[...,2]*14],-1)+seed,4,seed+50)
    knot=fbm(q*26+seed*2,4,seed+60)
    # 숯: 불 가운데 가까울수록, 아래쪽일수록
    tt=(U-bc)/bw; nn=(sx*ct[...,None]+sy*st[...,None]); under=.5-.5*nn[...,2]; toC=-(nn*(P0*C(1,1,0))).sum(-1)/ (np.linalg.norm(P0[...,:2],axis=-1)+.05)
    heat=np.exp(-tt*tt*.75)*(1.0+.35*under+.30*toC)+.16*fbm(q*22+seed,4,seed+70)
    heat=heat+.62*np.exp(-(P0[...,0]**2+P0[...,1]**2)/.0110)*ss(.24,.34,P0[...,2])
    char=ss(.30,.62,heat); scorch=ss(.10,.42,heat)
    # 악어가죽 균열: 결 가로지르는 네모 칸
    cq=np.stack([q[...,0]*66,q[...,1]*66,q[...,2]*48],-1)+.55*np.stack([w1,knot,w1*0],-1)+seed*2.7
    F1,F2,idr=worley(cq,seed+80,.75); e1=F2-F1
    F1b,F2b,idb=worley(cq*2.7+4,seed+81,.85); e2=F2b-F1b
    crack=1-ss(.02,.22,e1); crack2=1-ss(.02,.25,e2); dome=np.sqrt(np.clip(e1,0,1))
    side=isside*(1-flat)
    dbark=(-.0058*(1-fur)*1.0-.0042*(1-ss(.03,.30,plate[1]-plate[0]))+.0016*fibre+.0010*knot)*side + flat*isside*(.0011*fibre+.0012*fbm(grain*.35,3,seed+90))
    dchar=-.0062*crack+.0030*dome-.0013*crack2*(1-crack)+.0008*fibre-.0035+.004*knot
    disp=dbark*(1-char)+dchar*char
    N=nn.copy(); capm=~isside
    # 마구리 단면: 나이테와 방사 균열
    rr=RR*r0; ring=np.sin(rr*2100*(1+.06*vn(np.stack([ct*2,st*2,rr*50],-1),seed+100))+3*vn(np.stack([RR*ct*2.5,RR*st*2.5,rr*0+seed],-1),seed+101))
    radc=ss(.78,.95,1-np.abs(vn(np.stack([ct*3.2,st*3.2,rr*0+seed+U*9],-1),seed+102))*2.2)*ss(.12,.5,RR)
    dcap=-.0055*radc+.0007*ring+.0012*fbm(np.stack([RR*ct*30,RR*st*30,U*0+seed],-1),4,seed+103)
    dcap=dcap*(1-char)+char*(-.0045*crack+.0024*dome-.0010*crack2)
    P=P0+N*(np.where(isside,disp,0)*ss(0,.012,np.minimum(s,L-s)+.004)*1.0)[...,None]
    edge=ss(.86,1,RR)*(~isside)
    P=P+np.where(U<.5,-1,1)[...,None]*d*(np.where(capm,dcap-.004*edge,0))[...,None]
    # 색
    barkA,barkB,barkC=srgb('6b5a48'),srgb('3b2e25'),srgb('8d8577'); tone=np.clip(.5+.6*knot,0,1)
    col=mix(mix(barkB*np.ones(U.shape+(3,)),barkA,ss(.35,.85,fur)),barkC,np.clip(ss(.55,.95,fur)*tone*.55,0,1))
    wood=mix(srgb('b98a58')*np.ones(U.shape+(3,)),srgb('8a5d36'),np.clip(.5+.75*fibre,0,1)); col=mix(col,wood,flat*isside)
    capc=mix(srgb('b88c5e')*np.ones(U.shape+(3,)),srgb('835a37'),np.clip(.5+.5*ring,0,1)*.7); capc=mix(capc,srgb('2b2019')*np.ones(U.shape+(3,)),np.clip(radc*.8+edge*.6,0,1)); col=np.where(capm[...,None],capc,col)
    col=mix(col,srgb('2a1c13')*np.ones(U.shape+(3,)),scorch*.85*(1-char)); cc=mix(srgb('171514')*np.ones(U.shape+(3,)),srgb('2b2826'),np.clip(idr*.7+.3*fibre,0,1)); col=mix(col,cc,char)
    # 재: 뜨겁고 위를 보는 곳, 칸 모서리에 옅게
    ash=char*ss(.50,1.0,heat)*np.clip(ss(.05,.55,fbm(q*60+seed,4,seed+110)+.45*nn[...,2]+.25*(1-e1)),0,1)*.62
    col=mix(col,srgb('a7a19a')*np.ones(U.shape+(3,)),ash)
    # 불씨: 아래·안쪽 균열에서 빛남
    hot=ss(.72,1.22,heat+.22*under+.20*fbm(q*17+seed*4,3,seed+120))
    em=hot*(np.clip(crack*1.0+crack2*.55*(1-crack),0,1)*.95+.10*ss(.9,1.3,heat+.2*under))*(1-.7*ash)*isside
    add(f'log{seed}',P.reshape(-1,3),grid(NU,NV,True),col.reshape(-1,3),em.reshape(-1),ash.reshape(-1))
rows=[[float(x) for x in l.split()] for l in open('scene/logs.txt') if l.strip() and l[0]!='#']
for r in rows: log(r) if r[6]>.025 else log(r,NU=800,NV=260)
def rock(c,r,seed,kind,n=150,squash=(1,1,.7)):
    # 정육면체 구
    fs=[];vs=[];base=0
    g=np.linspace(-1,1,n);A,B=np.meshgrid(np.tan(g*np.pi/4),np.tan(g*np.pi/4),indexing='ij');O=np.ones_like(A)
    for s in ((A,B,O),(B,A,-O),(O,A,B),(-O,B,A),(B,O,A),(A,-O,B)):
        p=np.stack(s,-1);p/=np.linalg.norm(p,axis=-1,keepdims=True);vs.append(p.reshape(-1,3));fs.append(grid(n,n,False)+base);base+=n*n
    p=np.concatenate(vs);rg=np.random.default_rng(seed)
    if kind=='coal':
        m=np.ones(len(p))*9
        p0=p;asp=np.array([1,rg.uniform(.62,.95),rg.uniform(.5,.8)]);p=p/((np.abs(p)**5).sum(1)**(1/5))[:,None]*asp
        for _ in range(7):
            nrm=rg.normal(size=3);nrm/=np.linalg.norm(nrm);k=(p@nrm);m=np.minimum(m,np.where(k>.05,rg.uniform(.66,1.)/np.maximum(k,.05),9))
        m=np.minimum(m,1.);q=p*m[:,None];F1,F2,idr=worley(q*2.6+seed,seed,.8);e=F2-F1;cr=1-ss(.02,.2,e);f2=fbm(q*9+seed,4,seed)
        q=q*(1-.10*cr+.03*f2+.05*fbm(q*3+seed,3,seed+1))[:,None]
        F1b,F2b,_=worley(q*7+seed,seed+7,.8);cr2=1-ss(.02,.25,F2b-F1b)
        return p0,q,fs,cr,cr2,f2,idr
    q=p*(1+.20*vn(p*1.1+seed,seed)+.12*fbm(p*2.2+seed,3,seed+1))[:,None]
    m=np.ones(len(p))
    for _ in range(6):
        nrm=rg.normal(size=3);nrm/=np.linalg.norm(nrm);k=q@nrm;lim=rg.uniform(.72,.98);q=q-nrm*np.maximum(k-lim,0)[:,None]*.85
    q=q*(1+.030*fbm(q*7+seed,5,seed+2)+.012*fbm(q*26+seed,3,seed+3))[:,None]
    return p,q,fs,None,None,fbm(q*5+seed,5,seed+4),fbm(q*17+seed,4,seed+5)
def rot(rg):
    a=rg.normal(size=4);a/=np.linalg.norm(a);w,x,y,z=a;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
# 숯 더미
rg=np.random.default_rng(3);VV=[];FF=[];CC=[];EE=[];AA=[];base=0
for i in range(760):
    R=.27*np.sqrt(rg.uniform());a=rg.uniform(0,2*np.pi);x,y=R*np.cos(a),R*np.sin(a);sz=(rg.uniform(.009,.027) if i<250 else rg.uniform(.0025,.0075))*(1.15-R/.6)
    z=.034*np.exp(-R*R/.034)-.013+sz*(.38 if i<150 or i>=250 else 1.1)+(rg.uniform(0,.018)*np.exp(-R*R/.02) if i<250 else 0);p,q,fs,cr,cr2,f2,idr=rock(None,1,100+i,'coal',n=9 if sz<.008 else 20 if sz<.014 else 34)
    M=rot(rg);P=(q@M.T)*sz*np.array([1,1,.8])+np.array([x,y,z]);N=(p@M.T);hotc=np.exp(-R*R/.026)*rg.uniform(.35,1.25)
    ash=np.clip(ss(-.1,.75,N[:,2]*.8+.6*f2+.15)*(.55+.5*R/.27),0,.92);em=np.clip(hotc*(cr*1.0+.6*cr2+.16*(1-N[:,2]))*(1-.72*ash),0,1.2)
    col=mix(srgb('191716')*np.ones((len(P),3)),srgb('aaa49d')*np.ones((len(P),3)),ash)
    VV.append(P);FF.append(np.concatenate(fs)+base);base+=len(P);CC.append(col);EE.append(em);AA.append(ash)
add('coals',np.concatenate(VV),np.concatenate(FF),np.concatenate(CC),np.concatenate(EE),np.concatenate(AA))
# 둘레 돌
n=11
for i in range(n):
    a=2*np.pi*(i+.5*rg.uniform(-.35,.35))/n+.28;R=rg.uniform(.50,.55);sz=rg.uniform(.075,.115)
    if np.sin(a)<-.72: sz*=.62   # 앞쪽은 낮게
    p,q,fs,_,_,f1,f2=rock(None,1,300+i,'stone',n=120);M=rot(rg);P=(q*np.array([1.15,1,.95]))@M.T*sz;P[:,2]*=.8;P+=np.array([R*np.cos(a),R*np.sin(a),sz*.42])
    base=[srgb('77716a'),srgb('6a5f55'),srgb('85807a')][i%3];col=mix(base*np.ones((len(P),3)),base*.42*np.ones((len(P),3)),np.clip(.5+1.0*f1,0,1));col=mix(col,srgb('b0aaa0')*np.ones((len(P),3)),np.clip(ss(.25,.6,f2)*.5,0,1))
    inn=-(P[:,0]*np.cos(a)+P[:,1]*np.sin(a))+R;soot=ss(-.01,.07,inn+.03*f1)*.7;col=mix(col,srgb('1b1816')*np.ones((len(P),3)),soot)
    add(f'stone{i}',P,np.concatenate(fs),col,np.zeros(len(P)),np.zeros(len(P)))
# 땅
def ground(n,ext,name,rin=0):
    g=np.linspace(-1,1,n);g=np.sign(g)*np.abs(g)**2.1*ext;X,Y=np.meshgrid(g,g,indexing='ij');R=np.hypot(X,Y);q=np.stack([X,Y,X*0],-1)
    F1,F2,idr=worley(np.stack([X*38,Y*38,X*0+.5],-1),500,.9);peb=np.where(idr>.80,np.clip(1-(F1/(.18+.30*np.clip((idr-.8)*5,0,1)))**2,0,1)**.6,0);G1,G2,idg=worley(np.stack([X*120,Y*120,X*0+.5],-1),501,.9);pe2=np.where(idg>.62,np.clip(1-(G1/.42)**2,0,1)**.6,0)
    f=fbm(q*7+3,6,502);f2=fbm(q*60,4,503);inside=1-ss(.36,.50,R+.05*f)
    Z=.020*f+.0035*f2+(.0065*peb+.0022*pe2)*(1-inside)+.034*np.exp(-R*R/.034)*inside-.006*inside+.0045*inside*fbm(q*45,6,504)+.0016*inside*fbm(q*190,4,508)-.010
    far=ss(.9,3,R);Z=Z+.10*far*vn(q*1.2,505)
    dirt=mix(srgb('5a4838')*np.ones(X.shape+(3,)),srgb('35291f')*np.ones(X.shape+(3,)),np.clip(.5+.9*f+.3*f2,0,1));dirt=mix(dirt,mix(srgb('7c7268')*np.ones(X.shape+(3,)),srgb('57493d')*np.ones(X.shape+(3,)),idr),peb*.9)
    ashc=mix(srgb('8e8983')*np.ones(X.shape+(3,)),srgb('3a3633')*np.ones(X.shape+(3,)),np.clip(.45+1.1*fbm(q*24,6,506)+.7*fbm(q*160,4,509),0,1));col=mix(dirt,ashc,inside)
    em=inside*np.exp(-R*R/.022)*ss(.15,.75,fbm(q*40,4,507)+.4)*.5
    add(name,np.stack([X,Y,Z],-1).reshape(-1,3),grid(n,n,False),col.reshape(-1,3),em.reshape(-1),inside.reshape(-1))
ground(1200,4.0,'ground')
d={}
for i,(n,V,F,c,e,a) in enumerate(out): d[f'{n}|V']=V;d[f'{n}|F']=F;d[f'{n}|C']=np.clip(c,0,1);d[f'{n}|E']=e;d[f'{n}|A']=a
np.savez('scene/geo.npz',**d)
