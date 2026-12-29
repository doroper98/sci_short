# 126 메카질라 — 기획

2026-12-28 사용자: "지난번에 내가 스타쉽 메카질라 암 개선 편에 만들었던 모델링이 매우 훌륭하던데 거기서부터ㅜ개선을 해서 만들어줄 수 있나"
주제(발사탑의 젓가락 팔)는 2026-12-28 주제 발굴 루틴이 골랐고(docs/TOPIC_BACKLOG.md 묶음 36), 3D 모형을 이어서 고쳐 쓰는 것은 사용자 결정이다. 물음, 흐름, 장면은 제작 세션의 제안이다. 공개일은 정해지지 않았다.
2026-12-29 사용자: "분말야금은 뒤로 미루고 젓가락팔편을 내일 올리자. 젓가락팔도 이름을 메카질라 로 하고 영상내 정식 명칭을 안내하는걸로 하자" → 주제어를 **메카질라**로 바꾸고 이름을 안내하는 문장(s05n)과 장면을 넣었다. 폴더 이름(chopstick-arms)은 그대로 둔다.

- **첫 문장(아는 것에 빗댄 놀라운 사실)**: 아파트 18층 높이 로켓을, 탑이 두 팔로 받아 냅니다.
- **질문**: 그런데 메카질라는, 떨어지는 로켓을 어떻게 잡을까요?
- **핵심 명제**: "메카질라는 떨어지는 로켓을 낚아채지 않고, 스스로 거의 멈춘 로켓을 받아 듭니다"
- **첫 프레임**: 흰 물음 "떨어지는 로켓을 어떻게 잡을까?" / 가장 큰 주제어 **메카질라**
- **첫 2초(결과 먼저)**: 불꽃을 뿜으며 내려온 로켓이 두 팔 사이에서 멈추고, 팔이 닫히고, 불꽃이 꺼진다.

## 어느 기체인가

**위쪽 기체(스타십 상단)** 를 쓴다. 까닭: ① 사용자의 모형이 방열 타일과 날개가 있는 위쪽 기체다 ② SpaceX 가 포획 순서를 글로 설명한 것도 위쪽 기체다(2026-11-07). 부스터(슈퍼헤비)는 2024-10-13 처음 받아 냈고 착륙 연소의 엔진 수와 받치는 자리(격자 날개)가 다르다. 두 기체의 순서를 섞지 않는다.

## 사실과 출처(2026-12-28 확인, SpaceX 페이지는 브라우저로 직접 읽음)

| 대본 | 사실 | 출처 |
|---|---|---|
| s01 | 높이 52 m, 지름 9 m. 아파트 한 층을 약 2.9 m 로 잡으면 17.9층(직접 계산) | spacex.com/vehicles/starship |
| s03 | 위쪽 기체를 탑이 처음 받은 때 = 15차 비행의 2026-11-14. "Starship's first-ever return and tower catch on Flight 15". 16차(12-21 발사, 12-22 귀환)에는 부스터와 위쪽 기체를 모두 받았다 | spacex.com/updates#sharing-the-sky, space.com(11-17 기사), spacex.com/launches/starship-flight-16 |
| s04 | "Saves mass and cost of legs"(일론 머스크, 부스터를 두고 한 말, 2020-12-30). 위쪽 기체에도 착륙 다리가 없고 탑이 받는다 | space.com/spacex-starship-super-heavy-landing-plans |
| s05n | 메카질라 = 탑(두 팔을 단 탑 전체)의 별명, 서류 이름 = Integration Tower. 아래 '이름' | 아래 '이름' |
| s05 | SpaceX 글이 팔을 "chopsticks"라고 부른다. "On the launch tower, the chopsticks are now shorter"(탑과 팔을 따로 부름) | spacex.com/updates#starship-v3, #starship-to-florida, 16차 비행 페이지 |
| s07 | 1 m 만에 세우면 팔이 받는 힘 ÷ 무게 = 1 + v²/(2gd) = 1 + 100/(2 × 9.81 × 1) = 6.1. **가정한 계산**이다(실제 포획 속도와 정지 거리는 공개된 값을 찾지 못함) | 직접 계산(고른 감속) |
| p00·p01 | 플라스마는 대기권에 들어서며 높은 하늘에서 생긴다. 16차 비행: 진입 22:10:01, 소리의 빠르기쯤(transonic) 22:29:07, 착륙 연소 22:31:51 → 배로 떨어지는 느린 구간(s09)보다 훨씬 앞. 분홍빛은 SpaceX 공개 사진(updates 머리 사진)의 색: 기체에 붙은 쪽은 희고 바깥은 분홍·자줏빛 | spacex.com/launches/starship-flight-16, spacex.com/updates |
| p02 | "The high heating … is caused by a high-pressure bow wave in front of the ship … the atmosphere is rapidly compressed by a factor of 50 to 100 … Because of this rapid compression the gas is heated to high temperatures, as high as 6000 K or more." / "a high-pressure shock wave forms in front of the spacecraft … its orbital energy is transferred into the air, heating it to a plasma"(스타링크 위성의 진입을 두고 한 설명) | nasa.gov/ames/…/thermophysics-facilities-faq, spacex.com/updates |
| p03 | "the hot shock-heated gas bears only on the underbelly of the Shuttle"(우주왕복선 설명). 스타십도 타일이 있는 배 쪽으로 들어온다. 등 쪽도 뜨거워지지만 훨씬 덜하다 | 같은 NASA 글, spacex.com/vehicles/starship |
| s09 | "bellyflop maneuver down towards the tower" | spacex.com/updates#starship-catch |
| s10, s12, s13 | "ignite its three sea-level Raptor engines and flip itself vertical while stowing its flaps … down-select to two Raptor engines and maneuver between the tower's mechanical arms, before down-selecting to a single engine as it comes to a near hover" | 같은 글 |
| s13, s14 | 거의 제자리에 떠 있으려면 미는 힘이 무게와 거의 같아야 한다(뉴턴의 제1·2법칙) | 물리, near hover 는 위 글 |
| s15~s17 | "The arms will close rapidly to catch Starship on its two catch fittings just below the forward flaps. Once Starship registers contact with the tower arms, it will shut down its final Raptor engine." | 같은 글 |
| s17, s18 | 돌기가 받침 **위에** 놓인다: 엔진이 꺼진 뒤 기체를 붙드는 힘은 돌기를 위로 받치는 힘뿐이므로 아래에서 받친다(추론). SpaceX 의 사진에서도 팔이 앞날개 바로 아래에서 기체를 들고 있다 | 추론 + 위 글의 사진 |
| s19 | 착륙 연소 시작 22:31:51 → 3→2기 22:32:01 → 2→1기 22:32:08 → 연소 종료와 포획 22:32:09. 18초. 표에 "All Times Approximate" | spacex.com/launches/starship-flight-16 |
| s20 | "a late-reentry option to send Starship into the Gulf of America if any of its systems or the tower itself encounter an issue" | spacex.com/updates#starship-catch |

s09~s17 은 15차 비행 전에 쓴 계획 설명이지만, 16차 비행의 시간표(3→2→1기, 연소 종료와 포획)와 맞는다.
**확인하지 못한 것**: 스타십이 대기권에 들어올 때의 정확한 받음각(그림은 어림, 숫자로 적지 않음), 포획 순간의 실제 속도, 기체의 무게, 팔이 닫히는 데 걸리는 시간, 받침 레일의 완충 구조, 팔과 탑의 정확한 치수. 대본에 쓰지 않았고 화면에도 숫자로 적지 않는다.

## 이름(2026-12-29 확인)

| 부르는 곳 | 이름 | 출처 |
|---|---|---|
| 회사 누리집 | launch tower(발사탑). "caught by the launch tower", "two of the tallest launch towers in the world, specially designed to integrate, test, launch, and catch Starship and Super Heavy" | spacex.com/vehicles/starship(브라우저로 직접 읽음) |
| 미국 연방항공청(FAA) 환경평가 문서 | Integration Tower(통합 타워). 스타십과 슈퍼 헤비를 쌓아 합치는(integrate) 탑 | FAA 2022 Final Programmatic EA(Boca Chica) 표 2-1, 그림 2-8. 플로리다 39A 초안 문서도 Integration Tower 와 Catch Tower 로 적음 |
| 별명 | Mechazilla. 일론 머스크가 2021년에 씀("ship will be caught by Mechazilla too"). 회사 계정도 2024-10-13 에 "Mechazilla has caught the Super Heavy booster!" | 회사 X 계정, Universe Today(2021-08) |
| 두 팔 | chopsticks(젓가락) | spacex.com/updates |

**쓰지 않은 이름**: "궤도 발사 통합 타워(Orbital Launch Integration Tower, OLIT)". 위키와 팬 위키에는 있으나 회사 누리집과 찾아 읽은 FAA 문서에서는 찾지 못했다(팬 위키에도 이름의 출처가 없음). 그래서 '정식 명칭'이라고 단정하지 않고 "미국 정부 서류에는 … 통합 타워로 적혀 있습니다"라고만 말한다.
별명이 가리키는 범위: 2021년 기사와 회사 글은 받아 낸 탑을 가리켜 쓴다. 팔만 따로 부르는 이름은 chopsticks 다.

이름 장면의 아래쪽 로켓(슈퍼 헤비)은 높이 72 m, 지름 9 m(회사 기체 페이지)만 맞추고 나머지는 어림이다. 탑이 위쪽 로켓을 내려놓아 쌓는 움직임은 2021-08 머스크의 설명("catch and assemble")과 FAA 문서의 쓰임새를 그림으로 옮긴 것이다.

## 모델에서 고친 것 (원본: 사용자의 아티팩트 "Catch arm comparison", 2026-11-17)

원본은 바꾸지 않았다. 배치 값(탑·회전축·받는 자리), 좌표, 육각 타일, 회색 무광의 느낌을 이어받고, 기하는 `model3d.mjs` 에서 아래를 고쳤다. 견준 것은 SpaceX 가 공개한 사진(화면에는 쓰지 않음).

| 곳 | 원본 | 고친 뒤 |
|---|---|---|
| 팔 | 얇은 막대 트러스, 끝으로 갈수록 가늘어짐 | 뿌리가 깊은 상자 트러스 두 겹, 받침 레일과 완충판, 점검 통로. 길이는 원본의 약 5분의 4(새 팔은 더 짧다 — SpaceX) |
| 캐리지 | 속이 막힌 판 | 탑을 감싸는 열린 틀 두 층, 바퀴, 회전축, 구동기 |
| 탑 | 가는 관을 엇갈린 골조, 긴 안테나 | 각재 골조, 덧판, 승강로, 아래쪽 외장판, 꼭대기 방과 난간, 연결 팔 |
| 코끝 | 바늘처럼 뾰족함 | 둥근 끝 |
| 타일 | 무늬 그림 | 육각 판 5천여 장이 저마다 기하. 색과 기울기가 조금씩 다르고 경계가 톱니처럼 남음 |
| 강판 | 고른 회색 | 고리마다 용접 띠와 옅은 울렁임 |
| 날개 | 한 장 판, 고정 | 곧은 접철 축과 접철 통, 코 쪽으로 길게 이어지는 뿌리 덮개(공개 사진의 모양), 타일 면과 강판 면, 접고 펴짐. 2026-12-28 사용자: "아니 왜 카나드익이 동체와 떨어져있지??" → 앞날개가 코의 좁아짐과 반대로 기울어 뿌리가 벌어져 있었다(기울기 부호 잘못). 축을 동체 곡선의 현에 나란히 다시 놓았다 |
| 엔진 | 옅은 불꽃 둘 | 가운데 셋 + 둘레 셋, 켜고 끄는 불꽃, 충격파 마디 |
| 발사대 | 다리 여섯 달린 고리(옛 발사대) | 낮은 덩어리와 불길 도랑(2번 발사대 방식) |
| 붉은 긁힘 띠 | 가정으로 넣은 표시 | 뺌 |

돌기는 찾기 쉽게 주황색으로 칠했다(실제 색이 아님). 회사 이름과 로고는 넣지 않는다. 치수 가운데 근거가 있는 것은 높이 52 m 와 지름 9 m 뿐이고 나머지는 사진을 보고 맞춘 어림이다.

## 사용자의 곡면 깔때기 팔

이 편에는 넣지 않는 것을 제안한다. ① 물음이 "지금 있는 팔이 어떻게 잡는가"라 구상이 섞이면 실제 장치로 오해하기 쉽다 ② 하중과 제어를 계산하지 않아, 더 낫다고 말할 근거가 아직 없다. "만약 팔이 로켓을 감싸는 곡면이라면?"은 따로 한 편이 될 만하다(그때는 하중 계산부터).

## 장면별 인과 사슬

| 장면 | 움직이는 것 → 바뀌는 것 | 비교·계기 |
|---|---|---|
| hook (s01·s02) | 로켓이 내려와 멈춤 → 팔이 닫힘 → 불꽃이 꺼짐 → 컷 → 높은 곳에서 떨어지는 로켓(물음) | 떨어지는 로켓 ↔ 멈춘 팔 |
| tower (s03~s05) | 시점이 탑을 돌아 팔로 → 탑이 위쪽 로켓을 내려놓아 아래쪽 로켓과 하나로 쌓음(이름 카드 둘) → 팔이 벌어졌다 오므라듦 | 높이 자 52 m, 별명 ↔ 서류 이름 |
| force (s06~s08) | 빠르게 떨어진 로켓이 팔을 누름 → 받치는 힘이 무게의 여섯 배 / 먼저 멈춘 로켓은 무게만큼만 | 힘 화살표의 길이 1 ↔ 6 |
| entry (p00~p03) | 다가오는 공기 획이 기체 앞에서 느려지고 촘촘해짐 → 달아올라 분홍빛 층 → 어깨를 돌아 뒤로 흐름. 2026-12-28 사용자: "배로 공기를 밀다 장면에 플라즈마가 나오는 씬도 추가해줘." 시간 순서대로 s09 앞에 따로 둔다 | 다가오는 공기(차가운 색) ↔ 눌린 공기(분홍) |
| fall (s09·s10) | 누운 몸이 공기를 밀어 냄 → 느려짐 → 엔진 셋 → 몸이 섬 | 공기의 흐름, 엔진 3 |
| burn (s11~s14) | 엔진 3 → 2 → 1, 미는 힘 화살표가 짧아져 무게와 같아짐 → 내려오는 속도가 0 가까이 | 미는 힘 ↔ 무게, 켜진 엔진 수, 점화 뒤 시간 |
| grip (s15~s17) | 두 팔이 닫힘 → 돌기가 받침에 닿음 → 마지막 불꽃이 꺼짐 | 벌어진 팔 ↔ 닫힌 팔 |
| hand (s18·s19) | 엔진의 힘 화살표가 사라짐 → 받침의 화살표가 자람 → 팔을 지나 탑으로 | 점화 뒤 18초 |
| sea (s20) | 길이 갈라짐: 탑 ↔ 바다 | 두 갈래 길 |
| close (s21·s22) | 팔에 안겨 매달린 로켓 | — |

빛나는 것은 엔진의 불꽃과 플라스마, 지구 가장자리의 옅은 공기층뿐이다(에너지와 햇빛). 힘 화살표는 무광이다.
시간: 움직임은 설명에 맞춰 줄이거나 늘였다. 실제 시각은 '점화 뒤 약 N초' 계기로만 적는다.

## 대본 검수(Fable, 2026-12-28)

반영: s07('만에' → '안에서', 까닭이 드러나게 '버텨야 합니다'), s17('받침' → '받침대'), s19(12월 비행의 값임을 밝힘), s20(내려오는 길에 정한다는 것), 발음 s01·s16.
s03 의 '이천이십육년'은 원장의 귀로 확인할 것(십육년/심늉년)에 있어 음성을 만들 때 견줘 정한다. s04 '착륙'도 그때 듣는 쪽으로 확인한다.

2차(플라스마 장면, 2026-12-28): p00 을 넣어 시간이 앞으로 돌아감을 알리고, p02 '때문이 아니라' → '때문이라기보다'(두 출처는 압축이 까닭이라고만 한다), p03 '배로' → '배 쪽이', s20 '다만'. s09·s20 은 길이를 맞추려고 줄였다.

## 전체 제작(2026-12-28)

사용자가 "실제 팔만으로 완성"을 골랐다(곡면 팔 장면은 넣지 않음). 목소리를 받은 뒤 고친 것: '약 6배' 숫자가 머리글과 이름표에 겹쳐 화살표 오른쪽으로 옮김, 1 m 를 멈춰 서는 동안을 느린 그림으로 늘려 그동안 내내 받치는 힘이 6배, 젓가락 별명 장면은 두 팔이 다 보이는 앞쪽 위에서.
발음: s03 "이천이심늉년"(원장의 규칙), s04 "창뉵"(제19·18항). 두 곳 모두 귀로 확인하지 못했다. 정렬 점수 최소는 s03 0.782.
완성본(2026-12-28): 134.1초, validate 29/29, 첫 순간 1.0초 17.1% · 2.0초 21.5%. 전체 렌더를 훑으며 고친 것: 먼저 멈춘 로켓을 떠받치는 엔진의 힘 화살표(빠져 있었음), 점화 뒤 시간이 몸을 세우는 동안에도 흐름, 무게의 길 화살표가 자막 위로 내려오지 않음, 바다 장면의 로켓이 머리글에 가리지 않음, 돌기 장면을 앞날개와 두 팔이 보이는 자리에서 시작. 확인하지 못한 것: 청취, 휴대전화 재생, HDR 화면. 완성본은 사용자가 보고 승인한 뒤 finals/ 와 대기열에 넣는다.

## 이름을 바꾼 판(2026-12-29)

바꾼 것: 주제어·제목·s02·s21 을 메카질라로, s05n(별명과 서류 이름)을 더하고 s05 의 조사를 고침. 대본 27문장, 2분 21.3초. 이름 장면을 위해 아래쪽 로켓(`buildBooster`)을 새로 만들었고, 캐리지를 매다는 줄은 높이에 따라 길이가 바뀌게 따로 뗐다. 멀리서 보는 장면에서 타일에 흰 점이 섞이던 것(깊이 값의 정밀도)을 고쳤다.
자막: "통합 타워"가 두 자막으로 갈라져, 음성을 받은 뒤 그 자리만 "… 합치는 / 통합 타워로 적혀 있습니다."로 손으로 옮겼다(글자 시각은 그대로).
음성을 다시 만들어도 바꾸지 않은 문장의 길이와 정렬 점수는 앞 판과 같다. 새 문장의 정렬 점수: s02 0.927, s05n 0.907, s05 0.948, s21 0.923. "메카질라"와 "통합 타워"는 귀로 확인하지 못했다.
