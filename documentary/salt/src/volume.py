import numpy as np,json
from skimage.measure import marching_cubes
rng=np.random.default_rng(191)
meta=json.load(open('science/meta.json'))
for name,m in meta.items():
 step=m['step']
 rho=np.fromfile('science/'+name+'_rho.bin','<f4').reshape(m['dims'])
 w=np.log1p(rho.flatten()/.0007)**1.8
 n=320000 if name=='water' else 420000
 ids=rng.choice(w.size,n,p=w.astype(float)/w.astype(float).sum())
 v=np.asarray(np.unravel_index(ids,rho.shape)).T
 xyz=(v+rng.uniform(-.5,.5,(n,3)))*step+m['origin']
 np.c_[xyz,np.log10(rho.flatten()[ids])].astype('<f4').tofile('science/'+name+'.pts')
 def mesh(key,r,l):
  x,f,n,_=marching_cubes(r,l,spacing=(step,)*3)
  xyz=x+m['origin']
  if key=='esp':
   assert np.allclose(xyz,np.fromfile('science/esp.bin','<f4').reshape(-1,7)[:,:3],atol=1e-6)
  else: np.c_[xyz,n,np.ones(len(x))].astype('<f4').tofile('science/'+key+'.bin')
  f.astype('<i4').tofile('science/'+key+'.tri')
 if name=='water':
  mesh('esp',rho,.001)
  for i,t in enumerate([.03,.08,.25]): mesh('layer'+str(i),rho,t)
 if name in ("na","cl"): mesh(name+"layer",rho,.034)
 if name=='na':
  dr=np.fromfile('science/na_diff.bin','<f4').reshape(m['dims'])
  for sign in [1,-1]:
   mesh('pol'+str(sign),dr*sign,.002)
   print(sign,dr.min(),dr.max())
