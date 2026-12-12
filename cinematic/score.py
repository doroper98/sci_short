import sys,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt
p=sys.argv[1]
salt=p=='salt'
tl=json.load(open(p+'/audio/timeline.json'))
rng=np.random.default_rng(2309)
fs=48000
n=int(tl['duration']*fs)
music=np.zeros((n,2),'f')
def put(start,x,pan,level):
 i=round(start*fs)
 if i>=n:return
 x=x[:min(n-i,len(x))]*level
 music[i:i+len(x),0]+=x*np.sqrt(1-pan)
 music[i:i+len(x),1]+=x*np.sqrt(1+pan)
def note(t,key,d,a,pan=0,pad=False):
 u=np.arange(round(d*fs))/fs
 f=440*2**((key-69)/12)
 env=(1-np.exp(-u*(3 if pad else 152)))*np.exp(-u*(2.9 if pad else 4.8)/d)*np.minimum(1,(d-u)*5)
 v=sum(np.sin(u*6.283185*f*h+.19*np.sin(u*3.1))*g*np.exp(-u*i*.82)for i,(h,g)in enumerate([(1,1),(2.003,.39),(3.008,.13),(4.039,.09)]))
 put(t,env*v,pan,a)
progress=([[50,57,62,64,69,73],[47,54,62,66,69,74],[43,50,59,62,66,69],[45,52,59,61,64,71]] if salt else [[38,45,53,57,64,69],[34,41,50,57,60,65],[41,48,57,60,65,67],[36,43,52,55,62,67]])
step=.375 if salt else .535
for j,t in enumerate(np.arange(.03,tl['duration']-1,8*step)):
 c=progress[j%4]
 for k in range(4):note(t+.07*k,c[k],6.6,.014 if k==0 else .008,(k-2)*.21,True)
 for i,k in enumerate([2,4,3,5,4,3,2,4] if salt else [2,4,3,5]):
  if (i+j)%5==1 or (not salt and j<3 and i>1):continue
  note(t+i*step*(1 if salt else 1.43),c[k]+(12 if j%3==1 and i%2 else 0),2.3,.012 if i else .019,.4*np.sin(i+j))
for cut in tl['scenes']:
 t=cut['start']
 u=np.arange(fs*2)/fs
 noise=sosfilt(butter(2,[130,1540] if salt else [72,740],fs=fs,btype='bandpass',output='sos'),rng.normal(size=len(u)))
 put(max(0,t-.62),noise*np.exp(-((u-.63)/.39)**2),.1,.071)
 note(t,74 if salt else 45,3,.018,-.3)
for t in ([.22,1.76,2.9,8.27,12,17,23.15,30.23,36.55,37,41.19,51,54,56.9,59,62,64.4,68.23]if salt else [1.1,4,12.3,16.81,19.4,23.1,27.79,30.2,34.47,38.2,42.8,43.74,46.29,50.47,55,63.4,68.2,73.48,78.32,81.5]):
 u=np.arange(fs)/fs
 f=rng.uniform(385,953) if salt else rng.choice([110,220,330,440,660])
 x=np.sin(6.283*f*(u-(.024 if salt else .002)*(1-np.exp(-u*24))))*np.exp(-u*(18 if salt else 6))*np.minimum(1,u*125)
 put(t,x,rng.uniform(-.6,.6),.068)
for d,g in [(6531,.21),(9271,.18),(21612,.12)]:music[d:]+=music[:-d,::-1]*g
voice,s=sf.read(p+'/audio/narration.wav')
a=resample_poly(voice,160,147)[:n]
a=a[:n] if len(a)>=n else np.pad(a,(0,n-len(a)))
a=.38*np.tanh(a*1.43)
music*=np.minimum(1,np.arange(n)[::-1]/fs/1.9)[:,None]
print('rms music and voice',np.std(music),np.std(a))
sf.write(p+'/mix.wav',music*.84+a[:,None],fs)
