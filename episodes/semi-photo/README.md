# 에피소드 폴더 `semi-photo`

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다. 직접 쓰는 파일은 셋입니다.

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. 스키마: `pipeline/narration/script_schema.py` |
| `scenes.mjs` | `theme`, `scenes.{id}(stage, t, p, ctx)`, 선택 `overlays`, `titles`, `captionLayout`, `events` |
| `sound.json` | 설명용 소리 사건(`events`)과 선택 배경음(`ambient`, 기본 꺼짐). 사건 시각은 화면과 공유 |

`brief.md`는 기획·단순화·검증 메모, `render.mjs`와 `run.sh`는 보통 고치지 않습니다.

```bash
episodes/semi-photo/run.sh                       # narrate → stills → render → sfx → mix → finish → hdr → validate
episodes/semi-photo/run.sh stills                # 스틸만 다시 (outputs/semi-photo/stills/contact-sheet.jpg, 빛 지도 contact-sheet-hdr.jpg)
SCISHORT_ROOT=$PWD node episodes/semi-photo/render.mjs --stills --safe   # 플랫폼 UI 영역 겹쳐 보기
```

HDR 판(2026-11-15): 빛나는 것(에너지·신호)은 `scenes.mjs` 에서 `lit(stage, c => …)` 안에서 그립니다. `hdr` 단계가 `outputs/semi-photo/final/hdr/semi-photo.hdr.mp4` 를 만듭니다. 규칙은 [docs/HDR.md](../../docs/HDR.md).

`scenes.mjs`의 장면 id는 `script.json`의 `scene` 값과 같아야 합니다. 예시는 "얼음은 왜 물에 뜰까"이며 내용은 바꿉니다.
자세한 순서와 API는 [pipeline/README.md](../../pipeline/README.md).

## 103 포토 공정 — 이 폴더에서 더한 것

- `plan.mjs` — 낱말 시각에서 뽑은 한 시계(화면·소리 공유), `make_sound.mjs` 가 `sound.json` 을 다시 만든다(손으로 고치지 않는다).
- `kit.mjs`(글·계기·포스터·맺음), `world3d.mjs`(three.js 무대 — `pipeline/render/three3d.mjs` 의 `drawThree`). 열 장면 모두 3D 무대.
- 3D 소프트웨어 렌더가 느려 네 구간을 나란히 렌더해 잇는다:

```bash
for i in 0 1 2 3; do a=$((i*1243)); n=1243; [ $i = 3 ] && n=$((4969-a))
  SCISHORT_ROOT=$PWD node episodes/semi-photo/tools/render_part.mjs --a $a --n $n --out outputs/semi-photo/parts/p$i & done; wait
episodes/semi-photo/tools/join_parts.sh
SKIP_NARRATE=1 episodes/semi-photo/run.sh stills sfx mix finish hdr validate
```
