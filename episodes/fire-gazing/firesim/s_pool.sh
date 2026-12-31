. ./simenv.sh; export WIND=.03 PV=60 POOL=.25 EXPA=1.0 BUOY=1.4 VORT=.04 OFPS=60
OMP_NUM_THREADS=4 ./simP2 scene/nolog.txt out/noev.txt out/pL 844 2.5 160 192 0.01125 1
echo POOLSIMDONE
