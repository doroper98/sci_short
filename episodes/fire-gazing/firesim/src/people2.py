"""불 곁에 앉은 사람들과 벽난로를 수식으로 만든다(내려받은 모델 없음). scene/people.npz, scene/hearth.npz"""
import numpy as np, re, os
from skimage.measure import marching_cubes
from scipy.ndimage import zoom
src=open('src/geo.py').read();exec(src[:src.index("rows=[[float")])   # 잡음·격자 함수만 빌린다
out.clear()
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def cone(p,a,b,ra,rb):
    a,b=np.array(a,np.float32),np.array(b,np.float32);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r,tilt=0):
    q=p-np.array(c,np.float32);ca,sa=np.cos(tilt),np.sin(tilt);q=np.stack([q[...,0]*ca-q[...,2]*sa,q[...,1],q[...,0]*sa+q[...,2]*ca],-1);r=np.array(r,np.float32);k=np.linalg.norm(q/r,axis=-1);m=np.linalg.norm(q/(r*r),axis=-1);return k*(k-1)/np.maximum(m,1e-6)
def mesh(f,lo,hi,h,sm=True):
    g=[np.arange(lo[i],hi[i],h,np.float32) for i in range(3)];P=np.stack(np.meshgrid(*g,indexing='ij'),-1)
    D=np.concatenate([f(P[i:i+24]) for i in range(0,len(P),24)]);V,F,N,_=marching_cubes(D,0,spacing=(h,)*3);return V+np.array(lo),F,-N
def tri2quad(F):return np.concatenate([F,F[:,2:3]],1)
def person(name,pos,yaw,seed,blanket,cols,lean=0.,scale=1.,cap=False,armsup=0.,look=0.,hood=False):
    """x: 불 쪽. 통나무(높이 약 .33)에 앉은 사람"""
    L=lean;ch=(.05+.10*L,0,.70);nk=(.09+.20*L,0,.895);hd=(.135+.24*L,look*.02,1.035)
    sh=lambda s:(.075+.17*L,.165*s,.835)
    kn=lambda s:(.44,.135*s+.02*seed%3*.01,.475);an=lambda s:(.40+.05*s*((seed%2)*2-1),.125*s,.085)
    ha=(.40+.05*armsup,.0,.555+.10*armsup)
    def body(p):
        d=cone(p,(-.02,0,.43),ch,.150,.150);d=smin(d,cone(p,(-.02,.07,.42),(-.02,-.07,.42),.125,.125),.05);d=smin(d,cone(p,ch,(nk[0]-.01,0,nk[2]-.05),.142,.075),.06)
        for s in(1,-1):
            d=smin(d,cone(p,(ch[0]+.02,.06*s,.80),sh(s),.085,.066),.05);el=(.17+.18*L,.235*s,.60);d=smin(d,cone(p,sh(s),el,.060,.050),.025);d=smin(d,cone(p,el,(ha[0]-.05,.055*s,ha[2]-.005),.050,.036),.02)
        return d
    def legs(p):
        d=9.
        for s in(1,-1):
            q=cone(p,(.02,.085*s,.44),kn(s),.092,.066);q=smin(q,cone(p,kn(s),an(s),.064,.050),.02);d=np.minimum(d,q)
        return d
    def shoes(p):
        d=9.
        for s in(1,-1):a=an(s);d=np.minimum(d,smin(cone(p,(a[0]-.02,a[1],.045),(a[0]+.16,a[1]+.015*s,.032),.046,.034),cone(p,a,(a[0],a[1],.05),.047,.045),.03))
        return d
    def hands(p):
        d=9.
        for s in(1,-1):d=np.minimum(d,smin(ell(p,(ha[0],.032*s,ha[2]),(.050,.024,.036)),cone(p,(ha[0]+.03,.03*s,ha[2]+.01),(ha[0]+.065,.008*s,ha[2]-.022),.016,.012),.02))
        return d
    T=.10+.35*L
    def head(p):
        h=np.array(hd);d=ell(p,h,(.092,.074,.112),T);f=lambda x,y,z:h+np.array([x*np.cos(T)+z*np.sin(T),y,-x*np.sin(T)+z*np.cos(T)])
        d=smin(d,ell(p,f(.045,0,-.062),(.046,.044,.052),T),.03);d=smin(d,cone(p,f(.088,0,.006),f(.106,0,-.024),.008,.013),.014);d=smin(d,cone(p,f(.080,.03,.026),f(.080,-.03,.026),.012,.012),.018)
        d=smin(d,cone(p,f(.086,.014,-.056),f(.086,-.014,-.056),.0085,.0085),.010);d=smin(d,ell(p,f(.078,0,-.090),(.018,.020,.016)),.015)
        for s in(1,-1):d=smin(d,ell(p,f(-.004,.076*s,-.008),(.020,.009,.030),T),.008);d=np.maximum(d,-ell(p,f(.090,.031*s,.006),(.014,.015,.009)))
        return smin(d,cone(p,f(-.02,0,-.07),(nk[0]-.02,0,nk[2]-.03),.052,.060),.03)
    def hair(p):
        h=np.array(hd);f=lambda x,y,z:h+np.array([x*np.cos(T)+z*np.sin(T),y,-x*np.sin(T)+z*np.cos(T)]);d=ell(p,f(-.014,0,.020),(.096,.083,.108),T);q=p-f(.052,0,-.012);cut=(q[...,0]*np.cos(T)-q[...,2]*np.sin(T))+.25*(q[...,0]*np.sin(T)+q[...,2]*np.cos(T))*-1;d=np.maximum(d,cut);d=np.maximum(d,-(p[...,2]-f(0,0,-.075)[2]));return d+(.0035*fbm(p*70+seed,3,seed) if not cap else 0)
    def drape(p):   # 어깨에 두른 담요: 아래로 벌어지고 주름진다
        q=p-np.array([-.01,0,0]);z=p[...,2];t=np.clip((.93-z)/.80,0,1);cx=nk[0]*(1-t)**1.4+(-.03)*t+.02;x,y=p[...,0]-cx,p[...,1];th=np.arctan2(y,x);rr=np.hypot(x/1.0,y/1.12)
        R=.092+.190*np.sqrt(np.clip(t*4.2,0,1))+.075*t;fold=np.sin(th*9+2.4*vn(np.stack([np.cos(th)*1.6+seed,np.sin(th)*1.6,z*2.2],-1),seed))+.6*np.sin(th*17+seed+3*vn(np.stack([np.cos(th)*2+seed,np.sin(th)*2,z*3],-1),seed+3))
        R=R*(1+.055*t*fold);d=(rr-R)*.75;d=np.maximum(d,z-.915);shell=np.abs(d+.006)-.007;front=np.abs(th)-(.42+.35*t);g=np.maximum(np.maximum(shell,-front*rr),.07-z)
        if hood:   # 머리까지 덮어쓴 담요: 앞만 열린다
            h=np.array(hd);e=smin(ell(p,h+np.array([-.022,0,.004]),(.150,.108,.142),T),cone(p,(hd[0]-.03,0,hd[2]-.04),(nk[0]-.05,0,nk[2]-.06),.100,.150),.05);e=e+.0045*np.sin(np.arctan2(p[...,1],p[...,2]-hd[2]+.1)*11+6*vn(p*6+seed,seed+5));e=np.maximum(np.abs(e+.007)-.008,(p[...,0]-hd[0])-.115-.25*np.abs(p[...,2]-hd[2]));e=np.maximum(e,nk[2]-.10-z);g=smin(g,e,.02)
        return g
    c,s=np.cos(yaw),np.sin(yaw);M=np.array([[c,-s,0],[s,c,0],[0,0,1]])*scale
    def emit(part,f,lo,hi,h,color,dis=None):
        V,F,N=mesh(f,lo,hi,h);V=V.astype(np.float32)
        if dis is not None:V=V+N*dis(V)[:,None]
        col=color(V) if callable(color) else np.ones((len(V),1))*srgb(color);add(f'{name}_{part}',V@M.T+np.array(pos),tri2quad(F),col,np.zeros(len(V)),np.zeros(len(V)))
    wr=lambda k,a:(lambda V:a*fbm(np.stack([V[:,0]*k,V[:,1]*k,V[:,2]*k*1.8],-1)+seed,4,seed+1)+a*.7*(ridge(V*np.array([k*.7,k*.7,k*1.6])+seed,3,seed+2)-.6))
    cl=lambda a,b,k=60:(lambda V:mix(srgb(a)*np.ones((len(V),3)),srgb(b)*np.ones((len(V),3)),np.clip(.5+.8*fbm(V*k+seed,3,seed+4),0,1)))
    emit('body',body,(-.25,-.36,.24),(.62,.36,.96),.0075,cl(cols[0],cols[1]),wr(13,.010));emit('legs',legs,(-.12,-.26,.0),(.60,.26,.60),.0075,cl(cols[2],cols[3]),wr(15,.008))
    emit('shoes',shoes,(.28,-.24,-.01),(.68,.24,.16),.006,cols[4]);emit('hands',hands,(.28,-.12,.45),(.56,.12,.74),.0045,cols[5]);emit('head',head,(-.10,-.13,.80),(.52,.13,1.26),.0045,cols[5])
    if hood:pass
    elif not cap:emit('hair',hair,(-.10,-.13,.85),(.52,.13,1.26),.0045,cols[6])
    else:
        emit('cap',hair,(-.10,-.13,.85),(.52,.13,1.26),.004,cl('2f5b66','274b55'))
        h=np.array(hd);el=[]
        for th,rows in((20,1),(48,6),(76,10),(100,12)):
            for k in range(rows):
                a=2*np.pi*(k+.5*(th%3))/rows;v=np.array([np.sin(np.radians(th))*np.cos(a),np.sin(np.radians(th))*np.sin(a),np.cos(np.radians(th))]);
                if v[0]>.45 and th>60:continue
                c0=np.array([-.014,0,.020])+v*np.array([.0985,.0855,.1105]);el.append(h+np.array([c0[0]*np.cos(T)+c0[2]*np.sin(T),c0[1],-c0[0]*np.sin(T)+c0[2]*np.cos(T)]))
        def elec(p):
            d=9.
            for e in el:d=np.minimum(d,ell(p,e,(.0115,.0115,.0085)))
            return d
        emit('elec',elec,(-.12,-.13,.85),(.52,.13,1.26),.0032,'d8d4cc')
        def wire(p):
            d=9.;bk=np.array([nk[0]-.10,0,nk[2]+.02])
            for i,e in enumerate(el):
                m=(e+bk)/2+(e-h)/np.linalg.norm(e-h)*.030;d=np.minimum(d,np.minimum(cone(p,e,m,.0022,.0022),cone(p,m,bk,.0022,.0030)))
            return np.minimum(d,cone(p,bk,(-.245,.02,.52),.007,.007))
        emit('wire',wire,(-.28,-.13,.50),(.40,.13,1.26),.0032,'8f8a84')
    if blanket:
        def bc(V):
            z=V[:,2];b=(np.sin(z*55)>.55)|(np.abs(np.sin(z*18+1))>.965);a=srgb(blanket[0])*np.ones((len(V),3));a[b]=srgb(blanket[1]);return a*(.86+.25*np.clip(.5+fbm(V*240,2,seed+8),0,1))[:,None]
        emit('drape',drape,(-.42,-.46,.04),(.52,.46,1.24 if hood else .94),.0095,bc,lambda V:.0012*fbm(V*180,2,seed+9))
def seat(name,pos,yaw,seed,L=.75,r=.165):
    c,s=np.cos(yaw),np.sin(yaw);d=np.array([-s,c,0]);a=np.array(pos)-d*L/2+np.array([0,0,r]);b=a+d*L;n0=len(out);log(list(a)+list(b)+[r,r*.97,9.,.05,seed,0],NU=520,NV=300);o=out.pop();out.append((name,)+o[1:3]+(o[3],o[4]*0,o[5]*0))
SK='7a5138';HR='17120f'
def ring(i,ang,R,**k):
    a=np.radians(ang);p=np.array([R*np.cos(a),R*np.sin(a),0]);yaw=a+np.pi;seat(f'seat{i}',p+np.array([0,0,-.01]),yaw,20+i);person(f'p{i}',p+np.array([0,0,-.015]),yaw,30+i,**k)
if __name__=='__main__':
    # 모두 뒷모습: 얼굴이 카메라에 보이지 않게 불의 앞쪽 반원에 앉힌다. 옆의 두 사람은 담요를 머리까지 덮어썼다
    ring(0,-119,1.36,blanket=('6b3a2c','a07a4c'),cols=('3b3a40','2c2b30','4b4034','382f27','1f1a17',SK,HR),lean=.22)
    ring(1,-163,1.24,blanket=('4d5a58','93825f'),cols=('5b6878','46525f','2b3444','212836','231d18',SK,HR),lean=.25,hood=True)
    ring(2,-16,1.24,blanket=('7a5a3a','b08d5e'),cols=('58606a','454c55','30353f','242932','1f1a17',SK,HR),lean=.20,scale=.95,hood=True)
    ring(3,-60,1.34,blanket=('3d4350','7d7466'),cols=('56473f','41352f','323844','262b35','231d18',SK,HR),lean=.28,scale=.93)
    d={}
    for n,V,F,c,e,a in out:d[f'{n}|V']=V;d[f'{n}|F']=F;d[f'{n}|C']=np.clip(c,0,1);d[f'{n}|E']=e
    np.savez('scene/people2.npz',**d);out.clear()
    if os.getenv('ONLY')=='people':raise SystemExit
    # 벽난로: 벽돌 안벽, 바닥, 앞틀. 뇌파 모자를 쓴 사람은 앞에서 등을 보이고 앉는다
    def brick(name,O,U,Vv,nu,nv,w,h,base,ox=0.):
        O,U,Vv=map(lambda v:np.array(v,np.float32),(O,U,Vv));nu,nv=int(nu*.52),int(nv*.52);lu,lv=np.linalg.norm(U),np.linalg.norm(Vv);a,b=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');s,t=a*lu+ox,b*lv;row=np.floor(t/h);sx=s/w+.5*(row%2);cx=np.floor(sx);fx=np.abs(sx-cx-.5)*w;fy=np.abs(t/h-row-.5)*h;m=np.minimum(w/2-fx,h/2-fy);mort=1-ss(.004,.010,m);idr=h3(cx.astype(np.int64),row.astype(np.int64),np.zeros_like(cx,np.int64),77)
        N=np.cross(U/lu,Vv/lv);P=O+a[...,None]*U+b[...,None]*Vv;n1=fbm(P*22,5,81);n2=fbm(P*120,3,82);disp=-.011*mort+.004*(idr-.5)*(1-mort)+.0045*n1+.0014*n2;c0=mix(srgb(base[0])*np.ones(P.shape),srgb(base[1])*np.ones(P.shape),np.clip(idr+.5*n1,0,1));c0=mix(c0,srgb(base[2])*np.ones(P.shape),mort*.9);r=np.hypot(P[...,0],P[...,1]*.8);soot=np.clip(1.15-r/.75-.10*P[...,2]+.35*n1,0,1) if base[3] else 0*r;c0=mix(c0,srgb('14110f')*np.ones(P.shape),soot*.85)
        add(name,(P+N*disp[...,None]).reshape(-1,3),grid(nu,nv,False),c0.reshape(-1,3),np.zeros(nu*nv),np.zeros(nu*nv))
    IN=('86604c','6b4a3a','7d766b',1);OUT=('8d6a55','73523f','8f877c',0);WI,D0,D1,HT=.62,-.50,.52,.98
    brick('hback',(WI,D1,0),(-2*WI,0,0),(0,0,1.9),760,1000,.215,.072,IN);brick('hleft',(-WI,D1,0),(0,D0-D1,0),(0,0,1.9),500,1000,.215,.072,IN);brick('hright',(WI,D0,0),(0,D1-D0,0),(0,0,1.9),500,1000,.215,.072,IN)
    brick('ffl',(-WI-.95,D0,-.10),(.95,0,0),(0,0,HT+.10),620,760,.215,.072,OUT);brick('ffr',(WI,D0,-.10),(.95,0,0),(0,0,HT+.10),620,760,.215,.072,OUT);brick('ftop',(-WI-.95,D0,HT),(2*WI+1.9,0,0),(0,0,1.6),1500,900,.072,.215,OUT)
    brick('hfloor',(-WI-.95,-.95,0),(2*WI+1.9,0,0),(0,D1+.97,0),1100,560,.215,.105,('75675b','5d5148','3c352f',1))
    # 마루
    a,b=np.meshgrid(np.linspace(-2.2,2.2,420),np.linspace(-3.4,-.93,260),indexing='ij');pl=np.floor(a/.14);fx=np.abs(a/.14-pl-.5);n=fbm(np.stack([a*40,b*3.2,pl*7],-1),5,90);z=-.055-.004*ss(.47,.5,fx)+.0006*n;c0=mix(srgb('6d4a2e')*np.ones(a.shape+(3,)),srgb('4a301d')*np.ones(a.shape+(3,)),np.clip(.5+.9*n+.5*(h3(pl.astype(np.int64),pl.astype(np.int64)*0,pl.astype(np.int64)*0,91)-.5),0,1))
    add('floor',np.stack([a,b,z],-1).reshape(-1,3),grid(420,260,False),c0.reshape(-1,3),np.zeros(a.size),np.zeros(a.size))
    person('sub',np.array([-.16,-1.62,-.05]),np.radians(84),41,blanket=None,cols=('4b5560','39424b','2d3038','22252b','2a221c','a87b5e',HR),lean=.12,cap=True)
    d={}
    for n_,V,F,c,e,a_ in out:d[f'{n_}|V']=V;d[f'{n_}|F']=F;d[f'{n_}|C']=np.clip(c,0,1);d[f'{n_}|E']=e
    np.savez('scene/hearth.npz',**d)
