import json,numpy as np
L=np.array([[float(x) for x in l.split()] for l in open('scene/logs.txt') if l[0]!='#'])
def sd(p):
    b=9
    for r in L:
        a,e=r[:3],r[3:6];d=e-a;t=np.clip((p-a)@d/(d@d),0,1);b=min(b,np.linalg.norm(p-a-t*d)-(r[6]+(r[7]-r[6])*t))
    return min(b,p[2]-.045*np.exp(-(p[0]**2+p[1]**2)/.0289))
want=[(x,y,.13) for x in(-.17,0,.17) for y in(-.15,.08)]+[(x,y,.26) for x in(-.15,.01,.16) for y in(-.13,.10)]+[(-.09,-.05,.42),(.10,-.05,.42),(.0,.12,.44),(-.05,0,.62),(.06,0,.64),(0,0,.85),(0,0,1.1)]
R=.032;rg=np.random.default_rng(1);out=[]
for w in want:
    w=np.array(w);best=None
    c=np.concatenate([[w],w+rg.normal(size=(6000,3))*.045])
    for p in c:
        if sd(p)>R+.006 and all(np.linalg.norm(p-q)>.055 for q in out):
            k=np.linalg.norm(p-w)
            if best is None or k<best[0]:best=(k,p)
    out.append(best[1]);print(w,best[1].round(3),round(best[0],3))
json.dump(dict(cams=dict(hero=dict(eye=[.28,-2.45,.66],target=[.0,0,.375],fov=36.5),close=dict(eye=[-.20,-1.05,.34],target=[-.005,.0,.205],fov=33,fstop=4.,focus=1.0),night=dict(eye=[.10,-4.5,1.30],target=[.0,.1,.60],fov=44,extra='people'),brain=dict(eye=[.30,-3.05,1.36],target=[-.10,-.6,.70],fov=42,extra='hearth',exclude=['stone','ground'],fstop=2.8,focus=1.7)),ember_gain=900.,ember_groups=6,light_r=R,light_w=10.,lights=[p.round(4).tolist() for p in out]),open('scene/scene.json','w'),indent=1)
