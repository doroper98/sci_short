"""큰 사건표에 잔 '타닥'을 더한다(유체에는 영향을 주지 않는 작은 터짐)."""
import json,sys,numpy as np
D=float(sys.argv[1]);rg=np.random.default_rng(21);ev=json.load(open('scene/ev.json'));A=json.load(open('audio/grains.json'));en=np.array([a['en'] for a in A]);snr=np.array([a['snr'] for a in A]);du=np.array([a['dur'] for a in A])
order=[i for i in np.argsort(en) if snr[i]>19 and du[i]>.0125];used={e['g'] for e in ev};t=0;new=[]
while True:
    rate=2.1*(1+.75*np.sin(t*.9+1)*np.sin(t*.37)) # 몰렸다 뜸해지는 흐름
    t+=rg.exponential(1/max(.5,rate))
    if t>D-.1:break
    k=1+rg.poisson(1.3);u=t;s=min(.24,.055*(1-rg.uniform())**(-1/1.6));src=ev[int(rg.integers(len(ev)))]
    for q in range(k):
        r=np.clip((s/.24)**.6,0,1);c=int(len(order)*(.35+.6*r));pool=[j for j in order[max(0,c-60):c+60] if j not in used];j=int(rg.choice(pool or order));used.add(j)
        new.append(dict(t=round(u,4),s=round(float(s),3),p=(np.array(src['p'])+rg.normal(size=3)*.008).round(4).tolist(),d=src['d'],g=j));u+=rg.uniform(.035,.17);s*=rg.uniform(.6,1.25);s=min(s,.24)
        if u>D-.05:break
ev=sorted(ev+new,key=lambda e:e['t']);json.dump(ev,open('scene/evx.json','w'));open('scene/evx.txt','w').write(''.join('%.4f %.3f %.4f %.4f %.4f %.3f %.3f %.3f\n'%(e['t'],e['s'],*e['p'],*e['d']) for e in ev));print(len(ev),len(ev)/D)
