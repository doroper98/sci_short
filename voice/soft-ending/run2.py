"""견본 2차: 끝 문장을 물음("괜찮지 않을까요?")으로 — 이 분기 전용. 후보마다 끝 음높이를 재고, 끝을 살짝 올린 판도 만든다."""
import dataclasses, json, sys
from pathlib import Path
sys.path.insert(0, ".")
import numpy as np, soundfile as sf
from pipeline.narration import forced_align as fa, narrate as n, prosody, stability, synth, trim as T
from pipeline.narration.voice_config import load_voice_config, models_dir
S = {"q": "오늘 밤은 우리도, 잠시 아무 생각 없이 있어도 괜찬치 않을까요?",
     "qp": "오늘 밤은 우리도, 잠시, 아무 생각 없이 있어도, 괜찬치 않을까요?",
     "qraw": "오늘 밤은 우리도, 잠시 아무 생각 없이 있어도 괜찮지 않을까요?"}
vc, mdir, out = load_voice_config(), models_dir(None), Path("voice/soft-ending/out2")
out.mkdir(parents=True, exist_ok=True); fa.require_runtime(); sha = fa.require_assets(vc.alignment, mdir)
pw = prosody._pyworld(); SR = 44100
def contour(x, al):          # 끝 다섯 글자마다 f0 가운데값
    f0, t = pw.harvest(x.astype(np.float64), SR, f0_floor=80, f0_ceil=420, frame_period=5); f0 = pw.stonemask(x.astype(np.float64), f0, t, SR)
    g = prosody.gate_mask(x, f0, t, -30, 20); r = []
    for c, a, b in list(zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]))[-7:]:
        v = f0[(t >= a) & (t < b + .02) & g]; r.append([c, round(float(np.median(v)), 1) if len(v) else None])
    last = f0[g][-24:]; return {"chars": r, "last120ms": [round(float(v)) for v in last[::3]]}
rep = []
for sid, speed in [("qp", .95), ("q", .95), ("qraw", .95)]:
    tts = S[sid]; cfg = dataclasses.replace(vc.supertonic, speed=speed)
    for k in range(4):
        w = Path("work2") / f"{sid}_{speed}_{k}"; w.mkdir(parents=True, exist_ok=True); mp3 = w / "a.mp3"
        wav, sr, _ = synth.synth_wav(tts, cfg, mdir, k); synth.write_mp3(wav, sr, mp3)
        al = fa.align_file(mp3, tts, vc.alignment, mdir); raw = T.decode(mp3)
        for up in (0, 2.5):
            y = raw
            if up:
                ff = dataclasses.replace(vc.final_fall, suffix="까요", span_chars=2, curve="linear"); object.__setattr__(ff, "semitones", -up)
                y, rec = prosody.final_fall(raw, al, tts, ff)
                if not rec.applied: print("미적용", sid, k, rec.reason); continue
            a, start = T.trim(y, ref=raw); name = f"{sid}_v{speed}_k{k}_u{up:g}"
            sf.write(out / f"{name}.flac", a, SR, subtype="PCM_24")
            rep.append({"name": name, "tts": tts, "sec": round(len(a) / SR, 3), "align": round(al["score_mean"], 3), "end": stability.end_instability(a, SR).to_dict(), "f0": contour(y, al)})
            print(json.dumps(rep[-1], ensure_ascii=False), flush=True)
(out / "report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding="utf-8")
