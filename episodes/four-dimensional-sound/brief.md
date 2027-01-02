# 131 4차원의 소리 — 기획

2027-01-02 사용자(slop.sg 의 인스타 릴스 '짝수 차원의 파동'을 보이며): "저 내용을 우리식대로 해석하고 더 완성도 높고 이해하기 좋은 영상으로 만들자".
주제와 '우리식대로', '더 이해하기 좋은'은 사용자 결정이고, 아래 물음·흐름·비유·장면·번호는 제작 세션의 제안이다. 릴스에서 가져온 것은 과학 내용(짝수 차원의 꼬리를 한 차원 위의 줄로 설명하기)뿐이고 문장·화면·소리는 쓰지 않는다.

- **첫 문장**: 번개는 순식간인데, 천둥은 길게 우르릉거립니다.
- **물음**: 만약 4차원의 소리라면, 왜 모두 천둥처럼 꼬리가 남을까요?
- **핵심 명제**: "꼬리는, 늦게 도착한 먼 곳의 소리입니다" (s08, s22 같은 문장)
- **첫 프레임**: 흰 물음 "손뼉 한 번도 / 천둥처럼 울린다면?" → 검수 뒤 확정 / 가장 큰 주제어 **4차원의 소리**
- **비유의 뼈대**: 번개(3차원의 긴 줄)의 천둥이 우르릉거리는 까닭 = 먼 곳의 소리가 늦게 오기 때문. 줄을 곧게 펴 끝없이 늘이고 한 장 잘라 내면 2차원의 점. 같은 일을 5차원의 줄과 4차원의 점에 적용.

## 사실과 출처(2027-01-02 확인)

| 대본 | 사실 | 갈래 | 출처 |
|---|---|---|---|
| s01, s06, s07 | 천둥의 우르릉은 소리가 서로 다른 때에 닿기 때문. 번개 길이 평균 2~3마일(약 3~5 km). 가까운 부분의 소리가 먼저 들림. 구름·언덕의 메아리도 보탬 | 사실 | weather.metoffice.gov.uk 'Thunder and lightning' "sound waves reaching the listener at different times", "average length … about 2-3 miles" / weather.gov/safety/lightning-science-thunder / hko.gov.hk 'Why does a thunder sound the way it does' |
| s03~s05 | 3차원 파동 방정식에서 점의 짧은 펄스는 껍질로만 퍼지고 안쪽은 0 | 사실(수학) | math.nyu.edu/~childres/twod.pdf, math.utoronto.ca PDE 교재 9.1 "no leftovers after front passed" |
| s09~s13 | 2차원의 답 = 3차원의 답을 나머지 한 방향으로 모두 더한 것. 안쪽 값 1/√(c²t²−r²) 로 줄지만 0 이 되지 않음 | 사실(수학) | twod.pdf "a non-zero but decaying signal for ct > r" |
| s14 | method of descent(아다마르). 우리말은 '하강법' | 이름 | twod.pdf "a technique known as the method of descent", arXiv 2506.05255 |
| s15, s16 | 4차원의 답도 5차원의 답을 한 방향으로 더해 얻음. 5차원은 꼬리가 없음. 4차원 꼬리는 2차원보다 빨리 줄고(늦은 때 t⁻³) 부호가 앞 물결과 반대 | 사실(수학) + 직접 계산 | 교재 9.1 "even n … again obtained by the method of descent", tools/check_tail.py |
| s17, s18 | n = 3, 5, 7… 은 깨끗, 짝수는 꼬리. 1차원은 홀수지만 예외(밀어 준 자리의 값이 그대로 남음) | 사실(수학) | twod.pdf "all even dimensions ≥ 2 … odd dimensions ≥ 3", mathpages kmath242 "The case n = 1 is degenerate", encyclopediaofmath 'Huygens principle' |
| s19, s20 | 4차원에서도 빠르게 떨리는 파동 묶음은 꼬리가 거의 없음. 거리 10, 펄스 폭 0.3: 앞 물결의 최댓값에 견줘 2 뒤 4.6%, 10 뒤 0.17%. 떨림 수 5 인 파동 묶음은 5 뒤 10억분의 1 | 직접 계산 | tools/check_tail.py |
| s23 | 깨끗이 지나가는 것은 3차원 파동의 성질이며 5차원도 그렇다 → "덕분이기도 합니다" | 사실 | 위와 같음 |

"4차원 공간에서도 같은 파동의 법칙이 통한다면"이라는 가정이다. 물음의 '만약'이 그 뜻이다.
