# 에피소드 폴더 `brain-synapse` — 79번 뇌의 용량과 시냅스(3D 시냅스)

2026-11-29 사용자: "뇌의 용량과 스냅스에 대한 상세한 설명의 영상을 만들어. 시냅스의 경우 3차원 상의 상세한 이미지가 보이도록 구성 된 영상이면 좋겟어." 시냅스 장면을 three.js 3D 층으로 그린 편입니다(사용자 지시 — 이 방식을 다른 편에 넓히는 결정은 없습니다). 완성본은 [finals/79-brain-synapse](../../finals/79-brain-synapse/README.md).

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획·사실과 출처·단순화·대본 검수 기록·장면별 인과 사슬 |
| `PLAN.md` | 구현 계획서(3D 엔진 명세, 보강 v2, 장면·계기·소리 설계, 안무). 계획과 코드가 다르면 코드가 기준 |
| `script.json` | 22문장(Fable 검수 반영, F1 기준 667음절) |
| `model.mjs` | 시냅스 모형(Node·브라우저 공용): 치수(nm)·배치·전달 사건·입자 경로·전압 곡선 `epsp` |
| `scene3d.html` `scene3d.js` | three.js 장면(무광 셰이더, 단면 자르기, 융합 구멍, 색 층 + 빛 지도) |
| `three3d.mjs` | 헤드리스 크롬 구동기 + 디스크 캐시(`outputs/brain-synapse/cache3d`) |
| `layer3d.mjs` `syn.mjs` | 3D 층을 스테이지에 합성(빛 지도 포함), 카메라 값 `CAM` |
| `plan.mjs` | 같은 시계: 타임라인 → 장면별 모형 시간·카메라·전달 목록·소리 사건 |
| `scenes3d.mjs` | hook · release · receive · strength · close, 전압 계기, 흑백 단면 `em()` |
| `scenes2d.mjs` | origin · count · capacity(무광 2D), `titles2d`, `sounds2d` |
| `scenes.mjs` `kit.mjs` | 장면 모음과 덧그림(포스터·머리글·띠·맺음), 공통 부품 |
| `make_sound.mjs` | `sound.json` 을 계획과 모형에서 써 넣는다(생성물) |
| `tools/` | `look3d`(3D 시안), `bake3d`(3D 프레임 미리 굽기), `dev_clip`·`dev2d`(구간 클립·정지화면) |

```bash
(cd pipeline/render && npm install)                              # three.js(선택 의존성)까지
episodes/brain-synapse/run.sh narrate                            # 음성(대본이 바뀌면)
node episodes/brain-synapse/make_sound.mjs                       # 타임라인이나 계획이 바뀌면 소리 표를 다시
node episodes/brain-synapse/tools/bake3d.mjs --plan --procs 2    # 3D 프레임을 미리 굽는다(약 9분, 캐시 약 3 GB)
SKIP_NARRATE=1 episodes/brain-synapse/run.sh stills render sfx mix finish hdr validate
```

- **필요한 것**: Playwright 와 Chromium(Claude 클라우드 세션에는 깔려 있음), `pipeline/render/node_modules/three`. WebGL 은 소프트웨어 렌더(SwiftShader)라 캐시 없이 한 프레임에 약 0.4초.
- **캐시**: 키에 `model.mjs`·`scene3d.*` 의 내용과 프레임 인자가 들어간다. 이 파일들이나 `plan.mjs`·`syn.mjs` 의 카메라를 고치면 다시 구워야 한다. origin 의 흑백 단면(`em`)은 굽기 목록에 없어 렌더 때 그린다.
- **빛**: 입자(신경전달물질·칼슘·이온)는 빛 지도 1.0, 막 빛은 넓은 면이라 0.2 이하. 글자·판 자리는 `kit.unlitRect` 로 끈다.
- **인코딩**: 3D 의 자잘한 면 때문에 crf 20 으로는 58 MB 가 나와 crf 22 로 둔다(44.8 MB).
