import numpy as np,json,sys,struct
d,cam=sys.argv[1:3];cfg=json.load(open(__import__('os').environ.get('SCENE','scene/scene.json')));c=cfg['cams'][cam];P=np.load(d+'/pos.npy')-20
bg=(np.abs(P+20).sum(-1)<1e-3);D=np.linalg.norm(P-np.array(c['eye']),axis=-1);D[bg]=1e3;H,W=D.shape[0]//2,D.shape[1]//2
D4=np.stack([D[0::2,0::2],D[0::2,1::2],D[1::2,0::2],D[1::2,1::2]],-1).astype(np.float32)
NL,NE=len(cfg['lights']),cfg['ember_groups']
with open(d+'/plate.bin','wb') as f:
    f.write(struct.pack('8i',W,H,NL,NE,0,0,0,0));f.write(np.array(c['eye']+c['target']+[c['fov'],0],np.float32).tobytes());f.write(np.array(cfg['lights'],np.float32).tobytes());f.write(D4.tobytes())
    for n in ['amb']+[f'e{k}' for k in range(NE)]+[f'l{i:02d}' for i in range(NL)]:f.write(np.load(f'{d}/{n}.npy').astype(np.float32).tobytes())
print(W,H)
