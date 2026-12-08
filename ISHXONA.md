# Ishxonada davom ettirish (tezkor boshlash)

Hammasi GitHub'da. Ishxonada kuzatuvchilarni (donat/events) YOQMANG, ular uy kompyuterida ishlaydi (uy kompyuteri yoniq turishi kerak).

## 1. Birinchi marta (bir martalik)
Kerak: Node.js 20+, git. `gh` ixtiyoriy (Pages'ni qo'lda yangilash uchun).
```
git clone https://github.com/dostonbekikromov/Youtube-live-count.git
cd Youtube-live-count
```
Keyingi kunlarda: `git pull --rebase --autostash` (botlar ham commit qiladi).

## 2. Ishlash
- Sinash: `node serve.mjs` -> http://localhost:5173/?demo=1 (kartalar: konsolda `__showCard(i)`).
- Commit + push. `[skip ci]` QO'YMANG, aks holda sayt yangilanmaydi. Kerak bo'lsa: `gh workflow run live.yml`.
- Efir sahifani GitHub Pages'dan oladi va o'zi qayta yuklaydi (1-3 daqiqa).

## 3. Claude Code bilan
Papkani oching va `CLAUDE.md` ni o'qisin. Unda butun arxitektura bor. O'zbekcha yozing.

## 4. Hozirgi holat
- Musiqa tayyor: `audio/music.wav`. Serverda yoqish uchun serverga kirishi bor odam: `cd /opt/livecount/app && git pull && sudo install -m 755 server/stream.sh /opt/livecount/stream.sh && sudo systemctl restart livecount`.
- Muqova: `muqova/muqova.png` (YouTube Studio'da qo'lda qo'yiladi).
- Kalitlar (TAPS_TOKEN, YT_API_KEY) omborda YO'Q, faqat uy kompyuteridagi `.env` va GitHub Secrets'da.
