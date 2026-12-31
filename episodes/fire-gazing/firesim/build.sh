g++ -O3 -march=native -mprefer-vector-width=512 -ffast-math -fopenmp -std=c++17 src/sim.cpp -o sim && g++ -O3 -march=native -ffast-math -fopenmp -std=c++17 src/prev.cpp -o prev
for p in sparks comp; do g++ -O3 -march=native -mprefer-vector-width=512 -ffast-math -fopenmp -std=c++17 src/$p.cpp -o $p; done

for p in tracer cloud; do g++ -O3 -march=native -ffast-math -fopenmp -std=c++17 src/$p.cpp -o $p; done
