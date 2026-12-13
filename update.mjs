// YouTube Data API v3 orqali data/live.json ni yangilaydi (kanal sonlari, TOP 50, o'sish tezligi).
// Ishlatish:  YT_API_KEY=... node update.mjs        (Windows: $env:YT_API_KEY='...'; node update.mjs)
// Kalit faqat muhit o'zgaruvchisida turadi, hech qayerga yozilmaydi.
// Ixtiyoriy muhit o'zgaruvchilari:
//   PRIOR_URL  — oldingi live.json manzili (GitHub Pages'da holatni saqlab qolish uchun)
//   API_BASE   — API manzili (sinov uchun soxta server)
//
// Eslatma: API 1000+ sonlarni 3 ta muhim raqamgacha PASTGA yaxlitlaydi (masalan 529 437 990 -> 529 000 000).
// Natija "zinapoya" bo'lib o'zgaradi. Zinapoya o'zgargan ikki lahza orasidagi vaqtdan sekundiga o'sish
// tezligi (rate) baholanadi: rate = farq / o'tgan vaqt. Birinchi o'zgarish faqat boshlang'ich nuqta bo'ladi.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, 'data');
const liveFile = path.join(dataDir, 'live.json'); // hosil bo'ladi, git'ga qo'shilmaydi
const key = process.env.YT_API_KEY;
if (!key) { console.error("YT_API_KEY o'rnatilmagan"); process.exit(1); }
const API = process.env.API_BASE || 'https://www.googleapis.com/youtube/v3';

const readJson = async f => JSON.parse(await fs.readFile(f, 'utf8'));
const seed = await readJson(path.join(dataDir, 'channels.json')); // own sozlamalari + zaxira ro'yxat
const cand = await readJson(path.join(dataDir, 'candidates.json')); // nomzod UC... ID'lar

// Oldingi holat: mahalliy live.json, bo'lmasa PRIOR_URL
let old = await readJson(liveFile).catch(() => null);
if (!old && process.env.PRIOR_URL) {
  try { const r = await fetch(process.env.PRIOR_URL, { cache: 'no-store' }); if (r.ok) old = await r.json(); }
  catch (e) { console.warn('PRIOR_URL o\'qilmadi:', e.message); }
}
const state = old?.state || {};
const prev = Object.fromEntries((old?.channels || seed.channels || []).map(c => [c.id, c]));
const now = Date.now();
// Boshlang'ich (taxminiy) o'sish tezligi: kuniga nechta obunachi. O'lchangan tezlik paydo bo'lguncha ishlatiladi.
const priors = await readJson(path.join(dataDir, 'rates.json')).catch(() => ({}));
// API 1000+ sonni 3 ta muhim raqamgacha pastga yaxlitlaydi: bitta "zinapoya" balandligi
const stepOf = n => n < 1000 ? 1 : Math.pow(10, String(Math.floor(n)).length - 3);

// API: 50 tadan ketma-ket (o'z kanalimiz ham shu so'rovga qo'shiladi)
const ownId = seed.own?.id;
const allIds = ownId ? [...cand, ownId] : cand;
const stats = {};
for (let i = 0; i < allIds.length; i += 50) {
  const ids = allIds.slice(i, i + 50).join(',');
  const res = await fetch(`${API}/channels?part=statistics,snippet&id=${ids}&key=${key}`);
  if (!res.ok) {
    // Xato matnida kalit bo'lmasligi uchun faqat kod va qisqa xabar
    let msg = ''; try { msg = (await res.json()).error?.message || ''; } catch {}
    console.error('API xatosi', res.status, msg.slice(0, 160)); process.exit(1);
  }
  for (const it of (await res.json()).items || []) stats[it.id] = it;
}

let changed = 0;
const list = [];
// Bitta kanal uchun: holatni yangilaydi va hozirgi TAXMINIY haqiqiy sonni (est) hamda tezlikni qaytaradi.
// est = zinapoya o'zgargan paytdagi son + tezlik * o'tgan vaqt (keyingi zinapoyadan oshmaydi).
function track(id, subs) {
  const step = stepOf(subs);
  const st = state[id] || (state[id] = { subs, t: now, rate: prev[id]?.rate || 0, anchored: false });
  // Haqiqatga to'g'ri kelmaydigan tezlik chegarasi: kuzatilgan taxminning 5 baravari, kamida 300 000/kun.
  const cap = Math.max((priors[id] || 0) * 5, 300000) / 86400;
  if (st.rate > cap) st.rate = 0;                          // oldin noto'g'ri saqlangan qiymatni tozalaydi
  if (subs !== st.subs) {
    changed++;
    // API ba'zan ikki qiymat orasida "sakraydi" (83.9M <-> 84.0M). Faqat yangi eng yuqori qiymat o'sish hisoblanadi.
    const hi = st.hi ?? st.subs, up = subs > hi;
    if (up && st.anchored) {
      const r = (subs - st.subs) / ((now - st.t) / 1000);
      if (r <= cap) st.rate = st.rate ? st.rate * 0.5 + r * 0.5 : r;
    }
    st.hi = Math.max(hi, subs);
    st.subs = subs; st.t = now; st.anchored = up;          // yangi cho'qqida — zinapoya chegarasida turibmiz
  }
  const prior = (priors[id] || 0) / 86400;                // kuniga -> soniyasiga
  const rate = st.rate > 0 ? st.rate : prior;
  // Zinapoya aniq chegarada turgan bo'lsa (anchored) — son subs ga teng; bo'lmasa — zinapoya o'rtasi
  const v0 = st.anchored ? st.subs : st.subs + step / 2;
  const est = Math.min(v0 + rate * Math.max(0, now - st.t) / 1000, st.subs + step - 1);
  return { est: Math.round(est), rate: Math.round(rate * 1000) / 1000 };
}
for (const id of cand) {
  const it = stats[id];
  if (!it || it.statistics?.hiddenSubscriberCount) continue;
  const subs = Number(it.statistics.subscriberCount);
  const { est, rate } = track(id, subs);
  list.push({
    id, name: it.snippet?.title || id, subs: est, api: subs, rate,
    avatar: it.snippet?.thumbnails?.default?.url || prev[id]?.avatar,
  });
}
if (list.length < 10) { console.error(`Juda kam kanal qaytdi (${list.length}), yozilmadi`); process.exit(1); }

// O'z kanal: API'dan jonli son (kanal kichik — son deyarli aniq)
const own = { ...seed.own };
const oi = ownId && stats[ownId];
if (oi && !oi.statistics?.hiddenSubscriberCount) {
  const t = track(ownId, Number(oi.statistics.subscriberCount));
  own.subs = t.est; own.rate = t.rate;
  own.name = own.name || oi.snippet?.title;
  const th = oi.snippet?.thumbnails;
  own.avatar = th?.medium?.url || th?.default?.url || own.avatar;   // kanal logotipi
}

const out = {
  updated: new Date(now).toISOString(),
  source: 'YouTube Data API v3 (3 ta muhim raqamgacha yaxlitlangan; oraliq qiymatlar taxminiy)',
  own,
  channels: list.sort((a, b) => b.subs - a.subs).slice(0, 50),
  state,
};
await fs.writeFile(liveFile + '.tmp', JSON.stringify(out, null, 2));
await fs.rename(liveFile + '.tmp', liveFile);
console.log(`Yangilandi: ${cand.length} nomzoddan TOP ${out.channels.length}, zinapoya o'zgargan: ${changed}`);
