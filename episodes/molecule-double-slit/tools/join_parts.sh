#!/usr/bin/env bash
# 개발용: tools/render_part.mjs 로 나눠 렌더한 구간들(parts/p0, p1, …)을 visual.mp4·gain.mp4·gain.json·layout.json 으로 이어 붙인다.
#   episodes/molecule-double-slit/tools/join_parts.sh [OUT=outputs/molecule-double-slit]
# 다시 인코딩하지 않는다(-c copy) — 구간마다 같은 설정(libx264 crf 22, 빛 지도 crf 12)이고 첫 프레임이 키 프레임이다.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
OUT="${1:-$ROOT/outputs/$(basename "$HERE")}"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"; P="$OUT/parts"
# 이어 붙이는 순서는 폴더 이름이 아니라 part.json 의 시작 프레임(a) 순서다 — 아래 이어짐 점검과 같은 순서(Codex 지적).
python3 - "$P" <<'PY'
import json, sys, glob, os
P = sys.argv[1]
parts = sorted(glob.glob(os.path.join(P, 'p*/')), key=lambda d: json.load(open(d + 'part.json'))['a'])
with open(os.path.join(P, 'v.txt'), 'w') as v, open(os.path.join(P, 'g.txt'), 'w') as g:
  for d in parts: v.write(f"file '{d}visual.mp4'\n"); g.write(f"file '{d}gain.mp4'\n")
PY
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
# 위쪽 영역 글자: 구간 경계를 넘는 같은 글자는 한 항목으로 합친다(프레임 수를 더하고 초를 다시 셈, 가장 이른 시각·가장 위 자리).
# 구간별 항목을 그대로 이으면 0.3 s + 0.3 s 가 0.6 s 문턱을 피해 가므로(Codex 지적), 나누지 않고 렌더한 것과 같은 보고가 되게 한다.
fps = L[0]['fps']; tz = {}
for x in L:
  for h in x['top_zone_text']:
    m = tz.get(h['text'])
    if m is None: tz[h['text']] = dict(h); continue
    m['frames'] += h['frames']; m['first_t'] = min(m['first_t'], h['first_t'])
    m['top'] = min(m['top'], h['top']); m['size'] = max(m.get('size') or 0, h.get('size') or 0)
for m in tz.values(): m['seconds'] = round(m['frames'] / fps, 2)
lay = {**L[0], 'frames': sum(x['frames'] for x in L), 'top_zone_text': sorted(tz.values(), key=lambda h: h['first_t'])}
json.dump(lay, open(os.path.join(OUT, 'layout.json'), 'w'), indent=1, ensure_ascii=False); open(os.path.join(OUT, 'layout.json'), 'a').write('\n')
print(f"joined {len(parts)} parts: {a} frames, lit {gain['lit_frames']}, top-zone text {len(lay['top_zone_text'])}")
PY
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$OUT/visual.mp4"
