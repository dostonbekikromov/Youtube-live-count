# YouTube Top 50 — jonli obunachilar soni

Bitta sahifali (`index.html`) jonli reyting. Serverda Chrome + ffmpeg orqali YouTube'ga 24/7 efir bo'lib uzatiladi, kompyuter o'chiq bo'lsa ham ishlaydi.

## Qanday ishlaydi

```
GitHub (kod + sozlama)  ──git pull──►  Ubuntu server
                                         ├ livecount-data : har 60 s git pull + node update.mjs → data/live.json
                                         ├ livecount-web  : serve.mjs (127.0.0.1:5173)
                                         └ livecount      : Chrome (kiosk) → ffmpeg → YouTube RTMP
```

- Sonlar **YouTube Data API v3** dan olinadi. API 1000 dan katta sonlarni 3 ta muhim raqamgacha yaxlitlaydi, shuning uchun sahifa o'sish tezligini (`rate`) o'zgarishlardan baholab, raqamlarni silliq o'stiradi. Bu taxminiy jonli ko'rinish, aniq hisoblagich emas.
- `data/candidates.json` — nomzod kanallar (UC… ID). Eng kattalari orasidan TOP 50 avtomatik tanlanadi.
- `data/channels.json` — seed (zaxira ma'lumot) va `own` bo'limi: sizning kanalingiz, maqsad (`goal`), qo'llab-quvvatlash havolasi.
- `data/live.json` — `update.mjs` hosil qiladi (TOP 50, `rate`, ichida baholash holati), git'ga tushmaydi.

## Donat (maqsad paneli va "Rahmat" e'loni)

- Pastdagi o'rta panel — donat maqsadi, bosqichlar va homiylar ro'yxati. Sozlamalar `data/donat.json`da (maqsad, boshlang'ich summa, qo'lda homiylar, bosqichlar, "Donat qiling" e'loni oralig'i).
- Yangi donat kelganda butun ekranda "RAHMAT, ism!" e'loni chiqadi; maqsad bosqichiga yetilganda ham e'lon bo'ladi.
- Donatlar Taps "Statistika" vidjetidan jonli (WebSocket) olinadi. **Token omborda saqlanmaydi**: sahifa manziliga `?taps=TOKEN` qo'shiladi. Serverda bu `/etc/livecount.env` ichidagi `PAGE_URL` (namuna `server/livecount.env.example`da).
- Sahifa ochilganda Taps'dagi eski donatlar e'lonsiz yoziladi va jamiga qo'shilmaydi: ularni `data/donat.json` → `raised` ga qo'lda qo'shing. Faqat sahifa ochiq paytda kelgan donatlar jamiga qo'shiladi.
- Ommaviy GitHub Pages manzilida token ko'rinib qoladi, shuning uchun Pages'da `?taps=` ishlatmang, donat bildirishnomasi faqat serverdagi efirda ishlasin.
- Sinash: `?demo=1` — har 40 soniyada soxta donat.

## Serversiz variant: GitHub Pages

`.github/workflows/live.yml` har ~10 daqiqada API'dan sonlarni yangilab, sahifani GitHub Pages'ga chiqaradi (server shart emas):
`https://dostonbekikromov.github.io/Youtube-live-count/`

Yoqish (bir marta, repo Settings'da):
1. **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → New repository secret**: nomi `YT_API_KEY`, qiymati — API kalit.
3. **Actions** bo'limida "Top 50 jonli sahifa" → Run workflow.

Server bo'lsa, `PAGE_URL` ga shu manzilni qo'yish ham mumkin (u holda serverda faqat Chrome + ffmpeg kerak).
Sinov: `node test/mock-api.mjs` — soxta API bilan `update.mjs` ni tekshiradi (kalit kerak emas).

## Uydan yoki ishxonadan boshqarish

Boshqarish bitta joyda — shu GitHub ombori. Istalgan kompyuterdan (yoki github.com saytida, qalam tugmasi bilan) o'zgartirib commit qiling, server 1–2 daqiqada o'zi oladi. Qayta ishga tushirish kerak emas.

| Nima | Qayerda |
|---|---|
| Nomzod kanal qo'shish/olib tashlash | `data/candidates.json` |
| Maqsad, havola, o'z kanal | `data/channels.json` → `own` |
| Ko'rinish/kod | `index.html` |
| API va efir kalitlari | **faqat** serverda `/etc/livecount.env` (git'da yo'q) |

Serverga SSH orqali kirib: `sudo systemctl restart livecount` (efirni qayta yoqish), `sudo journalctl -u livecount -f` (log).

## Serverni o'rnatish (bir marta)

1. Google Cloud Console'da **YouTube Data API v3** ni yoqib, API kalit oling.
2. YouTube Studio → Efir → oqim kaliti (Stream key).
3. Serverda:
```
git clone https://github.com/dostonbekikromov/Youtube-live-count.git
sudo bash Youtube-live-count/server/setup.sh
sudo nano /etc/livecount.env          # YT_API_KEY va STREAM_KEY
sudo systemctl start livecount-data livecount
```

## Mahalliy sinash (Windows/Mac)

```
node serve.mjs
```
`http://localhost:5173/` — oddiy rejim. `?demo=1` — sun'iy o'sish (efirga qo'ymang). `YT_API_KEY` o'rnatib `node update.mjs` ishga tushirsangiz `data/live.json` yangilanadi.

## Maxfiylik

API kalit va stream key'ni omborga **qo'ymang**. Ular faqat serverdagi `/etc/livecount.env` da turadi. Kalit ommaviy bo'lib qolsa, Google Cloud va YouTube Studio'da darhol yangisini yarating.
