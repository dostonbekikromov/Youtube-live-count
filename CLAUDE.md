# Top 50 live — loyiha qo'llanmasi (Claude uchun)

Egasi bilan o'zbekcha gaplashing. Kanal: Simple Life (@simplelife_creative). Bu loyiha — "World's Biggest YouTube Channels – TOP 50 Live Subscriber Count" jonli efiri uchun bitta sahifali reyting.

## Tuzilma
- `index.html` — butun sahifa (1920×1080 sahna, oynaga moslashadi). Ma'lumot `data/live.json`dan, bo'lmasa `data/channels.json`dan o'qiladi.
- `update.mjs` — YouTube Data API v3 dan sonlarni oladi, `data/live.json` yozadi. `YT_API_KEY` muhit o'zgaruvchisi kerak.
- `data/channels.json` — zaxira ro'yxat va `own` bo'limi (o'z kanal, maqsad, qo'llab-quvvatlash havolasi).
- `data/candidates.json` — nomzod kanallar (UC… ID).
- `data/donat.json` — donat maqsadi, bosqichlar, homiylar, homiy reklamasi.
- `jang.html` + `jang.mjs` + `jang-countries.js` — "Davlatlar jangi" o'yini (chatga davlat yoziladi; hamma davlat bayrog'i va nomi taniladi, ekranda eng ko'p ballli 20 tasi, vertikalda 10). OBS: `node jang.mjs VIDEO_ID` → http://localhost:5174/ (`?demo=1` sinov, `?vertical=1`). Pages'da ovozlar `events.mjs` → `votes` dan keladi. Top 50 o'rniga qo'yish: `top50.html` ga saqlab, `jang.html` ni `index.html` ustiga nusxalash — sahifa 60 s ichida o'zi qayta yuklanadi.
- Jang donat qoidasi: xabarida davlat bor UZS donat shu davlatni ko'taradi (1 000 so'm = +10, `jang.html` → `PER_UZS`, `POINTS`). Raundning oxirgi 60 soniyasida ballar ×2; g'olib oynasida eng ko'p ball bergan odam (davlat qahramoni). Like maqsadi: har 50 likeda (`?likes=N`) 2 daqiqa ×2. Homiy banneri: `data/donat.json` → `promo` yoki ismi `@kanal` bo'lgan ≥`promoMin` donat (24 soat); efirda homiy tursa YouTube'da "pullik reklama" belgisi yoqilsin.
- `serve.mjs` — mahalliy server (`node serve.mjs` → http://localhost:5173/). `?demo=1` — soxta o'sish va soxta donatlar (efirga qo'ymang).
- `test/mock-api.mjs` — soxta API bilan `update.mjs` sinovi (`node test/mock-api.mjs`).
- `server/` — Ubuntu serverda 24/7 efir uchun skriptlar (hali sinalmagan, server yo'q).
- `.github/workflows/live.yml` — GitHub Pages: har ~10 daqiqada API'dan yangilab sahifani chiqaradi, `main`ga push bo'lganda ham ishlaydi.

Jonli sahifa: https://dostonbekikromov.github.io/Youtube-live-count/

## Ish tartibi (muhim)
1. Ish boshlashdan oldin `git pull --rebase --autostash`. Donat kuzatuvchisi `data/donations.json` ni, events kuzatuvchisi `live-events` tarmog'ini bot sifatida yangilaydi.
2. O'zgarishni mahalliy sinang (`node serve.mjs`, `?demo=1`; kartalarni `__showCard(i)` bilan ko'rish mumkin).
3. Egasi "GitHub'ga yukla/o'zing qil" degan: commit va push qilinadi. Serverdagi efir sahifani **GitHub Pages**dan oladi (git pull emas), shuning uchun `[skip ci]` **qo'ymang**, aks holda sayt yangilanmaydi. Pages yangilanishi kerak bo'lsa: `gh workflow run live.yml`.
4. Egasi bilan o'zbekcha gaplashing (kirill/rus raskladkada yozgan matnni ham o'zbekchaga o'giring).

## Maxfiylik, hech qachon omborga qo'ymang
- `YT_API_KEY`/`YT_EVENTS_KEY`, efir kaliti (stream key), Taps vidjet tokeni. Ular faqat mahalliy `.env` (gitignore) va GitHub Secrets'da. Namuna: `.env.example`.
- `data/live.json` git'ga kirmaydi.
- Bu ombor ommaviy (public).

## Arxitektura (qisqacha)
- Server: Chrome kiosk + ffmpeg sahifani Pages'dan ochadi. Sahifa o'zi yangilanadi (`?r=` bilan qayta navigatsiya).
- Donat: uy kompyuteridagi `donations.mjs` (Taps WebSocket) → `data/donations.json` → push + `live.yml`. Faqat `countFrom` (UTC) dan keyingilari sanaladi.
- Efir hodisalari: `events.mjs` (YouTube API: like, tomoshabin, chat) → `live-events` tarmog'i → sahifa `raw.githubusercontent.com` dan o'qiydi.
- Kuzatuvchilar faqat BITTA kompyuterda ishlaydi (hozir uy). `local/vazifa-yaratish.ps1` — qo'riqchi vazifa. Ishxonada ularni yoqmang (README: "Ikkinchi kompyuterda ishlash").
- Yangi e'lon kartalari: `statCards` massivi + `statOrder` (index.html). Matn qisqa: sarlavha, bitta katta qiymat, bitta qator.
- Telefon uchun matn kamida ~18 px; og'ir CSS filtrlar (blur) ishlatmang (serverda kadr tushadi).

## Eslatmalar
- YouTube API 1000 dan katta sonlarni 3 ta muhim raqamgacha yaxlitlaydi; sahifa o'sish tezligini (`rate`) baholab raqamlarni silliq o'stiradi. Bu taxminiy jonli ko'rinish.
- Kichik sozlamalar (`data/*.json`) github.com'da to'g'ridan-to'g'ri o'zgartirilishi mumkin; keyin `git pull` qiling.
