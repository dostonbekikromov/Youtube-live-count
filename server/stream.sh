#!/usr/bin/env bash
# Xvfb + Chrome (kiosk) + ffmpeg x11grab -> YouTube RTMP
set -u
W=${WIDTH:-1920}; H=${HEIGHT:-1080}; FPS=${FPS:-30}; VB=${VIDEO_KBPS:-4500}
export DISPLAY=:99

Xvfb :99 -screen 0 ${W}x${H}x24 -nolisten tcp &
XPID=$!
sleep 2

# Chrome qo'riqchisi: Chrome qulasa 3 soniyada qayta ochiladi, ffmpeg (efir) esa uzilmaydi.
(
  while true; do
    google-chrome-stable --no-sandbox --user-data-dir=/tmp/livecount-chrome \
      --kiosk --app="$PAGE_URL" --window-size=$W,$H --window-position=0,0 \
      --autoplay-policy=no-user-gesture-required --disable-infobars \
      --no-first-run --disable-translate --disable-features=Translate \
      --disable-session-crashed-bubble --noerrdialogs \
      --disable-background-timer-throttling --disable-renderer-backgrounding
    sleep 3
  done
) &
CPID=$!
trap 'kill $CPID $XPID 2>/dev/null; pkill -f livecount-chrome 2>/dev/null' EXIT
sleep 15   # sahifa to'liq yuklansin

# Fon musiqasi: audio/music.wav (original, avtorlik huquqi muammosi yo'q) cheksiz aylantiriladi.
# Fayl topilmasa YouTube audiosiz efirni yoqtirmasligi uchun ovozsiz trek ishlatiladi.
# Standart yo'l skript joylashgan papkadan olinadi (/opt/livecount ham, /var/www/livecount ham ishlaydi).
BASE_DIR="$(cd "$(dirname "$0")" && pwd)"
AUDIO_FILE="${AUDIO_FILE:-$BASE_DIR/app/audio/music.wav}"
MUSIC_VOL="${MUSIC_VOL:-0.5}"      # 0.3 = sekinroq, 0.7 = balandroq
if [ -f "$AUDIO_FILE" ]; then
  AUD=(-re -stream_loop -1 -i "$AUDIO_FILE")
  AF="volume=$MUSIC_VOL,aecho=0.7:0.6:700:0.2,alimiter=limit=0.9,aresample=async=1"
else
  AUD=(-f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100)
  AF="anull"
fi

ffmpeg -loglevel warning -thread_queue_size 512   -f x11grab -framerate $FPS -video_size ${W}x${H} -i :99   "${AUD[@]}"   -c:v libx264 -preset veryfast -tune zerolatency -pix_fmt yuv420p   -b:v ${VB}k -maxrate ${VB}k -bufsize $((VB*2))k -g $((FPS*2)) -r $FPS   -af "$AF" -ac 2 -c:a aac -b:a 96k -ar 44100   -f flv "${RTMP_URL}/${STREAM_KEY}"
