"""지름 50 cm 둥근 버너와 땅, 카메라와 불빛 자리 → scene/pool_geo.npz, scene/pool.json"""
import numpy as np,json
src=open('src/geo.py').read();exec(src[:src.index("rows=[[float")]);out.clear()
exec(src[src.index("def ground("):src.index("ground(1200")])
ground(900,5.0,'ground')
n,V,F,c,e,a=out.pop();R=np.hypot(V[:,0],V[:,1]);V[:,2]=V[:,2]*.6-.035-.02*np.exp(-R*R/.2);c=c*np.array([.8,.78,.8]);out.append((n,V,F,c.astype(np.float32),e*0,a))
pr=[(0,-.012),(.20,-.012),(.243,-.010),(.248,.004),(.2505,.012),(.262,.013),(.266,.006),(.267,-.04),(.262,-.05)]
u=np.linspace(0,1,260);k=np.linspace(0,1,len(pr));r=np.interp(u,k,[p[0] for p in pr]);z=np.interp(u,k,[p[1] for p in pr]);th=np.linspace(0,2*np.pi,360,endpoint=False)
P=np.stack([r[:,None]*np.cos(th),r[:,None]*np.sin(th),z[:,None]+0*th],-1);n1=fbm(P*30,4,3);sand=(r<.24)[:,None]*1.;P[...,2]+=sand*(.004*fbm(P*110,3,5)+.003*n1);c0=mix(srgb('6e6f74')*np.ones(P.shape),srgb('3b3836')*np.ones(P.shape),np.clip(.45+.9*n1,0,1));c0=mix(c0,srgb('8b7f70')*np.ones(P.shape),sand)
add('pan',P.reshape(-1,3),grid(260,360,True)[:,::-1],c0.reshape(-1,3),np.zeros(P[...,0].size),np.zeros(P[...,0].size))
d={}
for n,V,F,c,e,a in out:d[f'{n}|V']=V;d[f'{n}|F']=F;d[f'{n}|C']=np.clip(c,0,1);d[f'{n}|E']=e
np.savez('scene/pool_geo.npz',**d)
L=[(x,y,.09) for x,y in((-.13,-.1),(.13,-.1),(0,.15))]+[(0,0,z) for z in(.18,.30,.42,.55,.70,.86,1.04,1.25,1.5,1.8)]
json.dump(dict(geo='scene/pool_geo.npz',cams=dict(pool=dict(eye=[.0,-6.3,1.25],target=[0,0,.585],fov=36)),ember_gain=0.,ember_groups=1,light_r=.06,light_w=10.,lights=[list(p) for p in L]),open('scene/pool.json','w'),indent=1)
