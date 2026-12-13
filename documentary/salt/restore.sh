#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export OMP_NUM_THREADS=3 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=3
mkdir -p science art voice
cp timing.json voice/timeline.json
cp soundtrack.m4a art/sound.m4a
python src/electrons.py
python src/volume.py
python src/cuts.py
python src/titles.py
bash build.sh
bash render.sh 0 749 intro
bash render.sh 749 2314 cloud
bash render.sh 2314 3897 lattice
bash render.sh 3897 -1 close
for s in intro cloud lattice close; do echo "file '$s.mp4'"; done >art/list
ffmpeg -v error -y -f concat -safe 0 -i art/list -c copy art/film.mp4
bash finish.sh
bash mobile.sh
bash validate.sh Salt.mp4 Salt-Mobile.mp4 Salt-Preview.mp4
