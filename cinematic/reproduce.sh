#!/usr/bin/env bash
# From the cinematic folder. The standard voice environment and the rendering environment must already be set up.
set -euo pipefail
cd "$(dirname "$0")"
export OMP_NUM_THREADS=3
bash build
mkdir -p test
for p in salt light; do
  if [[ ! -s "$p/audio/narration.wav" ]]; then
    "${NARRATE_PY:?Path to the Python interpreter with the repository voice dependencies}" ../pipeline/narration/narrate.py --script "$p/script.json" --out "$p/audio"
  fi
  python frames.py "$p"
  bash render "$p"
  bash finish "$p"
  bash proof.py "$p"
  ffmpeg -threads 3 -v error -xerror -i "$p-film.mp4" -f null -
done
