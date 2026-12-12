import sys,json
p=sys.argv[1]
t=json.load(open(p+'/audio/timeline.json'))
salt=p=='salt'
f=open(p+'/type.ass','w')
f.write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Text,Noto Sans CJK KR,69,&H00FFFFFF,&H00FFFFFF,&H83100A05,&H9F080506,-1,0,0,0,100,100,-0.6,0,1,2.8,3,5,0,0,0,1
Style: Hero,Noto Serif CJK KR,102,&H00F4FAFF,&H00FFFFFF,&H9F190C08,&H951C0906,-1,0,0,0,100,100,1,0,1,1,3,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
""")
def tm(s):
 x=round(s*100)
 return f'0:{x//6000:02}:{x//100%60:02}.{x%100:02}'
def ev(a,b,txt,style='Text',cmd=''):
 print(f'Dialogue: 1,{tm(a)},{tm(b)},{style},,0,0,0,,{{{cmd}}}{txt}',file=f)
def title(a,b,txt,y,size,spacing=1,style='Hero'):
 ev(a,b,txt,style,rf'\move(540,{y+24},540,{y},0,930)\fad(365,385)\fs{size}\fsp{spacing}')
for i,c in enumerate(t['captions']):
 s=c['text']
 if len(s)>16 and ' ' in s:
  k=min([k for k,v in enumerate(s)if v==' '],key=lambda k:abs(k-len(s)*.5))
  s=s[:k]+r'\N'+s[k+1:]
 ev(c['start'],min(c['end']+.19,t['captions'][i+1]['start']if i+1<len(t['captions'])else 999),s,cmd=r'\pos(530,1482)\fad(62,90)')
if salt:
 for a,b,s in [(3.4,7.86,'한 방울의 소금'),(15.42,17.24,'Na⁺'),(17.3,19.27,'Cl⁻'),(23.4,26.3,'H₂O'),(31,35,'결정의 모서리'),(37,40.9,'수화'),(41.6,44.9,'Cl⁻'),(57,61.65,'녹는 양  =  붙는 양'),(61.7,64,'포화'),(68.2,71.6,'다시, 결정')]:
  title(a,b,s,314,99 if len(s)>4 else 129,3)
else:
 title(3.55,10.7,'히로시마',295,108,8)
 title(3.9,10.7,'1 9 4 5     ·     0 8     ·     0 6',411,46,0,'Text')
 for a,b,s,sz in [(12.6,16.35,'?',212),(16.5,19.2,'0.7 g',175),(46.38,50.28,'E = Δm c²',119),(68.25,73.27,'E = Δm c²',119),(73.47,76.57,'3억 m/s',120),(76.76,81.35,'63조 J',158)]:title(a,b,s,905,sz)
 title(23.6,27.01,'빛을 가둔 상자',297,90,4)
 title(51.2,54.9,'핵분열',308,99,6)
 title(81.6,87,'0.7 g',333,135,3)
