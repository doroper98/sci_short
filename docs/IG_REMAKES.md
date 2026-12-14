# 옛 편을 최신 규격으로 다시 만든 판 — 인스타 전용 (2026-12-14~)

## 결정

- 사용자(2026-12-14): "옛편을 최신 규격에 맞춰 수정해서 올리는건어때. 목소리라던지 텍스트 위치라던지"
- 제작 세션의 제안: 유튜브 옛 영상은 그대로 둔다(다시 올리면 옛 영상이 비공개가 되어 조회수·댓글이 묻힌다). 다시 만든 판은 **인스타에만**, 매일 아침 유튜브 공개 뒤 한 편씩. 순서 19, 23, 27, 20, 31, 24, 22, 28, 34, 29(핵 관련 20·22·29 를 떨어뜨림). → 사용자 "응 둘다야".
- 대상은 인스타에 없던 옛 편 10편. 순서는 `config/ig_remakes.json`.

## 어디에 무엇이

| 무엇 | 곳 |
|---|---|
| 다시 만든 판의 원본 | `episodes/<옛 slug>-remake/` (옛 `episodes/<옛 slug>/` 은 고치지 않는다) |
| 완성 영상(SDR 하나) + 인스타 설명 | `ig_remakes/<옛 번호>-<옛 slug>-remake/` — `<slug>-remake.mp4`, `upload.md`(인스타그램(릴스) 설명 블록) |
| 게시 기록 | 같은 폴더 `instagram_post.json`(게시 뒤 워크플로가 커밋) |
| 게시 | `instagram-morning` 의 '다시 만든 판' 단계 = `python -m publish.instagram --remakes` |

- **`finals/` 에 넣지 않는다.** finals/** 병합 push 는 `youtube-upload` 를 깨운다. `ig_remakes/` 는 어떤 유튜브 워크플로도 보지 않는다.
- 게시 규칙(제작 세션이 정함): 하루 한 편(최근 20시간 안에 올렸으면 쉼), 그날 아침 편이 인스타에 나간 뒤, KST 7~13시. 영상이 준비된 편 가운데 순서 앞의 것. 다시 만든 판 폴더가 있는 옛 번호는 수동 `catch_up` 에서도 고르지 않는다.
- HDR 은 만들지 않는다(인스타는 SDR) — `SKIP_HDR=1`.

## 밤 제작이 할 일 (하루 한 편)

여느 밤 제작 단계(새 편 또는 쉼)를 마친 뒤, 시간이 남으면 `config/ig_remakes.json` 순서에서 `ig_remakes/` 에 영상이 없는 첫 편 하나를 만든다. 새 편 비축이 우선이다.

1. `episodes/<slug>-remake/` 가 있으면(원본 손질이 끝난 편) 4번부터. 19 는 2026-12-14 에 영상까지 끝났다 — 다음은 23.
2. 없으면 `episodes/<slug>/` 를 `episodes/<slug>-remake/` 로 복사하고 아래 '규격에 맞추기'를 한다. 19(`episodes/gravity-time-remake/`, 2026-12-14)가 본보기다 — 옛 판과의 차이는 `git diff main~ -- episodes/gravity-time episodes/gravity-time-remake` 대신 두 폴더를 diff 해서 본다.
3. 대본 Fable 검수(첫 문장·발음).
4. 목소리와 소리, 렌더:
   ```bash
   S=episodes/<slug>-remake
   SKIP_HDR=1 $S/run.sh narrate
   node $S/scenes.mjs --emit-sound          # 이 편에 --emit-sound 가 있으면
   SKIP_HDR=1 SKIP_NARRATE=1 $S/run.sh stills render sfx mix finish validate
   python -m pipeline.first_moment outputs/<slug>-remake/final/<slug>-remake.mp4   # 1.0초 ≥10%, 2.0초 ≥20%, 첫 소리 ≤0.3초
   ```
5. `outputs/<slug>-remake/final/<slug>-remake.mp4` 를 `ig_remakes/<NN>-<slug>-remake/` 에 복사. `upload.md` 는 `finals/<NN>-<slug>/upload.md` 를 옮기고 머리에 '다시 만든 판' 메모, 썸네일 줄을 새 첫 화면으로(19 판 참고). 인스타 설명의 첫 줄이 새 첫 화면의 물음과 어긋나면 맞춘다.
6. PR → 병합(finals 변경 없음). 다음 아침 게시 단계가 올린다.

### 규격에 맞추기 (옛 판 → 지금, 19 에서 바꾼 것)

| 항목 | 옛 판 | 지금 |
|---|---|---|
| 목소리 | M3 ×0.85(남성) | 설정값 그대로(F1 ×1.15) — `config/voice-overrides.json` 이 정하므로 대본에 쓰지 않는다 |
| 첫 문장 | "오늘은 …" | 그 편의 물음, 주제어 포함, 수나 대비 하나 |
| `lead_sec` | 1.0 | 0.2 |
| 첫 화면 | 흰 물음 + 큰 답 | 흰 물음 + 가장 큰 글자 = 주제어, 답 없음 |
| 첫 2초 | 정지 포스터 | 결과 먼저 — 1.0초 ≥10%, 2.0초 ≥20% 변화 |
| 테마 | noturno(남색 격자) | `{base: 'film', …}` + `look`, 편 고유 `background` 를 쓰지 않음 |
| 머리글 | y 146~290 | 280 아래(겉글 300, 선 324, 제목 378, 부제 432) |
| 자막 | 1480 | 1380(`captionLayout` 비움 — 파이프라인 기본값) |
| 큰 장면 | 머리글·자막과 겹침 | 장면 그림을 [470, 1232] 띠로 줄임(19 의 `FIT`, 글자는 최대 1.1배 되돌림) |
| 끝 | 결론 | 결론 아래 "다음 원리도 이어서 — 과학쑛츠" |
| render.mjs·run.sh | 옛 판 | `episodes/piezo-igniter/` 판(질감 층) |
| 줄인 장면의 글자 | — | 1.1배까지 되돌리고, 그래도 화면에서 24 px 아래인 글자는 24 px 로(19 의 `MIN_PX`). 판 밖으로 넘치는 글은 자리를 옮긴다 |

- 19 에서 배운 것: FIT 범위는 그 장면에서 **가장 아래·가장 위에 그리는 것**(계기판·움직이는 물체의 처음 자리·이름표)까지 잡는다. 19 는 GPS 의 합계 판과 블랙홀의 다가가는 시계가 범위 밖이라 자막·머리글과 겹쳤다. 스틸 전부를 6×2 로 묶어 한 장씩 열어 보면 찾기 쉽다.
