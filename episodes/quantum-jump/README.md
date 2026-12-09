# 에피소드 폴더 `quantum-jump` — 97 양자 도약

2026-12-09 사용자(78 물 분자 릴스의 댓글 화면을 올리며): "물분자 영상에 대한 질문이야" → "이에 대한 릴스 영상을 만들어 달아보자."
댓글의 물음: 전자 궤도가 없다면, 광자를 흡수해 다음 궤도로 점프했다가 방출하며 돌아오는 들뜸 현상도 없는가.
답: 사라진 것은 전자가 도는 길이고, 정해진 에너지 값과 그 사이의 도약은 그대로다.

완성본은 [`finals/97-quantum-jump/`](../../finals/97-quantum-jump/)에 있습니다. 인스타에는 사용자가 '릴스로 답글 달기'로 직접 올립니다(자동 게시는 그 폴더의 `meta.json` 으로 꺼 둠).

## 파일

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획, 인과 사슬 표, 사실과 출처, 단순화, 대본 검수·점검 기록 |
| `script.json` | 대본 17문장(표시 `text` / 발음 `tts`), 장면 id, 쉼 |
| `PLAN.md` | 장면 구현 설계서 — 장면별 그리는 순서·식·끝 상태. 만든 뒤 달라진 곳은 맨 끝 절 |
| `model.mjs` `model.test.mjs` | 수소의 에너지 값과 파장, 1s·2p·3d 파동 함수에서 뽑은 고정 점 구름과 섞임(출렁임), 보어 궤도, 빛의 파동, 스펙트럼 선(수소·네온·나트륨, NIST), 화면의 자리 |
| `kit.mjs` | 공통 부품 — 색, 머리글·포스터·맺음, 구름·핵·궤도·전자 알갱이, 빛의 파동, 에너지 사다리, 스펙트럼 띠, 방전관, 칩·큰 숫자 |
| `plan.mjs` | 사건 시각(음성의 낱말 시각에서 계산), 보어 그림 속 전자의 자리, 소리 사건 |
| `scenes_a.mjs` | hook · bohr · cloud · shapes |
| `scenes_b.mjs` | absorb · emit · color · ending |
| `scenes.mjs` | 두 묶음을 모아 장면·포스터·머리글·맺음을 내보낸다(`theme = 'film'`, 밝은 곳의 자리 `look`) |
| `make_sound.mjs` → `sound.json` | 화면과 같은 시계로 소리 사건을 만든다. **`sound.json` 은 손으로 고치지 않는다** |
| `tools/dev.mjs` | 임의 시각의 정지화면·구간 묶음·짧은 조각(작업용) |
| `tools/proto.mjs` | 부품 시안(구름 세 모양·사다리·띠·파동·방전관) |
| `render.mjs` `run.sh` | 틀 그대로 |

## 실행

```bash
node --test episodes/quantum-jump/model.test.mjs                 # 모형 시험 4개
node episodes/quantum-jump/make_sound.mjs                        # plan.mjs 를 고쳤으면 꼭 다시(run.sh 는 부르지 않는다)
SKIP_NARRATE=1 episodes/quantum-jump/run.sh stills render sfx mix finish hdr validate
node episodes/quantum-jump/tools/dev.mjs --stills 0,1,2,3.2 --out outputs/quantum-jump/dev/x   # 임의 시각의 정지화면 + 빛 지도
```

음성부터 다시 만들면(`run.sh narrate`) 낱말 시각이 바뀌므로 `make_sound.mjs` 를 다시 돌립니다.

## 이 편의 약속

- **전자 구름의 점은 움직이지 않습니다.** 점은 파동 함수에서 뽑아 고정해 두고 점마다의 짙기만 바꿉니다. '도는 길이 없다'가 이 편의 답이기 때문입니다.
- **오른쪽의 에너지 사다리는 처음부터 끝까지 같은 자리·같은 자입니다**(44 px = 1 eV). 왼쪽 그림이 궤도에서 구름으로 바뀌어도 사다리는 그대로입니다.
- 원자 장면의 축척은 1 a₀ = 22 px 로 고정입니다. 확대는 hook 의 처음과 ending 의 끝(방전관 ↔ 원자)뿐입니다.
- 빛의 파동은 모두 같은 화면 빠르기(150 px/s)이고 파장의 비는 실제 그대로입니다(자외선 121.57 nm = 60 px, 붉은 빛 656.28 nm = 324 px). 파장의 절대 크기와 출렁임 횟수는 줄였고 칩이 알립니다.
- 빛나는 것(`lit`)은 빛의 파동, 방전관의 빛, 원자의 불빛, 스펙트럼 선과 등뿐입니다.
