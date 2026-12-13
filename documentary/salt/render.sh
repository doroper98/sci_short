set -eo pipefail
w=${WIDTH:-1280}
./movie doc "$w" 24 "$1" "$2" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s:v "${w}x$((w*9/16))" -framerate 24 -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' -threads 3 -c:v libx264 -preset veryfast -crf 13 -color_primaries bt709 -color_trc bt709 -colorspace bt709 art/"$3".mp4
