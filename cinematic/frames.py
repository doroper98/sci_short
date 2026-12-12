import os,sys,subprocess,json
from pathlib import Path
from PIL import Image
kind=sys.argv[1]
p=Path(kind)
if (p/'audio/timeline.json').exists():
 t=json.load(open(p/'audio/timeline.json'))
 with open(p/'cuts','w') as f:
  for r in t['scenes']:print(r['id'],r['start'],r['end'],file=f)
items=sys.argv[2:]
if not items:quit()
w=int(os.getenv('WIDTH','450'));h=w*16//9
cols=min(len(items),int(os.getenv('COLS','4')))
sheet=Image.new('RGB',(cols*306,((len(items)+cols-1)//cols)*544))
for i,ss in enumerate(items):
 n=round(float(ss)*24)
 r=subprocess.run(['./movie',kind,str(w),'24',str(n),str(n+1)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 im=Image.frombytes('RGB',(w,h),r.stdout)
 im.save(f'test/{kind}{ss}.jpg',quality=95)
 sheet.paste(im.resize((306,544),Image.Resampling.LANCZOS),(306*(i%cols),544*(i//cols)))
sheet.save('test/'+kind+'.jpg',quality=92)
