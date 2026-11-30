# 에피소드 폴더 `ev-battery` — 39 전기차 배터리(원통형 셀과 각형 셀)

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다.

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획·대본 검수·모형의 값·출처·단순화·검증 메모 |
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. `lead_sec` 0.2 |
| `model.mjs` | 한 모형(같은 시계): 두 셀의 치수·에너지, 75 kWh 팩의 셀 수(4,167 / 147), 팩 틀의 셀 자리(벌집 배열 · 7 × 21), 틈 비율 1 − π/(2√3), 가운데 → 겉면 거리, 직렬 96개 = 345.6 V, 이을 곳 수, 전지 속 단면의 리튬 자리와 흐름 실행(`flowRun`), 띠 감기, 열 알갱이, 벽의 부풂, 열 폭주 되먹임 모의(`simulate`), 장면마다의 사건 시각(`plan(timeline)`) |
| `scenes.mjs` | 그림. 화면의 수·자리는 모두 `model.mjs` 에서 읽는다 |
| `make_sound.mjs` | `sound.json` 을 같은 `plan()` 에서 만든다(손으로 고치지 않는다) |
| `render.mjs`, `run.sh` | 틀 그대로(+ `--at 0,0.5,1` 검토용 정지화면) |

```bash
node episodes/ev-battery/make_sound.mjs              # 대본·음성이 바뀌면 다시
episodes/ev-battery/run.sh                           # narrate → stills → render → sfx → mix → finish → hdr → validate
SCISHORT_ROOT=$PWD node episodes/ev-battery/render.mjs --at 0,1,2   # outputs/ev-battery/check/
```

HDR 판: 빛나는 것(전자·이온의 흐름, 산화·환원의 고리, 열 알갱이, 되먹임의 열, 단지에 차는 전기)만 `lit()` 안에서 그립니다. [docs/HDR.md](../../docs/HDR.md).
전체 렌더는 이 컨테이너에서 약 25분 걸렸습니다(팩 틀의 원 4,167개, 열 알갱이 장면).
