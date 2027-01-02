"""파동의 꼬리를 2~5차원에서 직접 계산한다(brief.md s16·s19·s20 의 근거). 거리 r = 10, 빠르기 1.
앞 물결이 지나고 2·5·10·20·50 뒤의 크기를 최댓값으로 나눈 값을 적는다."""
import numpy as np
# retarded kernels at distance r (c=1): 2D  H(t-r)/(2pi sqrt(t^2-r^2));  4D = -(1/(2 pi r)) d/dr of 2D
# frequency domain: 2D (i/4)H0(kr); 4D: (i/4)(k/(2pi r))... use FFT
from numpy.fft import rfft,irfft,rfftfreq
def h0(x):
    from scipy.special import hankel2; return hankel2(0,x)
from scipy.special import hankel2
dt=0.002;N=2**18;t=np.arange(N)*dt;w=2*np.pi*rfftfreq(N,dt)
r=10.
def run(s,d):
    S=rfft(s);k=w.copy();k[0]=1e-6
    if d==3:G=np.exp(-1j*k*r)/(4*np.pi*r)
    if d==2:G=-1j/4*hankel2(0,k*r)
    if d==4:G=-1j/4*hankel2(1,k*r)*k/(2*np.pi*r)
    if d==5:G=(1/(4*np.pi*r)+1j*k/(4*np.pi))*np.exp(-1j*k*r)/(2*np.pi*r**2)*1
    p=irfft(S*G,N);return p
t0=5.
def rep(name,s,wd):
    print(name)
    for d in(2,3,4,5):
        p=run(s,d); pk=np.abs(p).max(); out=[]
        for lag in(2,5,10,20,50):
            i=(t>t0+r+lag-0.5)&(t<t0+r+lag+0.5); out.append(np.abs(p[i]).max()/pk)
        print(d,' '.join('%.2e'%o for o in out))
sig=0.3
g=np.exp(-((t-t0)/sig)**2)
rep('pulse net',g,0)
rep('pulse zero-mean (deriv)',np.gradient(g,dt),0)
for f in(5,20):rep('carrier f=%d'%f,np.exp(-((t-t0)/1.)**2)*np.cos(2*np.pi*f*(t-t0)),0)
