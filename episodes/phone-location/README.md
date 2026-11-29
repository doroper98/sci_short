# 에피소드 폴더 `phone-location`

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다. 직접 쓰는 파일은 셋입니다.

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. 스키마: `pipeline/narration/script_schema.py` |
| `scenes.mjs` | `theme`, `scenes.{id}(stage, t, p, ctx)`, 선택 `overlays`, `titles`, `captionLayout`, `events` |
| `sound.json` | 설명용 소리 사건(`events`)과 선택 배경음(`ambient`, 기본 꺼짐). 사건 시각은 화면과 공유 |

`brief.md`는 기획·단순화·검증 메모, `render.mjs`와 `run.sh`는 보통 고치지 않습니다.

이 편은 파일이 둘 더 있습니다(같은 시계).
- `model.mjs` — 실제 값의 기하(지구 반지름 6,371 km, 위성 높이 20,200 km, 전파의 빠르기), 위성 넷의 자리, 신호 앞면(실제보다 `SLOW` = 20배 느리게)과 휴대전화에 닿는 시각(`nextArrival`), 거리 장면의 건물·반사, 그리고 장면마다의 사건 시각(`plan(timeline)`).
- `make_sound.mjs` — `sound.json` 을 같은 `plan()` 에서 만든다(손으로 고치지 않는다). 대본·음성이 바뀌면 `node episodes/phone-location/make_sound.mjs` 를 다시 돌린 뒤 `run.sh stills render sfx …`.

`render.mjs --at 0,0.5,1` 은 그 시각의 정지화면만 `outputs/phone-location/check/` 에 뽑는다(검토용).

```bash
episodes/phone-location/run.sh                       # narrate → stills → render → sfx → mix → finish → hdr → validate
episodes/phone-location/run.sh stills                # 스틸만 다시 (outputs/phone-location/stills/contact-sheet.jpg, 빛 지도 contact-sheet-hdr.jpg)
SCISHORT_ROOT=$PWD node episodes/phone-location/render.mjs --stills --safe   # 플랫폼 UI 영역 겹쳐 보기
```

HDR 판(2026-11-15): 빛나는 것(에너지·신호)은 `scenes.mjs` 에서 `lit(stage, c => …)` 안에서 그립니다. `hdr` 단계가 `outputs/phone-location/final/hdr/phone-location.hdr.mp4` 를 만듭니다. 규칙은 [docs/HDR.md](../../docs/HDR.md).

`scenes.mjs`의 장면 id는 `script.json`의 `scene` 값과 같아야 합니다. 예시는 "얼음은 왜 물에 뜰까"이며 내용은 바꿉니다.
자세한 순서와 API는 [pipeline/README.md](../../pipeline/README.md).
