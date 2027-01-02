# 4D 점의 응답을 네째 방향으로 늘어선 줄을 따라 더하면 3D 의 깨끗한 껍질이 되는가
import numpy as np
from scipy.special import hankel2
from numpy.fft import rfft,irfft,rfftfreq
dt=0.01;N=2**14;t=np.arange(N)*dt;k=2*np.pi*rfftfreq(N,dt);k[0]=1e-6;t0=5;r0=10.
s=np.exp(-((t-t0)/0.3)**2);S=rfft(s);dw=0.02;tot=np.zeros(N);near=np.zeros(N)
for w in np.arange(-60,60,dw)+dw/2:
    r=np.hypot(r0,w);p=irfft(S*(-1j/4*hankel2(1,k*r)*k/(2*np.pi*r)),N);tot+=p*dw
    if abs(w)<4: near+=p*dw
ex=irfft(S*np.exp(-1j*k*r0)/(4*np.pi*r0),N)
i=(t<60)
print('max err vs 3D', np.abs(tot-ex)[i].max()/ex.max())
for lag in(2,5,10,20): j=int((t0+r0+lag)/dt);print(lag,'near(|w|<4)',near[j]/ex.max(),'far',(tot-near)[j]/ex.max(),'sum',tot[j]/ex.max())
