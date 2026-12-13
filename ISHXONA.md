# Ishxonada davom ettirish (tezkor boshlash)

Hammasi GitHub'da. Ishxonada kuzatuvchilarni (donat/events) YOQMANG, ular uy kompyuterida ishlaydi (uy kompyuteri yoniq turishi kerak).

## 1. Birinchi marta (bir martalik)
Kerak: Node.js 20+, git. `gh` ixtiyoriy (Pages'ni qo'lda yangilash uchun).
```
git clone https://github.com/dostonbekikromov/Youtube-live-count.git
cd Youtube-live-count
```
Keyingi kunlarda: `git pull --rebase --autostash` (botlar ham commit qiladi).

## Davlatlar jangi efiri (ishxonadan)
Kerak: Node.js 20+, git, OBS Studio (bir marta ochib yopilgan).

**Bir martalik**
1. `git clone https://github.com/dostonbekikromov/Youtube-live-count.git`
2. `local\JANG-ORNATISH.bat` ni ikki marta bosing: OBS profili, sahnasi va `.env` yaratiladi.
3. Ochilgan `.env` da `JANG_API_KEY=` dan keyin kalit yozing. Yaxshisi ishxona uchun yangi Google loyihasidan yangi kalit oling (YouTube Data API v3): kvota Top 50 bilan bo'linmaydi. Uydagi kalitni ko'chirsangiz, parol menejeri yoki USB orqali; chatga va GitHub'ga yozmang.
4. OBS'da profil va sahna to'plami "Davlatlar jangi" ni tanlang, Настройки → Трансляция da YouTube akkauntini ulang.

**Har safar**
1. `local\JANG-BOSHLASH.bat` (yangi kodni o'zi oladi), havolani hali bo'lmasa Enter.
2. OBS'da "Управлять трансляцией" → yangi efir (Unlisted yoki Public, "bolalar uchun emas") → boshlang.
3. Efir havolasini nusxalang, qora oynani yopib `JANG-BOSHLASH.bat` ni qayta oching va havolani qo'ying.
4. Tugagach efirni to'xtating va qora oynani yoping.

**Esda tuting**
- Jang efirini uyda va ishxonada bir vaqtda yoqmang (bitta kanalda ikkita bir xil efir bo'lib qoladi).
- Donat va events kuzatuvchilarini ishxonada yoqmang. Donatlar uy kompyuteridan GitHub orqali keladi (bir necha daqiqagacha kechikishi mumkin), shuning uchun uy kompyuteri yoniq tursin.
- Ishxona kompyuteridan boshqalar ham foydalansa, ishdan keyin OBS'da YouTube akkauntini uzing.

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
