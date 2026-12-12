"""Original stereo synthesis, sampled at 48 kHz. Markers resolve to measured MMS onsets."""
from pathlib import Path
import json,sys
import numpy as np
import soundfile as sf
from scipy.signal import butter,sosfilt
out=Path(sys.argv[1])
tl=json.loads((out/'narration/timeline.json').read_text())
assert not tl['degraded']
score=json.loads(Path(__file__).with_name('sound.json').read_text())
fs=48000
rng=np.random.default_rng(score['seed'])
mix=np.zeros((round(tl['duration']*fs),2),np.float32)
markers=[]
def time_of(ref):
    if isinstance(ref,(float,int)):return ref
    sid,_,w=ref.partition('/')
    if sid.startswith('s') and sid[1:].isdigit():
        s=tl['sentences'][int(sid[1:])-1]
        if not w:return s['start']
        if w=='end':return s['end']
        k=s['tts'].index(w)
        assert s['chars'][k]['c']==s['tts'][k]
        return s['chars'][k]['start']
    return next(item['start'] for item in tl['scenes'] if item['id']==ref)
def put(start,x,db,pan,echo=.12):
    x=x/max(.005,np.max(np.abs(x)))*10**(db/20)
    for shift,gain,offset in [(0,1,pan),(.053,echo,-.68*pan),(.101,echo*.58,.71*pan),(.189,echo*.31,-pan)]:
        start_i=round((start+shift)*fs)
        a=max(0,-start_i);b=min(len(x),len(mix)-start_i)
        if b<=a:continue
        mix[start_i+a:start_i+b]+=x[a:b,None]*gain*np.sqrt([.5-.5*offset,.5+.5*offset])
def event(sec,kind,hz,db,pan,span=1.0):
    markers.append(dict(time=round(sec,4),kind=kind,hz=round(hz,3),db=db,pan=round(pan,2)))
    a=np.arange(round(fs*span))/fs;v=a/span;w=a*np.pi*2*hz
    def water_noise(band):
        x=sosfilt(butter(2,band,btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(a)))
        return x/np.std(x)
    if kind=='glass':
        x=sum(h*np.sin(w*r)*np.exp(-v*d) for h,r,d in [(1,1,5.5),(.34,2.006,7),(.17,2.72,12),(.11,4.025,19),(.06,5.82,22)])
        x+=.085*water_noise([1100,6700])*np.exp(-v*95)
        x*=1-np.exp(-a/.0024)
    elif kind=='droplet':
        phase=w+hz*2*np.pi*(.31*a-.018*(1-np.exp(-31*a)))
        x=(np.sin(phase)+.3*np.sin(phase*1.98))*np.exp(-v*10.5)*(1-np.exp(-a/.003))
        x+=.13*water_noise([500,2400])*np.exp(-v*14)*np.sin(np.pi*v)**.33
    elif kind=='current':
        x=(water_noise([110,1070])+.24*water_noise([1400,4300]))*np.sin(np.pi*v)**1.55
        x+=.43*np.sin(w*(1+.4*v))*np.sin(np.pi*v)**3.3
    elif kind=='ray':
        x=(np.sin(w*(.88+.22*v))+.4*np.sin(2.02*w)+.17*water_noise([480,3500]))*np.sin(np.pi*v)**2.55
    elif kind=='wood':
        x=(np.sin(w)+.46*np.sin(w*1.489)+.37*np.sin(w*2.37)+.11*water_noise([800,3800]))*np.exp(-v*10)*(1-np.exp(-a/.0013))
    elif kind=='resonance':
        x=(np.sin(w)+.55*np.sin(w*1.501)+.25*np.sin(w*2.012)+.09*np.sin(w*3.015))*np.sin(np.pi*v)**1.7
        x+=.19*water_noise([95,400])*np.sin(np.pi*v)**1.4
    else:raise ValueError(kind)
    x*=np.clip((span-a)/.014,0,1)
    put(sec,x,db,pan)
for ref,delay,kind,hz,db,pan,span in score['events']:
    if isinstance(ref,str) and ref.startswith('s') and ref[1:3].isdigit() and int(ref[1:3])>len(tl['sentences']):continue
    t=time_of(ref)+delay
    if kind in ['pour','spray','tick']:
        n={'pour':38,'spray':11,'tick':9}[kind]
        if kind=='pour':event(t,'current',hz*.35,db+1.3,pan,span)
        for j in range(n):
            p=(j+rng.random()*.7)/n
            h=hz*(1+rng.uniform(-.37,.66))
            event(t+p*span,'wood' if kind=='tick' else 'droplet',h,db-4+6*np.sin(np.pi*p)-rng.random()*6,
                np.clip(pan+rng.uniform(-.38,.38),-.8,.8),rng.uniform(.12,.32))
    else:event(t,kind,hz,db,pan,span)
end=min(len(mix),int(.6*fs));mix[-end:]*=np.linspace(1,0,end)[:,None]
assert np.max(abs(mix))<.9
sf.write(out/'sfx.wav',mix,fs,subtype='PCM_24')
(out/'sound-design.json').write_text(json.dumps(dict(rate=fs,origin='synthesized procedural foley',events=markers),indent=2)+'\n')
print(len(markers),'events, stereo peak',np.max(abs(mix)))
