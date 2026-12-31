. ./simenv.sh; export WIND=.03 PV=60 POOL=.25 EXPA=1.0 BUOY=1.4 VORT=.04 OFPS=60
echo none > scene/nolog.txt; mkdir -p out/pL; echo 0 > out/noev.txt   # 장작도 터짐도 없는 버너
OMP_NUM_THREADS=4 ./sim scene/nolog.txt out/noev.txt out/pL 844 2.5 160 192 0.01125 1
echo POOLSIMDONE
