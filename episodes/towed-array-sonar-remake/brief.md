# 군함은 왜 긴 줄을 끌까 — 예인 소나 다시 만든 판 (인스타 전용)

2027-01-02 사용자: "소나 편을 opus 5.6으로 아주 정성들여서 만들어봐". 27번(`finals/27-towed-array-sonar`, 2026-11-08, 선 그림 2D)을 대본과 장면 모두 처음부터 다시 만든다. 유튜브의 옛 영상은 그대로 둔다(`docs/IG_REMAKES.md`). 병합하면 다음 날 아침 인스타에 나가므로, 완성본을 본 사용자의 허락 뒤에만 병합한다.

- slug `towed-array-sonar-remake` · 대상 약 11~16세 · 최대 180초
- 범위: 교과서 수준의 원리만. 실제 장비의 이름, 성능 수치, 탐지 거리, 전술은 말하지 않는다. 배, 잠수함, 비행기는 실제 급이나 나라가 없는 일반 모형이다.

## 물음과 답

군함은 왜 긴 줄을 끌까? → 시끄러운 내 배에서 멀어지고, 늘어선 귀들에 소리가 닿는 시간 차이로 방향을 또렷하게 찾기 위해서.

## 첫 프레임

- 주제어: **예인 소나** / 흰 글: `군함은 왜` `긴 줄을 끌까?`
- 0초 그림의 가장 큰 덩어리: 배와, 배에서 카메라 앞까지 내려온 긴 줄.

## 사실과 출처

1. 줄은 배의 소음에서 센서를 떼어 놓는다. 끄는 줄은 몇 킬로미터에 이르기도 한다 — https://en.wikipedia.org/wiki/Towed_array_sonar ("keeps the array's sensors away from the ship's own noise sources", "on a cable that can be kilometers long"). 군함은 보통 길이 100~200 m 이므로 "몇 배나 긴 줄". 모든 군함이 끄는 것은 아니어서 "어떤 군함은".
2. 늘어선 마이크(하이드로폰 배열)는 도착 시각의 차이로 방향을 알고, 한 방향의 소리만 골라 키운다 — https://dosits.org/?p=15428 ("will reach each hydrophone at slightly different times, depending on the direction", "filter out noise coming in from all directions and focus on sounds arriving from a specific direction").
3. 곧은 줄은 왼쪽과 오른쪽을 가리지 못하고, 배가 침로를 바꿔 도착 방향이 어떻게 변하는지 보면 풀린다 — P. Vossen, IOA Proceedings https://www.ioa.org.uk/system/files/proceedings/p_vossen_on_the_use_of_array_snaking_for_resolving_the_left-right_ambiguity_of_linear_antennas_in_towed_arrays.pdf , https://arxiv.org/pdf/2302.01729 .
4. 사람도 두 귀의 시간 차이만으로는 앞뒤를 헷갈리고, 고개를 움직이면 풀린다(Wallach 1940) — https://pmc.ncbi.nlm.nih.gov/articles/PMC4130110 . 줄은 좌우, 사람은 앞뒤를 헷갈리므로 대본은 "우리가 헷갈릴 때"까지만 말한다.
5. 바닷물에서 전파는 금방 준다: 1 MHz 에서 약 0.2 m, 1 kHz 에서 약 7 m 마다 1/e — https://farside.ph.utexas.edu/teaching/em/lectures/node102.html .
6. 높은 소리일수록 바닷물에 빨리 흡수되고 낮은 소리는 멀리 간다 — https://dosits.org/?p=250 . 소리는 물에서 약 1,500 m/s, 공기에서 약 340 m/s.
7. 물결 하나의 길이 = 1,500 ÷ 진동수. 50 Hz 면 30 m, 100 Hz 면 15 m → "수십 미터나 되기도 합니다".
8. 소노부이: 비행기가 떨어뜨리면 뜨개가 물 위에 남아 전파를 보내고, 마이크는 물속으로 내려간다 — https://en.wikipedia.org/wiki/Sonobuoy .
9. 소나라는 이름: 1942년 헌트가 제안(https://en.wikipedia.org/wiki/Frederick_Vinton_Hunt)으로 적은 곳과 레이더에 맞춰 지었다고 적은 곳(https://en.wikipedia.org/wiki/Sonar)이 있고 시기를 달리 적은 자료도 있다. 옛 대본의 1942년 문장은 뺐다. 대신 예인(曳引)의 뜻을 푼다.

## 옛 대본에서 바꾼 까닭

- "바닷물은 전파를 몇 미터 안에서 거의 다 삼킨다": 진동수에 따라 달라 숫자를 뺐다.
- 능동과 수동의 구별, 오해 장면, 부표로 위치를 좁히는 문장: 긴 줄의 까닭에서 벗어나 뺐다. "주로 가만히 듣는 귀" 한마디로 남겼다(소리를 쏘는 예인 소나도 있어 '주로').
- 새로 넣은 것: 두 귀의 시간 차이(누구나 겪는 일)로 줄의 원리를 설명하고, 고개를 돌리는 일로 배의 변침을 설명한다.

## 대본 검수 (2027-01-02, 대본을 쓰지 않은 Opus 작업자)

사용자가 이 편을 Opus 5.6 으로 만들라고 하여 검수도 같은 계열의 새 작업자에게 맡겼다(Fable 검수는 하지 않음).
반영: '네 배'와 '내 배'가 같은 소리로 들림(빠르기 문장과 '내 배'를 모두 바꿈), 긴 줄이 필요한 까닭(물결 하나보다 짧으면 마이크마다 듣는 소리가 거의 같다)을 넣음, '순서가 똑같다' → '시간 차이가 똑같다', '지워진다' → '지워져 약해진다', 마이크가 줄 뒷부분에 있음, 두 귀의 시간 차이는 '큰 몫', 멀어진 것은 배가 아니라 귀.
다르게 한 것: 소노부이를 빼라는 권고는 따르지 않고 한 문장으로 줄였다. 사용자의 처음 주제에 "혹은 초계기에서 쓰는게 있다면 그것도 포함해서"가 들어 있다.

## 감성적인 마무리

"멀리서 온 작은 소리를 들으려고, 배는 제 귀를 제 소리에서 멀리 떼어 놓았습니다. 오늘은 우리도, 목소리를 조금 낮추고, 누군가의 작은 소리에 귀를 기울여 봐도 좋지 않을까요?" 본문의 '내 배의 소음에서 멀어진다'에서 끌어냈다.
