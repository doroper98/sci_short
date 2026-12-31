# 인코딩된 견본에서 소리 터짐과 화면 번쩍임·불똥 시각을 맞춰 본다
import subprocess,numpy as np,json,sys
f=sys.argv[1]
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
from scipy.signal import butter,sosfilt
h=sosfilt(butter(4,2500,'hp',fs=48000,output='sos'),a);e=np.abs(h)
W,H=270,480
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout,np.uint8).reshape(-1,H,W).astype(float)
ev=json.load(open('scene/evx.json'));ev=ev if isinstance(ev,list) else ev['events']
big=[1.51,3.32,5.89,8.96,11.44,11.96,14.51]
for t in big:
  i0=int((t-.06)*48000);w=e[i0:i0+int(.2*48000)];pk=(i0+np.argmax(w))/48000
  thr=.3*w.max();on=(i0+np.argmax(w>thr))/48000
  n=int(round(t*30));d=[np.sort(np.maximum(v[k]-v[k-1],0).ravel())[-60:].mean() for k in range(n-3,n+5) if k<len(v)]
  print(t,'소리 시작 %.3f 최고 %.3f'%(on,pk),'화면 변화 최대 프레임 %.3f'%((n-3+int(np.argmax(d)))/30),np.round(d,0))
