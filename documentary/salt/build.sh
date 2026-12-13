set -e
g++ -std=c++17 -O3 -ffast-math -march=native -funroll-loops -fopenmp -Wno-narrowing src/movie.cpp -o movie
