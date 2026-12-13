set -eo pipefail
ffmpeg -v error -y -threads 3 -i Salt.mp4 -vf "scale=960:540:flags=lanczos" -c:v libx264 -crf 19 -preset veryfast -threads 4 -profile:v high -level:v 3.1 -maxrate 2100k -bufsize 3700k -g 72 -c:a aac -b:a 112k -movflags +faststart Salt-Mobile.mp4
for pass in 1 2; do
 ffmpeg -v error -y -threads 3 -i Salt-Mobile.mp4 -vf 'scale=768:432:flags=lanczos' -c:v libx264 -threads 4 -b:v 309k -preset medium -pass $pass -passlogfile art/gitpass -g 144 -ac 1 -c:a aac -b:a 64k -movflags +faststart Salt-Preview.mp4
done
