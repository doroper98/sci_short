#!/usr/bin/env bash
# 개발용: tools/render_part.mjs 로 나눠 렌더한 구간들(parts/p0, p1, …)을 visual.mp4·gain.mp4·gain.json·layout.json 으로 이어 붙인다.
#   episodes/immortal-jellyfish/tools/join_parts.sh [OUT=outputs/immortal-jellyfish]
# 다시 인코딩하지 않는다(-c copy) — 구간마다 같은 설정(libx264 crf 22, 빛 지도 crf 12)이고 첫 프레임이 키 프레임이다.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
OUT="${1:-$ROOT/outputs/$(basename "$HERE")}"; P="$OUT/parts"
ls -d "$P"/p*/ | sort -V > /dev/null
: > "$P/v.txt"; : > "$P/g.txt"
for d in $(ls -d "$P"/p*/ | sort -V); do echo "file '${d}visual.mp4'" >> "$P/v.txt"; echo "file '${d}gain.mp4'" >> "$P/g.txt"; done
ffmpeg -loglevel error -y -f concat -safe 0 -i "$P/v.txt" -c copy -movflags +faststart "$OUT/visual.mp4"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$P/g.txt" -c copy "$OUT/gain.mp4"
python3 - "$P" "$OUT" <<'PY'
import json, sys, glob, os
P, OUT = sys.argv[1], sys.argv[2]
parts = sorted(glob.glob(os.path.join(P, 'p*/')), key=lambda d: json.load(open(d + 'part.json'))['a'])
g = [json.load(open(d + 'gain.json')) for d in parts]; L = [json.load(open(d + 'layout.json')) for d in parts]
pj = [json.load(open(d + 'part.json')) for d in parts]
a = 0
for q in pj: assert q['a'] == a, (q, a); a += q['n']
assert a == pj[0]['total'], (a, pj[0]['total'])
gain = {**g[0], 'frames': sum(x['frames'] for x in g), 'lit_frames': sum(x['lit_frames'] for x in g)}
json.dump(gain, open(os.path.join(OUT, 'gain.json'), 'w'), indent=1); open(os.path.join(OUT, 'gain.json'), 'a').write('\n')
lay = {**L[0], 'frames': sum(x['frames'] for x in L), 'top_zone_text': [h for x in L for h in x['top_zone_text']]}
json.dump(lay, open(os.path.join(OUT, 'layout.json'), 'w'), indent=1, ensure_ascii=False); open(os.path.join(OUT, 'layout.json'), 'a').write('\n')
print(f"joined {len(parts)} parts: {a} frames, lit {gain['lit_frames']}, top-zone text {len(lay['top_zone_text'])}")
PY
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$OUT/visual.mp4"
