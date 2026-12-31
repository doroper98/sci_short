import numpy as np,glob,os,shutil
o='plates/hero_1080_old/';p='plates/hero_1080_part/';n='plates/hero_1080/';os.makedirs(n,exist_ok=True);x0,y0,x1,y1=370,800,780,1200
for f in sorted(glob.glob(o+'*.npy')):
    b=os.path.basename(f);a=np.load(f);q=np.load(p+b);k=2 if b=='pos.npy' else 1;Y,X=slice(y0*k,y1*k),slice(x0*k,x1*k);assert q.shape==a[Y,X].shape,(q.shape,a[Y,X].shape)
    if k==2:a[Y,X]=q
    else:
        w=np.minimum(np.minimum.outer(np.minimum(np.arange(y1-y0),np.arange(y1-y0)[::-1]),np.minimum(np.arange(x1-x0),np.arange(x1-x0)[::-1])).astype(np.float32)/24,1)[...,None];d=np.abs(a[Y,X]-q)[w[...,0]<.5].mean()/(np.abs(q).mean()+1e-9);a[Y,X]=(a[Y,X]*(1-w)+q*w).astype(a.dtype);print(b,'이음새 차이 %.3f'%d)
    np.save(n+b,a)
