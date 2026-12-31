"""사건표 → 소리. 실제 녹음에서 뗀 알갱이를 화면 사건의 시각에 놓고, 녹음의 바탕 소리를 이어 붙인다. mix.py ev.json lum.txt 초 out.wav [dist:close 구간 a-b]"""
import numpy as np,soundfile as sf,json,sys
from scipy.signal import butter,sosfiltfilt,sosfilt
SR=44100;ev=json.load(open(sys.argv[1]));lum=np.loadtxt(sys.argv[2]);D=float(sys.argv[3]);out=sys.argv[4];clo=[tuple(map(float,q.split('-'))) for q in sys.argv[5:]]
G=np.load('audio/grains.npz');A=json.load(open('audio/grains.json'));n=int(D*SR);rg=np.random.default_rng(4);y=np.zeros((n+SR,2));P=y.copy()
near=lambda t:any(a<=t<b for a,b in clo)
def put(buf,g,t,amp,pan,on):
    i=int(round(t*SR))-on;g=g/np.abs(g).max()*amp
    if i<0:g=g[-i:];i=0
    m=min(len(g),len(buf)-i);buf[i:i+m,0]+=g[:m]*np.sqrt(.5*(1-pan))*1.414;buf[i:i+m,1]+=g[:m]*np.sqrt(.5*(1+pan))*1.414
log=[]
for e in ev:
    if e['t']>=D:continue
    a=np.clip(.86*e['s']**.85,.02,.9)*(1.25 if near(e['t']) else 1.);put(P,G[f"g{e['g']}"],e['t'],min(a,.95),np.clip(e['p'][0]*1.6,-.45,.45),A[e['g']]['on']);log.append(e['t'])
small=[i for i,q in enumerate(A) if q['snr']>18 and q['dur']<.02]
t=0
while t<D:
    t+=rg.exponential(1/6.);i=int(rg.choice(small));put(P,G[f'g{i}'],min(t,D-.05),float(np.exp(rg.normal(np.log(.013),.55))),rg.uniform(-.5,.5),A[i]['on'])
# 바탕
bp=butter(3,[70,9000],'bp',fs=SR,output='sos');hh=butter(2,1500,'hp',fs=SR,output='sos');src=[]
for f in ['2-65747-A','3-65748-A','3-147965-A','4-181563-A']:
    x,_=sf.read(f'/home/claude/karolpiczak/esc-50/audio/{f}-12.wav');x=x if x.ndim==1 else x.mean(1);x=sosfiltfilt(bp,x);h=np.abs(sosfiltfilt(hh,x));m=220;e=np.sqrt(np.convolve(h*h,np.ones(m)/m,'same'));med=np.median(e);g=np.minimum(1,(2.2*med/(e+1e-9)));k=np.hanning(900);k/=k.sum();g=np.convolve(np.minimum.reduce([np.roll(g,s) for s in(-300,-150,0,150,300)]),k,'same');x=(x*g)[2000:-2000];src.append(x/np.sqrt((x**2).mean()))
W=int(2.4*SR);H=int(1.6*SR);win=np.ones(W);r=W-H;win[:r]=np.sin(np.linspace(0,np.pi/2,r));win[-r:]=np.cos(np.linspace(0,np.pi/2,r));B=np.zeros((n+SR+W,2));i=0;k=0
while i<n:
    for c in(0,1):s=src[(k+c)%4];o=rg.integers(0,len(s)-W);B[i:i+W,c]+=s[o:o+W]*win
    i+=H;k+=1
B=B[:n+SR];l=np.interp(np.arange(n+SR)/SR,np.arange(len(lum))/30,lum);l=l/l.mean();lo=butter(2,420,'lp',fs=SR,output='sos');low=sosfilt(lo,B,axis=0);hi=B-low
B=low*(l[:,None]**.9)*.0085+hi*(.75+.25*l[:,None])*.0052
if out.endswith('.npz'):np.savez(out,P=P[:n].astype(np.float32),B=B[:n].astype(np.float32),sr=SR);print('npz',n/SR,abs(P).max(),20*np.log10(np.sqrt((B[:n]**2).mean())));sys.exit()
y=P+B
for a,b in clo:y[int(a*SR):int(b*SR)]*=1.12
y=y[:n];y=np.tanh(y*1.0/.98)*.98;f=int(.25*SR);y[-f:]*=np.linspace(1,0,f)[:,None];y[:400]*=np.linspace(0,1,400)[:,None]
sf.write(out,y,SR,subtype='PCM_24');print('peak %.2f rms %.1f dB bed %.1f dB'%(abs(y).max(),20*np.log10(np.sqrt((y**2).mean())),20*np.log10(np.sqrt((B[:n]**2).mean()))))
