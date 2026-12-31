"""터짐 사건표 하나로 불똥·불꽃·소리를 함께 만든다. events.py <초> <씨앗> <출력접두어>"""
import numpy as np,json,sys,os
D=float(sys.argv[1]);rg=np.random.default_rng(int(sys.argv[2]));out=sys.argv[3]
A=json.load(open('audio/grains.json'));en=np.array([a['en'] for a in A]);du=np.array([a['dur'] for a in A]);pk=np.array([a['pk'] for a in A])
# 무리 지어 터지는 과정(호크스): 드문 기본 사건 + 한 번 터지면 잠깐 잇달아
base=.9;t=0;T=[]
while t<D:
    t+=rg.exponential(1/base)
    if t>=D:break
    s=min(1.,.10*(1-rg.uniform())**(-1/1.15));T.append((t,s))
    for _ in range(rg.poisson(1.6+3*s)):
        u=t+rg.exponential(.16);T.append((u,min(1.,s*rg.uniform(.15,.7))))
T=[x for x in sorted(T) if x[0]<D-.05]
# 크게 터지는 순간은 골고루(보기에 한 번씩)
BG=os.environ.get('BIG');big=np.array([float(x) for x in BG.split(',')]) if BG else np.arange(1.1,D-.4,2.6)+rg.uniform(-.5,.5,len(np.arange(1.1,D-.4,2.6)));T+= [(float(b),float(rg.uniform(.78,1.))) for b in big];T.sort()
g=np.load('scene/geo.npz');P=[];N=[];W=[]
for i in range(1,9):
    V,E,C=g[f'log{i}|V'],g[f'log{i}|E'],g[f'log{i}|C'];k=np.where((E>.25)&(V[:,2]>.06))[0];k=k[rg.integers(0,len(k),4000)];NV=500 if i<7 else 260
    a=V[(k+1)%len(V)]-V[k-1];b=V[(k+NV)%len(V)]-V[k-NV];n=np.cross(a,b);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    ctr=V.reshape(-1,NV,3).mean(1)[k//NV];n*=np.sign((n*(V[k]-ctr)).sum(1,keepdims=True));P.append(V[k]);N.append(n);W.append(E[k]*np.clip(.35-n[:,1]*.9+.2*n[:,2],0.02,1.2))
P=np.concatenate(P);N=np.concatenate(N);W=np.concatenate(W);W/=W.sum();order=np.argsort(en);used=set();ev=[]
cfg=json.load(open('scene/scene.json'));SH=json.loads(sys.argv[4]) if len(sys.argv)>4 else [[0,999,'hero']]
def vis(cam):
    c=cfg['cams'][cam];pm=np.load(f'plates/{cam}_378/pos.npy')-20;H,Wd=pm.shape[:2];e=np.array(c['eye']);F=np.array(c['target'])-e;F/=np.linalg.norm(F);R=np.array([F[1],-F[0],0]);R/=np.linalg.norm(R);U=np.cross(R,F);f=1/np.tan(np.radians(c['fov']/2));q=P-e;z=q@F;x=((q@R)/z*f*H/Wd+1)*.5*Wd;y=(1-(q@U)/z*f)*.5*H
    ok=(x>Wd*.06)&(x<Wd*.94)&(y>H*.1)&(y<H*.9);xi=np.clip(x.astype(int),0,Wd-1);yi=np.clip(y.astype(int),0,H-1);return ok&(np.linalg.norm(pm[yi,xi]-P,axis=1)<.012)
VS={c:vis(c) for c in {x[2] for x in SH}};print({k:int(v.sum()) for k,v in VS.items()})
for t,s in T:
    cam=next(x[2] for x in SH if x[0]<=t<x[1]);pp=W*(VS[cam] if s>.3 else 1);i=rg.choice(len(P),p=pp/pp.sum());r=(s-.02)**.9;c=int(np.clip(r*len(order)+rg.normal()*40,0,len(order)-1))
    if s>.7:pool=[j for j in order[-120:] if du[j]>.026];c=None
    else:pool=order[max(0,c-60):c+60]
    pool=[j for j in pool if j not in used] or list(pool);j=int(rg.choice(pool));used.add(j);d=N[i]+np.array([0,-.15,.25]);d/=np.linalg.norm(d)
    ev.append(dict(t=round(t,4),s=round(float(s),3),p=P[i].round(4).tolist(),d=d.round(3).tolist(),g=j))
json.dump(ev,open(out+'.json','w'));open(out+'.txt','w').write(''.join('%.4f %.3f %.4f %.4f %.4f %.3f %.3f %.3f\n'%(e['t'],e['s'],*e['p'],*e['d']) for e in ev));print(len(ev),sum(e['s']>.5 for e in ev))
