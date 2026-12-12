"""Manual phrase boundaries using only the standard MMS character spans and pipeline caption mapper."""
from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from pipeline.narration import captions as cap
base=Path(sys.argv[1])
data=json.loads((base/'timeline.json').read_text())
if data['degraded']:raise RuntimeError("Requires MMS")
cuts=json.loads(Path(__file__).with_name('phrases.json').read_text())
cues=[]
for row in data['sentences']:
    text,tts,chars=row['text'],row['tts'],row['chars']
    assert ''.join(c['c'] for c in chars)==tts
    sid=row['id']
    if sid not in cuts:
        cues.extend(cap.cue_times(sid,text,tts,chars,(row['start'],row['end'])))
        continue
    mapping=cap.map_display_to_tts(text,tts)
    left=0
    for i in [text.index(k)+len(k) for k in cuts[sid]]+[len(text)]:
        chunk=text[left:i].strip()
        assert chunk and (i==len(text) or text[i]==' '),(sid,chunk)
        begin=cap.nchars(text[:left])
        end=begin+cap.nchars(chunk)-1
        first=cap._range_time(mapping[begin],chars,'start')
        last=cap._range_time(mapping[end],chars,'end')
        assert last>first
        cues.append(cap.Cue(sid,chunk,first,last))
        left=i
assert not cap.fit_cues(cues)
assert ' '.join(c.text for c in cues)==' '.join(r['text'] for r in data['sentences'])
data['captions']=[c.to_dict() for c in cues]
(base/'timeline.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
cap.write_srt(cues,base/'captions.srt')
print(len(cues),'MMS cues, longest',max(cap.nchars(q.text) for q in cues),'display characters')
