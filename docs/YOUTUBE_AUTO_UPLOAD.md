# 유튜브 쇼츠 자동 업로드 체계 (비공개 업로드 → 예약 공개 또는 사용자가 공개 전환)

최종본 보관함 `finals/<번호>-<slug>/` 의 영상을 채널에 **항상 비공개(private)** 로 자동 업로드합니다. 아침·저녁 업로드(`youtube-daily`)는 2026-11-13 부터 비공개로 올리면서 **예약 공개** 시각을 걸어 그 시각에 유튜브가 공개합니다(아래 '예약 공개'). 2026-11-16 부터 한 주 시험 중에는 새 편 하루 한 편, 17:00 KST 공개만 합니다(아래 '한 주 시험'). 병합 push·수동 업로드는 예약 없이 비공개로 올리고 공개 전환은 사용자가 YouTube Studio 에서 직접 합니다.
업로드 값(카테고리·자막·아동용·합성 표시)은 [업로드 공통 설정](YOUTUBE_UPLOAD.md)의 사용자 결정과 각 편의 `upload.md` 를 그대로 따릅니다.
참고 세션(osint_generator `publish/youtube.py`, 2026-11-03)의 설계를 이 저장소에 맞게 독립 도구로 옮겼습니다.

기록일 2026-11-05. **실제 업로드는 아직 0건**입니다(비밀값·채널 결정 전). 아래 "미시험·미결" 참고.

## 한눈에 보기

```text
[제작]  skills/science-short 7단계 → finals/<NN>-<slug>/ (mp4 · upload.md · thumbnail/poster.jpg · srt …)
   │   브랜치 커밋 → PR (ci: 단위 시험 + 바뀐 편 dry-run 검증)
   ▼
[승인]  사용자가 PR 을 main 에 병합  ← 이것이 "올려도 된다"는 신호
   ▼
[자동]  GitHub Actions youtube-upload — 그 push 에서 바뀐 finals 폴더만
        토큰 갱신 → 채널 확인(channel_id) → 재개 가능 업로드(비공개) → 영상 처리 완료 대기 → 썸네일 → (선택) 자막
        → finals/<ep>/youtube_upload.json 커밋 → 이슈 "공개 전환 대기: <제목> (<video id>)"
   ▼
[사람]  YouTube Studio 에서 확인 → 공개(또는 예약 공개) → 고정 댓글·관련 동영상(upload.md) → 이슈 닫기
[주간]  youtube-token-check: 토큰 생존·채널 일치 확인, 문제면 이슈
```

| 경로 | 역할 |
|---|---|
| `publish/youtube.py` | 업로더 CLI. 표준 라이브러리만 사용. `--dry-run` `--all` `--list` `--whoami` `--mark-uploaded` `--daily-next` `--privatize-pending` |
| `publish/oauth.py` | 리프레시 토큰 1회 발급(사용자 PC, 루프백 OAuth + PKCE). **프로덕션 게시 확인 없이는 발급 거부** |
| `config/youtube.json` | 채널 공통 설정. `privacy_status` 는 `private` 만 허용 |
| `finals/<NN>-<slug>/upload.md` | 제목 / 설명 / 태그(기존 규약 그대로). 두 형식(태그 한 줄 · 태그 블록) 모두 읽음. **'인스타그램(릴스) 설명' 블록은 유튜브에 올라가지 않습니다** — 머리말이 `제목`·`설명`·`태그` 와 정확히 일치할 때만 읽습니다 |
| `finals/<NN>-<slug>/youtube_upload.json` | 업로드 기록(도구가 씀). 영상 ID·URL·md5·채널·시각 |
| `.github/workflows/youtube-upload.yml` | main 의 `finals/**` 변경 → 바뀐 편만 비공개 업로드 → 기록 커밋 → 이슈. 수동 실행은 한 편 또는 전체. 수동 실행의 `instagram_only` 는 유튜브 단계를 건너뛰고 한 편을 인스타에만 게시(2026-12-06) |
| `.github/workflows/youtube-token-check.yml` | 매주 월요일 09:17 KST 토큰 점검 |
| `.github/workflows/ci.yml` | 단위 시험 + 바뀐 편 dry-run |
| `.github/scripts/changed_finals.py` | push 범위에서 바뀐 finals 폴더 계산(기록만 바뀐 폴더 제외) |
| `.github/scripts/youtube_report.py` | 작업 요약·이슈 생성 |
| `docs/youtube-app/` | OAuth 앱 게시용 홈페이지·개인정보처리방침(GitHub Pages) |
| `tests/test_publish_youtube.py` | 비밀값·네트워크 없이 도는 단위 시험(실제 13편 `upload.md` 파싱 포함) |

## 장기 토큰 원칙 (7일 만료 토큰을 쓰지 않는다)

사용자 지시(2026-11-05): 7일 뒤 만료되는 토큰이 아니라 오래 유지되는 토큰을 쓴다.

- Google OAuth 앱이 **외부 + '테스트 중'** 이면 리프레시 토큰이 **7일** 뒤 만료됩니다.
- 앱을 **'프로덕션'으로 게시**하면 토큰은 철회·비밀번호 변경·6개월 미사용 전까지 유지됩니다.
- 토큰은 **게시가 끝난 뒤** 받습니다. 테스트 중에 받은 토큰은 게시해도 7일 만료가 그대로입니다.
- `publish/oauth.py` 는 게시 상태가 프로덕션임을 확인(`--production` 또는 프롬프트 y)해야 발급을 진행합니다. `--allow-testing` 은 알고도 7일 토큰을 받을 때만 쓰는 비상용 옵션입니다.
- 주간 `youtube-token-check` 가 토큰이 죽으면 이슈로 알립니다. 업로드가 `invalid_grant` 로 멈추면 같은 원인입니다.

게시(프로덕션 전환)에는 **앱 홈페이지 URL·개인정보처리방침 URL·승인된 도메인**이 필요합니다.

| 길 | 내용 | 현재 상태 |
|---|---|---|
| **B. sci_short 전용 (권장)** | 이 저장소 `docs/youtube-app/` 을 GitHub Pages 로 배포하고, 그 주소를 브랜딩에 넣는다 | 저장소는 공개. **Pages 는 아직 꺼져 있다.** PR 병합 뒤 Settings → Pages → `main` / `docs` 로 켠다 |
| A. osint_generator 앱 재사용 | 그 저장소의 페이지(`osint-generator.vercel.app/youtube-app`)를 쓰고 이 채널 토큰만 새로 받는다 | **2026-11-07 확인: 두 주소 모두 404.** 그 저장소에서 페이지를 main 에 병합·배포해야 쓸 수 있다 |

2026-11-07 확인 결과 A 안의 페이지가 열리지 않아 **B 안을 기준으로 합니다.**

같은 Google 계정이 두 채널을 소유하면 A 로 충분합니다. 리프레시 토큰은 **동의할 때 고른 채널**에 묶이므로 채널만 다르게 고르면 됩니다.

## 권한 — 꼭 필요한 것만 받는다 (2026-11-07, 2026-11-12 하나 더함)

| 권한 | 쓰는 곳 | 영상 수정·삭제 |
|---|---|---|
| `youtube.upload` | `videos.insert`(업로드), `thumbnails.set`(썸네일) | 불가 |
| `youtube.readonly` | `channels.list(mine=true)` — 업로드 전 채널 확인, 영상 처리 상태, 주간 보고서의 영상 목록·조회수 | 불가 |
| `yt-analytics.readonly` (2026-11-08 추가) | 주간 채널 보고서(`publish/analytics.py`)의 시청 시간·평균 시청 비율·유입 경로·구독 증가 | 불가 |
| `youtube.force-ssl` (2026-11-12 추가) | `videos.update(part=status)` — 다시 올린 편의 **옛 판**과 48시간 점검에 걸린 판을 **비공개로** 돌리는 데만(`set_private`) | **권한상 가능**(코드는 비공개 전환만) |

**분석 권한을 더한 토큰 다시 받기(2026-11-08, 한 번).** 업로드는 지금 토큰으로 계속 됩니다. 이 절차를 마치기 전까지 주간 보고서에는 조회수·좋아요만 나옵니다.
1. 구글 클라우드 콘솔에서 프로젝트 **Osint Gen** → API 및 서비스 → 라이브러리 → **YouTube Analytics API** → 사용.
2. 구글 인증 플랫폼 → 데이터 액세스 → 범위 추가에서 `.../auth/yt-analytics.readonly` 를 더하고 저장(민감 범위 — 미검수 앱 경고가 떠도 소유자 본인은 쓸 수 있음).
3. OAuth Playground(톱니바퀴 → 내 클라이언트 ID·비밀번호, 2026-11-07과 같은 방법)에서 범위 칸에 세 개를 띄어쓰기로 넣는다:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly`
4. Authorize APIs → 계정 → **과학쑛츠** 채널 선택 → 허용 → Exchange authorization code for tokens.
5. 새 Refresh token 을 저장소 Secrets 의 `YT_REFRESH_TOKEN` 에 덮어쓴다(채팅에 붙이지 않는다).
6. Actions → youtube-token-check(채널 확인) → youtube-analytics 수동 실행으로 확인.

**`youtube.force-ssl` 을 받습니다(2026-11-12 사용자 결정, 2026-11-07 의 "받지 않는다"를 바꿈).**
조회수가 한 자리인 공개 편 19개를 두고 사용자가 "…은 다시 올려야 될거 같아 조회수가 거의 한자리수야. 내가 유튜브 내 게정에서 삭제해두면 돼?",
"그것들을 다 니가 할 수 있어? 이미 있는 영상중 조회수 100회 미만인 애들 비공개로 돌린다던지, 돌리고 재업로드를 한다던지",
"권한을 너한테 주면 되잖아"라고 했습니다. 공개 상태를 바꾸는 `videos.update` 는 공식 문서상 `youtubepartner`·`youtube`·`youtube.force-ssl` 중 하나가 있어야 합니다
("This request requires authorization with at least one of the following scopes"). 셋 중 가장 좁은 `youtube.force-ssl` 을 씁니다.
- **코드가 하는 일은 공개 → 비공개 하나뿐입니다.** `publish/youtube.py set_private` 는 `privacyStatus` 에 문자 그대로 `"private"` 만 보내고, public·unlisted 로 바꾸는 매개변수·경로가 없습니다. 삭제(`videos.delete`) 호출은 어디에도 없습니다.
- **위험은 그대로 적어 둡니다.** 이 권한은 동의 화면에 "동영상, 평가, 댓글, 자막 보기, 수정 및 **완전 삭제**"로 표시됩니다. GitHub Secrets 의 토큰이 새면 채널 영상을 지울 수 있습니다. 토큰 값은 Secrets 에만 두고 로그·채팅에 남기지 않습니다.
- 공식 문서(videos/update)의 주의: "Note that this method will override the existing values for all of the mutable properties that are contained in any parts that the parameter value specifies." "If the request body does not specify a value, the existing privacy setting will be removed and the video will revert to the default privacy setting." "If you are submitting an update request, and your request does not specify a value for a property that already has a value, the property's existing value will be deleted. The following fields are exempt from this behavior and will only update if explicitly set: status.selfDeclaredMadeForKids status.containsSyntheticMedia"
  → 먼저 `videos.list(part=snippet,status,statistics)`(1단위)로 지금 값을 읽고, 지워질 수 있는 `embeddable`·`license`·`publicStatsViewable` 은 그대로 되돌려 보내고 `privacyStatus` 만 `private` 로 바꿉니다(`videos.update` "a quota cost of 50 units"). 예외인 `selfDeclaredMadeForKids`·`containsSyntheticMedia` 는 보내지 않아 바뀌지 않습니다. `publishAt` 은 보내지 않습니다(문서: 과거 시각이면 "the same as of changing the video's privacyStatus from private to public").
- 지키는 조건: 설정 채널(`channel_id`)의 영상만, 조회수가 `min_views`(50, 2026-11-13. 그 전 100) 미만인 것만, `never_privatize` 목록 제외. 이미 비공개거나 없는 영상은 바꾸지 않고 끝난 것으로 적습니다.
- 자막 업로드(`captions.insert`)도 같은 권한으로 가능해지지만, 자막은 화면에 새겨져 있어 2026-11-03 결정대로 그대로 올리지 않습니다.
- YouTube API 공식 문서로 확인한 범위: `videos.insert`·`thumbnails.set` 은 `youtube.upload` 로 되고, `videos.delete` 와 `captions.insert` 는 `youtube.upload` 로 안 됩니다. `channels.list(mine=true)` 는 문서가 "인증된 요청"이라고만 적고 범위를 나열하지 않아, 첫 `--whoami` 실행으로 확인했습니다.

**네 권한으로 토큰 다시 받기(2026-11-12, 사용자가 한 번).** 받기 전에도 업로드는 지금 토큰으로 그대로 됩니다. 옛 판 비공개 전환만 403(범위 부족)으로 건너뛰고 경고를 남기며, 토큰을 바꾼 다음 아침부터 밀린 것을 저절로 처리합니다.
1. 구글 인증 플랫폼 → 데이터 액세스 → 범위 추가에서 `.../auth/youtube.force-ssl` 을 더하고 저장(민감 범위 — 미검수 앱 경고가 떠도 소유자 본인은 쓸 수 있음).
2. OAuth Playground(톱니바퀴 → 내 클라이언트 ID·비밀번호, 위 분석 권한 때와 같은 방법)에서 범위 칸에 네 개를 띄어쓰기로 넣는다:
   `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.force-ssl`
3. Authorize APIs → 계정 → **과학쑛츠** 채널 선택 → 허용 → Exchange authorization code for tokens.
4. 새 Refresh token 을 저장소 Secrets 의 `YT_REFRESH_TOKEN` 에 덮어쓴다(채팅에 붙이지 않는다).
5. Actions → youtube-token-check 로 채널 확인. 옛 판 비공개 전환은 다음 아침 `youtube-daily` 실행에서 확인된다(작업 요약의 '옛 판 비공개 전환' 절).
PC 의 `python -m publish.oauth` 도 네 권한을 요청합니다.
2026-11-13 사용자가 네 권한으로 토큰을 다시 받았고 채널 확인은 통과했습니다. 실제 API 에서 비공개 전환(`videos.update`)이 되는지는 아직 확인되지 않았습니다 — 첫 아침 실행(또는 `sweep_only`)의 작업 요약으로 확인합니다. 403 이면 지금처럼 경고만 남기고 다음 실행에서 다시 시도합니다.

## 1회 설정 절차

### 1) Google Cloud (브라우저)

1. 프로젝트 선택(A: 기존 / B: 새 프로젝트). `console.cloud.google.com/apis/library/youtube.googleapis.com` 에서 **YouTube Data API v3 사용**.
2. Google 인증 플랫폼 → **브랜딩**: 앱 이름, 지원 이메일, 앱 홈페이지, 개인정보처리방침, 승인된 도메인.
   - 저장소 Settings → Pages → Deploy from a branch, `main` / `/docs` 로 배포한 뒤:
     (`docs/.nojekyll` 이 있어야 밑줄로 시작하는 `_style.css` 가 404 가 되지 않습니다. 이미 넣어 두었습니다.)
     - 앱 홈페이지 `https://doroper98.github.io/sci_short/youtube-app/`
     - 개인정보처리방침 `https://doroper98.github.io/sci_short/youtube-app/privacy.html`
     - 승인된 도메인 `doroper98.github.io`
   - **주소 두 개가 실제로 열리는지 먼저 확인하십시오.** 구글이 접속해 봅니다.
3. **대상** → **앱 게시** → 프로덕션.
   - `youtube.upload` 은 구글이 **민감한 범위**로 분류합니다. 심사를 받지 않은 앱은 **신규 사용자 100명 상한**이 붙습니다(구글 공식 FAQ). 1인용이라 문제가 없습니다.
   - 동의할 때 "확인되지 않은 앱" 경고가 한 번 뜹니다. 고급 → 이동 → 허용.
   - **심사(verification)는 받지 않아도 됩니다.** 받으면 몇 달 걸릴 수 있고, 100명 상한이 풀릴 뿐입니다.
   - 심사 제출을 강제하는 화면이 나오면 캡처를 다음 세션에 보여 주십시오.
4. **클라이언트** → 만들기 → 유형 **웹 애플리케이션**, 승인된 리디렉션 URI `https://developers.google.com/oauthplayground`.
   - "AI 기반 에이전트에 이 클라이언트 사용" 은 **체크하지 않습니다.** 정해진 대로 도는 스크립트라 일반 클라이언트가 맞는 분류입니다.
   - 만들자마자 **JSON 내려받기**. ID·비밀값은 채팅에 붙이지 않습니다.

### 2) 토큰 발급 — 브라우저만으로 (2026-11-07 실제로 쓴 경로)

설치 없이 OAuth Playground 로 받습니다. **반드시 3번(프로덕션 게시)을 끝낸 뒤에** 받습니다.

1. `https://developers.google.com/oauthplayground` → 오른쪽 위 톱니바퀴
2. **"Use your own OAuth credentials"** 체크 → 내려받은 JSON 의 `client_id`·`client_secret` 입력
   (이 체크를 빼면 놀이터 자체 신분증을 써서 토큰이 24시간 뒤 폐기됩니다)
3. Step 1 맨 아래 입력칸에 두 권한을 띄어쓰기로 이어 붙여 넣고 **Authorize APIs**
   ```
   https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly
   ```
4. 채널을 가진 계정으로 로그인 → **채널 목록에서 과학쑛츠 선택** → "확인되지 않은 앱" 경고에서 고급 → 이동
   - **같은 메일에 채널이 여럿이면 이 목록을 놓치기 쉽습니다.** 2026-11-07 첫 시도에서 이 화면을 지나쳐 토큰이 개인 채널 `_billy` 에 묶였습니다.
   - 확실히 다시 묻게 하려면 먼저 `myaccount.google.com/permissions` 에서 이 앱의 접근을 지우고, 톱니바퀴의 Force prompt 를 `Select Account` 로 둡니다. 회사 PC 라 시크릿 창이 막혀 있어도 이 방법이면 됩니다.
   - 동의 화면 **맨 위의 이름과 사진이 과학쑛츠**인지 보고 계속을 누릅니다.
5. 동의 화면의 두 항목("YouTube 동영상 관리", "YouTube 계정 보기")을 체크 → 계속
6. Step 2 **Exchange authorization code for tokens** → **Refresh token** 값을 복사(채팅에 붙이지 않습니다)

막힐 때: `redirect_uri_mismatch` 는 클라이언트 설정 반영 전이니 10분 뒤 다시. Refresh token 칸이 비면 톱니바퀴의 Force prompt 를 Consent Screen 으로.

**다른 경로 — PC 에 파이썬이 있을 때**: 데스크톱 앱 클라이언트를 만들고 `python -m publish.oauth --production --write-env .env`.
요청 권한은 위와 같고, 끝나면 채널 이름과 ID 를 보여 줍니다.

### 3) 비밀값 저장

| 어디서 올리나 | 저장 위치 |
|---|---|
| GitHub Actions(기본 자동화) | 저장소 Settings → Secrets and variables → Actions → `YT_CLIENT_ID` `YT_CLIENT_SECRET` `YT_REFRESH_TOKEN` |
| Claude 클라우드 세션 | 환경 설정의 환경 변수(저장 뒤 새 세션부터 읽힘) |
| 로컬 PC | `.env` + `--env-file .env` |

### 4) 설정 확정 (`config/youtube.json`)

| 키 | 결정 |
|---|---|
| `made_for_kids` | **결정 완료: `false`(아동용 아님, 2026-11-07).** 주 시청자가 약 11~16세이고 13세 미만 어린이를 주 대상으로 하지 않기 때문입니다. 편마다 `meta.json` 으로 바꿀 수 있습니다 |
| `channel_id` | **결정 완료: 과학쑛츠 `UCZJSpmlBYUthLg0PSWcbU6w`(2026-11-07).** 토큰이 다른 채널이면 업로드 전에 멈춥니다 |
| `category_id` | 27 교육(공통 설정과 같음) |
| `upload_captions` | false(공통 설정: SRT 는 올리지 않음). 편별 `--caption` 가능 |
| `upload_thumbnail` | true. `thumbnail.jpg`(없으면 0초 프레임 `poster.jpg`)를 `thumbnails.set` 으로 시도. 채널이 맞춤 썸네일을 못 쓰면 경고로 남기고 Studio 에서 고르십시오 |
| `contains_synthetic_media` | true(AI 합성 내레이션). 공통 설정의 판단대로 꺼도 됩니다 |

### 5) 백로그 처리 — 이미 손으로 올린 편 등록

13편 가운데 이미 채널에 올린 편이 있으면 먼저 기록해 두어야 자동화가 건너뜁니다.

```bash
python -m publish.youtube finals/01-gravitational-waves --mark-uploaded <video id>
```

기록이 없는 편은 수동 실행(Actions → youtube-upload → `all=true`)으로 한 번에 비공개 업로드할 수 있습니다. 하루 업로드 한도는 100회입니다.

### 6) 첫 시험

```bash
python -m publish.youtube --whoami --env-file .env            # 채널 이름·ID 확인
python -m publish.youtube finals/13-gamma-ray-burst --dry-run # 검증만
python -m publish.youtube finals/13-gamma-ray-burst --env-file .env   # 비공개 업로드 1건
```

## 운영

- **자동 대상 = 22번 이상 새 편**(2026-11-07). push 자동 실행은 `--auto` 로 돌며 `auto_from_number`(22) 미만 편은 건너뜁니다. 01~21 은 손으로 올린 편이 섞여 있어, 그 폴더를 고친 PR 이 병합돼도 다시 올라가지 않게 했습니다. 옛 편은 `meta.json` 의 `auto_publish: true` 또는 수동 실행(episode 지정)으로 올립니다. 같은 병합에서 인스타 릴스도 게시됩니다([인스타 릴스 자동 게시](INSTAGRAM_AUTO_POST.md)).
- **승인 신호 = main 병합.** 새 편의 `finals/<NN>-<slug>/` 가 들어온 PR 을 병합하면 Actions 가 그 편만 올립니다. 같은 폴더를 덮어써 다시 만든 편은 md5 가 달라져 멈추며, 새 영상으로 올리려면 수동 실행 전에 `youtube_upload.json` 을 지우거나 `--allow-reupload` 를 씁니다(이전 영상은 유튜브에 남음).
- **공개 전환 = 이슈 처리.** 업로드마다 `youtube-review` 라벨 이슈가 생깁니다. Studio 에서 확인·공개하고 `upload.md` 의 고정 댓글·관련 동영상을 넣은 뒤 닫습니다.
- **수동 실행.** Actions → youtube-upload → Run workflow. `episode` 한 폴더, 또는 `all=true`. `dry_run` 으로 검증만. 실행은 **사용자가 직접** 누릅니다 — 제작 세션(Claude)의 GitHub 연동에는 워크플로 실행 권한이 없어 403 으로 거절됩니다(2026-11-15 확인).
- **멱등.** `youtube_upload.json` 이 있고 md5 가 같으면 건너뜁니다. 재실행이 안전합니다.
- **자막·썸네일 실패**는 영상 기록을 남기고 경고로 보고합니다(영상은 올라간 상태).
- **썸네일은 영상 처리가 끝난 뒤 지정합니다.** 공식 문서(thumbnails.set)에 따르면 쇼츠의 맞춤 썸네일은 `processingDetails.processingStatus` 가 `succeeded` 가 된 뒤 지정해야 적용됩니다. 업로더는 업로드 뒤 `videos.list(part=processingDetails)` 를 15초마다 보고(최대 `processing_wait_sec` 1200초, 1회 1단위) 썸네일을 지정합니다. 2026-11-07 첫 업로드(04편)는 처리 전에 지정해 유튜브가 중간 장면을 썸네일로 골랐습니다.
- **썸네일만 다시 지정.** 기록의 `thumbnail_after_processing` 이 true 가 아닌 편(옛 기록·처리 대기 초과)은, 같은 편을 다시 실행하면 영상은 두고 썸네일만 다시 지정합니다. 수동 실행에서 `episode` 에 그 폴더를 적거나, 그 폴더를 바꾼 PR 을 병합하면 됩니다. 손으로 올린 편(`source: manual`)은 건드리지 않습니다.
- **API 로 안 될 때.** 처리 완료 뒤 지정해도 쇼츠에 맞춤 썸네일이 보이지 않으면 유튜브 휴대전화 앱 → 영상 수정 → 썸네일에서 첫 프레임을 고릅니다. 이 채널의 썸네일은 0초 프레임과 같은 그림이라 결과가 같습니다.
- **쇼츠 분류.** 세로·정방형이고 180초 이하면 유튜브가 자동으로 쇼츠로 분류합니다. 13편 모두 1080×1920, 160~179초입니다.
- **할당량(2026-11-03 공식 문서 확인).** videos.insert 는 별도 버킷 하루 100회. captions.insert 400단위, thumbnails.set 50단위, channels.list 1단위(기본 하루 10,000단위). 옛 판 비공개 전환은 videos.list 1단위 + videos.update 50단위(2026-11-12 문서 확인). 초과 시 `quotaExceeded` 로 멈추고 태평양 시간 자정(KST 오후 4~5시) 뒤 다시 됩니다.
- **로컬·클라우드 세션에서 직접** 올릴 수도 있습니다: `python -m publish.youtube finals/<ep> --env-file .env`.

## HDR 판 (2026-11-15)

사용자: "다음 편부터 hdr 적용해". 만드는 법은 [HDR 판 만들기](HDR.md).

- 편 폴더에 `hdr/<slug>.hdr.mp4`(HEVC 10비트, BT.2020, PQ)가 있으면 업로더는 **그 파일**을 올리고 기록합니다(`publish/youtube.py` `upload_file`, `config/youtube.json` `prefer_hdr` true). 없으면 지금처럼 맨 위의 SDR `.mp4` 를 올립니다.
- 올리기 전에 규격을 봅니다(`check_hdr`): hevc, `yuv420p10le`, `smpte2084`, `bt2020`, SDR 판과의 길이 차이 0.5초 이내. 어긋나면 올리지 않고 오류로 남깁니다. 요약 줄 끝에 `HDR(HEVC 10비트 PQ)` 가 붙습니다.
- 기록(`youtube_upload.json`)의 `video_file`·`video_md5`·`video_bytes` 는 올린 파일(HDR 판)의 것입니다.
- **이미 올린 편의 폴더에 `hdr/` 를 넣지 않습니다.** 올릴 파일의 md5 가 기록과 달라져 "영상 파일이 바뀌었습니다"로 멈춥니다(다시 올리기 대기 편이면 새 판으로 HDR 판이 올라갑니다).
- 인스타·틱톡은 늘 SDR 판입니다. 비공개 규칙·예약 공개·삭제 금지는 그대로입니다.
- 끄기: `prefer_hdr` 를 false 로 하면 HDR 판이 있어도 SDR 판을 올립니다.
- **미확인**: 유튜브가 쇼츠를 HDR 로 재생하는지, SDR 기기용 자동 변환본이 어떻게 보이는지, HDR 처리 시간. 첫 HDR 편에서 확인합니다.

## 한 주 시험 (2026-11-16 ~) — 새 편만, 하루 한 편, 17:00 공개 → 2026-11-19 부터 07:00 공개

> **2026-11-19 ~: 공개 시각은 07:00 KST 입니다.** 사용자: "내 생각에 아침07시가 맞을거 같아 왜냐면 하루종일 노출되는 윈도우가 저녁보다 더 길기 때문이야". `scheduled_publish.morning_kst` "07:00"(`config/daily.json` `_morning_2026_11_19`). 바뀐 값은 이것 하나입니다 — 하루 한 편·새 편만(`evening.enabled` false, `evening_kst` 없음), 다시 올리기 쉼, 48시간 점검 쉼은 아래 그대로입니다. 아래 글의 "17:00" 은 11-16~11-19 의 기록이며, 지금은 07:00 으로 읽습니다.
>
> - **흐름.** 07:00 뒤 처음 도는 예약 실행(보통 낮)이 다음 날 07:00 목표의 새 편을 비공개 + 예약 공개 07:00 으로 미리 올립니다. 07:00 을 놓쳤으면 11:00 까지의 실행이 지금부터 15분 뒤로 걸어 올립니다(유예 4시간 그대로). 맡을 목표: KST 0~7시 오늘 07:00 · 7~11시 늦은 오늘 07:00 + 내일 07:00 · 11~24시 내일 07:00.
> - **17:00 시험은 두 편에서 끝났습니다.** 25 태풍(11-18 17:00)·64 기상 레이더(11-19 17:00). 64 는 이미 걸린 예약이라 그대로 나갑니다(코드는 올라간 영상의 예약 시각을 바꾸지 않습니다).
> - **전환(2026-11-19, 저장소 `finals/` 기록·새 설정, 시계만 바꾼 dry-run, 네트워크 없음).** 11-19 15:00·19:00, 11-20 00:30 KST 실행: `finals/35-asphalt-concrete` 를 예약 공개 11-20 07:00(자리 키 `2026-11-20-morning`). 11-20 08:00 실행: 같은 편을 늦은 목표로 08:15 공개. 11-20 12:00 실행: 11-21 07:00. 병합 전에 옛 설정의 실행이 11-19 17:00 뒤에 먼저 돌면 35 는 11-20 17:00 으로 걸리고(같은 자리 키), 07:00 은 11-21 부터입니다.
> - **대상과 잣대(제작 세션의 제안).** 07:00 으로 공개되는 새 편 7편(2026-11-20 ~ 11-26). 공개 48시간 조회수 800회 이상이 7편 중 5편 이상이면 하루 여러 편(E2) 쪽이 원인이었고 아침 공개는 걸림돌이 아닙니다. 3편 이하면 주제·형식 또는 아침 공개 쪽이며 17:00 두 편과 견줍니다(두 편뿐이라 약한 근거). 판정은 11-28 07:00 뒤, 주간 보고서 '기본 노출' 표가 셉니다. **판정 뒤의 일정은 결과를 사용자에게 알리고 정합니다.**
> - **되돌리기.** `morning_kst` "17:00". 시험 전 일정으로 돌아가려면 아래 표의 되돌리기 값입니다.
> - **인스타.** 아침 게시 규칙은 그대로입니다. 유튜브 공개가 아침이 돼 새 편이 인스타에 7~12시간 먼저 나가던 일은 없어집니다.

2026-11-16 사용자: "어 너가 생각하는 모든 것들을 다 적용해봐. 무한한 권한과 지지를 보낸다" — 채널 분석 3판(`docs/CHANNEL_GROWTH.md` 9절)의 방안 여섯 가지를 모두 적용하라는 말입니다. 아래의 시각·편 수·기간·잣대·주 2편은 **제작 세션의 제안을 위 말로 적용한 것**이고, 사용자가 하나하나 정한 값이 아닙니다. 이 절이 아래 '아침 업로드'·'저녁 다시 올리기'·'예약 공개'·'다시 올리기'의 해당 대목보다 앞섭니다(그 대목은 기록으로 두고 "시험 중"이라고 표시했습니다).

| 무엇 | 시험 동안 | 설정(되돌리는 값) |
|---|---|---|
| 하루 편 수 | **새 편 한 편.** 저녁 다시 올리기는 쉼 | `config/daily.json` `evening.enabled` false (되돌리기: true) |
| 공개 시각 | **17:00 KST 하나.** 자리 이름은 그대로 `morning`(자리 키 `<날짜>-morning`)이지만 공개는 17:00 | `scheduled_publish.morning_kst` "17:00", `evening_kst` 키 삭제 (되돌리기: `morning_kst` "06:00", `evening_kst` "17:00") |
| 다시 올리기 | **쉼.** 시작일을 시험 뒤로 미룸 | `config/republish.json` `start` "2026-11-27" (되돌리기: "2026-11-11") |
| 48시간 점검 | **끔.** 다시 올리지 않는 동안 비공개 전환만 쌓이지 않게 | `auto_sweep.enabled` false (되돌리기: true) |
| 다시 올리기를 다시 열 때 | **고친 판만, 주 2편 이하**(방안 3) | `remade_only` true · `remade` [] · `max_per_week` 2 (되돌리기: `remade_only` false, `max_per_week` 삭제 또는 null) |

- **왜 `evening_kst` 를 지웠나.** 두 목표가 `late_grace_hours`(4시간)보다 가까우면 `schedule_settings` 가 설정을 거부합니다. 목표가 하나면 하루 한 번(17:00)만 맡습니다. `evening.enabled` 만 끄고 `evening_kst` 를 남겨도 저녁 목표는 '저녁 업로드 꺼짐'으로 쉬지만, 아침 목표가 17:00 이면 두 목표가 겹칩니다.
- **흐름.** 17:00 뒤 처음 도는 예약 실행(보통 저녁·밤)이 다음 날 17:00 목표의 새 편을 비공개 + 예약 공개 17:00 으로 미리 올립니다. 17:00 을 놓쳤으면 21:00 까지의 실행이 지금부터 15분 뒤로 걸어 올립니다(유예 4시간 그대로). 이슈 제목은 `예약 공개 17:00: …` 입니다. 작업 요약·`--daily-next` 결과의 목표 줄은 자리 이름 대신 공개 시각으로 `17:00 공개 편(11-18): …` 처럼 적습니다(`slot_label`, 결과 JSON `slots[].label`). `.github/scripts/youtube_report.py` 의 요약 줄은 아직 `아침 목표 11-18 17:00: …` 으로 자리 이름을 씁니다(시각은 맞음).
- **이미 걸린 46.** 46 GPT 그림은 11-16 에 이미 11-17 06:00 예약 공개로 올라가 있어(자리 키 `2026-11-17-morning`) 그대로 나갑니다. 그래서 11-17 17:00 목표는 '이미 맡은 목표'로 쉬고, 시험의 첫 편은 11-18 17:00 입니다.
- **확인한 것(2026-11-16, 저장소 `finals/` 기록·새 설정, 시계만 바꾼 dry-run, 네트워크 없음).** 11-17 02:00·12:00 KST 실행: 11-17 17:00 목표 '이미 올림'(46), 올릴 것 없음. 11-17 20:00: 11-17 목표 이미 올림 + `finals/25-typhoon-track` 을 예약 공개 `2026-11-18T08:00:00Z`(11-18 17:00 KST)로. 11-18 20:00(25 가 올라갔다고 흉내): `finals/64-weather-radar` 를 11-19 17:00 KST 로 — HDR 판(`hdr/weather-radar.hdr.mp4`, HEVC 10비트 PQ)을 고르고 검사 통과. 네 실행 모두 다시 올리기 0편, 48시간 점검 '꺼짐'. 실제 업로드·예약 공개는 확인하지 않았습니다.
- **대상과 잣대.** 2026-11-18 ~ 11-24 에 공개되는 새 편 7편. 공개 48시간 조회수 800회 이상이 7편 중 5편 이상이면 공개 시각·편 수(E1·E2) 쪽이 원인으로 보고, 그 뒤 한 가지씩 되돌려 가릅니다(06:00 으로만 되돌리기 → 두 번째 편 더하기). 3편 이하면 주제·형식 쪽이고 첫 순간(방안 2)·대기열 순서(방안 5)가 먼저입니다. 마지막 편의 48시간은 11-26 17:00 KST 에 찹니다. 다시 올리기는 11-27 부터 다시 열립니다.
- **11-27 뒤의 모습(바꾸지 않으면).** 저녁이 꺼져 있고 `alternate_with_new` 가 true 라, 아침 목표(17:00)가 새 편과 다시 올리기를 하루씩 번갈아 고릅니다(아래 '아침 업로드'의 번갈아 규칙). 다만 `remade_only` 라 `remade` 에 적힌 편이 없으면 다시 올리기 차례는 '대기열 끝 — 고친 판(remade)만 올림'으로 비고 그날도 새 편이 나갑니다. 48시간 점검은 `auto_sweep.enabled` 를 켜야 다시 돕니다. 시험 결과를 본 뒤 어느 값을 되돌릴지 정합니다.
- **인스타(바꾸지 않음).** 인스타 아침 게시의 규칙은 그대로입니다 — KST 05~10시에 시작한 예약 실행에서, 이번 실행에 올린 편 → 유튜브 기록이 있고 인스타에 없는 아침 대기열 편(번호 순) → 옛 편. 확인한 것(2026-11-16 dry-run): 지금 `python -m publish.instagram --next morning --dry-run` 은 `finals/45-gpt-transformer` 를 고릅니다(대기열 편 45 → 46 → 58 순). 25 에 유튜브 기록이 생기면(11-17 저녁 실행 예정) 번호가 가장 작아 11-18 아침 게시가 25 를 고릅니다 — **유튜브 공개(11-18 17:00)보다 7~12시간 먼저 인스타에 나갑니다.** 예전(06:00 공개)에는 둘이 거의 같은 때였습니다. 이것이 괜찮은지는 사용자에게 묻기로 한 미결입니다(`docs/CHANNEL_GROWTH.md` 9-4 방안 1). `--next evening`(17시 `instagram-evening`)은 옛 편(지금 `finals/10-aurora`)을 고릅니다.

### 고친 판만 다시 올리기 · 주간 상한 (2026-11-16)

다시 올리기를 '같은 파일'이 아니라 '고친 판'으로 바꿉니다(방안 3). 까닭: 다시 올린 판이 기본 노출을 받은 비율이 새 편과 같았고(`docs/CHANNEL_GROWTH.md` 9절 O7), 유튜브 쇼츠 책임자가 안 뜬 쇼츠를 지우고 다시 올리는 것을 스팸으로 보일 위험 때문에 권하지 않았습니다(9절 O8, 2023, 기사의 의역).

- **고친 판.** 첫 5초를 다시 만든 편 — 새 첫 문장(음성 다시 합성)과 움직이며 시작하는 첫 장면(`skills/science-short/SKILL.md` 의 첫 순간 기준). 그렇게 다시 만든 세션이 그 편의 경로(`queue` 와 같은 꼴, 예 `"finals/22-mushroom-cloud"`)를 `config/republish.json` `remade` 에 더합니다. 지금은 비어 있습니다.
- **`remade_only` true.** 자동 다시 올리기 차례(`republish_todo` — 대기열 `queue` 와 48시간 점검의 `flagged` 모두)는 `remade` 에 적힌 편만 고릅니다. 그래서 `remade` 가 비어 있으면 다시 올릴 편이 없습니다('대기열 끝 — 고친 판(remade)만 올림'). `remade` 에 없는 대기열 편은 '다시 올리기 대기'가 아니므로, 그 폴더의 영상이 바뀐 채 병합되면 예전처럼 "영상 파일이 바뀌었습니다"로 멈춥니다.
- **`max_per_week` 2.** 최근 7×24시간 안의 다시 올리기 수(기록 `previous[]` 의 `reason: republish` 하나가 한 번, 시각은 그 항목의 `republished_at`)가 이 값 이상이면 자동 다시 올리기 차례는 쉽니다('이번 주 다시 올리기 상한 2편(최근 7일 N편)'). 번갈아 올리기 중이면 그날은 새 편이 나갑니다. 키가 없거나 null 이면 상한이 없습니다.
- **손으로 고른 `--republish <편>`** 은 그대로 올립니다. `remade_only` 인데 `remade` 에 없는 편이면 결과와 이슈에 경고를 남깁니다. `--republish-next` 는 자동 차례와 같은 규칙(고친 판만·주간 상한)을 따릅니다.
- **꼴 검사.** `remade_only` 는 true/false, `remade` 는 비지 않은 경로 문자열의 목록, `max_per_week` 는 1 이상의 정수 또는 null. 틀리면 `--daily-next` 는 아무것도 하기 전에 오류로 멈춥니다.
- 되돌리기: `remade_only` false, `max_per_week` 삭제(또는 null). 이 구조와 주 2편은 제작 세션의 제안을 2026-11-16 사용자 말로 적용한 것입니다.

## 아침 업로드 (2026-11-08)

> 2026-11-16 ~: 한 주 시험 중입니다(위 '한 주 시험'). 아래 표의 06:00 공개·저녁 다시 올리기는 시험 전 일정입니다 — 시험 동안 목표는 17:00 하나이고 새 편만 올립니다.

사용자 결정: "내가 말하지 않아도 제작해서 비공개로 하나씩 올려. 올리는 시간은 아침 7시로 해. 내가 출근하면서 공개로 바꾸게."

| 시각(KST) | 무엇이 | 하는 일 |
|---|---|---|
| 매일 20:13 | 예약 작업(클라우드 세션) | `config/daily.json` 순서에서 아직 없는 첫 편을 만들어 main 에 병합. 만들어 두고 아직 안 올린 편이 있으면 쉰다 |
| 병합 push | `youtube-upload` | 이 목록의 편은 유튜브·인스타 모두 건너뜀(`--auto` 가드) |
| 17:00 뒤 처음 도는 예약 실행(보통 저녁·밤) | `.github/workflows/youtube-daily.yml` | `python -m publish.youtube --daily-next --slot auto`: 다음 아침 목표의 편(준비된 첫 새 편, 없으면 다시 올리기 한 편)을 **비공개 + 예약 공개 06:00** 으로 미리 올리고 '예약 공개 06:00' 이슈를 연다 |
| 06:00 | 유튜브 | 아침 편 공개(2026-11-13 결정. 그 전에는 사용자가 출근길에 공개로 전환) |
| 06:00 뒤 처음 도는 예약 실행(보통 낮) | 같은 워크플로 | 저녁 목표의 다시 올리기 한 편을 **비공개 + 예약 공개 17:00** 으로 미리 올리고 '예약 공개 17:00' 이슈를 연다. 올릴 편이 없으면 쉬고 다음 실행이 다시 본다 |
| 17:00 | 유튜브 | 저녁 편 공개 |
| 아무 때 | 사용자 | 이슈의 확인 항목을 보고 닫기. 시각을 바꾸거나 취소하려면 Studio |

예약 공개가 켜져 있으면(아래 '예약 공개') 업로드 시각은 정해져 있지 않고, 공개 시각만 정확합니다. 아래 저녁 창(16~22시)·아침 창(05~10시)·6시간 안전장치는 `scheduled_publish.enabled` 가 false 일 때의 동작이며, 6시간 안전장치는 자리 키가 없는 업로드(병합 push 등)에도 적용됩니다.

### 저녁 다시 올리기 (2026-11-13)

> 2026-11-16 ~: 한 주 시험 동안 꺼져 있습니다(`evening.enabled` false, `evening_kst` 삭제 — 위 '한 주 시험').

사용자 결정: "저녁에도 한편 더 올리자." — 하루 두 편. 아침에는 새 편, 저녁에는 다시 올리기 한 편을 둡니다. 이 자리 배정과 저녁 시간 창(17~22시 KST)은 **제작 세션의 제안**이며 사용자 결정이 아닙니다.

- **17시 전에 올라와 있게**(2026-11-13 사용자: "저녁편 등록 시점을 17시로 바꿀 수 있어?", "사람들이 퇴근길에 볼 수 있도록 노출 하는게 중요할거 같아서 그래."): 처음에는 저녁 창을 16시부터 열어 16:23 쯤 올리려 했습니다. 같은 날 예약 공개로 바뀌어, 예약 공개가 켜져 있으면 이 창은 쓰지 않고 저녁 편을 낮에 미리 올려 17:00 에 공개합니다(아래 '예약 공개'). **노출은 공개된 때부터**입니다. 같은 날 사용자 결정으로 저녁 편에 17:00 예약 공개를 겁니다(아래 '예약 공개'). 그 전의 이 절은 "코드가 시각을 정해 공개하는 예약 공개는 쓰지 않는다(바꾸려면 사용자 결정이 필요)"였고, 그 결정이 내려졌습니다.
- 설정: `config/daily.json` `evening`(`enabled` true, `ready_by_kst` "17:00"). `enabled` 를 false 로 두면 저녁 실행은 아무것도 하지 않고 쉬며, 아침은 예전처럼 새 편과 다시 올리기를 하루씩 번갈아 한 편 올립니다.
- 게이트(2026-11-13 예약 공개 뒤): 예약 실행은 모두 `slot=auto` 로 돕니다. 예약 공개가 꺼져 있으면 `publish/youtube.py` 가 KST 5~10시면 아침, 16~22시면 저녁, 그 밖이면 쉼으로 고릅니다(예전 게이트의 판단을 옮김). 수동 실행(Run workflow)의 입력 `slot` 은 auto(기본)·morning·evening 입니다. 게이트는 `morning_side` 도 냅니다 — 예약 실행이 KST 5~10시에 시작했거나 수동 실행의 slot 이 evening 이 아니면 true 이고, 인스타 아침 게시·틱톡 안내는 이때만 합니다.
- 저녁이 하는 일: `config/republish.json` 대기열의 남은 편, 그다음 48시간 점검이 `flagged` 로 적은 편에서 한 편을 다시 올립니다(아침의 다시 올리기와 같은 규칙, `republish_next`). 이전 판이 `min_views` 이상이면 건너뛰고 다음 편으로 갑니다. 올릴 편이 없으면 쉽니다. 밀린 옛 판 비공개 전환도 다시 시도합니다. '공개 전환 대기' 이슈와 작업 요약은 아침과 같이 나오며, 요약 머리말이 '저녁 업로드'입니다. 기록 커밋 메시지는 `publish: 유튜브 저녁 기록 [skip ci]` 입니다.
- 저녁이 하지 않는 일: 새 편을 올리지 않습니다. 손으로 고른 `slot=evening` 실행은 48시간 점검을 하지 않습니다(자동 실행은 실행마다 한 번). 인스타 아침 게시와 틱톡 안내를 하지 않습니다(인스타 옛 편은 17시 `instagram-evening` 이 따로 합니다).
- (예약 공개가 꺼져 있을 때) 6시간 안전장치는 그대로입니다. 아침 창이 10시에 닫히고 저녁 창이 16시에 열리며 실행이 매시간 23분이므로(가장 늦은 아침 업로드 약 10:03, 가장 이른 저녁 실행 16:23) 아침 업로드가 저녁을 막지 않습니다. 막히더라도 한 시간 뒤 실행이 올립니다. 손으로 낮에 올렸다면 그 뒤 6시간 안의 저녁 실행은 쉽니다.
- 저녁이 켜져 있으면 아침은 번갈아 올리지 않습니다. 준비된 새 편이 있으면 새 편, 없으면 다시 올리기 한 편입니다. 그래서 새 편이 없는 날은 다시 올리기가 아침·저녁 두 편 나갈 수 있습니다.
- 공개는 예약 공개로 아침 06:00·저녁 17:00 에 따로 됩니다(아래 '예약 공개'). 예약 공개를 끄면 공개는 사용자가 하며, 두 편을 함께 몰아 공개하면 간격을 둔 뜻이 없어집니다(`docs/CHANNEL_GROWTH.md` H8).

### 예약 공개 (2026-11-13)

> 2026-11-16 ~: 한 주 시험 동안 목표는 하나, `morning_kst` "17:00" 입니다(`evening_kst` 삭제). 아래 06:00·17:00 두 목표와 시간대별 맡을 목표 설명은 시험 전 설정입니다. 시험 중에는 KST 0~17시 오늘 17:00 · 17~21시 늦은 오늘 17:00 + 내일 17:00 · 21~24시 내일 17:00 을 맡습니다(위 '한 주 시험').

사용자 결정: "오 좋다 예약 공개. 어짜피 내가 영상을 다시 맘ㄴ들라고 하는 떄는 이미 올리고 조회수가 낮을때밖에 없어서 예약 공개 좋네.", "아침에도 예약공개로 하자". 아침 시각은 "그럼 아침 공개는 06시에 공개로 바뀌게 해줘. 이것도 출근길 노출을 노리는거야", 저녁 시각은 "저녁편 등록 시점을 17시로 바꿀 수 있어?", "사람들이 퇴근길에 볼 수 있도록 노출 하는게 중요할거 같아서 그래."

- **보내는 것.** `videos.insert` 본문의 `status` 에 `privacyStatus: "private"`(그대로)와 `publishAt: "<UTC 시각>"`(예: `2026-11-14T08:00:00Z`)을 함께 보냅니다. 영상은 비공개로 올라가고 그 시각에 유튜브가 공개합니다. 코드가 나중에 공개로 바꾸는 호출은 없습니다. `publishAt` 은 새 영상의 insert 본문에만 들어가고 `videos.update`(옛 판 비공개 전환)에는 보내지 않습니다.
- **시각.** 아침 편 06:00 KST, 저녁 편 17:00 KST — 둘 다 사용자 결정입니다(아침은 처음 제안한 07:00 을 같은 날 사용자가 06:00 으로 바꿈). *(2026-11-16 ~ 한 주 시험 중: 새 편 하나를 17:00 KST — 위 '한 주 시험'.)*
- **미리 올리기(자동 실행 `--slot auto`).** GitHub 예약 실행은 매시간(`23 * * * *`)으로 걸어도 실제로는 5~9.5시간 간격으로 돕니다(2026-11-10~13 UTC 실측 시작 시각: 11-10 02:57·03:40·04:04·13:35·20:54, 11-11 01:17·07:48·16:18·22:47, 11-12 03:54·12:54·20:55, 11-13 01:56). 좁은 시간 창으로는 정각을 맞출 수 없어, 실행마다 '맡을 목표'를 정해 미리 올립니다.
  - 맡을 목표(`due_targets`): 지금 뒤의 첫 목표 하나(다음), 그리고 지금과 같거나 앞선 가장 최근 목표 — 지난 지 `late_grace_hours`(4)시간 안일 때만(늦음). KST 0~6시 오늘 아침 · 6~10시 늦은 아침 + 오늘 저녁 · 10~17시 오늘 저녁 · 17~21시 늦은 저녁 + 내일 아침 · 21~24시 내일 아침.
  - 목표마다 키 `<목표의 KST 날짜>-<morning|evening>`(예 `2026-11-14-morning`). 어떤 기록의 `slot_key`(옛 판 `previous[].slot_key` 포함)가 같으면 이미 맡은 목표라 건너뜁니다. 자리 키가 없는 API 업로드(병합 push 등)가 최근 6시간 안에 있어도 건너뜁니다(옛 안전장치는 이런 업로드에만).
  - 맡지 않은 목표마다 그 자리의 업로드를 한 번: 아침 = 준비된 첫 새 편, 없으면 다시 올리기 한 편 · 저녁 = 다시 올리기 한 편, 없으면 없음. 공개 시각 = max(목표, 지금 + `min_lead_min`(15)분을 정분으로 올림). 올린 편의 기록에 `slot_key` 를 남깁니다. 올린 것이 없으면 아무것도 적지 않고 다음 실행이 다시 봅니다.
  - 그래서 아침 편은 보통 전날 저녁·밤에, 저녁 편은 낮에 올라갑니다. 한 실행이 늦은 목표 하나와 다음 목표 하나, 두 편을 올릴 수 있습니다(예: 17:30 실행 → 저녁 편 17:45 공개 + 다음 날 06:00 아침 편). 유예는 두 목표 사이 간격보다 짧아야 해(설정 검사) 두 편이 같은 때 공개되지 않습니다.
  - 48시간 점검과 밀린 옛 판 비공개 전환은 자동 실행마다 처음에 한 번 합니다.
  - 유예 4시간, 여유 15분, `slot_key` 방식, 자동 실행마다 점검, 인스타·틱톡을 05~10시 실행에만 두는 것은 **제작 세션의 제안**입니다.
- **손으로 고른 자리(`--slot morning|evening`, Run workflow 의 morning·evening).** 그 자리의 오늘 시각, 지났으면 지금부터 15분 뒤에 공개를 겁니다(예: 16:50 에 evening → 17:05, 12:00 에 morning → 12:15). 다음 날로 미루지 않습니다. 기록에 `slot_key`(공개 시각의 KST 날짜 + 자리)를 남겨 뒤의 자동 실행이 같은 목표를 다시 올리지 않습니다. 이 경로는 이미 맡은 목표인지 보지 않고 6시간 안전장치만 봅니다 — 보통은 auto 로 돌리십시오.
- 업로드 직전에 시각을 다시 확인해 지금부터 5분 안이거나 7일보다 멀면 올리지 않고 오류로 남깁니다(예약 없는 업로드나 즉시 공개로 바꾸지 않음). 업로드 직전에 시각을 다시 확인해 지금부터 5분 안이거나 7일보다 멀면 올리지 않고 오류로 남깁니다(예약 없는 업로드나 즉시 공개로 바꾸지 않음).
- **누가 예약하나.** `youtube-daily`(`--daily-next`)가 올리는 편만입니다 — 아침 새 편, 아침 다시 올리기, 저녁 다시 올리기. Run workflow 로 손으로 돌린 `youtube-daily` 도 예약합니다(위 '손으로 고른 자리'). 병합 push(`--auto`), `youtube-upload` 수동 실행(episode 지정), 명령행의 폴더 지정·`--all`·`--republish`·`--republish-next` 는 예약을 걸지 않고 비공개로만 올립니다(제작 세션의 제안). 임의의 공개 시각을 주는 명령행 옵션은 없습니다.
- **기록과 알림.** 기록(`youtube_upload.json`)의 `publish_at` 에 예약 시각(UTC)이 남습니다(없으면 `null` = 예약 없음). 이슈 제목은 `예약 공개 HH:MM: <제목> (<video id>)` 이고, 본문은 할 일이 없다는 것, 공개 날짜·시각과 Studio 링크를 적습니다. 아침 편의 이 알림은 올린 때(흔히 전날 저녁)에 옵니다. 자동 실행의 작업 요약에는 목표마다 한 줄(올림·이미 올림·올릴 편 없음·오류, 공개 시각)이 나옵니다. 예약이 없는 편은 예전처럼 `공개 전환 대기: …` 입니다. `--daily-next` 결과의 `note` 끝에 ` · 예약 공개 HH:MM KST` 가 붙습니다.
- **바꾸기·취소.** YouTube Studio → 그 영상 → 공개 상태(예약)에서 시각을 바꾸거나 비공개로 두어 취소합니다. 코드는 이미 올린 영상의 예약을 건드리지 않습니다.
- **끄기.** `config/daily.json` `scheduled_publish.enabled` 를 false 로(또는 키를 지우면) 예전처럼 비공개로만 올리고 사용자가 공개합니다. 시각은 `morning_kst`·`evening_kst`("HH:MM", KST), 여유는 `min_lead_min`(5 이상), 늦은 목표 유예는 `late_grace_hours`(0 이상, 두 목표 사이 간격보다 작게). 끄면 자동 실행은 옛 시간 창(05~10시 아침·16~22시 저녁)과 6시간 안전장치로 돕니다. 형식이 틀리면 그 실행은 아무것도 하지 않고 오류로 끝납니다.
- **48시간 점검.** 예약 공개한 판은 `publishedAt` 대신 기록의 `publish_at` 부터 48시간을 잽니다(`age_from: publish_at`, '처음 본 공개 시각' 우회를 쓰지 않음). 예약 시각 전이면 공개 전으로 봅니다.
- **오프라인으로 확인하지 못한 것.** 실제 API 가 `publishAt` 을 받아 그 시각에 공개하는 것은 첫 실행에서 확인합니다(videos 리소스 문서의 `status.publishAt` 은 비공개 영상에만 걸 수 있다는 설명으로 알고 있으나, 이 변경을 만든 세션은 네트워크 없이 작업해 문서를 다시 열어 보지 못했습니다). 예약 공개된 영상의 `snippet.publishedAt` 이 무엇을 가리키는지도 첫 점검에서 확인합니다.

- 예약 시각(2026-11-10 다시 바뀜, 2026-11-13 예약 공개 뒤로는 위 '미리 올리기'가 대신함): **매시간**, 아침 창 05~10시 KST 에 돈 실행만 일한다(GitHub 예약이 6~10시간 늦게 돈 실측 때문). 그 전(11-09): 05:47·06:27·07:07 KST 세 번. 첫날 06:37 예약이 70분 넘게 돌지 않아(GitHub 예약 실행은 늦거나 빠질 수 있다) 앞당기고 예비를 두었다. 먼저 돈 실행만 올리고, 나머지는 '최근 6시간 안에 올린 것이 있으면 쉼' 안전장치로 아무것도 하지 않는다.
- 비공개 보류는 꺼져 있다(2026-11-11 사용자: "비공개가 있어도 예정된 스케줄의 영상들을 올리도록 해 규칙 개선건이야"): `hold_if_private_within_days` 0. 앞서 올린 영상이 아직 비공개여도 다음 편을 올린다. 1 이상으로 되돌리면 그 일수 안에 올린 영상이 비공개일 때 쉰다(2026-11-08~11-10 의 동작). 6시간 안전장치(같은 아침 두 편 방지)는 그대로다.
- **새 편과 다시 올리기를 하루씩 번갈아 올린다**(2026-11-12 사용자 결정 "하루씩 번갈아", `config/republish.json` `alternate_with_new: true`). 2026-11-13 부터는 `config/daily.json` `evening.enabled` 가 false 일 때만 이 규칙이 쓰입니다(위 '저녁 다시 올리기'). 그 전에는 새 편이 있으면 늘 새 편이 먼저라 11-11 시작 뒤에도 다시 올린 편이 0이었다. 가장 최근 API 업로드가 새 편이면 오늘은 다시 올리기, 다시 올리기면 새 편 차례다. 다시 올리기 차례인데 남은 옛 판이 모두 조회수 기준 이상이거나 대기열이 끝났으면 같은 실행에서 새 편을 올린다. 둘 중 하나만 있으면 그것을 올린다. 하루 한 편·6시간 안전장치는 그대로다. `--daily-next --dry-run` 의 `note` 에 누구 차례이고 왜인지 나온다.
- 새 편이 없는 날(목록이 끝났거나 밤 제작이 실패한 날)에는 아래 '다시 올리기' 대기열에서 한 편을 올린다.
- 아침 실행마다(2026-11-13 예약 공개 뒤로는 자동 실행마다 한 번) 맨 먼저 **48시간 점검**(아래 '다시 올리기')을 하고(손으로 고른 저녁 실행은 점검하지 않음), 이어서 비공개로 돌리지 못한 옛 판을 다시 시도한다. 쉬는 실행에서도 돌고, 실패해도 그날 업로드는 막지 않는다. 점검이 비공개로 돌린 편은 같은 아침의 다시 올리기 차례에 바로 올라갈 수 있다.
- **점검만 하기(2026-11-13)**: Actions → youtube-daily → Run workflow 에서 `sweep_only` 를 켜면 48시간 점검과 밀린 비공개 전환만 하고(`python -m publish.youtube --sweep`) 바뀐 기록을 커밋한다. 업로드·인스타·틱톡은 하지 않는다. `dry_run` 도 함께 켜면 읽기만 하고 아무것도 바꾸거나 쓰지 않는다.
- 인스타(2026-11-08 사용자 결정 "아침 업로드와 동시에"): 같은 실행에서 유튜브 단계 직후 한 편을 게시한다(즉시 공개). 이번에 올린 편이 먼저, 없으면 유튜브 기록이 있고 인스타에 없는 아침 대기열 편, 그다음 옛 편. 2026-11-13 부터는 KST 05~10시에 시작한 예약 실행(또는 slot 이 evening 이 아닌 수동 실행)에서만 한다 — 아침 편 유튜브 업로드가 전날 밤에 있을 수 있어도 인스타는 즉시 공개라 아침에 나가야 하기 때문이다(제작 세션의 제안). 그 창에 시작한 예약 실행이 없는 날은 그날 인스타 아침 게시를 건너뛴다(17시 `instagram-evening` 과 다음 아침은 그대로). 틱톡 안내도 같다. 옛 편은 17시 `instagram-evening`에서도 한 편씩(따라잡을 때까지). 자세히는 `docs/INSTAGRAM_AUTO_POST.md`.
  - 2026-12-03 부터 그 창 밖의 `youtube-daily` 실행도 인스타·틱톡 단계를 `--fresh-only` 로 돌립니다 — 최근 24시간 안에 유튜브에 공개된 새 편만 고르고 옛 편은 고르지 않습니다(사용자: "인스타에 자동으로 올라가는게 되도록 빨리 수정해", 예약 실행이 02:35 한 번만 돌아 78 이 인스타에 안 나간 날). 실행은 시작할 때 최신 main 을 당겨 앞 실행의 기록을 봅니다. 자세한 것은 `docs/INSTAGRAM_AUTO_POST.md` '창을 놓친 날'.
- 손으로 한 번: Actions → youtube-daily → Run workflow(검증만 하려면 dry_run, 저녁 몫이면 `slot` 을 evening 으로).
- 알림(2026-11-08): '공개 전환 대기'·실패 이슈와 주간 보고서 이슈는 저장소 주인을 **담당자로 지정**해 연다. '할당됨' 알림은 지켜보기 설정과 상관없이 온다. 휴대전화 푸시는 GitHub 모바일 앱(설정 → 알림 → 푸시 켜기, '할당됨' 포함)에서 받는다. 밤 제작 결과는 제작하는 Claude 세션이 Claude 앱 푸시로 알린다.

### 공개일 지정 (2026-12-09)

사용자 결정(95 쌍둥이자리 유성우 — 2026년 극대가 12월 14일 밤인 주제): "영상을 먼저 만들고, 13일 아침에 올리는걸로 하자". **13일 아침은 사용자 결정**이고, 아래 장치(`publish_date_kst`)와 그 규칙은 제작 세션의 제안입니다.

- **쓰는 법.** `config/daily.json` `order` 의 그 편 항목에 `"publish_date_kst": "YYYY-MM-DD"`(KST 날짜)를 적습니다. 시각은 따로 적지 않습니다 — 그 날의 아침 자리(`scheduled_publish.morning_kst`, 지금 07:00)에 공개됩니다.
- **그 날 전.** 공개 날짜가 지정일보다 앞선 자리에서는 그 편을 건너뜁니다(만들어 두었어도). 순서의 다음 편이 그 자리를 받습니다.
- **그 날.** 공개 날짜가 지정일인 자리에서는 대기열 순서보다 먼저 그 편을 올립니다. 업로드는 여느 편처럼 미리 합니다 — 전날 아침 목표(07:00) 뒤에 처음 도는 예약 실행이 올리고 지정일 07:00 에 유튜브가 공개합니다. 그 날 아침 목표를 놓친 늦은 실행(유예 4시간 안)도 이 편을 먼저 올립니다.
- **그 날 뒤.** 지정일까지 올리지 못했으면(아직 만들지 않았거나 실행이 없었던 날) 그 뒤 첫 자리에 먼저 올립니다. 날짜가 지났다고 빼지 않습니다.
- 지정한 편이 둘이면 날짜가 이른 것, 같으면 순서가 앞선 것이 먼저입니다.
- **형식이 틀리면**(`2026-12-13` 꼴이 아니거나 없는 날짜) 그 실행은 아무것도 올리지 않고 오류로 끝납니다. 조용히 무시하면 때를 타는 편이 엉뚱한 날에 나가기 때문입니다.
- **확인.** `python -m publish.youtube --daily-next --dry-run` 의 `note` 에 고른 편 뒤에 `(공개일 지정 2026-12-13)`, 기다리는 편이 있으면 ` · 공개일 지정으로 기다리는 편 95-geminids(2026-12-13)` 이 붙습니다.
- **미치지 않는 곳.** 다시 올리기, 병합 push 업로드(대기열 편은 원래 건너뜀), 폴더를 지정한 수동 업로드(예약 없이 비공개로만 — 지정일을 보지 않습니다. 지정한 편을 손으로 올리지 마십시오). 인스타·틱톡은 유튜브 공개 시각을 따라가므로(`max_lead_hours`) 지정일 아침에 함께 나갑니다.
- **밤 제작의 비축 수.** 공개일을 기다리는 편은 '비축 2편 이상이면 쉼'의 수에 넣지 않습니다(제작 세션의 제안 — 넣으면 지정일 전의 아침 자리가 빌 수 있습니다).
- **지우기.** 지정을 풀려면 그 키를 지웁니다. 공개된 뒤에는 지워도 되고 두어도 됩니다(기록이 있는 편은 대기열에서 빠집니다).
- 구현: `publish/youtube.py` `pinned_date`·`morning_dirs(daily, finals, day)`·`pins_waiting`, 시험 `tests/test_publish_youtube.py` `PinnedDateTest`.

### 바로 공개 (2026-12-12)

2026-12-12 사용자: 오늘 아침 공개한 83 핵폭탄의 조회수가 낮아 "다음걸 바로 올리자" → "지금 올려야될거같아"(13일 공개로 묶여 있던 95 쌍둥이자리 유성우를 그날 오후에 공개). 대기열 밖에서 한 편을 바로 공개하는 길이 없어 더했다.

- `youtube-upload` 수동 실행에서 episode 하나와 `publish_soon` 을 켜면, 그 편을 **비공개로 올리면서 지금부터 `min_lead_min`(15)분 뒤 예약 공개**(`status.publishAt`)를 건다. 공개는 지금까지처럼 유튜브가 한다 — 코드는 여전히 public·unlisted 를 보내지 않는다.
- 기록의 `slot_key` 는 `'<KST 날짜>-extra'` 다. 자리 있는 기록이라 6시간 안전장치(`target_done`)에 걸리지 않아 다음 아침 목표를 막지 않고, morning·evening 이 아니라 그날 목표도 맡지 않는다. 기록이 생긴 편은 대기열(`morning_dirs`)에서 빠지므로 다음 아침에는 대기열의 다음 편이 나간다.
- 인스타도 같은 실행에서 `instagram` 을 켜면 바로 게시된다(지정 게시는 즉시 공개).
- 명령행: `python -m publish.youtube finals/<NN>-<slug> --publish-soon`. 자리 이름 extra 와 15분은 제작 세션의 제안이다.

## 다시 올리기 (2026-11-08)

> 2026-11-16 ~: 한 주 시험 동안 쉽니다(`start` "2026-11-27"). 다시 열면 **고친 판만, 주 2편 이하**입니다(`remade_only`·`remade`·`max_per_week` — 위 '고친 판만 다시 올리기 · 주간 상한'). 아래 "하루 1편씩"·"저녁 목표가 하루 한 편"은 그 전의 규칙입니다.

한꺼번에 공개해 노출을 못 받은 편을 **새 영상으로** 하루 1편씩 다시 올립니다(`docs/CHANNEL_GROWTH.md` H3).
- 대기열과 규칙: `config/republish.json`(시작일, 비공개 보류 0 = 끔(2026-11-11), `min_views` 50(2026-11-13, 그 전 100·50), `alternate_with_new` true(2026-11-12), `auto_sweep`(2026-11-13))
- 실행: 저녁 목표(`.github/workflows/youtube-daily.yml`, 2026-11-13 — 예약 공개가 켜져 있으면 `--slot auto` 가 낮에 미리)가 하루 한 편, 아침은 새 편이 없는 날만 한 편 더(`--daily-next` 안에서 `--republish-next` 와 같은 규칙). 저녁이 꺼져 있으면(`evening.enabled` false) 예전처럼 아침에 새 편과 하루씩 번갈아 한 편. 차례는 `queue` 의 남은 편이 먼저, 그다음 48시간 점검이 `flagged` 로 적은 편(점검 시각 순)
- 이전 판의 조회수를 `videos.list(part=status,statistics)`로 확인해 `min_views`(50) 이상이면 건너뜁니다
- **48시간 점검(2026-11-13 사용자 결정).** *(2026-11-16 ~ 꺼짐: `auto_sweep.enabled` false — 위 '한 주 시험'. 켜도 점검이 고른 `flagged` 편은 `remade_only` 이면 `remade` 에 있을 때만 다시 올라갑니다.)* "지금 통계를 보고 업로드 48시간 지났는데 조회수 50회 미만인 애들은 비공개로 바꾸고 업로드 일정에 다시 넣어서 재업로드 하는걸로 하자. 뭔가 알고리즘을 못탔기 때문이라고 나는 추정해." · "기본적으로 2~3일 지나면 1000회 정도는 나오고 있거든".
  - 아침 실행마다(예약 공개가 켜져 있으면 자동 실행마다) 업로드 전에 `finals/` 기록의 지금 판(기록 없는 편은 `previous_ids`)을 `videos.list(part=snippet,status,statistics)`로 50개씩 읽습니다(1회 1단위).
  - 영상마다 차례로: 없음 → 적기만 · 다른 채널 → 건드리지 않음 · 공개가 아님 → 건너뜀(아직 공개 전) · 공개된 지 `min_age_hours`(48) 전 → 건너뜀 · 조회수 ≥ `min_views`(50) → `ok` · 이 편을 다시 올린 횟수가 `max_republish` 에 이름 → `exhausted`(공개 그대로) · 그 밖 → 공개 → 비공개(`set_private`, 같은 안전 조건)하고 `flagged`. `never_privatize`·`privatize_only`(01 중력파)는 읽지도 않습니다.
  - 결과는 그 편 기록의 `sweep`(`action`·`checked_at`·`views`·`age_hours`·`published_at`·`privatized_at` 또는 `privatize_error`)에 남습니다. `ok`·`exhausted`·`flagged` 는 판마다 한 번만 적고 다시 보지 않습니다 — 그 판의 성적입니다. 다시 올리면 새 기록은 `sweep` 없이 시작하고, 옛 판의 `sweep` 은 `previous[0].sweep` 으로 옮겨 `views_at_republish` 와 함께 남습니다(전후 비교, `docs/CHANNEL_GROWTH.md` H6).
  - 비공개 전환이 실패해도(403 등) `flagged` 로 적고 다시 올리기 대상이 됩니다. 비공개 전환은 '밀린 것 다시 시도'가 다음 실행부터 다시 합니다. 그사이 조회수가 기준을 넘어 거절되면(`privatize_refused`) 다시 올리기 대상에서 빠집니다.
  - **공개 시각.** 공식 문서(videos 리소스 `snippet.publishedAt`): "if a video is uploaded as a private video and then made public at a later time, this property will specify the time that the video was made public." 그러나 같은 항목의 특례: "If a video is uploaded as a private video and the video metadata is retrieved by the channel owner, then the property value specifies the date and time that the video was uploaded." 이 체계는 모두 비공개로 올리고 주인 토큰으로 읽어 두 문장이 함께 걸립니다. 그래서 `publishedAt` 이 기록의 업로드 시각과 10분 안이면 '올린 시각'일 수 있다고 보고, 점검이 처음 공개 상태를 본 때(`sweep.action: watching`, `public_seen_at`)부터 48시간을 잽니다. 늦게 공개한 영상을 일찍 숨기지 않으려는 선택입니다.
  - `max_republish` 2(한 편을 다시 올리는 최대 횟수)는 **제작 세션의 안전장치 제안**이며 사용자 결정이 아닙니다. 같은 편이 끝없이 숨겨지고 다시 올라가는 것을 막습니다.
  - 끄기: `auto_sweep.enabled` 를 false 로(또는 키를 지우면) 점검하지 않습니다. 손으로: `python -m publish.youtube --sweep [--dry-run]`. `--dry-run` 은 비밀값이 있으면 읽기만 하고, 없으면 그렇다고만 말합니다.
  - 결과는 작업 요약의 '48시간 점검' 절과 '공개 전환 대기' 이슈에 나옵니다: 비공개로 돌린 편(조회수·공개 시간·전환 여부 또는 오류), 통과한 편(조회수), 상한에 이른 편.
- 기록(`youtube_upload.json`)이 없는 손으로 올린 편(10·13·14·20·21)은 `previous_ids` 의 옛 판 ID 로 조회수를 보고, 같은 ID 를 `previous` 에 남깁니다. ID 는 2026-11-09 주간 보고서(`reports/youtube/2026-11-09.json`)의 제목과 대조해 넣었습니다
- 앞서 올린 영상이 비공개여도 쉬지 않습니다(2026-11-11 사용자 결정, 보류 0)
- 새 기록의 `previous`에 이전 판(영상 ID, 다시 올릴 때의 조회수·공개 상태)이 남습니다
- **옛 판 비공개 전환(2026-11-12 사용자 "권한을 너한테 주면 되잖아").** 새 판이 올라가고 기록이 남은 뒤 코드가 옛 판을 공개 → 비공개로 돌리고 `previous[0].privatized_at` 을 적습니다. 실패하면(토큰에 `youtube.force-ssl` 이 아직 없어 403, 네트워크 등) 업로드는 성공으로 두고 `previous[0].privatize_error` 와 경고 "옛 판 비공개 전환 실패 — 토큰에 youtube.force-ssl 권한이 있는지 확인하세요: …" 를 남깁니다. 다른 채널 영상·조회수 `min_views` 이상·`never_privatize` 는 `privatize_refused` 로 적고 다시 시도하지 않습니다
- **밀린 것 다시 시도**: 아침 실행마다(또는 `python -m publish.youtube --privatize-pending`, `--dry-run` 이면 목록만) `privatized_at` 이 없는 옛 판, `privatize_only`, 48시간 점검이 `flagged` 로 적었지만 비공개로 돌리지 못한 판을 다시 시도합니다. 첫 시도가 범위 부족(403)이면 나머지는 건드리지 않고 경고 한 줄만 남깁니다. 그래서 토큰을 바꾸면 저절로 따라잡습니다
- `privatize_only`: 다시 올리지 않고 비공개만 할 영상. 지금은 01 중력파 새 판 `3n4MJZM6trk`(11-09 보고서 3회) 하나 — 옛 판 `GMkRzXt78TI`(654회)가 공개되어 살아 있어서입니다. `GMkRzXt78TI` 는 `never_privatize` 에 넣어 어떤 경로로도 건드리지 않습니다. 성공하면 01 기록의 `privatized_at` 에 적습니다
- 결과는 작업 요약의 '옛 판 비공개 전환' 절과 '공개 전환 대기' 이슈에 "옛 판 <주소> 비공개 전환됨" 또는 실패 이유로 나옵니다. 실패했을 때만 이슈에 "이전 판을 비공개로 전환" 체크가 붙습니다
- 한 편만 손으로: `python -m publish.youtube finals/<ep> --republish`(같은 규칙, `previous_ids` 도 읽음)
- **탈락한 편**(`dropped`, 2026-11-14 사용자 "로그스케일은 탈락. 공개로 전환 된고 까지 확인 했는데 내가 삭제 할게"): `config/republish.json` `dropped` 에 `{"episode": "finals/NN-slug", "why": …}` 로 적은 편은 다시 올리기 차례(`queue`·48시간 점검의 `flagged`)에서 빠지고, 48시간 점검이 지금 판을 읽지도 않습니다. 코드는 그 편을 다시 올리지 않고 영상을 비공개로 돌리지도 않습니다 — 영상은 사용자가 직접 다룹니다(삭제 등). `queue` 에서도 함께 뺍니다. 지금은 08 로그 스케일 하나입니다. 완성본 폴더와 인스타 게시 기록은 그대로 둡니다. 손으로 주는 `--republish`(폴더 지정)는 막지 않습니다. 탈락을 되돌리려면 `dropped` 에서 지웁니다.

## 안전장치

| 위험 | 장치 |
|---|---|
| 실수로 공개 업로드 | `privacy_status` 가 private 이외면 설정 로드 실패. 요청 본문도 항상 `private` 고정. 예약 공개(`publishAt`)는 `youtube-daily` 편의 insert 본문에만, UTC 형식·지금부터 5분~7일 안일 때만 보내고, 아니면 올리지 않음 |
| 옛 판 비공개 전환이 다른 것을 바꿈 | `set_private` 는 `privacyStatus` 를 `"private"` 로만 보내고(공개·일부 공개 경로 없음, 삭제 호출 없음), 지금 status 를 읽어 지워질 수 있는 필드를 되돌려 보냄. 다른 채널·조회수 100 이상·`never_privatize` 는 거절. 시험이 본문을 확인 |
| 다른 채널에 업로드 | 업로드 전 `channels.list` 로 확인, `channel_id` 불일치면 중단. 기록에 채널 이름 저장 |
| 백로그 일괄 업로드 사고 | push 트리거는 바뀐 폴더만. 전체는 수동 `all=true` 에서만. 손으로 올린 편은 `--mark-uploaded` |
| 같은 영상 두 번 | md5 기록으로 건너뜀. 동시 실행은 Actions concurrency 로 직렬화 |
| 토큰 조용히 만료 | 테스트 상태 발급 거부 + 주간 점검 이슈 |
| 비밀값 유출 | 환경 변수만 읽음. 로그·기록·커밋에 값 없음. `.env` 는 gitignore |
| API 거부 | 제목 100자·설명 5000바이트·`<>`·태그 500자·아동용 선언 누락을 업로드 전에 검사(실제 13편 `upload.md` 는 모두 통과) |
| 쇼츠 아님 | 180초 초과·가로형은 `--not-shorts` 없이 거부 |

## 문제 해결

| 증상 | 조치 |
|---|---|
| `환경 변수 없음: YT_…` | 비밀값 저장 위치 확인(Actions Secrets / 환경 / `--env-file`) |
| `invalid_grant` | 토큰 만료·철회. 앱이 프로덕션인지 확인 → `python -m publish.oauth --production` → `YT_REFRESH_TOKEN` 교체 |
| `토큰이 가리키는 채널 … 다릅니다` | 토큰을 받을 때 다른 채널을 골랐음. 다시 발급하거나 `channel_id` 수정 |
| `made_for_kids … 정해지지 않았습니다` | `config/youtube.json` 의 `made_for_kids` 를 true/false 로 |
| `썸네일 설정 실패 … forbidden` | 채널 전화 인증(맞춤 썸네일 권한) 필요. Studio 에서 직접 고르거나 `upload_thumbnail: false` |
| 쇼츠 썸네일이 중간 장면 | 처리 완료 전에 지정된 것. 같은 편을 다시 실행하면 썸네일만 다시 지정(위 '운영'). 그래도 안 되면 휴대전화 앱에서 첫 프레임 선택 |
| `영상 처리 대기 … 초과` | 유튜브 처리가 늦음. 영상은 올라감. 나중에 같은 편을 다시 실행 |
| `HTTP 401/403 insufficientPermissions` | 범위 부족. '권한' 절의 '네 권한으로 토큰 다시 받기'대로 다시 받습니다 |
| `옛 판 비공개 전환 실패 — 토큰에 youtube.force-ssl …` | 토큰을 아직 네 권한으로 다시 받지 않았음. 업로드는 그대로 됐습니다. 토큰을 바꾸면 다음 아침에 밀린 옛 판을 저절로 비공개로 돌립니다 |
| `자막 업로드 실패 … force-ssl` | 토큰을 아직 다시 받지 않았음. 자막은 원래 올리지 않습니다('권한' 절) |
| `quotaExceeded` / `uploadLimitExceeded` | 하루 한도. 다음 날 다시 |
| 기록 커밋 push 실패 | main 에 보호 규칙이 있으면 `github-actions[bot]` 의 push 를 허용 |
| push 트리거가 아무것도 안 올림 | 그 push 에서 바뀐 finals 폴더가 없거나 기록 파일만 바뀜. 수동 실행으로 폴더 지정 |

## 미시험 · 미결

- **실제 업로드 1건(2026-11-07, 04편 `dbnYxnEgtpo`).** 병합 push → 바뀐 편 선택 → 채널 확인 → 비공개 업로드 → 기록 커밋 → 이슈까지 실제로 확인했습니다. 썸네일은 처리 전에 지정되어 적용되지 않았고, 처리 완료 대기를 넣어 고쳤습니다. 쇼츠에서 API 썸네일이 실제로 보이는지는 다시 지정한 뒤 확인합니다.
- 남은 사용자 결정: 이미 손으로 올린 편의 목록(`--mark-uploaded` 로 등록). `channel_id` 는 2026-11-07 에 과학쑛츠로 정해졌습니다.
- 맞춤 썸네일은 채널 권한(전화 인증)에 따라 실패할 수 있습니다. 실패해도 영상은 올라가고 경고로 남습니다.
- 고정 댓글·관련 동영상·재생목록은 범위에 넣지 않았습니다. 예약 공개는 2026-11-13 부터 `youtube-daily` 편에만 넣었습니다('예약 공개'). `upload.md` 에 적힌 고정 댓글은 사람이 답니다.
- **인스타그램 업로드는 포함되어 있지 않습니다.** 인스타 게시 API 에는 비공개·초안 상태가 없어 "비공개로 올리고 사람이 공개"를 재현할 수 없습니다. `finals/INSTAGRAM.md` 의 설명문은 사람이 붙여 넣는 용도입니다.
- Actions 의 기록 커밋은 main 보호 규칙이 없다는 전제입니다.
