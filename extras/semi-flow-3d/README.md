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

## Lithography in detail (semi-process-flow-litho-en.mp4, ~111 s; chip-pattern version semi-process-flow-chip-en.mp4, 113.8 s)
Step 6 is expanded into a 30 s sequence (video 35.8–65.8 s), then the video resumes at etching:
resist spin-coat → scanner light path (ArF 193 nm laser → illuminator slit → reticle at 4× size → projection lens,
image shrunk 4× and inverted) → reticle and wafer scan in opposite directions (wafer at ¼ the reticle's travel) →
step to the next fields across the wafer (EUV note: 13.5 nm, mirrors instead of lenses) → close-up: patterned light
exposes the resist → developer dissolves the exposed (positive) resist. Field to scale: 26 × 33 mm on a 300 mm wafer.
`world.mjs` keeps the old story time internally and exports video-time `camera`, `apply`, `STEPS`, `DURATION`, `CUTS`.
Render: `node extras/semi-flow-3d/render.mjs --video --procs 4 --name semi-process-flow-litho-en.mp4`.
One chip layout (`CHIP` in world.mjs: 4 CPU cores, GPU array, cache, bus, bond pads) drives every patterned view:
reticle (4 dies per field, 4× and inverted), latent image, the block close-up (the `REGION` patch of a core, tiled into
cells by `blockCells()`), and the face of the finished dies and the packaged die.
