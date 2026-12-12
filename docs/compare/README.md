# Claude ↔ Codex 비교 제작

같은 주제로 Claude 제작 세션이 만든 완성본과 Codex 가 만든 판을 나란히 비교하기 위한 지시서 모음입니다(2026-12-12, YK 요청).

| 편 | 비교 대상(Claude 판) | Codex 지시서 | Codex 브랜치 | Codex 산출물 |
|---|---|---|---|---|
| 83 핵폭탄 | `finals/83-nuclear-bomb/` | [codex-83-nuclear-bomb.md](codex-83-nuclear-bomb.md) | `codex/compare-83-nuclear-bomb` | `compare/codex-83-nuclear-bomb/` |
| 76 소금(용해) | `finals/76-salt-dissolving/` | [codex-76-salt-dissolving.md](codex-76-salt-dissolving.md) | `codex/compare-76-salt-dissolving` | `compare/codex-76-salt-dissolving/` |

- 사용 방법: YK 가 지시서 링크를 Codex 세션(Astra 6.3, 추론 high)에 붙여 넣습니다. 편마다 세션 하나.
- 묶는 것: 영상 규격, 표준 음성, 대본 규칙, 0초 화면·첫 순간·화면 영역, 과학 정확성, (83) 안전 범위, 격리. 맡기는 것: 화면·소리의 미감(YK: "영상 규격에 대한 지침은 필요하지만 영상 '미감'에 대한 지침은 빼자").
- 공정성: Codex 에게는 주제어, 첫 물음, 시청자, 형식만 줍니다. 기존 편의 대본·기획·장면·소리와 공개 영상은 보지 않게 합니다.
- Codex 판은 `finals/` 밖에만 두고 main 에 병합하지 않습니다. 업로드 워크플로는 돌지 않습니다.
- 채점은 지시서 5-2절의 같은 표로 합니다. 객관 항목은 Claude 제작 세션이 수치로, 미감과 '인과가 보이는가'는 YK 가 나란히 보고 판단합니다.
- 기존 두 편은 기존 화면 규칙(영상미 문법·질감 층)을 따라 만들었고, Codex 판은 그 규칙에 묶이지 않습니다. 비교할 때 이 차이를 감안합니다.
