# 에피소드 폴더 `salt-dissolving` — 76 소금은 물에 어떻게 녹을까

완성본은 [finals/76-salt-dissolving](../../finals/76-salt-dissolving/README.md), 기획·사실·검수 기록은 [brief.md](brief.md).

| 파일 | 내용 |
|---|---|
| `script.json` | 대본 24문장(표시 `text` / 발음 `tts`), `lead_sec` 0.2 |
| `molecules.mjs` | **분자 그리기(77 물과 얼음이 가져다 씀)** — 정사영 카메라, 무광 공 스프라이트, 물 분자 방향, 깊이 순서 그리기, 끈, 자 막대, 배율(실물 대비). 이 편의 장면·모형을 모른다 |
| `model.mjs` | 한 자: 용해 모형(격자·떨어짐·다시 붙음·확산, 씨앗 고정), 용해도 값, 녹은 양·빠르기 계기, 시간 배율. 결과는 `outputs/salt-dissolving/simcache/` 에 둔다(설정·코드가 바뀌면 다시 계산, 약 10초) |
| `calibration.mjs` | 모형의 빠르기 맞춤값(포화 = 이온쌍 1 : 물 분자 9.0) — `tools/calibrate.mjs` 로 찾음 |
| `plan.mjs` | 같은 시계: 낱말 시각(tts 표기), 균형 장면의 재생 지도, 소리 사건(`sounds()`) |
| `kit.mjs` | 머리글·포스터·맺음·쪽지·이름표·계기·열 화살표(lit) |
| `scenes.mjs` | 장면 12개(hook glass zoom lattice water essence corner shell energy balance conditions close) |
| `make_sound.mjs` | `sound.json` 을 plan.mjs 에서 만든다(손으로 고치지 않음) |
| `render.mjs` · `run.sh` | 틀 그대로(이 편만 crf 24 — 분자 수천 개가 늘 움직여 crf 20 에서 76 MB) |
| `tools/` | `calibrate.mjs`(포화 맞춤), `sim_test.mjs`(시뮬레이션 하나), `still.mjs`(정해진 시각의 정지화면), `fm_test.mjs`(첫 3.2초만 렌더) — 개발용 |

```bash
node episodes/salt-dissolving/make_sound.mjs              # 대본·시각이 바뀌면 먼저
SKIP_NARRATE=1 episodes/salt-dissolving/run.sh stills render sfx mix finish hdr validate
node episodes/salt-dissolving/tools/calibrate.mjs BAL 0.00575   # 포화 녹은 양(뒤쪽 40% 평균)
```

77 에서 `molecules.mjs` 를 쓰는 법: `import * as Mo from '../salt-dissolving/molecules.mjs'` — `Mo.camera({cx, cy, k, yaw, pitch, at})`, `Mo.drawMolecules(stage, cam, [{kind: 'W', p, d, e}, {kind: 'Na', p}, …])`, `Mo.waterAtoms(O, d, e)`, `Mo.dipoleFromCation`·`Mo.dipoleToAnion`(이온을 향한 방향), `Mo.scaleBar`, `Mo.magnification(k)`. 물–물 수소 결합 방향(얼음 격자)은 77 이 더한다.
