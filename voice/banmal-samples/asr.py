import glob, subprocess
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("medium", device="cpu", compute_type="int8")
for f in sorted(glob.glob("voice/banmal-samples/out2/*/*.wav")):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    seg, _ = m.transcribe(x, language="ko", beam_size=5)
    t = " / ".join(s.text.strip() for s in seg); print(f, t, flush=True); open(f[:-4] + ".asr.txt", "w").write(t)
