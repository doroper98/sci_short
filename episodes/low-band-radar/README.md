# 에피소드 폴더 `low-band-radar` — 61 저주파 레이더(스텔스기를 찾는 긴 파장)

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다.

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획·대본 검수·모형의 값·출처·단순화·검증 메모 |
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. `lead_sec` 0.2 |
| `physics.mjs` | 교과서 수준의 계산: 가는 금속 막대의 산란(할렌 적분 방정식 모멘트법), 4분의 1 파장 흡수막(솔즈베리 막), 균일 개구의 빔 폭 |
| `model.mjs` | 한 모형(같은 자 · 같은 시계): 두 레이더(10 GHz · 150 MHz), 1 m 막대의 메아리 곡선과 산란 무늬·전류, 칠의 반사, 빔 폭, 가상의 모형기, 장면마다의 사건 시각(`plan(timeline)`) |
| `scenes.mjs` | 그림. 화면의 수·자리는 모두 `model.mjs` 에서 읽는다 |
| `make_sound.mjs` | `sound.json` 을 같은 `plan()` 에서 만든다(손으로 고치지 않는다) |
| `render.mjs`, `run.sh` | 틀 그대로(+ `--at 0,0.5,1` 검토용 정지화면) |

```bash
node episodes/low-band-radar/make_sound.mjs              # 대본·음성이 바뀌면 다시
episodes/low-band-radar/run.sh                           # narrate → stills → render → sfx → mix → finish → hdr → validate
SCISHORT_ROOT=$PWD node episodes/low-band-radar/render.mjs --at 0,1,2   # outputs/low-band-radar/check/
```

HDR 판: 빛나는 것(파면의 마루·빛줄기·빔 가장자리, 메아리 고리·무늬 테두리, 공진 전류)만 `lit()` 안에서 그립니다. [docs/HDR.md](../../docs/HDR.md).
모형을 불러오는 데 약 9초(막대 풀이 약 300번), 전체 렌더는 이 컨테이너에서 약 9분 걸렸습니다.
