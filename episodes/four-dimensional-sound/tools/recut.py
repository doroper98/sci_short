"""자막을 뜻이 끊기는 자리에서 다시 나눈다(글자·시각은 그대로, 나누는 자리만).  python tools/recut.py NARRATION_DIR
자동 나누기는 '한 번 크게 | 울리고'처럼 구절을 가르는 때가 있어, 이 편은 아래 표로 정했다. 시각은 timeline 의 글자 정렬에서 온다."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from pipeline.narration import captions as cap
CUT = """s04 껍질이 마이크를 지나는 순간 | 한 번 크게 울리고, | 지나간 뒤에는 조용해집니다.
s07 줄의 모든 곳이 | 거의 한꺼번에 소리를 내지만, | 가까운 곳의 소리가 먼저 오고, | 먼 곳의 소리는 나중에 옵니다.
s12 그 가운데 한 장만 떼어 내면, | 점 하나에서 소리가 퍼지는 | 2차원 세계와 똑같습니다.
s13 납작한 세계의 점 하나는, | 끝없이 긴 줄을 자른 자리와 | 똑같이 소리를 냅니다.
s14 그래서 줄의 더 먼 곳에서 떠난 소리가 | 끝없이 뒤따라와, | 완전히 조용해지는 순간이 오지 않습니다.
s15 이렇게 한 차원 위에서 | 답을 찾아 내려오는 방법을, | 수학에서는 | 아다마르의 하강법이라고 합니다.
s16 4차원도 같습니다. | 4차원의 점 하나는, | 5차원에 놓인 끝없이 긴 줄을 | 자른 자리처럼 소리를 냅니다.
s17 줄의 먼 곳에서 출발한 소리가 | 늦게 도착하니, | 4차원의 소리에도 꼬리가 남습니다.
s18 계산해 보면, | 3차원부터 홀수 차원에서는 | 파동이 깨끗이 지나가고, | 짝수 차원에서는 꼬리가 남습니다.
s20 3차원의 점도 | 4차원의 줄을 자른 자리로 볼 수 있지만, | 그때는 늦게 온 소리들이 | 서로 정확히 지워집니다.
s21 그렇다고 4차원이 | 온통 뭉개진 세상이라는 뜻은 아닙니다.
s22 꼬리는 금세 약해지고, | 아주 빠르게 떨리는 파동에서는 | 거의 남지 않습니다.
s23 4차원의 점 하나는 | 끝없이 긴 줄의 단면처럼 울려서, | 먼 곳의 소리가 계속 뒤따라옵니다.
s26 다음에 손뼉을 치고 나면, | 그 뒤에 오는 짧은 고요가 | 조금은 고맙지 않을까요?"""
parts = {l[:3]: [q.strip() for q in l[4:].split("|")] for l in CUT.splitlines()}
d = Path(sys.argv[1]); tl = json.loads((d / "timeline.json").read_text()); cues = []
for s in tl["sentences"]:
    old = [c for c in tl["captions"] if c["sentence"] == s["id"]]
    if s["id"] not in parts:
        cues += [cap.Cue(s["id"], c["text"], c["start"], c["end"]) for c in old]; continue
    p = parts[s["id"]]
    assert " ".join(p) == s["text"].strip(), (s["id"], " ".join(p), s["text"])
    assert all(cap.nchars(q) <= cap.MAX_CHARS for q in p), [(q, cap.nchars(q)) for q in p]
    keep = cap.split_cues; cap.split_cues = lambda text, m, p=p: p
    try: cues += cap.cue_times(s["id"], s["text"], s["tts"], s["chars"], (s["start"], s["end"]))
    finally: cap.split_cues = keep
fit = getattr(cap, "fit_cues", None)
if fit:
    r = fit(cues); cues = r[0] if isinstance(r, tuple) else (r or cues)
tl["captions"] = [c.to_dict() for c in cues]
(d / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1) + "\n"); cap.write_srt(cues, d / "captions.srt")
short = [(c.text, round(c.end - c.start, 2)) for c in cues if c.end - c.start < 0.6]
print(f"[recut] 자막 {len(cues)}개, 0.6초보다 짧은 것 {short}")
