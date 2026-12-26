"""미리보기 시각표: 음성 없이 글자 수로 어림한 timeline.json 을 만든다(장면 정지화면 확인용).
완성본에는 쓰지 않는다 — degraded: true 라서 finish.py 가 거절한다. 실제 시각표는 narrate.py 가 만든다.
  python3 episodes/sun-magnetic-field/tools/preview_timeline.py OUT.json"""
import json, sys, re
from pathlib import Path
E = Path(__file__).resolve().parents[1]
d = json.loads((E / 'script.json').read_text('utf-8'))
RATE = 6.2; t = d['lead_sec']; S = []; caps = []
for s in d['sentences']:
    tts = s.get('tts', s['text']); n = len(re.findall('[가-힣]', tts)); dur = n / RATE + 0.12 * tts.count(',')
    a = t; chars = []; q = t
    for c in tts:
        w = 1 / RATE if re.match('[가-힣]', c) else (0.12 if c == ',' else 0.0)
        chars.append({'c': c, 'start': round(q, 3), 'end': round(q + w, 3)}); q += w
    S.append({'id': s['id'], 'scene': s['scene'], 'text': s['text'], 'tts': tts, 'start': round(a, 3), 'end': round(a + dur, 3), 'chars': chars})
    parts = [p.strip() for p in re.split(r'(?<=,)', s['text']) if p.strip()]; out = []
    for p in parts:   # 큐: 쉼표에서 나누고 길면 가운데 빈칸에서 한 번 더
        if len(p) > 24:
            ws = p.split(' '); k = min(range(1, len(ws)), key=lambda i: abs(len(' '.join(ws[:i])) - len(p) / 2)); out += [' '.join(ws[:k]), ' '.join(ws[k:])]
        else: out.append(p)
    tot = sum(len(p) for p in out); q = a
    for p in out:
        w = dur * len(p) / tot; caps.append({'sentence': s['id'], 'text': p, 'start': round(q, 3), 'end': round(q + w, 3)}); q += w
    t = a + dur + s.get('gap', d['default_gap_sec'])
dur_all = S[-1]['end'] + d['tail_sec']; scenes = []
for s in S:
    if not scenes or scenes[-1]['id'] != s['scene']: scenes.append({'id': s['scene'], 'start': 0 if not scenes else round(s['start'] - 0.4, 3), 'end': 0})
for i, c in enumerate(scenes): c['end'] = scenes[i + 1]['start'] if i + 1 < len(scenes) else round(dur_all, 3)
Path(sys.argv[1]).parent.mkdir(parents=True, exist_ok=True)
Path(sys.argv[1]).write_text(json.dumps({'schema_version': 1, 'title': d['title'], 'voice': 'preview', 'degraded': True, 'duration': round(dur_all, 3), 'lead_sec': d['lead_sec'], 'scenes': scenes, 'sentences': S, 'captions': caps}, ensure_ascii=False, indent=1))
print(round(dur_all, 1), [(c['id'], c['start']) for c in scenes])
