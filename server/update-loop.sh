#!/usr/bin/env bash
# Har UPDATE_SECONDS da: GitHub'dan yangi kod (nomzodlar, sozlamalar) olinadi, so'ng API'dan sonlar yangilanadi.
APP=/opt/livecount/app
cd "$APP" || exit 1
while true; do
  git pull --ff-only -q || echo "git pull o'xshamadi (internet yoki mahalliy o'zgarish?)"
  node update.mjs || echo "update.mjs xato berdi, keyingi urinishda qayta"
  sleep "${UPDATE_SECONDS:-60}"
done
