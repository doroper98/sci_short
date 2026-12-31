"""너울(고리 소용돌이)이 지나는 프레임과 화면에서 오르는 빠르기 → pool_tr.json 의 puffs. puffs.py simdir n fps pool_tr.json"""
import struct,numpy as np,sys,json
d,n,fps,out=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),sys.argv[4];A=[]
for f in range(n):
    b=open(f'{d}/f{f:05d}.brk','rb').read();nx,ny,nz,na=struct.unpack('4i',b[:16]);dx,=struct.unpack('f',b[16:20]);bx,by,bz=nx//8,ny//8,nz//8;act=np.frombuffer(b,np.uint8,bx*by*bz,20);D=np.frombuffer(b,np.uint16,na*1024,20+len(act)).reshape(na,2,512);S=D[:,1].astype(float).sum(1);z=(np.nonzero(act)[0]//(bx*by));A.append(np.bincount(z,S,bz))
A=np.array(A);H=8*dx;ker=np.hanning(int(.18*fps)|1);ker/=ker.sum();sm=lambda x:np.convolve(np.pad(x,len(ker)//2,'edge'),ker,'valid')
def pk(z,gap=.28):
    x=sm(A[:,int(z/H)]);m=x.mean();p=[i for i in range(2,n-2) if x[i]>=x[i-1] and x[i]>x[i+1] and x[i]>.9*m];r=[]
    for i in p:
        if r and i-r[-1]<gap*fps:
            if x[i]>x[r[-1]]:r[-1]=i
        else:r.append(i)
    return r
z0,z1=.45,.80;p0,p1=pk(z0),pk(z1);lag=np.median([min([q-p for q in p1 if q>p] or [9e9]) for p in p0]);w=(z1-z0)/lag*fps
eye=np.array([0,-6.3,1.25]);F=np.array([0,0,.585])-eye;F/=np.linalg.norm(F);U=np.cross(np.cross(F,[0,0,1]),F)
Y=lambda z:(1-(np.array([0,-.3,z])-eye)@U/((np.array([0,-.3,z])-eye)@F)/np.tan(np.pi/10))*960
j=json.load(open(out));j['puffs']=[dict(f=int(p),y0=round(Y(z0)),dy=round((Y(z1)-Y(z0))/lag,3)) for p in p0];json.dump(j,open(out,'w'));print('너울',len(p0),'개, 평균 간격 %.3f 초 → %.2f Hz, 오르는 빠르기 %.2f m/s'%(np.diff(p0).mean()/fps,fps/np.diff(p0).mean(),w),p0)
