# 에피소드 폴더 `sun-magnetic-field`

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다. 직접 쓰는 파일은 셋입니다.

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. 스키마: `pipeline/narration/script_schema.py` |
| `scenes.mjs` | `theme`, `scenes.{id}(stage, t, p, ctx)`, 선택 `overlays`, `titles`, `captionLayout`, `events` |
| `sound.json` | 설명용 소리 사건(`events`)과 선택 배경음(`ambient`, 기본 꺼짐). 사건 시각은 화면과 공유 |

`brief.md`는 기획·단순화·검증 메모, `render.mjs`와 `run.sh`는 보통 고치지 않습니다.

```bash
episodes/sun-magnetic-field/run.sh                       # narrate → stills → render → sfx → mix → finish → hdr → validate
episodes/sun-magnetic-field/run.sh stills                # 스틸만 다시 (outputs/sun-magnetic-field/stills/contact-sheet.jpg, 빛 지도 contact-sheet-hdr.jpg)
SCISHORT_ROOT=$PWD node episodes/sun-magnetic-field/render.mjs --stills --safe   # 플랫폼 UI 영역 겹쳐 보기
```

HDR 판(2026-11-15): 빛나는 것(에너지·신호)은 `scenes.mjs` 에서 `lit(stage, c => …)` 안에서 그립니다. `hdr` 단계가 `outputs/sun-magnetic-field/final/hdr/sun-magnetic-field.hdr.mp4` 를 만듭니다. 규칙은 [docs/HDR.md](../../docs/HDR.md).

자세한 순서와 API는 [pipeline/README.md](../../pipeline/README.md).

이 편에서 더한 파일: `model.mjs`(차등 자전·감김·흑점 수의 모양·극의 극성), `plan.mjs`(시각표 하나와 소리 사건), `world3d.mjs`(three.js 무대: 태양 겉면, 비쳐 보이는 태양, 자기력선, 흑점 고리, 표면 덩어리, 나침반), `kit.mjs`(머리글·포스터·이름표·맺음), `make_sound.mjs`(sound.json 을 만듦 — 손으로 고치지 않음), `tools/`(정지화면·구간 렌더·이어 붙이기·미리보기 시각표).
