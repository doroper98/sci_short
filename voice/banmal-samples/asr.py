import glob, json
from faster_whisper import WhisperModel
m = WhisperModel("medium", device="cpu", compute_type="int8")
for f in sorted(glob.glob("voice/banmal-samples/out/*/*.wav")):
    seg, _ = m.transcribe(f, language="ko", beam_size=5)
    t = " / ".join(s.text.strip() for s in seg); print(f, t, flush=True); open(f[:-4] + ".asr.txt", "w").write(t)
