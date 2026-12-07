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

// API: 50 tadan ketma-ket
const stats = {};
for (let i = 0; i < cand.length; i += 50) {
  const ids = cand.slice(i, i + 50).join(',');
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
for (const id of cand) {
  const it = stats[id];
  if (!it || it.statistics?.hiddenSubscriberCount) continue;
  const subs = Number(it.statistics.subscriberCount);
  const st = state[id] || (state[id] = { subs, t: now, rate: prev[id]?.rate || 0, anchored: false });
  if (subs !== st.subs) {
    changed++;
    if (st.anchored && subs > st.subs) {
      const r = (subs - st.subs) / ((now - st.t) / 1000);
      st.rate = st.rate ? st.rate * 0.5 + r * 0.5 : r;
    }
    st.subs = subs; st.t = now; st.anchored = true; // endi zinapoya chegarasida turibmiz
  }
  list.push({
    id, name: it.snippet?.title || id, subs,
    rate: Math.round((st.rate || 0) * 1000) / 1000,
    avatar: it.snippet?.thumbnails?.default?.url || prev[id]?.avatar,
  });
}
if (list.length < 10) { console.error(`Juda kam kanal qaytdi (${list.length}), yozilmadi`); process.exit(1); }

const out = {
  updated: new Date(now).toISOString(),
  source: 'YouTube Data API v3 (3 ta muhim raqamgacha yaxlitlangan)',
  own: seed.own,
  channels: list.sort((a, b) => b.subs - a.subs).slice(0, 50),
  state,
};
await fs.writeFile(liveFile + '.tmp', JSON.stringify(out, null, 2));
await fs.rename(liveFile + '.tmp', liveFile);
console.log(`Yangilandi: ${cand.length} nomzoddan TOP ${out.channels.length}, zinapoya o'zgargan: ${changed}`);
