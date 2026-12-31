. ./simenv.sh; export WIND=.03 PV=120 POOL=.25 EXPA=1.0 BUOY=1.4 VORT=.04 OFPS=120
OMP_NUM_THREADS=3 ./simP scene/nolog.txt out/noev.txt out/pH 1240 2.5 160 192 0.01125 1
echo POOLSIMDONE
