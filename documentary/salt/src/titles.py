import json
t=json.load(open('voice/timeline.json'))
f=open('type.ass','w')
f.write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Text,Noto Sans CJK KR,68,&H00FFFFFF,&H00FFFFFF,&H4A110901,&H66030000,-1,0,0,0,100,100,-0.4,0,1,2.5,3,5,0,0,0,1
Style: Name,Noto Serif CJK KR,86,&H00F7FAFF,&H00FFFFFF,&H95080402,&H77090602,0,0,0,0,100,100,1,0,1,1,2,5,0,0,0,1
Style: Meta,Noto Sans CJK KR,43,&H00FFFFFF,&H00FFFFFF,&H900A0602,&H88050403,0,0,0,0,100,100,1,0,1,1.2,2,5,0,0,0,1
Style: Num,Liberation Serif,154,&H00FFFFFF,&H00FFFFFF,&H95080402,&H88050403,0,0,0,0,100,100,1,0,1,1,1,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
""")
def stamp(t,ass=True):
 i=round(t*1000)
 if not ass:return f'{i//3600000:02}:{i//60000%60:02}:{i//1000%60:02},{i%1000:03}'
 i=round(t*100)
 return f'{i//360000}:{i//6000%60:02}:{i//100%60:02}.{i%100:02}'
def e(a,b,text,style,fx):
 print(f'Dialogue: 1,{stamp(a)},{stamp(b)},{style},,0,0,0,,{{{fx}}}{text}',file=f)
cs={i['id']:(i['start'],i['end']) for i in t['scenes']}
gold='FFCE8F';white='FFFAF0';cyan='99DCF9';mint='62E9D6'
def tag(sc,text,x,y,size,style='Meta',color=white,delay=.32,stop=0,spacing=1,an=4):
 a,b=cs[sc] if isinstance(sc,str) else sc
 bgr=color[4:]+color[2:4]+color[:2]
 e(a+delay,b-stop-.11,text,style,rf'\an{an}\move({x},{y+13},{x},{y},0,790)\fad(440,365)\fs{size}\fsp{spacing}\1c&H{bgr}&\blur0.42')
def label(sc,sub,main,detail='',y=400):
 tag(sc,sub,124,y-87,36,'Meta',gold,.24,0,3)
 tag(sc,main,120,y,79,'Name',white,.46,0,1.4)
 if detail:tag(sc,detail,124,y+87,41,'Meta',cyan,.75)
tag((.1,4.7),'QUASAR LAB',960,177,42,'Meta',white,.32,0,11,5)
tag('title','퀘이사랩   과학 다큐멘터리',155,331,42,'Meta',gold,.28,0,4)
tag('title','소금은 언제',145,465,142,'Name',white,.54,0,6)
tag('title','녹는가',145,625,142,'Name',white,.87,0,6)
tag('pair','Na⁺   나트륨 이온',138,131,52,'Meta',gold)
tag('pair','Cl⁻   염화 이온',1782,131,52,'Meta',mint,an=6)
label('water','MOLECULE','물 분자','H₂O')
label('cloud','H₂O   /   DFT','전자 밀도','PBE0  ·  def2-SVPD',361)
tag('cloud','밝기와 등밀도면으로 표현',124,512,35,'Meta',white,1.15)
label('slice','H₂O   /   단면','전자 밀도','밝을수록 높은 밀도',394)
tag('slice','＋   원자핵의 위치',124,553,41,'Meta',white,7.65)
label('potential','H₂O   /   표면','정전기 전위','',354)
tag('potential','−    산소 쪽',126,472,52,'Meta','FF8974',3.78)
tag('potential','＋   수소 쪽',126,547,52,'Meta','83BCFF',5.16)
label('dipole','H₂O','전기 쌍극자','분자 전체의 전하   0',366)
for sc,name,atom,d in [('sodium','나트륨 이온','Na⁺','산소 쪽이 접근'),('chloride','염화 이온','Cl⁻','수소 쪽이 접근')]:
 tag(sc,'전자 밀도   /   '+name+'과 물' if sc=='sodium' else '전자 밀도   /   염화 이온과 물',115,104,43,'Meta',gold)
 tag(sc,d,115,171,52,'Name')
 tag(sc,'H₂O',820 if sc=='sodium' else 769,774,60,'Meta',white,.43,0,2,5)
 tag(sc,atom,1380 if sc=='sodium' else 1428,774,60,'Meta',white,.43,0,2,5)
label('delta','Na⁺   ·   H₂O','전자 밀도 차','',285)
tag('delta','＋   증가',124,404,54,'Meta',gold,1.62)
tag('delta','−    감소',124,484,54,'Meta',mint,2.1)
tag('delta','결합 전 두 밀도의 합과 비교',124,592,35,'Meta',white,2.55)
for sc in ['lattice','rim','crumble','helium','contact','quench','equil']:
 tag(sc,'개념 모형',1794,87,36,'Meta','E8F3FF',.16,0,1,6)
tag('crumble','나노결정의 붕괴',113,129,65,'Name')
tag('crumble','O’Neill et al.    /    2024',117,207,38,'Meta',gold)
label((129.2,138.37),'2026   /   극저온 실험','헬륨 나노방울','페닝 이온화 전자 분광법',396)
for sc,sub,val,ex,sh in [('contact','계산   /   물 분자 수','12–15','두 이온의 분리',2.2),('quench','실험   /   물 분자 수','≈ 30','NaCl 신호 소멸',4.1)]:
 tag(sc,sub,120,297,43,'Meta',gold,.38,0,2)
 tag(sc,val,110,444,160,'Num',white,sh)
 tag(sc,ex,120,583,59,'Name',cyan,sh+.49)
tag('boundary','극저온 물 분자 집단',120,149,61,'Name')
tag('boundary','벌크 수용액과 다른 조건',122,223,41,'Meta',gold,.68)
tag((171.3,178.83),'포화 용액의 동적 평형',120,107,56,'Name')
tag((179.03,183.4),'결정 성장',120,107,56,'Name')
tag((188.6,192.17),'QUASAR LAB',960,469,57,'Meta',white,.15,0,13,5)
tag((188.6,192.17),'퀘이사랩',960,565,53,'Name',gold,.43,0,6,5)
# Boundaries follow forced-aligned Korean phrases.
cues=[]
parts={4:['그렇다면 원자의 세계에서,','소금은 어느 순간에 녹았다고 할 수 있을까요?'],8:['산소 원자 하나와 수소 원자 두 개.','이 세 원자핵 주위에 전자 열 개가 분포합니다.'],9:[],10:['공간을 아주 작게 나누고,','각 구역에서 평균적으로 전자가','얼마나 발견될지 나타낸 겁니다.'],11:['구름을 가로질러 보면,','산소 원자핵 가까이에서 밀도가 급격히 높아집니다.'],13:['산소 쪽은 붉은색으로 표시한 음의 전위가,','두 수소 쪽은 푸른색의 양의 전위가 나타납니다.'],14:['분자 전체의 전하는 영이지만,','어느 방향에서 다가오느냐에 따라','이온이 느끼는 힘은 달라집니다.'],15:['양전하를 띤 나트륨 이온 곁에서는','물 분자의 산소 쪽이 이온을 향하는 경향이 있습니다.'],16:['음전하를 띤 염화 이온 곁에서는,','수소 하나가 이온 쪽으로 가까이 다가갑니다.'],20:['모서리에 있는 이온은 결정 깊숙이 있는 이온보다','붙잡아 주는 이웃이 적습니다.'],22:['2024년에 발표된 나노 결정의 모의실험에서는,','뜻밖의 변화가 포착됐습니다.'],23:['한동안 이온이 하나씩 떨어져 나가다가,','작아진 결정의 나머지 부분이 빠르게 무너졌습니다.'],25:['2026년, 한 연구팀은','극저온의 헬륨 방울 안에 염화 나트륨과 물을 넣고,','방출되는 전자의 에너지를 분석했습니다.'],26:['연구진의 계산에서는','물 분자가 열두 개에서 열다섯 개쯤 모였을 때,','두 이온 사이로 물이 들어가면서','분리된 구조가 나타났습니다.'],27:['그런데 실험에서 염화 나트륨 특유의','전자 신호가 완전히 사라진 건,','물 분자가 서른 개 정도에 이르렀을 때였습니다.'],29:['이 숫자들은 극저온의 작은 물 분자 집단에서','얻은 결과입니다.','바닷속에서 소금이 녹기 위한','최소 개수를 뜻하지는 않습니다.'],30:['바닷물이 증발해 소금으로 포화되면,','결정 표면을 떠나는 이온과 되돌아오는 이온의 양이','평균적으로 같아집니다.'],32:['그렇게 수많은 이온이 격자 속 제자리를 찾아가면서,','다시 하나의 직각이 태어납니다.']}
for i,s in enumerate(t['sentences'],1):
 if i not in parts:
  cues.extend([(q['start'],q['end'],q['text'])for q in t['captions']if q['sentence']==s['id']]);continue
 txt=parts[i] or [s['text']]
 assert ' '.join(txt)==s['text']
 marks=[a for a in s['chars']if a['c'].isalnum()]
 def clean(x):x=x.replace('결쩡','결정').replace('직깍','직각').replace('바다쏙','바닷속').replace('열다섣깨','열다섯개');return ''.join(j for j in x if j.isalnum())
 spoken=clean(''.join(a['c'] for a in marks))
 z=0
 for j,l in enumerate(txt):
  post=clean(''.join(txt[j+1:]))
  b=len(marks)-len(post)
  assert spoken[b:]==post,(i,spoken,post)
  cues.append((marks[z]['start'],marks[b-1]['end'],l))
  z=b
out=open('Salt.ko.srt','w')
for i,(a,b,x) in enumerate(cues):
 b=min(b+.24,cues[i+1][0]-.035 if i+1<len(cues) else 999)
 a-=.035
 e(a,b,x,'Text',r'\pos(960,951)\fad(52,73)\blur0.45')
 print(i+1,stamp(a,0)+' --> '+stamp(b,0),x,'',sep='\n',file=out)
 if b-a<.9 or len(x)>29:print('check',x,b-a)
