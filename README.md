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

## Donat, like va chat (kuzatuvchilar)

Serverdagi sahifa GitHub Pages'dan o'qiydi. Donat va efir hodisalari esa **bitta Windows kompyuterda** ishlaydigan ikki kuzatuvchidan keladi:

```
Taps (WebSocket) ─► donations.mjs ─► data/donations.json ─► git push + live.yml ─► Pages ─► efir
YouTube API      ─► events.mjs    ─► "live-events" tarmog'idagi events.json ─► (raw.githubusercontent) ─► efir
```

- `donations.mjs` — Taps statistika vidjetidan donatlarni oladi (token `.env` da `TAPS_TOKEN`). GitHub serverlari Taps tomonidan rad etiladi, shuning uchun u faqat uy kompyuterida ishlaydi.
- `events.mjs` — like soni, tomoshabin va yangi chat yozganlar ismi (kalit `.env` da `YT_API_KEY`, ixtiyoriy `YT_EVENTS_KEY`). Faqat **ommaviy (Public)** efirda ishlaydi.
- Ikkalasini `local/DONAT-YOQISH.bat` yoqadi (yashirin oynada). `local/vazifa-yaratish.ps1` Windows'da har 5 daqiqada tekshiradigan qo'riqchi vazifa yaratadi.
- Donatlar `data/donat.json` dagi `countFrom` (UTC!) dan keyingilari jamiga sanaladi.
- Sinash: `?demo=1` — soxta donat, soxta o'sish, kartalarni qo'lda ko'rish uchun `__showCard(i)` (faqat demo rejimida).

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

## Ikkinchi kompyuterda (ishxona) ishlash

Kod va sozlamalar GitHub'da, shuning uchun ishxonada faqat shu kerak: Node.js 20+, git, (ixtiyoriy) `gh`.

1. `git clone https://github.com/dostonbekikromov/Youtube-live-count.git` yoki mavjud papkada `git pull`.
2. Kodni o'zgartirib sinash: `node serve.mjs` → http://localhost:5173/?demo=1. Keyin commit va push; sayt 1–3 daqiqada yangilanadi, serverdagi efir o'zi qayta yuklaydi.
3. **Kuzatuvchilarni ishxonada yoqmang**, ular uy kompyuterida ishlab turibdi. Ikki joyda birdaniga yoqilsa, ikkalasi ham bir faylni yozib to'qnashadi.
4. Faqat kuzatuvchilarni ishxonaga ko'chirish kerak bo'lsa: avval uyda vazifani o'chiring (`Unregister-ScheduledTask -TaskName YoutubeLiveCountKuzatuvchi -Confirm:$false`) va kuzatuvchilarni to'xtating, so'ng ishxonada `.env.example` dan `.env` yarating (TAPS_TOKEN, YT_API_KEY), `gh auth login --web` qiling, `local/vazifa-yaratish.ps1` ni ishga tushiring.
5. Kalitlar omborda yo'q. Ularni ishxonaga xavfsiz yo'l bilan olib boring (parol menejeri, USB) yoki qayta yarating: Taps → pro.taps.so/w/statistics, YouTube → Google Cloud Console.

## Fon musiqasi

`audio/music.wav` — shu loyiha uchun yaratilgan **original** jonli, yengil chill-pop musiqa (≈104 BPM, uxlatmaydi) (hech qanday tashqi yozuv ishlatilmagan, avtorlik huquqi muammosi yo'q). `audio/generate.mjs` uni qayta yaratadi (`node audio/generate.mjs`). `server/stream.sh` uni ffmpeg orqali cheksiz aylantirib efirga qo'shadi; balandlik `MUSIC_VOL`.

Serverda yoqish (bir marta, serverga kirish huquqi bo'lgan odam):
```
cd /opt/livecount/app && git pull
sudo install -m 755 server/stream.sh /opt/livecount/stream.sh
sudo systemctl restart livecount
```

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
