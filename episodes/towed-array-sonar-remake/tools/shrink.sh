#!/usr/bin/env bash
# visual.mp4(crf 22, 약 120 MB: 잔물결과 거품이 늘 움직임)를 두 번 읽기로 다시 눌러 완성본을 50 MB 아래로 맞춘다.
# 원본은 visual-full.mp4 로 남긴다. 사용: tools/shrink.sh [영상 비트레이트, 기본 2450k]  → 그다음 run.sh finish validate
set -euo pipefail
EP="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$EP/../../outputs/$(basename "$EP")"; cd "$OUT"
[[ -f visual-full.mp4 ]] || mv visual.mp4 visual-full.mp4
X=(-c:v libx264 -preset slow -b:v "${1:-2450k}" -pix_fmt yuv420p -profile:v high -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -g 60 -x264-params aq-mode=3:aq-strength=0.8:rc-lookahead=50)
[[ -f pass-0.log ]] || ffmpeg -v error -y -i visual-full.mp4 "${X[@]}" -pass 1 -passlogfile pass -an -f null /dev/null
ffmpeg -v error -y -i visual-full.mp4 "${X[@]}" -pass 2 -passlogfile pass -an -movflags +faststart visual.mp4
ls -l visual.mp4
