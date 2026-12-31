. ./simenv.sh
OMP_NUM_THREADS=4 ./simA scene/logs.txt scene/ev.txt out/s2 1860 1.6 160 256 0.00625 3
./sparks out/s2 scene/evx.txt out/spk2.bin 1860
echo SIMDONE
