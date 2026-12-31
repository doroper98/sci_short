# 견본 합성: hero 0~8.5초, close 8.5~15초
set -e
EXH=${EXH:-.40}; EXC=${EXC:-.34}
( ./comp plates/hero_1080/plate.bin out/s1 out/spk1.bin scene/evx.txt 0 255 $EXH; ./comp plates/close_1080/plate.bin out/s1 out/spk1.bin scene/evx.txt 255 450 $EXC ) | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb48le -s 1080x1920 -r 30 -i - -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 out/sample_v.mp4
