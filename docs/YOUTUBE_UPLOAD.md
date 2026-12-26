# 유튜브 쇼츠 업로드 공통 설정 (2026-11-03, 10편)

최종본 파일은 `finals/<번호>-<slug>/`에 있고 편별 제목·설명·태그는 같은 폴더의 `upload.md`에 있습니다. 이 문서는 모든 편에 공통인 설정만 둡니다.
제목·설명·해시태그는 그대로 붙여 넣을 수 있게 썼습니다. 설명란은 마크다운이 적용되지 않으므로 평문으로 썼습니다.

> **자동 업로드**: `publish/youtube.py` 와 GitHub Actions 가 이 문서의 공통 설정과 각 편의 `upload.md` 를 읽어 **비공개**로 올립니다. 공개 전환은 사용자가 Studio 에서 합니다. 체계·설정 절차는 [YOUTUBE_AUTO_UPLOAD.md](YOUTUBE_AUTO_UPLOAD.md).

## 공통 설정

- 카테고리: 교육. 동영상 언어·제목 언어: 한국어.
- 해시태그: 설명란 맨 끝에 6개. 앞의 3개가 제목 위에 표시됩니다. 많이 넣으면 전부 무시될 수 있어 15개 미만으로 둡니다.
- 길이: 모두 180초 이하, 세로 9:16이라 쇼츠로 올라갑니다(쇼츠 최대 3분).
- 썸네일: 모바일 업로드 마지막 화면에서 프레임을 고릅니다. 편별 추천 시각을 적었습니다. 데스크톱 맞춤 이미지 업로드(9:16, 권장 2160×3840)는 2026년 7월부터 일부 계정에 열렸습니다.
- **2026-11-03 사용자 결정**: 앞으로 만드는 영상은 첫 프레임(0초)이 썸네일이 되게 만듭니다(`skills/science-short/SKILL.md` 4단계). 이전 편들은 0초가 검은 화면(페이드인)이므로 추천 시각의 프레임을 고릅니다.
- **첫 프레임의 글(2026-11-12 사용자 지적)**: 0초 프레임의 글이 영상의 주제와 상관없어 보이면 안 됩니다. 글에 주제어를 넣고, 흰 글은 영상 전체가 답하는 질문, 큰 글은 그 답으로 씁니다. 제목의 `|` 앞부분과 그 편의 물음 문장도 같은 주제어를 씁니다(2026-12-26 뒤에 쓰는 대본은 둘째 문장). `upload.md`에 `- 주제어:` 줄을 둡니다. 기준과 예는 `skills/science-short/SKILL.md` 4단계.
- **업로드 정보 형식(2026-11-03 사용자 결정)**: 제목(해시태그 2~3개 포함) / 설명(끝에 해시태그 줄) / 태그(쉼표 구분 한 줄).
- 자막 파일(SRT): 화면에 자막이 이미 새겨져 있습니다. SRT를 올리면 자막(CC)을 켠 시청자에게 두 번 보이므로 올리지 않는 것을 기본으로 합니다.
- **아동용 여부(사용자 결정 필요)**: 법적 고지 의무가 있는 설정입니다. 주 시청자가 13세 미만 어린이라면 "예, 아동용입니다"를 골라야 합니다. 아동용으로 설정하면 댓글이 꺼지고(고정 댓글 안도 쓸 수 없음) 맞춤 광고 등 일부 기능이 제한됩니다. 채널을 "초등학생부터 중학생까지"로 소개한다면 아동용 쪽으로 볼 여지가 큽니다. 청소년·가족을 함께 겨냥한 일반 교양 채널로 운영한다면 "아동용 아님"이 가능합니다.
- **변경되었거나 합성된 콘텐츠**: 유튜브의 공개 의무는 실제 사람·장소·사건으로 오인될 만한 사실적 합성물에 걸립니다. 이 영상들은 도식 애니메이션이고 내레이션은 실존 인물의 목소리를 복제한 것이 아닌 합성 음성이라 의무 대상이 아닐 가능성이 큽니다. 설명란에는 AI 음성 표기, "설명용 모형이라 실제와 다르다"는 안내, "과학 교육 영상·구조나 설계는 다루지 않음" 같은 범위 고지를 쓰지 않습니다(2026-11-07 사용자 규칙: "설명내용에 뭐 ai로 만들어서 실제와 다르다느니, ai 나레이션이라느니 하는 설명은 유튜브 인스타 모두 빼. 규칙이야"). 이 체크 항목은 업로드 화면의 설정이며 설명란과 별개입니다.
- **수익화 전 확인**: 글자 시각 정렬에 쓴 MMS 가중치는 CC BY-NC 4.0(비상업), Supertonic 가중치는 OpenRAIL-M(사용 제한 조항), 제목 글꼴은 지마켓 산스 약관을 따릅니다. 수익 창출(YPP)을 켜기 전에 이 조건을 검토합니다.
- 관련 동영상 연결: 업로드 후 각 쇼츠의 "관련 동영상"에 아래 추천 편을 연결하면 커리큘럼처럼 이어 볼 수 있습니다.
- 재생목록(초안): "지구와 우주"(계절, 바람의 띠, 엘니뇨·라니냐, 중력파), "빛과 파동"(파장, LIGO, 중력파).

## 편별 업로드 정보

편마다 `finals/<번호>-<slug>/upload.md`에 제목·설명·태그·썸네일 시각·고정 댓글·관련 동영상을 둡니다. 전체 목록과 파일 정보는 [최종본 목록](../finals/README.md)에 있습니다.

| 번호 | 편 | 업로드 정보 |
|---|---|---|
| 1 | 중력파 | [finals/01-gravitational-waves/upload.md](../finals/01-gravitational-waves/upload.md) |
| 2 | LIGO | [finals/02-ligo-how-it-works/upload.md](../finals/02-ligo-how-it-works/upload.md) |
| 3 | 엘니뇨·라니냐 | [finals/03-el-nino-la-nina/upload.md](../finals/03-el-nino-la-nina/upload.md) |
| 4 | 파장 | [finals/04-wavelength/upload.md](../finals/04-wavelength/upload.md) |
| 5 | 바람의 띠 | [finals/05-global-winds/upload.md](../finals/05-global-winds/upload.md) |
| 6 | 계절 | [finals/06-seasons/upload.md](../finals/06-seasons/upload.md) |
| 7 | 세차운동과 장동 | [finals/07-precession/upload.md](../finals/07-precession/upload.md) |
| 8 | 한 칸에 열 배(로그) | [finals/08-log-scale/upload.md](../finals/08-log-scale/upload.md) |
| 9 | 별의 반짝임 | [finals/09-twinkle/upload.md](../finals/09-twinkle/upload.md) |
| 10 | 오로라 | [finals/10-aurora/upload.md](../finals/10-aurora/upload.md) |
| 11 | 에딩턴 한계 | [finals/11-eddington-limit/upload.md](../finals/11-eddington-limit/upload.md) |
| 12 | 퀘이사 | [finals/12-quasar/upload.md](../finals/12-quasar/upload.md) |
| 13 | 감마선 폭발 | [finals/13-gamma-ray-burst/upload.md](../finals/13-gamma-ray-burst/upload.md) |
| 14 | 감기 주사는 왜 없을까 | [finals/14-cold-vaccine/upload.md](../finals/14-cold-vaccine/upload.md) |
| 15 | 사고도 없는데 왜 막힐까 | [finals/15-traffic-jam/upload.md](../finals/15-traffic-jam/upload.md) |
| 16 | 얼마나 차가워질 수 있을까 | [finals/16-absolute-zero/upload.md](../finals/16-absolute-zero/upload.md) |
| 17 | 헬륨을 영하 271도로 식히면 | [finals/17-superfluid-helium/upload.md](../finals/17-superfluid-helium/upload.md) |
| 18 | 화씨 100도면 물이 끓을까 | [finals/18-temperature-scales/upload.md](../finals/18-temperature-scales/upload.md) |
| 19 | 머리와 발, 어디가 더 빨리 늙을까 | [finals/19-gravity-time/upload.md](../finals/19-gravity-time/upload.md) |
| 20 | 히로시마 원폭, 에너지가 된 질량은 | [finals/20-atomic-bomb/upload.md](../finals/20-atomic-bomb/upload.md) |
| 21 | 가장 큰 수소폭탄의 위력은 | [finals/21-hydrogen-bomb/upload.md](../finals/21-hydrogen-bomb/upload.md) |

## 이전 작품

| 편 | 파일 | 상태 |
|---|---|---|
| 수정은 어떻게 자랄까? | `finals/legacy/quartz/quartz-growth-ko.mp4` (113.7초) | 올릴 수 있으나 표준 음성이 아님(임시 변환 모델, `~요` 어미)이고 자체 음악 포함. 시리즈 통일성을 위해 표준 파이프라인으로 재제작 권장 |
| 대한민국 전기의 하루 | `finals/legacy/korea-power-day/korea-power-day.mp4` (90초, 4:5) | 내레이션 없음, 자체 음악. 쇼츠로 올릴 수 있음. 설명란 고지는 2026-11-07 사용자 규칙으로 넣지 않음(이전 메모: 통계에 맞춘 설명용 하루, 실측 운전 영상 아님) |
| One Sun. Two Colors. | `finals/legacy/sunlight-color/` | 영어 내레이션 없는 검토본. 업로드 보류 |
