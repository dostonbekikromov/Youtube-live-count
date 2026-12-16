#!/usr/bin/env bash
# Xvfb + Chrome (kiosk) + ffmpeg x11grab -> YouTube RTMP
# Fon musiqa: audio/playlist.json (yoki audio/ papkasidagi fayllar) dan olinadi va EFIRNI UZMASDAN almashadi.
set -u
W=${WIDTH:-1280}; H=${HEIGHT:-720}; FPS=${FPS:-24}; VB=${VIDEO_KBPS:-2500}   # yengil sozlama: sekin serverda qotmasin
export DISPLAY=:99

# Skript joylashgan papkadan (/opt/livecount ham, /var/www/livecount ham ishlaydi)
BASE_DIR="$(cd "$(dirname "$0")" && pwd)"
AUDIO_DIR="${AUDIO_DIR:-$BASE_DIR/app/audio}"
FIFO=/tmp/livecount-audio.fifo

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

# ---- Fon musiqa uzatuvchi -------------------------------------------------
# Treklarni raw PCM qilib FIFO ga ketma-ket yozadi. Efirdagi ffmpeg FIFO'ni to'xtovsiz o'qiydi,
# shuning uchun trek almashishi efirga ta'sir qilmaydi. Xato bo'lsa, ovozsiz (jim) davom etadi.
pick_track() {   # $1 = tartib raqami; chiqish: fayl<TAB>ovoz<TAB>aralash
  node -e '
const fs=require("fs"),p=require("path");
const dir=process.argv[1], idx=+process.argv[2]||0;
let pl={}; try{pl=JSON.parse(fs.readFileSync(p.join(dir,"playlist.json"),"utf8"))}catch(e){}
const ok=f=>typeof f==="string"&&!/[\\/]/.test(f)&&/\.(wav|mp3|m4a|ogg|flac)$/i.test(f)&&fs.existsSync(p.join(dir,f));
let t=(Array.isArray(pl.tracks)?pl.tracks:[]).filter(ok);
if(!t.length){try{t=fs.readdirSync(dir).filter(ok).sort()}catch(e){}}
if(!t.length)process.exit(1);
const f=pl.shuffle?t[Math.floor(Math.random()*t.length)]:t[idx%t.length];
let v=Number(pl.volume); if(!(v>0&&v<=2))v=0.5;
console.log(f+"\t"+v);' "$AUDIO_DIR" "$1" 2>/dev/null
}
feed_silence() { ffmpeg -nostdin -loglevel error -re -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=44100 -t "${1:-3}" -f s16le -ac 2 -ar 44100 - >&3; }
music_feeder() {
  exec 3<>"$FIFO"          # o'qish-yozish: FIFO hech qachon "tugamaydi", ffmpeg kutib turadi
  local i=0 line f vol dur st af
  while true; do
    line="$(pick_track "$i")"; i=$((i+1))
    if [ -z "$line" ]; then feed_silence 5; continue; fi
    f="${line%%$'\t'*}"; vol="${line##*$'\t'}"
    dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$AUDIO_DIR/$f" 2>/dev/null | head -n1)"
    af="volume=$vol,afade=t=in:d=2,alimiter=limit=0.9"
    if awk "BEGIN{exit !(\"$dur\"+0 > 8)}"; then
      st="$(awk "BEGIN{printf \"%.2f\", $dur-3}")"; af="$af,afade=t=out:st=$st:d=3"
    fi
    ffmpeg -nostdin -loglevel error -re -i "$AUDIO_DIR/$f" -vn -af "$af" -ac 2 -ar 44100 -f s16le - >&3 || feed_silence 3
  done
}
rm -f "$FIFO"; mkfifo "$FIFO"
music_feeder &
MPID=$!
trap 'kill $CPID $MPID $XPID 2>/dev/null; pkill -f livecount-chrome 2>/dev/null; rm -f "$FIFO"' EXIT
sleep 15   # sahifa to'liq yuklansin

ffmpeg -loglevel warning -thread_queue_size 512 \
  -f x11grab -framerate $FPS -video_size ${W}x${H} -i :99 \
  -thread_queue_size 1024 -f s16le -ar 44100 -ac 2 -i "$FIFO" \
  -c:v libx264 -preset ultrafast -tune zerolatency -pix_fmt yuv420p \
  -b:v ${VB}k -maxrate ${VB}k -bufsize $((VB*2))k -g $((FPS*2)) -r $FPS \
  -af "aresample=async=1:first_pts=0" -c:a aac -b:a 128k -ar 44100 \
  -f flv "${RTMP_URL}/${STREAM_KEY}"
