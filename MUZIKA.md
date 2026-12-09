# Efir fon musiqasini almashtirish (serversiz)

Musiqa GitHub'dan olinadi. Serverga kirish shart emas. Efir **uzilmaydi**.

## Yangi musiqa qo'shish
1. Musiqani yarating (Suno, Udio va h.k.) va **mp3** qilib yuklab oling (taxminan 3–8 MB).
2. GitHub'da repo -> `audio` papkasi -> **Add file -> Upload files** -> faylni tashlang -> **Commit changes**.
3. `audio/playlist.json` ni oching (qalam belgisi) va yangi nomni `tracks` ichiga yozing:
   ```json
   {
     "volume": 0.5,
     "shuffle": true,
     "tracks": ["music.wav", "chill-1.mp3", "chill-2.mp3"]
   }
   ```
   - `volume`: 0.3 sekin, 0.5 o'rtacha, 0.8 baland.
   - `shuffle`: `true` bo'lsa treklar aralash, `false` bo'lsa ketma-ket.
   - Fayl nomida bo'sh joy va maxsus belgilar bo'lmasin (`chill-1.mp3` yaxshi, `Mening musiqam (1).mp3` yomon).
4. Saqlang (Commit). Avtomatik tekshiruv o'tadi. Agar fayl nomi xato bo'lsa, tekshiruv qizil bo'ladi va xato efirga tushmaydi.

## Qancha vaqtda almashadi
Taxminan 2–3 daqiqada fayl serverga tushadi. Joriy trek tugagach (bir necha daqiqa) keyingisi yangi ro'yxatdan olinadi.

## Muhim
- **Huquq:** faqat o'zingiz yaratgan yoki litsenziyasi monetizatsiyaga ruxsat beradigan musiqani qo'ying (masalan, Suno'ning pullik rejasida yaratilgan, YouTube Audio Library, CC0). Boshqalarning qo'shig'ini qo'ymang: Content ID efirni yopishi yoki daromadni olishi mumkin.
- Bitta fayl 25 MB dan oshmasin (brauzerdan yuklash chegarasi).
- `tracks` bo'sh yoki ro'yxatdagi fayllar topilmasa, `audio/` papkadagi barcha musiqa ishlatiladi. Hech narsa topilmasa, jimlik.

## Bir martalik shart
Bu tizim ishlashi uchun serverda yangi `stream.sh` bir marta o'rnatilishi kerak (serverga kirishi bor odam):
```
cd /var/www/livecount/app && sudo -u livecount git pull
sudo install -m 755 /var/www/livecount/app/server/stream.sh /var/www/livecount/stream.sh
sudo systemctl restart livecount
```
Shundan keyin musiqani faqat GitHub orqali almashtirasiz.
