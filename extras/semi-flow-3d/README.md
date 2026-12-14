# Semiconductor process, one connected flow (3D, English, silent)

One-off overview video for YK's own Instagram Reel (2026-12-14). Not in the daily queue: nothing here is under `finals/**`.
Remake of `extras/semi-overview-en` after YK's feedback: show how each step's output becomes the next step's input, and use three.js.

- `world.mjs` — three.js scene graph and timeline. One object is carried through: sand + carbon → silicon lump → (HCl, distilled SiHCl₃) → polysilicon rods → chunks → melt → ingot → slices → polished wafer → zoom into one patch (steps 5–11 as a cross-section block) → zoom out to a wafer full of chips → probe test → one die → packaged chip.
- `soft3d.mjs` — software renderer for three.js scenes (z-buffer, 2× supersampling, deferred shading, studio lights). Used because this environment has no browser/WebGL; the same scene could be drawn with `WebGLRenderer` in a headless browser.
- `overlay.mjs` — step header, the IN → OUT chain (each OUT slides up to become the next IN), facts, labels pinned to 3D points.
- `render.mjs` — `--stills 5.5 12.5 …` or `--video --procs 4` (parallel chunks, concat, silent AAC track).

Output: `outputs/semi-flow-3d/semi-process-flow-en.mp4` (1080×1920, 30 fps, ~88 s). `node_modules` here is a symlink to `pipeline/render/node_modules` (three, @napi-rs/canvas).

Facts reuse the sourced list in `extras/semi-overview-en/README.md` (arc furnace ~2,000 °C; Siemens rods ~1,100 °C; Si melts at ~1,414 °C, shown as ~1,420 °C; 300 mm wafer 0.775 mm thick; ArF 193 nm, EUV 13.5 nm; hundreds of steps, about 3 months).

## Same rule for the series (eps 101–108)
Each episode opens on the previous episode's output (ep 2 starts from ep 1's polished wafer, ep 3 from ep 2's oxidised wafer, …) and ends by showing what it hands to the next one. The IN → OUT line is the shared visual, so the episodes read as one chain even when they are posted days apart.
