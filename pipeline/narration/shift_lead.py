"""첫 문장 앞의 시간(lead_sec)만 바꾼다 — 음성을 다시 합성하지 않고 narration.wav 앞을 비우고 모든 시각을 함께 민다.

  python pipeline/narration/shift_lead.py episodes/<slug>/script.json outputs/<slug>/narration [--lead 1.2]

script.json 의 lead_sec, timeline.json(문장·글자·자막·장면·길이), captions.srt, narration.wav 를 같은 값만큼 옮긴다.
화면과 소리는 timeline 을 보므로 그 뒤 `SKIP_NARRATE=1 run.sh stills render sfx mix finish hdr validate` 를 다시 돌린다.
첫 장면은 여전히 0초에 시작한다(늘어난 앞은 첫 장면의 몫). 줄이는 쪽은 첫 말이 잘리지 않을 때만 된다.
까닭: 2026-12-29 사용자 "영상 시작할때 잠깐은 음악이 들어간다는걸 알 수 있게"(config/music.json opening).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from pipeline.audio import music_policy  # noqa: E402
from pipeline.narration import captions as cap  # noqa: E402


def shift_timeline(tl: dict, d: float) -> dict:
    """모든 시각을 d 초 민 새 timeline(원본은 그대로)."""
    tl = json.loads(json.dumps(tl))
    mv = lambda x: round(float(x) + d, 3)  # noqa: E731
    for k in ("lead_sec", "duration"):
        tl[k] = mv(tl[k])
    for s in tl["sentences"]:
        for part in (s, *(s.get("chars") or [])):
            part["start"], part["end"] = mv(part["start"]), mv(part["end"])
        ff = s.get("final_fall") or {}
        if ff.get("region_sec"):
            ff["region_sec"] = [mv(x) for x in ff["region_sec"]]
    for c in tl["captions"]:
        c["start"], c["end"] = mv(c["start"]), mv(c["end"])
    for i, sc in enumerate(tl["scenes"]):
        sc["start"], sc["end"] = 0.0 if i == 0 else mv(sc["start"]), mv(sc["end"])
    return tl


def shift_wav(path: Path, d: float) -> None:
    x, sr = sf.read(str(path), dtype="float32", always_2d=True)
    info = sf.info(str(path))
    n = round(abs(d) * sr)
    if d < 0 and np.abs(x[:n]).max(initial=0) > 1e-3:
        raise SystemExit("줄일 구간에 소리가 있습니다 — lead 를 더 길게")
    x = np.concatenate([np.zeros((n, x.shape[1]), x.dtype), x]) if d >= 0 else x[n:]
    sf.write(str(path), x, sr, subtype=info.subtype, format=info.format)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("script", type=Path)
    ap.add_argument("narration_dir", type=Path)
    ap.add_argument("--lead", type=float, default=music_policy.load_config()["opening"]["lead_sec"])
    a = ap.parse_args()
    if a.lead < 0:
        ap.error("--lead 는 0 이상")
    tlp = a.narration_dir / "timeline.json"
    tl = json.loads(tlp.read_text(encoding="utf-8"))
    d = round(a.lead - float(tl["lead_sec"]), 3)
    text = a.script.read_text(encoding="utf-8")
    new, k = re.subn(r'("lead_sec"\s*:\s*)[0-9.]+', lambda m: f"{m.group(1)}{a.lead:g}", text, count=1)
    if not k:
        raise SystemExit(f"{a.script}: lead_sec 가 없습니다 — \"lead_sec\": {a.lead:g} 를 직접 적으십시오")
    if d:
        shift_wav(a.narration_dir / "narration.wav", d)
        tl = shift_timeline(tl, d)
        tlp.write_text(json.dumps(tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        cap.write_srt([cap.Cue(**c) for c in tl["captions"]], a.narration_dir / "captions.srt")
    a.script.write_text(new, encoding="utf-8")
    print(f"lead_sec {a.lead:g} ({d:+g}초) · 길이 {tl['duration']:.2f}초 — 다음: SKIP_NARRATE=1 run.sh stills render sfx mix finish hdr validate")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
