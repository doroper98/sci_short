# 계산이 모두 끝나면 불 영상을 장면별로 만든다. 있는 파일은 건너뛰지 않는다.
while ! grep -q SEQDONE out/seq.log; do sleep 5; done
while ! grep -q POOLSIMDONE out/pL.log; do sleep 5; done
R=scene/evx.txt
while ! grep -q SIMDONE out/s2.log; do sleep 5; done
S="out/s2 out/spk2.bin $R"
for r in "0 34" "178 286" "1148 1794"; do sh foot1.sh hero plates/hero_1080/plate.bin $S $r .40; done; echo FOOT hero
for r in "27 186" "803 1121"; do sh foot1.sh close plates/close_1080/plate.bin $S $r .34; done; echo FOOT close
sh foot1.sh close2 plates/close_1080/plate.bin $S 1412 1792 .34; echo FOOT close2
sh foot1.sh night plates/night_1080/plate.bin $S 266 1061 .9 LG=10 AMB=.2 FOGD=5 STARS=1; echo FOOT night
sh foot1.sh brain plates/brain_1080/plate.bin $S 266 808 .6 LG=6 AMB=.34 FOGD=9; echo FOOT brain
[ -s plates/pool_1080/plate.bin ] && sh foot1.sh pool plates/pool_1080/plate.bin out/pL out/noev.txt out/noev.txt 0 844 ${EXPP:-.42} LSIG=.14 FOGD=8 && echo FOOT pool
echo ALLFOOT
