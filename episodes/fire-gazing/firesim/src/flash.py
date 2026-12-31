import subprocess,numpy as np
def r(ev,pl,a,b): 
  o=subprocess.run(['./comp',pl,'out/s1','out/spk1.bin',ev,str(a),str(b),'.4'],capture_output=True).stdout
  return np.frombuffer(o,np.uint16).reshape(b-a,-1).astype(float)
for t,pl in((1.51,'hero'),(3.32,'hero'),(8.96,'close'),(11.44,'close')):
  n=round(t*30);p=f'plates/{pl}_1080/plate.bin'
  d=(r('scene/evx.txt',p,n-2,n+5)-r('out/noev.txt',p,n-2,n+5)).clip(0).sum(1)
  print(t,'프레임 시각',[round((n-2+i)/30,3) for i in range(7)],np.round(d/max(d.max(),1),2))
