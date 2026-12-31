import struct,numpy as np,sys
d=sys.argv[1];n=int(sys.argv[2]);fps=float(sys.argv[3]);A=[]
for f in range(n):
    b=open(f'{d}/f{f:05d}.brk','rb').read();nx,ny,nz,na=struct.unpack('4i',b[:16]);dx,=struct.unpack('f',b[16:20]);bx,by,bz=nx//8,ny//8,nz//8;act=np.frombuffer(b,np.uint8,bx*by*bz,20);D=np.frombuffer(b,np.uint16,na*1024,20+len(act)).reshape(na,2,512);S=D[:,1].astype(float).sum(1);z=(np.nonzero(act)[0]//(bx*by));h=np.bincount(z,S,bz);A.append(h)
A=np.array(A);z=np.arange(A.shape[1])*8*dx;print('높이별 그을음 빠르기')
for k in range(2,A.shape[1],2):
    x=A[:,k]-A[:,k].mean()
    if x.std()<1e-6:continue
    F=np.abs(np.fft.rfft(x*np.hanning(len(x)),4096));q=np.fft.rfftfreq(4096,1/fps);m=(q>.6)&(q<8);print('z %.2f  f %.2f Hz  흔들림 %.2f'%(z[k],q[m][F[m].argmax()],x.std()/A[:,k].mean()))
