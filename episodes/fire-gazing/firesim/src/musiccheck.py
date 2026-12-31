"""배경음악이 타닥 소리를 가리는지 잰다. 음악 크기는 저장소 표준(내레이션 -20 dBFS 가정, 본문 22.5 dB 아래, 첫머리 8 dB 아래)."""
import soundfile as sf,numpy as np,json,subprocess
from scipy.signal import butter,sosfiltfilt
SR=44100;f,_=sf.read('out/fireL.wav');n=len(f)
subprocess.run(['ffmpeg','-loglevel','error','-y','-ss','0.55','-t','15','-i','/home/user/sci_short/assets/music/sb_lifeinsilico.mp3','-ar',str(SR),'-ac','2','out/m.wav'],check=True);m,_=sf.read('out/m.wav');m=np.pad(m,((0,max(0,n-len(m))),(0,0)))[:n];r=np.sqrt((m**2).mean())
base=10**(-42.5/20)/r;t=np.arange(n)/SR;g=np.interp(t,[0,.8,1.6],[10**(14.5/20)]*2+[1]);M=m*base*g[:,None]
b=butter(4,[2000,9000],'bp',fs=SR,output='sos');F=sosfiltfilt(b,f.mean(1));Q=sosfiltfilt(b,M.mean(1));w=220;env=lambda x:np.sqrt(np.convolve(x*x,np.ones(w)/w,'same'));eF,eQ=env(F),env(Q)
ev=json.load(open('scene/evx.json'));d=[]
for e in ev:
    i=int(e['t']*SR)
    if i<n-400:d.append(20*np.log10(eF[max(0,i-200):i+400].max()/(np.percentile(eQ[max(0,i-4000):i+4000],90)+1e-9)))
d=np.array(d);print('터짐',len(d),'음악보다 12 dB 이상 큰 비율 %.0f%%'%(100*(d>12).mean()),'중앙값 %.1f dB'%np.median(d),'최소 %.1f'%d.min())
fo=np.sqrt((sosfiltfilt(butter(4,[70,2000],'bp',fs=SR,output='sos'),f.mean(1))**2).mean());mo=np.sqrt((sosfiltfilt(butter(4,[70,2000],'bp',fs=SR,output='sos'),M.mean(1)[SR*2:])**2).mean());print('바탕 불 소리 - 음악(70~2000 Hz) %.1f dB'%(20*np.log10(fo/mo)))
y=f+M;fa=int(.4*SR);y[-fa:]*=np.linspace(1,0,fa)[:,None];sf.write('out/fire_music.wav',np.clip(y,-.98,.98),SR,subtype='PCM_24')
