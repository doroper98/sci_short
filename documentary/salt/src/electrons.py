import numpy as np, json, pathlib,time
from pyscf import gto,dft,df,lib
from skimage.measure import marching_cubes
lib.num_threads(3)
def calc(atoms,q):
 m=gto.M(atom=atoms,basis='def2-svpd',charge=q,verbose=0,unit='Angstrom')
 f=dft.RKS(m).density_fit();f.xc='pbe0';f.grids.level=2
 f.conv_tol=1e-9;en=f.kernel()
 assert f.converged
 dm=f.make_rdm1()
 print('E',en,'N',np.trace(dm@f.get_ovlp()),flush=True)
 return m,dm,float(en)
au=.529177210903
def density(m,dm,p):
 a=m.eval_gto('GTOval_sph',p/au)
 return np.einsum('pi,pi->p',a@dm,a)
def potential(m,dm,xyz):
 p=xyz/au
 r=sum(z/np.linalg.norm(p-pt,axis=1) for z,pt in zip(m.atom_charges(),m.atom_coords()))
 for i in range(0,len(p),1000):
  c=df.incore.aux_e2(m,gto.fakemol_for_charges(p[i:i+1000]))
  r[i:i+1000]-=np.einsum('ijk,ij->k',c,dm)
 return r
def save(name,x):
 x=np.ascontiguousarray(x,dtype='<f4'); x.tofile('science/'+name+'.bin')
ang=np.deg2rad(104.52/2)
w=[('O',(0.,0.,0.)),('H',(.9572*np.sin(ang),-.9572*np.cos(ang),0.)),('H',(-.9572*np.sin(ang),-.9572*np.cos(ang),0.))]
spec={}
for kind,atoms,q in [('water',w,0),('na',w+[('Na',(0.,2.36,0.))],1),('cl',w+[('Cl',(3.15*np.sin(ang),-3.15*np.cos(ang),0.))],-1),('pair',[('Na',(-1.18,0.,0.)),('Cl',(1.18,0.,0.))],0)]:
 print(kind,flush=True)
 m,dm,E=calc(atoms,q);frags=[]
 if q!=0:
  for part in [0,1]:
   frags.append(calc([(s if int(s in ['Na','Cl'])==part else 'ghost-'+s,p)for s,p in atoms],part*q))
 pad=2.53
 step=.043 if kind=='water' else .058
 coords=np.array([p for z,p in atoms])
 origin=coords.min(0)-pad
 dims=np.ceil((np.ptp(coords,axis=0)+pad*2)/step).astype(int)+1
 rho=np.zeros(dims.prod());delta=rho.copy()
 for i in range(0,len(rho),25000):
  inds=np.arange(i,min(i+25000,len(rho)))
  points=np.array(np.unravel_index(inds,dims)).T*step+origin
  r=density(m,dm,points);rho[inds]=r
  if frags:
   delta[inds]=r-sum(density(g,d,points)for g,d,e in frags)
 rho=rho.reshape(dims)
 save(kind+'_rho',rho)
 if frags: save(kind+'_diff',delta)
 data={'atoms':atoms,'dims':dims.tolist(),'origin':origin.tolist(),'step':step,'E_hartree':E,'electrons':m.nelectron,'fragment_energies':[x[2]for x in frags]}
 spec[kind]=data
 if kind=='water':
  v,_,normal,_=marching_cubes(rho,.001,spacing=(step,step,step))
  xyz=v+origin;pot=potential(m,dm,xyz)
  save('esp',np.c_[xyz,normal,pot])
  print('ESP',pot.min(),pot.max(),len(v))
  data.update(esp_min=float(pot.min()),esp_max=float(pot.max()))
 print(kind,'done',data,delta.min(),delta.max(),flush=True)
 pathlib.Path('science/meta.json').write_text(json.dumps(spec,indent=1))
