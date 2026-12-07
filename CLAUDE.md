# Top 50 live — loyiha qo'llanmasi (Claude uchun)

Egasi bilan o'zbekcha gaplashing. Kanal: Simple Life (@simplelife_creative). Bu loyiha — "World's Biggest YouTube Channels – TOP 50 Live Subscriber Count" jonli efiri uchun bitta sahifali reyting.

## Tuzilma
- `index.html` — butun sahifa (1920×1080 sahna, oynaga moslashadi). Ma'lumot `data/live.json`dan, bo'lmasa `data/channels.json`dan o'qiladi.
- `update.mjs` — YouTube Data API v3 dan sonlarni oladi, `data/live.json` yozadi. `YT_API_KEY` muhit o'zgaruvchisi kerak.
- `data/channels.json` — zaxira ro'yxat va `own` bo'limi (o'z kanal, maqsad, qo'llab-quvvatlash havolasi).
- `data/candidates.json` — nomzod kanallar (UC… ID).
- `data/donat.json` — donat maqsadi, bosqichlar, homiylar, homiy reklamasi.
- `serve.mjs` — mahalliy server (`node serve.mjs` → http://localhost:5173/). `?demo=1` — soxta o'sish va soxta donatlar (efirga qo'ymang).
- `test/mock-api.mjs` — soxta API bilan `update.mjs` sinovi (`node test/mock-api.mjs`).
- `server/` — Ubuntu serverda 24/7 efir uchun skriptlar (hali sinalmagan, server yo'q).
- `.github/workflows/live.yml` — GitHub Pages: har ~10 daqiqada API'dan yangilab sahifani chiqaradi, `main`ga push bo'lganda ham ishlaydi.

Jonli sahifa: https://dostonbekikromov.github.io/Youtube-live-count/

## Ish tartibi (muhim)
1. Ish boshlashdan oldin `git pull`.
2. O'zgarishni mahalliy qiling va sinang (`node serve.mjs`, kerak bo'lsa `?demo=1`).
3. `git commit` qiling, lekin **`git push` dan oldin egasidan ruxsat so'rang.** Push — ommaviy saytni o'zgartiradi.
4. Push'dan keyin Actions ishlab, sahifa 1–2 daqiqada yangilanadi.

## Maxfiylik — hech qachon omborga qo'ymang
- `YT_API_KEY` (GitHub repo secret'ida turadi), efir kaliti (stream key), Taps vidjet tokeni.
- Taps tokeni sahifa manziliga `?taps=TOKEN` ko'rinishida faqat serverda beriladi; ommaviy Pages manzilida ishlatmang.
- `data/live.json` git'ga kirmaydi (`.gitignore`), uni qo'lda qo'shmang.
- Bu ombor ommaviy (public): yozgan hamma narsa hammaga ko'rinadi.

## Eslatmalar
- YouTube API 1000 dan katta sonlarni 3 ta muhim raqamgacha yaxlitlaydi; sahifa o'sish tezligini (`rate`) baholab raqamlarni silliq o'stiradi. Bu taxminiy jonli ko'rinish.
- Kichik sozlamalar (`data/*.json`) github.com'da to'g'ridan-to'g'ri o'zgartirilishi mumkin; keyin `git pull` qiling.
- Oxirgi ma'lum holat: GitHub Pages ishlayapti, API kalit secret sifatida qo'shilgan, server hali yo'q.
