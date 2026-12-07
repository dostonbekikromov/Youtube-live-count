#!/usr/bin/env bash
# Xvfb + Chrome (kiosk) + ffmpeg x11grab -> YouTube RTMP
set -u
W=${WIDTH:-1920}; H=${HEIGHT:-1080}; FPS=${FPS:-30}; VB=${VIDEO_KBPS:-4500}
export DISPLAY=:99

Xvfb :99 -screen 0 ${W}x${H}x24 -nolisten tcp &
XPID=$!
sleep 2

google-chrome-stable --no-sandbox --user-data-dir=/tmp/livecount-chrome \
  --kiosk --app="$PAGE_URL" --window-size=$W,$H --window-position=0,0 \
  --autoplay-policy=no-user-gesture-required --disable-infobars \
  --no-first-run --disable-translate --disable-features=Translate \
  --disable-background-timer-throttling --disable-renderer-backgrounding &
CPID=$!
trap 'kill $CPID $XPID 2>/dev/null' EXIT
sleep 15   # sahifa to'liq yuklansin

# Ovozsiz audio treki ham qo'shiladi (YouTube ba'zan audiosiz efirni yoqtirmaydi)
ffmpeg -loglevel warning -thread_queue_size 512 \
  -f x11grab -framerate $FPS -video_size ${W}x${H} -i :99 \
  -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100 \
  -c:v libx264 -preset veryfast -tune zerolatency -pix_fmt yuv420p \
  -b:v ${VB}k -maxrate ${VB}k -bufsize $((VB*2))k -g $((FPS*2)) -r $FPS \
  -c:a aac -b:a 64k -ar 44100 \
  -f flv "${RTMP_URL}/${STREAM_KEY}"
