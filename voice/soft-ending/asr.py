import glob, subprocess
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("medium", device="cpu", compute_type="int8")
o = open("voice/soft-ending/out2/asr.txt", "w")
for f in sorted(glob.glob("voice/soft-ending/out2/*_u0.flac")):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    seg, _ = m.transcribe(x, language="ko", beam_size=5)
    print(f.split("/")[-1], " / ".join(s.text.strip() for s in seg), file=o, flush=True)
