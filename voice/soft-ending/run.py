"""마지막 감성 문장을 부드럽게 읽는 견본의 재료 — 이 분기(narrate/soft-ending)에서만 쓴다. 병합하지 않는다.
표준 경로(narrate.py)의 합성·정렬·끝 억양·트림 함수를 그대로 부르고, 문장마다 속도와 끝 하강만 바꾼다."""
import dataclasses, json, sys
from pathlib import Path
sys.path.insert(0, ".")
import numpy as np, soundfile as sf
from pipeline.narration import forced_align as fa, narrate as n, stability
from pipeline.narration.pronounce import apply_rulebook, lint_tts
from pipeline.narration.voice_config import load_voice_config, models_dir

S = {
 "b1": "왜 끌리는지는 아직 다 밝혀지지 않았습니다.",
 "b2": "지금까지의 실험에서는, 불꽃과 타닥 소리가 애쓰지 않아도 주의를 붙들고, 몸을 조금 느긋하게 하는 것으로 보입니다.",
 "c1": "사십만 년 전 그 밤에도, 누군가는 말없이 불을 바라보고 있었을 껍니다.",
 "c2": "오늘 밤은 우리도, 잠시 아무 생각 없이 있어도 괜찮습니다.",
 "c2p": "오늘 밤은 우리도, 잠시, 아무 생각 없이 있어도, 괜찮습니다.",
}
JOBS = [("b1", 1.15, [6.0]), ("b2", 1.15, [6.0])]
for s in ("c1", "c2"): JOBS += [(s, v, [6.0, 3.0]) for v in (1.15, 1.05, 0.95)]
JOBS += [("c2p", v, [6.0, 3.0]) for v in (1.05, 0.95)]

vc, mdir, out = load_voice_config(), models_dir(None), Path("voice/soft-ending/out")
out.mkdir(parents=True, exist_ok=True)
fa.require_runtime(); sha = fa.require_assets(vc.alignment, mdir)
rep = []
for sid, speed, falls in JOBS:
    tts = lint_tts(apply_rulebook(S[sid])[0])
    v = dataclasses.replace(vc, supertonic=dataclasses.replace(vc.supertonic, speed=speed))
    w = Path("work") / f"{sid}_{speed}"; (w / "raw").mkdir(parents=True, exist_ok=True)
    mp3, rec, _ = n.synth_cached(sid, tts, v, mdir, w / "raw")
    al, _ = n.align_cached(mp3, tts, rec["audio_sha256"], sha, v, mdir)
    for st in falls:
        vf = dataclasses.replace(v, final_fall=dataclasses.replace(v.final_fall, semitones=st))
        npy, p, _ = n.process_cached(sid, mp3, rec["audio_sha256"], tts, al, vf, w / f"cor{st}", False)
        x = np.load(npy); name = f"{sid}_v{speed}_f{st:g}"
        sf.write(out / f"{name}.flac", x, 44100, subtype="PCM_24")
        rep.append({"name": name, "tts": tts, "speed": speed, "fall": st, "sec": round(p["duration"], 3), "align": round(al["score_mean"], 3),
                    "end": stability.end_instability(x, 44100).to_dict(), "final_fall": p["final_fall"], "trim_offset": p["trim_offset"],
                    "chars": al["characters"], "cs": al["character_start_times_seconds"], "ce": al["character_end_times_seconds"], "candidates": rec["candidates"]})
        print(name, rep[-1]["sec"], rep[-1]["align"], rep[-1]["end"], p["final_fall"]["f0_start_hz"], p["final_fall"]["f0_end_hz"], flush=True)
(out / "report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")
