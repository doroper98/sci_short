# 밤 장면(뒷모습, night2)과 끝 장면(불꽃만)의 불 영상
S="out/s2 out/spk2.bin scene/evx.txt"
sh foot1.sh hero plates/hero_1080/plate.bin $S 305 980 .40; echo FOOT ending
sh foot1.sh night2 plates/night2b_1080/plate.bin $S 266 1061 1.0 LG=10 AMB=.26 FOGD=6 STARS=1; echo N2FOOT
