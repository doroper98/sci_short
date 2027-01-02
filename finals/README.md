# 최종본 보관함

이 폴더의 영상이 이 프로젝트의 **최종본**입니다.
2026-11-03 사용자 결정: 전달한 영상은 사용자가 다시 만들라고 하지 않는 한 최종본입니다.

## 규칙

- 번호는 제작 순서입니다. 한 편은 폴더 하나 `<번호>-<slug>/`에 모읍니다.
- 다시 만들라는 지시가 있으면 같은 폴더의 파일을 덮어쓰고 목록을 갱신합니다. 이전 판은 Git 기록에 남습니다.
- 영상을 만든 코드는 `episodes/<slug>/`에 있습니다. 렌더 중간 산출물(`outputs/`)은 Git에 넣지 않습니다.
- 목록과 해시는 `python3 pipeline/catalog.py`로 다시 만듭니다. 아래 표를 손으로 고치지 않습니다.

## 폴더마다 들어 있는 것

| 파일 | 내용 |
|---|---|
| `<slug>.mp4` | 최종 영상, 1080×1920, 30 fps, H.264/AAC |
| `<slug>.srt` | 자막(화면에 이미 새겨져 있음, 업로드하지 않는 것이 기본) |
| `poster.jpg` | 대표 정지화면 |
| `thumbnail.jpg` | 썸네일 이미지(01~08만, 2026-11-05). 첫 프레임이 썸네일이 아닌 편을 위해 `pipeline/render/thumbnail.mjs`로 만든 1080×1920 이미지. 09번부터는 0초 프레임(`poster.jpg`)이 썸네일 |
| `scenes.jpg` | 장면별 정지화면 모음 |
| `timeline.json` | 문장·낱말·자막 시각 |
| `validation.json` | 자동 검증 기록 |
| `README.md` | 흐름, 모형과 단순화, 검증 방법, 청취 여부 |
| `upload.md` | 유튜브 제목·설명·태그·썸네일 시각·고정 댓글. 공통 설정은 [업로드 공통 설정](../docs/YOUTUBE_UPLOAD.md) |

## 목록

<!-- catalog:start -->
| 번호 | 제목 | 길이 | 폴더 | 업로드 정보 | 영상 확정일 |
|---|---|---|---|---|---|
| 01 | 두 블랙홀의 마지막 춤, 중력파 | 177.3초 | [01-gravitational-waves/](01-gravitational-waves/) | [upload.md](01-gravitational-waves/upload.md) | 2026-11-27 |
| 02 | LIGO는 어떻게 잴까 — 어둠 속의 작은 밝아짐 | 175.5초 | [02-ligo-how-it-works/](02-ligo-how-it-works/) | [upload.md](02-ligo-how-it-works/upload.md) | 2026-11-27 |
| 03 | 엘니뇨와 라니냐 — 바람이 물을 밀고, 물이 바람을 만든다 | 178.0초 | [03-el-nino-la-nina/](03-el-nino-la-nina/) | [upload.md](03-el-nino-la-nina/upload.md) | 2026-11-27 |
| 04 | 파장 — 전파에서 감마선까지, 다른 것은 길이 하나 | 176.6초 | [04-wavelength/](04-wavelength/) | [upload.md](04-wavelength/upload.md) | 2026-11-27 |
| 05 | 지구를 두른 바람의 띠 — 무역풍·무풍대·편서풍 | 179.0초 | [05-global-winds/](05-global-winds/) | [upload.md](05-global-winds/upload.md) | 2026-11-27 |
| 06 | 계절은 왜 생길까 — 거리가 아니라 기울기 | 160.0초 | [06-seasons/](06-seasons/) | [upload.md](06-seasons/upload.md) | 2026-11-27 |
| 07 | 지구 자전축의 느린 원 — 세차운동과 장동 | 173.9초 | [07-precession/](07-precession/) | [upload.md](07-precession/upload.md) | 2026-11-27 |
| 08 | 한 칸에 열 배 — 지진 규모·데시벨·pH와 로그 | 165.8초 | [08-log-scale/](08-log-scale/) | [upload.md](08-log-scale/upload.md) | 2026-11-27 |
| 09 | 별은 왜 반짝일까 — 반짝임은 공기가 만든다 | 175.7초 | [09-twinkle/](09-twinkle/) | [upload.md](09-twinkle/upload.md) | 2026-11-27 |
| 10 | 오로라는 왜 극지방에서만 보일까 | 161.3초 | [10-aurora/](10-aurora/) | [upload.md](10-aurora/upload.md) | 2026-11-27 |
| 100 | 수억 년 전에 흔들린 우리은하 원반은 왜 아직도 출렁일까 — 우리은하의 출렁임 | 159.7초 | [100-galaxy-ripple/](100-galaxy-ripple/) | [upload.md](100-galaxy-ripple/upload.md) | uncommitted |
| 101 | 모래 속 규소는 어떻게 웨이퍼가 될까 — 웨이퍼 (반도체 공정 1 of 8) | 169.0초 | [101-semi-wafer/](101-semi-wafer/) | [upload.md](101-semi-wafer/upload.md) | 2026-12-14 |
| 102 | 왜 웨이퍼를 1,000도로 달궈 산화막을 키울까 — 산화막 (반도체 공정 2 of 8) | 164.3초 | [102-semi-oxidation/](102-semi-oxidation/) | [upload.md](102-semi-oxidation/upload.md) | uncommitted |
| 103 | 193 nm 빛으로 어떻게 40 nm 선을 그릴까 — 포토 공정 (반도체 공정 3 of 8) | 165.6초 | [103-semi-photo/](103-semi-photo/) | [upload.md](103-semi-photo/upload.md) | uncommitted |
| 104 | 옆은 그대로 두고 어떻게 아래로만 깎을까 — 식각 (반도체 공정 4 of 8) | 166.7초 | [104-semi-etch/](104-semi-etch/) | [upload.md](104-semi-etch/upload.md) | uncommitted |
| 105 | 머리카락의 수만분의 1, 어떻게 고르게 쌓을까 — 증착 (반도체 공정 5 of 8) | 164.2초 | [105-semi-deposition/](105-semi-deposition/) | [upload.md](105-semi-deposition/upload.md) | uncommitted |
| 109 | 유전자 가위는 DNA 30억 글자에서 어떻게 한 자리만 자를까 — 유전자 가위 | 149.5초 | [109-gene-scissors/](109-gene-scissors/) | [upload.md](109-gene-scissors/upload.md) | uncommitted |
| 11 | 에딩턴 한계 — 빛이 별을 밀어낸다 | 171.5초 | [11-eddington-limit/](11-eddington-limit/) | [upload.md](11-eddington-limit/upload.md) | 2026-11-27 |
| 110 | 다 자란 해파리가 어떻게 다시 어려질까 — 불멸의 해파리 | 148.6초 | [110-immortal-jellyfish/](110-immortal-jellyfish/) | [upload.md](110-immortal-jellyfish/upload.md) | uncommitted |
| 111 | 작은 얼음 알갱이는 어떻게 여섯 갈래 눈송이로 자랄까 — 눈송이 | 146.2초 | [111-snowflake-growth/](111-snowflake-growth/) | [upload.md](111-snowflake-growth/upload.md) | uncommitted |
| 112 | 레인센서는 보이지 않는 빛으로 어떻게 비를 알아챌까 — 레인센서 | 148.3초 | [112-rain-sensor/](112-rain-sensor/) | [upload.md](112-rain-sensor/upload.md) | uncommitted |
| 113 | 하늘의 파란 나선은 무엇일까 — 로켓이 그린 나선 | 159.8초 | [113-rocket-spiral/](113-rocket-spiral/) | [upload.md](113-rocket-spiral/upload.md) | uncommitted |
| 114 | 바람 한 점 없는 숲에서 버섯은 어떻게 포자를 날릴까 — 버섯 포자 | 155.9초 | [114-mushroom-wind/](114-mushroom-wind/) | [upload.md](114-mushroom-wind/upload.md) | uncommitted |
| 12 | 퀘이사 — 별처럼 보인 블랙홀 | 174.3초 | [12-quasar/](12-quasar/) | [upload.md](12-quasar/upload.md) | 2026-11-27 |
| 13 | 감마선 폭발 — 우주에서 가장 밝은 섬광 | 175.5초 | [13-gamma-ray-burst/](13-gamma-ray-burst/) | [upload.md](13-gamma-ray-burst/upload.md) | 2026-11-27 |
| 14 | 감기 주사는 왜 없을까 — 범인이 200가지 | 172.1초 | [14-cold-vaccine/](14-cold-vaccine/) | [upload.md](14-cold-vaccine/upload.md) | 2026-11-27 |
| 15 | 사고도 없는데 왜 막힐까 — 유령 체증 | 175.9초 | [15-traffic-jam/](15-traffic-jam/) | [upload.md](15-traffic-jam/upload.md) | 2026-11-27 |
| 16 | 얼마나 차가워질 수 있을까 — 절대영도 | 164.9초 | [16-absolute-zero/](16-absolute-zero/) | [upload.md](16-absolute-zero/upload.md) | 2026-11-27 |
| 17 | 벽을 타고 넘는 액체 — 초유체 헬륨 | 166.2초 | [17-superfluid-helium/](17-superfluid-helium/) | [upload.md](17-superfluid-helium/upload.md) | 2026-11-27 |
| 18 | 섭씨, 화씨, 켈빈 — 온도를 재는 세 눈금 | 157.6초 | [18-temperature-scales/](18-temperature-scales/) | [upload.md](18-temperature-scales/upload.md) | 2026-11-27 |
| 19 | 머리가 발보다 빨리 늙는다 — 중력과 시간 | 157.2초 | [19-gravity-time/](19-gravity-time/) | [upload.md](19-gravity-time/upload.md) | 2026-11-27 |
| 20 | 원자폭탄은 어떻게 터질까 — 핵분열 연쇄반응 | 170.3초 | [20-atomic-bomb/](20-atomic-bomb/) | [upload.md](20-atomic-bomb/upload.md) | 2026-11-27 |
| 21 | 수소폭탄은 왜 더 강할까 — 핵융합 | 163.6초 | [21-hydrogen-bomb/](21-hydrogen-bomb/) | [upload.md](21-hydrogen-bomb/upload.md) | 2026-11-27 |
| 22 | 버섯구름은 왜 버섯 모양일까 | 149.7초 | [22-mushroom-cloud/](22-mushroom-cloud/) | [upload.md](22-mushroom-cloud/upload.md) | 2026-11-27 |
| 23 | 제임스웹은 얼마나 높이 있을까 — 산에서 우주까지 | 163.6초 | [23-orbit-altitudes/](23-orbit-altitudes/) | [upload.md](23-orbit-altitudes/upload.md) | 2026-11-27 |
| 24 | 라그랑주 점 — 우주의 주차 자리 | 158.5초 | [24-lagrange-points/](24-lagrange-points/) | [upload.md](24-lagrange-points/upload.md) | 2026-11-27 |
| 25 | 태풍은 왜 우리나라 앞에서 꺾일까 — 스스로 돌지만, 길은 둘레의 바람이 정한다 | 170.3초 | [25-typhoon-track/](25-typhoon-track/) | [upload.md](25-typhoon-track/upload.md) | 2026-11-27 |
| 27 | 예인 소나 — 긴 줄로 바닷속 소리를 듣는 법 | 149.2초 | [27-towed-array-sonar/](27-towed-array-sonar/) | [upload.md](27-towed-array-sonar/upload.md) | 2026-11-27 |
| 28 | 밀물과 썰물 — 달은 가까운 쪽을 더 세게, 먼 쪽을 더 약하게 당긴다 | 173.8초 | [28-tides/](28-tides/) | [upload.md](28-tides/upload.md) | 2026-11-27 |
| 29 | 핵분열과 핵융합 — 쪼개도 합쳐도 에너지가 나오는 까닭 | 165.4초 | [29-fission-fusion/](29-fission-fusion/) | [upload.md](29-fission-fusion/upload.md) | 2026-11-27 |
| 30 | 데이터 센터는 무슨 일을 할까 — 전기로 계산하고, 생긴 열을 밖으로 | 166.4초 | [30-data-center/](30-data-center/) | [upload.md](30-data-center/upload.md) | 2026-12-03 |
| 31 | 로켓은 어떻게 돌아올까 — 저궤도와 재사용 로켓 | 156.5초 | [31-reusable-rocket/](31-reusable-rocket/) | [upload.md](31-reusable-rocket/upload.md) | 2026-11-27 |
| 32 | 레이더 — 전파의 메아리로 보고, 메아리를 줄여 숨는다 | 164.3초 | [32-radar/](32-radar/) | [upload.md](32-radar/upload.md) | 2026-11-27 |
| 33 | 합성개구레이더(SAR) — 움직이며 받은 메아리를 이어 붙여, 거대한 안테나를 만든다 | 169.9초 | [33-sar/](33-sar/) | [upload.md](33-sar/upload.md) | 2026-11-27 |
| 34 | 망원경의 종류 — 빛을 모으는 방법 | 158.6초 | [34-telescope-types/](34-telescope-types/) | [upload.md](34-telescope-types/upload.md) | 2026-11-27 |
| 35 | 아스팔트와 콘크리트 — 식어서 굳는 풀, 물과 반응해 굳는 풀 | 164.1초 | [35-asphalt-concrete/](35-asphalt-concrete/) | [upload.md](35-asphalt-concrete/upload.md) | 2026-11-27 |
| 36 | 강착원반 — 별이 블랙홀 둘레에서 원반이 되는 이유 | 174.4초 | [36-accretion-disk/](36-accretion-disk/) | [upload.md](36-accretion-disk/upload.md) | 2026-11-27 |
| 38 | 잠수함은 어떻게 찾을까 — 바다는 모습을 가려도, 소리와 자기장의 흔적까지 다 가리지는 못한다 | 170.6초 | [38-submarine-detection/](38-submarine-detection/) | [upload.md](38-submarine-detection/upload.md) | 2026-11-27 |
| 39 | 전기차 배터리 — 원통형 셀과 각형 셀 | 177.7초 | [39-ev-battery/](39-ev-battery/) | [upload.md](39-ev-battery/upload.md) | 2026-11-30 |
| 43 | GPT는 대답을 어떻게 쓸까 — 다음 조각 하나를 뽑는 일을 되풀이해서, 한 조각씩 써 내려간다 | 159.4초 | [43-gpt-generative/](43-gpt-generative/) | [upload.md](43-gpt-generative/upload.md) | 2026-11-27 |
| 44 | GPT는 어떻게 배웠을까 — 다음 조각 맞히기를 되풀이하며, 틀린 만큼 속의 숫자를 고쳤다 | 162.3초 | [44-gpt-pretrained/](44-gpt-pretrained/) | [upload.md](44-gpt-pretrained/upload.md) | 2026-11-27 |
| 45 | GPT는 문맥을 어떻게 읽을까 — 낱말마다 앞의 낱말들을 살펴, 같은 글자도 문맥에 맞는 뜻으로 바뀐다 | 164.3초 | [45-gpt-transformer/](45-gpt-transformer/) | [upload.md](45-gpt-transformer/upload.md) | 2026-11-27 |
| 46 | GPT는 그림을 어떻게 그릴까 — 그림을 조각으로 바꾸면, 글을 쓸 때처럼 그림도 한 조각씩 이어 그릴 수 있다 | 165.3초 | [46-gpt-image/](46-gpt-image/) | [upload.md](46-gpt-image/upload.md) | 2026-11-27 |
| 47 | RAM — 램은 어떻게 기억할까 | 166.0초 | [47-ram-memory/](47-ram-memory/) | [upload.md](47-ram-memory/upload.md) | 2026-11-27 |
| 48 | GPU — GPU는 어떻게 계산할까 | 165.9초 | [48-gpu-compute/](48-gpu-compute/) | [upload.md](48-gpu-compute/upload.md) | 2026-11-27 |
| 49 | HBM — 메모리를 왜 쌓을까 | 169.3초 | [49-hbm/](49-hbm/) | [upload.md](49-hbm/upload.md) | 2026-11-27 |
| 50 | 자외선 — 피부는 왜 햇볕에 탈까 | 171.0초 | [50-uv-sunburn/](50-uv-sunburn/) | [upload.md](50-uv-sunburn/upload.md) | 2026-11-27 |
| 51 | 구글맵 길찾기 — 가장 빠른 길을 고르는 계산 | 172.2초 | [51-route-finding/](51-route-finding/) | [upload.md](51-route-finding/upload.md) | 2026-11-28 |
| 52 | 네이버 지도 내 위치 — GPS가 시간으로 거리를 재는 법 | 170.0초 | [52-phone-location/](52-phone-location/) | [upload.md](52-phone-location/upload.md) | 2026-11-29 |
| 53 | 카톡 — 보내기를 누르면 메시지는 어디를 거쳐 갈까 | 171.0초 | [53-messenger-send/](53-messenger-send/) | [upload.md](53-messenger-send/upload.md) | 2026-11-27 |
| 54 | 구름 — 구름은 왜 하얗고 왜 떠 있을까 | 166.0초 | [54-clouds/](54-clouds/) | [upload.md](54-clouds/upload.md) | 2026-11-27 |
| 55 | 신의 지팡이 — 우주에서 떨어뜨린 막대는 얼마나 깊이 뚫을까 | 163.6초 | [55-rods-from-god/](55-rods-from-god/) | [upload.md](55-rods-from-god/upload.md) | 2026-11-27 |
| 57 | 지진파 — 단층은 한 번 미끄러졌는데, 흔들림은 왜 두 번 올까 | 168.0초 | [57-seismic-waves/](57-seismic-waves/) | [upload.md](57-seismic-waves/upload.md) | 2026-11-27 |
| 58 | 쓰나미는 어떻게 생기고, 어떻게 바다를 건널까 — 바닥까지 물 전체가 움직이는 파도라서, 깊은 바다에서는 낮고 빠르고 얕은 해안에서는 느려지고 높아진다 | 164.9초 | [58-tsunami/](58-tsunami/) | [upload.md](58-tsunami/upload.md) | 2026-11-27 |
| 59 | 3D 프린터는 2cm 물건 하나를 어떻게 층 100장으로 쌓아 만들까 — 3D 프린터 | 162.4초 | [59-3d-printer/](59-3d-printer/) | [upload.md](59-3d-printer/upload.md) | 2026-12-13 |
| 60 | 녹는점보다 400도 낮은 불로 쇳가루를 어떻게 굳힐까 — 분말야금 | 165.1초 | [60-powder-metallurgy/](60-powder-metallurgy/) | [upload.md](60-powder-metallurgy/upload.md) | 2026-12-16 |
| 61 | 저주파 레이더 — 스텔스기를 찾는 긴 파장 | 168.8초 | [61-low-band-radar/](61-low-band-radar/) | [upload.md](61-low-band-radar/upload.md) | 2026-12-01 |
| 62 | 심전도 — 심장 박동의 물결 | 174.8초 | [62-heartbeat-ecg/](62-heartbeat-ecg/) | [upload.md](62-heartbeat-ecg/upload.md) | 2026-11-27 |
| 63 | 셋을 섞으면 빛은 흰색, 물감은 왜 검은색일까 — 삼원색 | 142.0초 | [63-primary-colors/](63-primary-colors/) | [upload.md](63-primary-colors/upload.md) | 2026-12-08 |
| 64 | 기상 레이더는 비구름을 어떻게 볼까 — 구름을 찍지 않는다. 전파를 쏘고, 빗방울이 돌려보낸 메아리의 시간과 세기를 잰다 | 164.8초 | [64-weather-radar/](64-weather-radar/) | [upload.md](64-weather-radar/upload.md) | 2026-11-27 |
| 66 | 꼬리날개 — 멀리 있는 작은 날개가 비행기를 되돌린다 | 169.1초 | [66-tail-stability/](66-tail-stability/) | [upload.md](66-tail-stability/upload.md) | 2026-11-27 |
| 69 | 에너지가 벽의 수백분의 1뿐인 양성자는 어떻게 벽을 지날까 — 양자 터널링 | 166.9초 | [69-quantum-tunneling/](69-quantum-tunneling/) | [upload.md](69-quantum-tunneling/upload.md) | uncommitted |
| 76 | 소금은 어떻게 녹고, 물 100 g에 왜 36 g까지만 녹을까 — 용해 | 160.3초 | [76-salt-dissolving/](76-salt-dissolving/) | [upload.md](76-salt-dissolving/upload.md) | uncommitted |
| 78 | 물 분자는 실제로 어떻게 생겼을까 — 공과 막대가 아니라 전자 구름 | 176.8초 | [78-water-molecule/](78-water-molecule/) | [upload.md](78-water-molecule/upload.md) | 2026-12-02 |
| 79 | 뇌의 기억 용량은 얼마나 될까 — 시냅스의 수와 세기 | 132.7초 | [79-brain-synapse/](79-brain-synapse/) | [upload.md](79-brain-synapse/upload.md) | 2026-12-06 |
| 80 | 10만 년 뒤에도 북두칠성은 국자 모양일까 — 별자리의 변화와 고유 운동 | 132.1초 | [80-constellation-drift/](80-constellation-drift/) | [upload.md](80-constellation-drift/upload.md) | 2026-12-06 |
| 81 | 1만 2천 년 뒤엔 왜 북극성이 바뀔까 — 지구 자전축의 세차운동 | 126.1초 | [81-axial-precession/](81-axial-precession/) | [upload.md](81-axial-precession/upload.md) | 2026-12-06 |
| 83 | 0.7그램이 어떻게 화약 1만 5천 톤이 될까 — 핵폭탄 | 162.7초 | [83-nuclear-bomb/](83-nuclear-bomb/) | [upload.md](83-nuclear-bomb/upload.md) | 2026-12-10 |
| 88 | 전자는 한 시간에 8 cm, 불은 왜 바로 켜질까 — 전류 | 165.7초 | [88-electric-current/](88-electric-current/) | [upload.md](88-electric-current/upload.md) | 2026-12-08 |
| 93 | 1초도 못 버틸 원자가 왜 무너지지 않을까 — 원자 모형 | 164.8초 | [93-atom-model/](93-atom-model/) | [upload.md](93-atom-model/upload.md) | 2026-12-15 |
| 95 | 별똥별은 왜 해마다 같은 날 쏟아질까 — 쌍둥이자리 유성우 | 166.3초 | [95-geminids/](95-geminids/) | [upload.md](95-geminids/upload.md) | 2026-12-09 |
| 97 | 궤도가 없다면, 양자 도약도 없을까 — 양자 도약 | 110.0초 | [97-quantum-jump/](97-quantum-jump/) | [upload.md](97-quantum-jump/upload.md) | uncommitted |
| 98 | 별 3억 개가 찍힌 우주 사진, 눈으로 봐도 같은 색일까 — 우주 사진의 색 | 160.4초 | [98-space-photo-color/](98-space-photo-color/) | [upload.md](98-space-photo-color/upload.md) | uncommitted |
| 99 | 오락실에서 쓰던 따다기, 건전지 없는 압전 점화기는 어떻게 불꽃을 튀길까 — 압전 점화기 | 155.1초 | [99-piezo-igniter/](99-piezo-igniter/) | [upload.md](99-piezo-igniter/upload.md) | uncommitted |
| 118 | 쿼크 셋을 더해도 1%뿐인 양성자의 질량은 어디서 올까 — 양성자의 질량 | 141.5초 | [118-proton-mass/](118-proton-mass/) | [upload.md](118-proton-mass/upload.md) | uncommitted |
| 119 | 전기로 중성인 수소 원자 둘은 왜 달라붙을까 — 수소 분자 | 131.4초 | [119-hydrogen-molecule/](119-hydrogen-molecule/) | [upload.md](119-hydrogen-molecule/upload.md) | uncommitted |
| 120 | 하나씩 날려 보낸 분자가 어떻게 줄무늬를 그릴까 — 이중 슬릿 | 132.3초 | [120-molecule-double-slit/](120-molecule-double-slit/) | [upload.md](120-molecule-double-slit/upload.md) | uncommitted |
| 121 | 속이 거의 빈 원자인데 손은 왜 책상을 통과하지 못할까 — 원자의 빈 공간 | 133.3초 | [121-atom-empty-space/](121-atom-empty-space/) | [upload.md](121-atom-empty-space/upload.md) | uncommitted |
| 123 | 아무도 당기지 않는데 사과는 왜 떨어질까 — 시공간 | 134.1초 | [123-spacetime/](123-spacetime/) | [upload.md](123-spacetime/upload.md) | uncommitted |
| 124 | 아재개그에는 정말 아재들만 웃을까 — 아재개그 | 145.7초 | [124-dad-joke/](124-dad-joke/) | [upload.md](124-dad-joke/upload.md) | uncommitted |
| 125 | 태양은 왜 11년마다 남과 북이 뒤바뀔까 — 태양 자기장 | 140.3초 | [125-sun-magnetic-field/](125-sun-magnetic-field/) | [upload.md](125-sun-magnetic-field/upload.md) | uncommitted |
| 126 | 떨어지는 로켓을 어떻게 잡을까 — 메카질라 | 141.3초 | [126-chopstick-arms/](126-chopstick-arms/) | [upload.md](126-chopstick-arms/upload.md) | uncommitted |
| 127 | 내 몸도, 별빛도 떨리는 끈일까 — 초끈이론 | 158.3초 | [127-superstring/](127-superstring/) | [upload.md](127-superstring/upload.md) | uncommitted |
| 129 | 모닥불에 우리는 왜 끌릴까 — 불멍 | 174.8초 | [129-fire-gazing/](129-fire-gazing/) | [upload.md](129-fire-gazing/upload.md) | uncommitted |
| 130 | 새해 인사가 어색한 건 AI 탓일까 — 새해 인사 | 129.0초 | [130-new-year-greeting/](130-new-year-greeting/) | [upload.md](130-new-year-greeting/upload.md) | 2027-01-01 |
| 131 | 4차원의 소리는 왜 천둥처럼 길어질까 — 4차원의 소리 | 157.5초 | [131-four-dimensional-sound/](131-four-dimensional-sound/) | [upload.md](131-four-dimensional-sound/upload.md) | 2027-01-02 |

합계 96편, 257.5분, 2436 MB. 파일 해시·해상도는 [catalog.json](catalog.json).
<!-- catalog:end -->

## 이전 작품 (`legacy/`)

표준 제작 도구 이전에 만든 시제품입니다. 시리즈 최종본 목록에는 넣지 않았습니다.

| 폴더 | 내용 | 상태 |
|---|---|---|
| [legacy/quartz/](legacy/quartz/) | 수정은 어떻게 자랄까? (113.7초) | 완성. 표준 음성이 아님(임시 변환 모델, `~요` 어미), 자체 음악 포함 |
| [legacy/korea-power-day/](legacy/korea-power-day/) | 대한민국 전기의 하루 (90초, 4:5) | 완성. 내레이션 없음, 자체 음악 |
| [legacy/sunlight-color/](legacy/sunlight-color/) | One Sun. Two Colors. | 영어 내레이션 없는 검토본. 업로드 보류 |
