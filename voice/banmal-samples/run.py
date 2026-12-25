"""반말 나레이션 듣기용 샘플(이 분기 전용). 후보 여러 개를 만들고 끝 안정도·끝 높이·정렬 점수를 적는다."""
import dataclasses, json, sys, wave
from pathlib import Path
sys.path.insert(0, ".")
import numpy as np
from pipeline.narration import synth, forced_align as fa, trim as T, stability, prosody
from pipeline.narration.voice_config import load_voice_config, models_dir
style, speeds, N = sys.argv[1], [float(x) for x in sys.argv[2].split(",")], 5
here = Path("voice/banmal-samples"); S = json.loads((here / "banmal.json").read_text())
vc, md = load_voice_config(), models_dir(); pw = prosody._pyworld(); SR = T.SR
def pitch(x, med):
    x = x.astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=max(50., med*.5), f0_ceil=min(900., med*2.6), frame_period=5.0)
    f = pw.stonemask(x, f, t, SR); g = prosody.gate_mask(x, f, t, -30, 20); s = 12*np.log2(f[g]/med)
    n = min(12, max(3, len(s)//6)); end = float(np.median(s[-n:])); pre = float(np.median(s[-6*n:-2*n])) if len(s) > 6*n else 0.
    return dict(range_st=round(float(np.percentile(s, 95)-np.percentile(s, 5)), 1), end_st=round(end, 1), end_minus_pre=round(end-pre, 1))
for sp in speeds:
    cfg = dataclasses.replace(vc.supertonic, voice_style=style, speed=sp)
    out = here / "out" / f"{style}_{sp}"; out.mkdir(parents=True, exist_ok=True); rows, seq, syl, dur = [], [], 0, 0.
    for s in S:
        c = []
        for k in range(N):
            wav, sr, _ = synth.synth_wav(s["tts"], cfg, md, k); mp3 = out / f"{s['id']}_{k}.mp3"; synth.write_mp3(wav, sr, mp3)
            st = stability.end_instability(wav, sr); raw = T.decode(mp3)
            try: al = fa.align_file(mp3, s["tts"], vc.alignment, md)["score_mean"]
            except Exception as ex: al = 0.0; print(s["id"], k, str(ex)[:120])
            a, _ = T.trim(raw); c.append(dict(k=k, stab=st.score, align=round(float(al), 3), sec=round(len(a)/SR, 2), **pitch(raw, st.median_f0), _a=a)); mp3.unlink()
        ok = [x for x in c if x["align"] >= .62] or c
        # 갈라짐이 거의 없는 후보 가운데: 물음은 끝이 더 올라간 것, 나머지는 높낮이 폭이 큰 것
        lo = min(x["stab"] for x in ok); good = [x for x in ok if x["stab"] <= lo + 1.5]
        b = max(good, key=lambda x: x["end_minus_pre"] if s.get("rise") else x["range_st"])
        n = sum("가" <= ch <= "힣" for ch in s["tts"]); syl += n; dur += len(b["_a"])/SR
        seq += [b["_a"], np.zeros(int(s["gap"]*SR), np.float32)]
        rows.append(dict(id=s["id"], tts=s["tts"], chosen=b["k"], cands=[{k: v for k, v in x.items() if k != "_a"} for x in c]))
    x = np.concatenate([np.zeros(int(.2*SR), np.float32), *seq, np.zeros(int(.5*SR), np.float32)]); x = x*.8/np.abs(x).max()
    w = wave.open(str(out / "banmal.wav"), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype("<i2").tobytes()); w.close()
    (out / "report.json").write_text(json.dumps(dict(style=style, speed=sp, syl_per_sec=round(syl/dur, 2), sec=round(len(x)/SR, 1), rows=rows), ensure_ascii=False, indent=1))
    print(style, sp, round(syl/dur, 2), "음절/초", round(len(x)/SR, 1), "초", flush=True)
