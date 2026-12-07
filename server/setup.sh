#!/usr/bin/env bash
# Ubuntu 22.04/24.04 server: loyihani GitHub'dan oladi va 24/7 YouTube efiriga uzatadi.
# Ishlatish:  sudo bash setup.sh [REPO_URL]
# 3 ta xizmat: livecount-web (sahifa), livecount-data (API'dan yangilash + git pull), livecount (Chrome + ffmpeg efir).
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "sudo bilan ishga tushiring"; exit 1; }

REPO_URL="${1:-https://github.com/dostonbekikromov/Youtube-live-count.git}"
APP=/opt/livecount/app
SVC_USER=livecount

echo "== Paketlar"
apt-get update -y
apt-get install -y git curl xvfb ffmpeg wget ca-certificates fonts-noto fonts-noto-color-emoji fonts-liberation x11-utils

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
if ! command -v google-chrome-stable >/dev/null; then
  wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y /tmp/chrome.deb
fi

id -u $SVC_USER >/dev/null 2>&1 || useradd --system --create-home --shell /usr/sbin/nologin $SVC_USER
mkdir -p /opt/livecount
if [ ! -d $APP/.git ]; then git clone "$REPO_URL" $APP; fi
chown -R $SVC_USER:$SVC_USER /opt/livecount

if [ ! -f /etc/livecount.env ]; then
  install -m 600 $APP/server/livecount.env.example /etc/livecount.env
  chown root:root /etc/livecount.env
fi

# Xizmat fayllari
install -m 755 $APP/server/update-loop.sh /opt/livecount/update-loop.sh
install -m 755 $APP/server/stream.sh /opt/livecount/stream.sh

cat > /etc/systemd/system/livecount-web.service <<EOF
[Unit]
Description=Top 50 sahifa serveri
After=network.target
[Service]
User=$SVC_USER
WorkingDirectory=$APP
ExecStart=/usr/bin/env node $APP/serve.mjs
Restart=always
[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/livecount-data.service <<EOF
[Unit]
Description=Top 50 ma'lumotni yangilash (YouTube API) va GitHub'dan yangi kodni olish
After=network-online.target
Wants=network-online.target
[Service]
User=$SVC_USER
EnvironmentFile=/etc/livecount.env
ExecStart=/opt/livecount/update-loop.sh
Restart=always
RestartSec=10
[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/livecount.service <<EOF
[Unit]
Description=24/7 YouTube efir (Chrome + ffmpeg)
After=network-online.target livecount-web.service livecount-data.service
Wants=network-online.target livecount-web.service livecount-data.service
[Service]
User=$SVC_USER
EnvironmentFile=/etc/livecount.env
ExecStart=/opt/livecount/stream.sh
Restart=always
RestartSec=10
# Chrome xotirasi to'lib qolmasligi uchun har 6 soatda toza qayta yoqiladi
RuntimeMaxSec=21600
KillMode=control-group
[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable livecount-web livecount-data livecount
systemctl start livecount-web
echo
echo "Tayyor. Endi:"
echo "  1) sudo nano /etc/livecount.env      (YT_API_KEY va STREAM_KEY ni yozing)"
echo "  2) sudo systemctl start livecount-data livecount"
echo "  3) sudo journalctl -u livecount -f   (efir logi),  -u livecount-data -f (yangilash logi)"
