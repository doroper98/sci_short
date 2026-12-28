# 126 젓가락 팔

기획·사실·출처·모형에서 고친 곳은 `brief.md`, 대본은 `script.json`.

- `model3d.mjs` 기하(단위 m, 원점 = 받는 축), `world3d.mjs` 세계·카메라·자세·공기 흐름, `plan.mjs` 시각표, `scenes.mjs` 장면, `kit.mjs` 글
- 임시 시각표: `python tools/preview_timeline.py outputs/chopstick-arms/preview.json`
- 스틸: `TL=outputs/chopstick-arms/preview.json node episodes/chopstick-arms/tools/still.mjs OUT 0 14 24.5`
- 모형만: `node episodes/chopstick-arms/tools/shot.mjs '[{"out":"a.jpg","pose":{},"view":{…}}]'`
- 구간 렌더와 잇기: `tools/render_part.mjs`, `tools/join_parts.sh`

상태(2026-12-28): 스틸과 소리 없는 미리보기까지. 목소리, 소리(`sound.json` 은 빈 자리), 전체 렌더, 발음 원장은 사용자가 모습을 고른 뒤.
