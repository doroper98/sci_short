from PIL import Image,ImageDraw,ImageFont,ImageFilter
import sys
im=Image.open(sys.argv[1]).convert('RGB');W,H=im.size;F='/home/user/sci_short/assets/fonts/GmarketSans'
L=Image.new('L',(W,H),0);d=ImageDraw.Draw(L)
def t(dr,s,y,sz,w,fill):
 f=ImageFont.truetype(F+w+'.otf',sz);ws=s.split(' ');g=sz*.28;x=W/2-(sum(f.getlength(q) for q in ws)+g*(len(ws)-1))/2  # 부분 글꼴에 빈칸 글자가 없어 낱말마다 그린다
 for q in ws:dr.text((x,y),q,font=f,fill=fill,anchor='lm');x+=f.getlength(q)+g
rows=[('모닥불에 우리는',330,66,'Medium',(241,237,230)),('왜 끌릴까?',414,66,'Medium',(241,237,230)),('불멍',566,176,'Bold',(255,164,92))]
for s,y,z,w,c in rows:t(d,s,y,z,w,230)
im=Image.composite(Image.new('RGB',(W,H),(6,6,8)),im,L.filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.8)));d=ImageDraw.Draw(im)
for s,y,z,w,c in rows:t(d,s,y,z,w,c)
im.save(sys.argv[2],quality=94)
