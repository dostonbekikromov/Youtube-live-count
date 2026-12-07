// YouTube Data API v3 orqali data/channels.json ni yangilaydi.
// Ishlatish:  YT_API_KEY=... node update.mjs        (Windows: $env:YT_API_KEY='...'; node update.mjs)
// Har bir kanalda "ytid" (UC...) maydoni bo'lishi kerak. Kalit faqat muhit o'zgaruvchisida turadi.
// Eslatma: API 1000+ sonlarni 3 ta muhim raqamgacha yaxlitlaydi, "rate" esa o'zgarishlardan baholanadi.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(root, 'data', 'channels.json');
const stateFile = path.join(root, 'data', '.state.json'); // git'ga qo'shilmaydi
const key = process.env.YT_API_KEY;
if (!key) { console.error('YT_API_KEY o\'rnatilmagan'); process.exit(1); }

const liveFile = path.join(root, 'data', 'live.json'); // server yozadi, git'ga qo'shilmaydi
const data = JSON.parse(await fs.readFile(file, 'utf8')); // seed + own sozlamalari
const old = await fs.readFile(liveFile, 'utf8').then(JSON.parse, () => null);
if (old) data.channels = old.channels;
const state = await fs.readFile(stateFile, 'utf8').then(JSON.parse, () => ({}));
const now = Date.now();

// Nomzodlar (67 ta) ichidan eng kattalari TOP 50 ga tanlanadi.
const cand = JSON.parse(await fs.readFile(path.join(root, 'data', 'candidates.json'), 'utf8'));
const prev = Object.fromEntries(data.channels.map(c => [c.id, c]));
const withId = cand.map(id => ({ ytid: id, id, rate: prev[id]?.rate || 0, avatar: prev[id]?.avatar }));
const stats = {};
for (let i = 0; i < withId.length; i += 50) {
  const ids = withId.slice(i, i + 50).map(c => c.ytid).join(',');
  const res = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&id=${ids}&key=${key}`);
  if (!res.ok) { console.error('API xatosi', res.status, (await res.text()).slice(0, 200)); process.exit(1); }
  for (const it of (await res.json()).items || []) stats[it.id] = it;
}

let changed = 0;
for (const c of withId) {
  const it = stats[c.ytid];
  if (!it || it.statistics.hiddenSubscriberCount) continue;
  const subs = Number(it.statistics.subscriberCount);
  const st = state[c.ytid];
  if (!st) state[c.ytid] = { subs, t: now, rate: c.rate || 0 };
  else if (subs !== st.subs) {
    const dt = (now - st.t) / 1000;
    if (dt >= 300) { // kamida 5 daqiqa: yaxlitlash sakrashidan sekundiga o'sishni baholash
      const r = Math.max(0, (subs - st.subs) / dt);
      st.rate = st.rate ? st.rate * 0.5 + r * 0.5 : r;
    }
    st.subs = subs; st.t = now; changed++;
  }
  c.subs = subs;
  c.rate = Math.round((state[c.ytid].rate || 0) * 1000) / 1000;
  c.name = it.snippet?.title || c.id;
  c.avatar = it.snippet?.thumbnails?.default?.url || c.avatar;
}
data.channels = withId.filter(c => c.name).sort((a, b) => b.subs - a.subs).slice(0, 50)
  .map(({ id, name, subs, rate, avatar }) => ({ id, name, subs, rate, avatar }));
data.updated = new Date(now).toISOString();
data.source = 'YouTube Data API v3 (3 ta muhim raqamgacha yaxlitlangan)';
await fs.writeFile(liveFile + '.tmp', JSON.stringify(data, null, 2));
await fs.rename(liveFile + '.tmp', liveFile);
await fs.writeFile(stateFile, JSON.stringify(state));
console.log(`Yangilandi: ${withId.length} nomzoddan TOP ${data.channels.length}, o'zgargan: ${changed}`);
