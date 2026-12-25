"""반말 나레이션 듣기용 샘플(이 분기 전용). 후보 여러 개를 만들고 끝 안정도·끝 높이·정렬 점수를 적는다."""
import dataclasses, json, sys, wave
from pathlib import Path
sys.path.insert(0, ".")
import numpy as np
from pipeline.narration import synth, forced_align as fa, trim as T, stability, prosody
from pipeline.narration.voice_config import load_voice_config, models_dir
style, sp, shard, N = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), 22
here = Path("voice/banmal-samples"); S = json.loads((here / "banmal.json").read_text())
vc, md = load_voice_config(), models_dir(); pw = prosody._pyworld(); SR = T.SR
def pitch(x, med):
    x = x.astype(np.float64); f, t = pw.harvest(x, SR, f0_floor=max(50., med*.5), f0_ceil=min(900., med*2.6), frame_period=5.0)
    f = pw.stonemask(x, f, t, SR); g = prosody.gate_mask(x, f, t, -30, 20); s = 12*np.log2(f[g]/med)
    n = min(12, max(3, len(s)//6)); end = float(np.median(s[-n:])); pre = float(np.median(s[-6*n:-2*n])) if len(s) > 6*n else 0.
    return dict(range_st=round(float(np.percentile(s, 95)-np.percentile(s, 5)), 1), end_st=round(end, 1), end_minus_pre=round(end-pre, 1))
cfg = dataclasses.replace(vc.supertonic, voice_style=style, speed=sp)
out = here / "out3" / f"{style}_{sp}_{shard}"; out.mkdir(parents=True, exist_ok=True)
for i, s in enumerate(S):
    if s["id"] != "b02": continue
    c = []
    for k in range(14 + shard*N, 14 + (shard+1)*N):
        wav, sr, _ = synth.synth_wav(s["tts"], cfg, md, k); mp3 = Path(f"/tmp/{s['id']}_{k}.mp3"); synth.write_mp3(wav, sr, mp3)
        st = stability.end_instability(wav, sr); raw = T.decode(mp3)
        try: al = fa.align_file(mp3, s["tts"], vc.alignment, md)["score_mean"]
        except Exception as ex: al = 0.0
        a, _ = T.trim(raw); c.append(dict(k=k, stab=st.score, align=round(float(al), 3), sec=round(len(a)/SR, 2), **pitch(raw, st.median_f0), _a=a))
    # 벌점 = 끝 갈라짐 + 끝 방향(물음은 올라가야, 나머지는 내려가야) + 정렬 미달 - 높낮이 폭 약간
    def cost(x):
        d = x["end_minus_pre"]; way = max(0, 6 - d) if s.get("rise") else max(0, d + 3)
        return x["stab"] + .8*way + (20 if x["align"] < .62 else 0) - .2*x["range_st"]
    c.sort(key=cost)
    for n, x in enumerate(c[:2]):
        a = x["_a"]; w = wave.open(str(out / f"{s['id']}_{n}.wav"), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1)*32767).astype("<i2").tobytes()); w.close()
    (out / f"{s['id']}.json").write_text(json.dumps(dict(**s, cands=[{**{k: v for k, v in x.items() if k != "_a"}, "cost": round(cost(x), 1)} for x in c]), ensure_ascii=False, indent=1))
    print(s["id"], c[0]["k"], flush=True)
