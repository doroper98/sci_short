#!/usr/bin/env bash
# Local comparison only. No publish or upload step.
# narrate → stills → render → sfx → mix → finish → hdr → validate
# VENV and NVENV point to the render and the voice environments.
set -euo pipefail

# ---- environment (edit here) ----
VENV="${VENV:-/home/user/.venv-scishort-render}"    # numpy/scipy/soundfile/fonttools (pipeline/audio/requirements.txt)
[[ -x "$VENV/bin/python" ]] || VENV="$HOME/.venv-scishort-render"
PY="${PY:-$VENV/bin/python}"
NVENV="${NVENV:-/home/user/.venv-scishort}"         # pipeline/narration venv (Supertonic 3 F1, MMS; see pipeline/narration/README.md)
[[ -x "$NVENV/bin/python" ]] || NVENV="$HOME/.venv-scishort"
NARRATE_PY="${NARRATE_PY:-$NVENV/bin/python}"
NODE="${NODE:-node}"
MAX_SEC="${MAX_SEC:-180}"
# ---- paths derived from the slug ----
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SLUG="${SLUG:-$(basename "$HERE")}"
ROOT="${SCISHORT_ROOT:-$(cd "$HERE/../.." && pwd)}"
EP="${EP:-$HERE}"
OUT="${OUT:-$ROOT/outputs/$SLUG}"
NAR="$OUT/narration"
cd "$ROOT"
[[ -x "$PY" ]] || { echo "python venv not found ($PY). Create it: python3 -m venv $VENV && $VENV/bin/pip install -r pipeline/audio/requirements.txt" >&2; exit 2; }
TITLE="${TITLE:-$("$PY" -c 'import json,sys; print(json.load(open(sys.argv[1]))["title"])' "$EP/script.json")}"

step_narrate()  { [[ "${SKIP_NARRATE:-0}" == 1 ]] && { echo "narrate: skipped (SKIP_NARRATE=1)"; return; }
                  "$NARRATE_PY" pipeline/narration/narrate.py --script "$EP/script.json" --out "$NAR"
                  "$PY" "$EP/subtitle.py" "$NAR"; }
step_stills()   { SCISHORT_ROOT="$ROOT" "$NODE" "$EP/render.mjs" --stills --out "$OUT" --timeline "$NAR/timeline.json"; }
step_render()   { SCISHORT_ROOT="$ROOT" "$NODE" "$EP/render.mjs" --video  --out "$OUT" --timeline "$NAR/timeline.json"; }
step_sfx()      { "$PY" "$EP/foley.py" "$OUT"; }
step_mix()      { "$PY" pipeline/audio/mix.py --narration "$NAR/narration.wav" --sfx "$OUT/sfx.wav" --sfx-duck-db 5 --timeline "$NAR/timeline.json" --out "$OUT/mix.wav"; }
step_finish()   { "$PY" pipeline/audio/finish.py --visual "$OUT/visual.mp4" --mix "$OUT/mix.wav" --timeline "$NAR/timeline.json" \
                    --captions-srt "$NAR/captions.srt" --out "$OUT/final/$SLUG.mp4" --title "$TITLE" --max-sec "$MAX_SEC"; }
step_hdr()      {
                  "$PY" pipeline/hdr.py --visual "$OUT/visual.mp4" --gain "$OUT/gain.mp4" --final "$OUT/final/$SLUG.mp4" --out "$OUT/final/hdr/$SLUG.hdr.mp4"; }
step_validate() {
                  "$PY" pipeline/validate.py "$OUT" --max-sec "$MAX_SEC" --hdr require; }

STEPS=("$@"); [[ ${#STEPS[@]} -eq 0 ]] && STEPS=(narrate stills render sfx mix finish hdr validate)
for s in "${STEPS[@]}"; do
  echo "== $s ($SLUG) =="
  start=$(date +%s); "step_$s"; echo "   $s: $(( $(date +%s) - start )) s"
done
echo "완료  $OUT/final/$SLUG.mp4"
