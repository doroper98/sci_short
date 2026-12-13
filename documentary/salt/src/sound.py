from scipy.signal import butter,sosfilt,resample_poly
import numpy as np,soundfile as sf,json
R=np.random.default_rng(7601)
s=48000
t=json.load(open('voice/timeline.json'))
c={i['id']:i['start'] for i in t['scenes']}
n=round(t['duration']*s)
mix=np.zeros((n,2),'f')
def put(a,f,g=1,p=0):
 i=round(a*s)
 if i>=n:return
 f=f[:n-i]*g
 mix[i:i+len(f),0]+=f*np.sqrt(1-p)
 mix[i:i+len(f),1]+=f*np.sqrt(1+p)
def time(d):return np.arange(round(s*d),dtype='f')/s
def tone(a,k,d,g,p=0,attack=.011):
 x=time(d);f=440*2**((k-69)/12)
 y=x*6.2831853*f
 if attack>.1:
  l=.22*np.sin(3.7*x+.5*k)
  snd=.62*np.sin(y+l)+.36*np.sin(y*1.0028-l)+.22*np.sin(2*y-.2*l)+.09*np.sin(3.002*y+l)+.05*np.sin(5*y)
  env=(1-np.exp(-x/attack))*np.minimum(1,(d-x)*.42)**1.8
 else:
  snd=np.sin(y)+np.sin(1.00145*y)*.42+.38*np.sin(2.001*y)*np.exp(-x*.7)+.2*np.sin(3.007*y)*np.exp(-x*1.38)+.14*np.sin(5.03*y)*np.exp(-x*3.1)
  env=(1-np.exp(-x/attack))*np.exp(-x*5.8/d)*np.minimum(1,(d-x)*3)
 put(a,env*snd,g,p)
def air(a,d,lo,hi,g,p):
 x=time(d)
 y=sosfilt(butter(3,[lo,hi],fs=s,btype='bandpass',output='sos'),R.standard_normal(len(x)))
 put(a,y/y.std()*np.sin(np.pi*x/d)**2,g,p)
def ping(a,f,g=.032):
 x=time(.56)
 put(a,np.sin(6.283185*f*(x-.007*(1-np.exp(-x*44))))*np.exp(-x*17)*np.minimum(1,x*274),g,R.uniform(-.72,.72))
def hit(a):
 x=time(4)
 put(a,np.sin(6.283185*(45*x+7.2*(1-np.exp(-x*5))))*np.exp(-1.8*x)*np.minimum(1,x*18),.074)
 air(a,2.6,45,123,.012,0)
chords=[[38,45,53,60,64,69],[34,41,50,57,62,65],[41,48,57,60,64,69],[36,43,52,55,62,67],[31,38,46,53,57,65],[33,40,50,55,57,64]]
for j,a in enumerate(np.arange(.02,t['duration']-4,6.22)):
 chord=chords[[0,1,2,3,4,0,1,2,4,3,1,0,4,5,0,5,1,0,4,5,0,1,2,4,0,3,5,4,1,3,0,0][j%32]]
 amp=.78 if 127<a<168 else 1
 for z in range(5):tone(a+.09*z,chord[z],8.45,[.022,.014,.010,.006,.004][z]*amp,(z-2)*.27,1.12)
 for i,z in enumerate([3,5,4,2,3,5,4,5]):
  if (i+j)%4==1 or (i>2 and not 65<a<125) or j in (0,20,23,25):continue
  tone(a+i*.7775,chord[z]+(12 if j%3==0 else 0),4.41,(.017 if i==0 else .009)*amp,.5*np.sin(i-j))
for j in range(6):
 a=.07+j*2.84 if j<3 else c['final']-9+j*2.68
 air(a,4.94,60,425,.012,(-1)**j*.48);air(a+.3,3.7,455,2580,.004,(-1)**j*.58)
for sc in ['title','cloud','lattice','helium','final']:
 a=c[sc];air(a-1.78,3.4,100,960,.013,-.36);hit(a);tone(a+.02,74,6,.026,.43)
for sc in ['water','slice','potential','sodium','chloride','delta','rim','contact','boundary']:
 a=c[sc];air(a-.94,1.9,155,1560,.006,.31)
for sc,offset in [('grain',4.9),('pair',3.4),('rim',5.9),('crumble',9.5),('contact',4.3)]:
 a=c[sc]+offset
 for i in range(13):ping(a+R.uniform(0,1.4),R.uniform(380,1330),R.uniform(.006,.026))
 if sc in ['grain','crumble']:hit(a);air(a,.8,565,4720,.012,.26)
for a in (c['grain'],c['final']+.8):
 for i in range(17):ping(a+.27*i,880*2**(R.choice([0,3,5,7,10,12])/12),.009)
for d,g in [(7403,.19),(11627,.16),(18656,.115),(28105,.097)]:
 mix[d:]+=mix[:-d,::-1]*g
v,s0=sf.read('voice/narration.wav')
v=resample_poly(v,s,s0)
v=np.pad(v[:n],(0,max(0,n-len(v))))
v=sosfilt(butter(2,60,btype='highpass',fs=s,output='sos'),v)
v=.42*np.tanh(v*1.6)
mix*=.0135/mix.std()
mix*=np.minimum(1,np.arange(n)[::-1]/s/2.62)[:,None]
print('Voice rms',v.std(),'score rms',mix.std(),'peak',abs(v).max())
sf.write('mix.wav',mix+v[:,None]*.084/v.std(),s,subtype='PCM_24')
