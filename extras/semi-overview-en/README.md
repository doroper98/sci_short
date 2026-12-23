# Semiconductor process overview (English, no narration)

Standalone 79.6 s vertical video (1080x1920, 30 fps) of the whole chip-making flow,
from sand to packaged chip, in 13 steps. On-screen English text only, silent audio track.

Purpose: YK posts this to Instagram Reels by hand. It is **not** part of the episode queue:
nothing here lives under `finals/`, and no upload workflow reads `extras/`.

## Render

```
cd pipeline/render && npm ci
node ../../extras/semi-overview-en/render.mjs --video --out /tmp/ovv
ffmpeg -i /tmp/ovv/semi-overview-en.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo \
  -c:v copy -c:a aac -shortest semi-overview-en-final.mp4
```

Stills: `node ../../extras/semi-overview-en/render.mjs --stills 10,30,50 --out /tmp/ovv`

## Facts and sources

- Quartz + carbon in an arc furnace (~2,000 °C) gives ~99% metallurgical silicon (Wikipedia: Silicon).
- Siemens process: SiHCl₃ distilled, deposited on hot rods ~1,100 °C; electronic grade 9–11 nines (Wikipedia: Polycrystalline silicon).
- Czochralski growth from melt ~1,420 °C, 300 mm ingots up to ~2 m (Wikipedia: Czochralski method).
- 300 mm wafer thickness 0.775 mm (SEMI M1; SVM wafer spec).
- Lithography wavelengths 193 nm (ArF) and 13.5 nm (EUV).
- About 700 process steps and about 3 months fab time (Spokesman-Review, 2021, "Three months, 700 steps").
