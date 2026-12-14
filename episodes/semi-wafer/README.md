# 에피소드 폴더 `semi-wafer`

반도체 공정 시리즈 1 of 8(101번, 웨이퍼). 시리즈 전체는 `docs/TOPIC_BACKLOG.md` 묶음 30. 직접 쓰는 파일은 셋입니다.

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. 스키마: `pipeline/narration/script_schema.py` |
| `scenes.mjs` | `theme`, `scenes.{id}(stage, t, p, ctx)`, `events` |
| `sound.json` | 설명용 소리 사건 — `make_sound.mjs` 가 `plan.mjs` 의 `sounds(p)` 로 만든다(손으로 고치지 않음). 배경음 꺼짐 |

`brief.md`는 기획·단순화·검증 메모, `render.mjs`와 `run.sh`는 보통 고치지 않습니다. `kit.mjs` 는 머리글·포스터(주제어 아래 `1 of 8`)·맺음, `plan.mjs` 는 낱말 시각과 소리 사건(같은 시계), `make_sound.mjs` 는 `sound.json` 을 다시 만든다(`run.sh` 가 stills·render·sfx 앞에서 부름).

```bash
episodes/semi-wafer/run.sh                       # narrate → sound → stills → render → sfx → mix → finish → hdr → validate
episodes/semi-wafer/run.sh stills                # 스틸만 다시
SCISHORT_ROOT=$PWD node episodes/semi-wafer/render.mjs --stills --safe   # 플랫폼 UI 영역 겹쳐 보기
```

HDR 판: 빛나는 것(전기로 아크, 가열기, 녹은 규소, 지멘스 막대, 전자)은 `scenes.mjs` 에서 `lit(stage, c => …)` 안에서 그립니다. 규칙은 [docs/HDR.md](../../docs/HDR.md).
개발용 정지화면: `node episodes/semi-wafer/tools/still.mjs OUTDIR t1 t2 …`(TIMELINE=… 으로 다른 시간표).
