# 126 젓가락 팔

기획·사실·출처·모형에서 고친 곳은 `brief.md`, 대본은 `script.json`.

- `model3d.mjs` 기하(단위 m, 원점 = 받는 축), `world3d.mjs` 세계·카메라·자세·공기 흐름, `plan.mjs` 시각표, `scenes.mjs` 장면, `kit.mjs` 글
- 임시 시각표: `python tools/preview_timeline.py outputs/chopstick-arms/preview.json`
- 스틸: `TL=outputs/chopstick-arms/preview.json node episodes/chopstick-arms/tools/still.mjs OUT 0 14 24.5`
- 모형만: `node episodes/chopstick-arms/tools/shot.mjs '[{"out":"a.jpg","pose":{},"view":{…}}]'`
- 구간 렌더와 잇기: `tools/render_part.mjs`, `tools/join_parts.sh`

상태(2026-12-28): 사용자가 "실제 팔만으로 완성"을 골라 목소리(F1 ×1.15, 134.1초)와 소리, 전체 렌더를 만듦. 완성본은 사용자가 본 뒤 `finals/` 와 대기열에 넣는다.
