"""실제 장작불 녹음(ESC-50 의 ESC-10 부분집합, CC BY 3.0)에서 '탁' 알갱이와 바탕 소리를 떼어 낸다."""
import soundfile as sf,glob,os,numpy as np,json
from scipy.signal import butter,sosfiltfilt
SR=44100;D='/home/claude/karolpiczak/esc-50/audio/'
use='1-17150-A 1-17742-A 1-7057-A 2-18766-A 2-18766-B 2-28314-A 2-28314-B 2-30322-A 2-30322-B 3-104632-A 3-104958-A 3-145774-A 3-158476-A 4-164661-B 4-170247-A 4-170247-B 4-182368-A 4-182369-A 4-181563-A 5-189212-A 5-193473-A 5-193473-B 5-189237-A 1-17808-A 1-17808-B 3-120644-A'.split()
hp=butter(4,90,'hp',fs=SR,output='sos');hh=butter(2,1500,'hp',fs=SR,output='sos');G=[];A=[]
for n in use:
    x,sr=sf.read(D+n+'-12.wav');assert sr==SR;x=x if x.ndim==1 else x.mean(1);x=sosfiltfilt(hp,x);h=sosfiltfilt(hh,x);m=44
    e=np.sqrt(np.convolve(h*h,np.ones(m)/m,'same'))[::m];w=151;bed=np.array([np.median(e[max(0,i-w):i+w]) for i in range(len(e))])+1e-6
    i=3
    while i<len(e)-8:
        if e[i]>5*bed[i] and e[i]>4e-4 and e[i]>2.2*e[i-3:i-1].mean():
            j=i+int(np.argmax(e[i:i+5]));k=j+1
            while k<min(len(e)-1,j+220) and e[k]>max(2.0*bed[j],e[j]*.012) and not(k>j+6 and e[k]>.5*e[j] and e[k]>3*e[k-2]):k+=1
            a=max(0,i*m-160);b=min(len(x),k*m+300);g=x[a:b].copy();f=min(260,len(g)//3);g[:80]*=np.linspace(0,1,80);g[-f:]*=np.linspace(1,0,f)**2
            X=np.abs(np.fft.rfft(g))**2;fr=np.fft.rfftfreq(len(g),1/SR);pk=abs(g).max()
            if pk<.98 and pk>.004:G.append(g.astype(np.float32));A.append(dict(src=n,t=i*m/SR,dur=len(g)/SR,pk=float(pk),en=float((g*g).sum()),cen=float((fr*X).sum()/X.sum()),snr=float(20*np.log10(e[j]/bed[j])),on=int(np.argmax(abs(g)))))
            i=k+2
        else:i+=1
print(len(G));a=lambda k:np.array([q[k] for q in A])
for k in('dur','pk','cen','snr'):print(k,np.percentile(a(k),[5,25,50,75,95]).round(4))
np.savez('audio/grains.npz',**{f'g{i}':g for i,g in enumerate(G)});json.dump(A,open('audio/grains.json','w'))
