import subprocess,sys,os
from PIL import Image
p=sys.argv[1];src=p+'-film.mp4'
m=[1,4.8,10,15.99,18,25,32,38,43,49,60,69]if p=='salt' else [2,5,9,17.8,25,32,39,49,52,61,79,84]
sheet=Image.new('RGB',(4*270,480*3))
for i,t in enumerate(m):
 f=f'test/{p}_v{i}.jpg'
 subprocess.run(['ffmpeg','-threads','2','-v','error','-y','-ss',str(t),'-i',src,'-frames:v','1','-vf','scale=270:480','-q:v','2',f],check=True)
 sheet.paste(Image.open(f),(i%4*270,i//4*480))
sheet.save('test/'+p+'-out.jpg',quality=95)
