set -eo pipefail
for p in "$@";do
 ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames,sample_rate:format=size -of compact "$p"
 ffmpeg -v error -xerror -threads 3 -i "$p" -f null -
done
