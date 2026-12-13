// Davlatlar jangi — OBS uchun mahalliy server: sahifani beradi va efir chatini o'qiydi.
//   node jang.mjs VIDEO_ID        (efir havolasidagi ID yoki to'liq havola)
//   node jang.mjs                 (chatsiz; sinov uchun http://localhost:5174/?demo=1)
// Kalit: .env ichida JANG_API_KEY (tavsiya) yoki YT_API_KEY.
// DIQQAT: chatni o'qish YouTube kvotasini sarflaydi (har so'rov ~5 birlik, kuniga ~10 000).
//   CHAT_SEC=15: ovoz kelib turganda; jim bo'lsa 20 s. Kunlik limit JANG_BUDGET (umumiy kalitda 2500), oshsa 3 daqiqada bir.
//   Top 50 efiri bilan bitta kalit ishlatilsa,
//   kvota ikkalasiga umumiy — uzoq efir uchun alohida Google loyihasidan JANG_API_KEY oling.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './jang-countries.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const env = k => process.env[k] || (() => { try { return fs.readFileSync(path.join(root, '.env'), 'utf8').match(new RegExp('^\\s*' + k + '\\s*=\\s*(\\S+)', 'm'))?.[1]; } catch {} })();
const KEY = env('JANG_API_KEY') || env('YT_API_KEY');
const arg = process.argv[2] || env('JANG_VIDEO_ID') || '';
const VID = arg.match(/(?:v=|youtu\.be\/|\/live\/)([\w-]{11})/)?.[1] || arg;
const PORT = Number(env('JANG_PORT')) || 5174;
const CHAT_MS = Math.max(5, Number(env('CHAT_SEC')) || 15) * 1000;
// Umumiy kalitda (Top 50 bilan bitta) kvota tejaladi: chat jim bo'lsa sekin so'raladi, limitdan oshsa juda sekin.
const OWN_KEY = !!env('JANG_API_KEY');
const IDLE_MS = Math.max(CHAT_MS, 20000), OVER_MS = 180000;
const BUDGET = Number(env('JANG_BUDGET')) || (OWN_KEY ? 9000 : 2500);   // birlik / 24 soat
let spent = 0, spentSince = Date.now(), lastVoteAt = 0;
const over = () => { if (Date.now() - spentSince > 24 * 3600000) { spent = 0; spentSince = Date.now(); } return spent >= BUDGET; };
const COOLDOWN = 3000;           // bitta odam 3 soniyada 1 ovoz

const feed = [];                 // { n, cc, name }
let seq = 0;
const boot = Date.now();
const lastVote = new Map();
let status = VID ? 'ulanmoqda' : 'video ID berilmagan';
let likes = null;

const api = async (p, q) => {
  spent += p === 'liveChat/messages' ? 5 : 1;
  const r = await fetch('https://www.googleapis.com/youtube/v3/' + p + '?' + new URLSearchParams({ ...q, key: KEY }));
  const j = await r.json();
  if (!r.ok) throw new Error(p + ' ' + r.status + ' ' + (j.error?.errors?.[0]?.reason || ''));
  return j;
};

async function chatLoop() {
  let chatId = null, pageToken = null, first = true;
  for (;;) {
    let wait = CHAT_MS;
    try {
      if (!chatId) {
        const v = (await api('videos', { part: 'liveStreamingDetails', id: VID })).items?.[0];
        chatId = v?.liveStreamingDetails?.activeLiveChatId || null;
        if (!chatId) { status = 'jonli chat topilmadi (efir boshlanganmi?)'; wait = 30000; }
      }
      if (chatId) {
        const j = await api('liveChat/messages', { liveChatId: chatId, part: 'snippet,authorDetails', maxResults: '500', ...(pageToken ? { pageToken } : {}) });
        pageToken = j.nextPageToken;
        wait = Math.max(over() ? OVER_MS : Date.now() - lastVoteAt < 120000 ? CHAT_MS : IDLE_MS, j.pollingIntervalMillis || 0);
        let got = 0;
        for (const m of first ? [] : j.items || []) {
          if (m.snippet?.type !== 'textMessageEvent') continue;
          const a = m.authorDetails || {}, cc = globalThis.JANG.detect(m.snippet.displayMessage);
          if (!cc) continue;
          const at = Date.parse(m.snippet.publishedAt) || Date.now();
          if (at - (lastVote.get(a.channelId) || 0) < COOLDOWN) { feed.push({ n: ++seq, cc, name: String(a.displayName || '').slice(0, 24), cool: 1 }); continue; }
          lastVote.set(a.channelId, at);
          feed.push({ n: ++seq, cc, name: String(a.displayName || '').slice(0, 24) });
          got++;
          lastVoteAt = Date.now();
        }
        first = false;
        if (feed.length > 1000) feed.splice(0, feed.length - 1000);
        status = over() ? 'kvota limiti: chat sekin o\'qilyapti' : 'chat ulandi';
        if (got) console.log(new Date().toLocaleTimeString(), '+' + got, 'ovoz');
      }
    } catch (e) {
      status = String(e.message);
      console.warn('xato:', status);
      wait = /quota/i.test(status) ? 600000 : 30000;
      if (/liveChatEnded|liveChatNotFound|pageToken/i.test(status)) { chatId = null; pageToken = null; first = true; }
    }
    await new Promise(r => setTimeout(r, wait));
  }
}

// Like soni (har so'rov 1 birlik kvota)
async function likeLoop() {
  for (;;) {
    try {
      const v = (await api('videos', { part: 'statistics', id: VID })).items?.[0];
      if (v) likes = Number(v.statistics?.likeCount ?? 0);
    } catch (e) { console.warn('like xato:', String(e.message)); }
    await new Promise(r => setTimeout(r, over() ? OVER_MS : 60000));
  }
}

const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const flagCache = new Map();
async function flagPng(cc) {
  if (!flagCache.has(cc)) {
    const r = await fetch(`https://flagcdn.com/w320/${cc}.png`);
    if (!r.ok) throw new Error('bayroq ' + r.status);
    flagCache.set(cc, Buffer.from(await r.arrayBuffer()));
  }
  return flagCache.get(cc);
}

// Donatlarni uy kompyuteridagi kuzatuvchi yozib GitHub'ga yuboradi: boshqa kompyuterda o'sha yerdan olinadi.
// Mahalliy fayl bilan solishtirib, yangirog'i beriladi.
const DON_URL = 'https://raw.githubusercontent.com/dostonbekikromov/Youtube-live-count/main/data/donations.json';
let donAt = 0, donRemote = null;
const newest = b => { try { return Math.max(0, ...JSON.parse(b).items.map(d => Date.parse(d.time + 'Z') || 0)); } catch { return -1; } };
async function donations() {
  if (Date.now() - donAt > 30000) {
    donAt = Date.now();
    try {
      const r = await fetch(DON_URL + '?t=' + donAt, { signal: AbortSignal.timeout(5000) });
      if (r.ok) donRemote = Buffer.from(await r.arrayBuffer());
    } catch {}
  }
  let local = null;
  try { local = fs.readFileSync(path.join(root, 'data/donations.json')); } catch {}
  return donRemote && newest(donRemote) > newest(local) ? donRemote : local;
}

// Faqat shu fayllar beriladi (.env va boshqalar ochilmaydi)
const ALLOWED = new Set(['jang.html', 'jang-countries.js', 'qr.js', 'data/channels.json', 'data/donations.json', 'data/donat.json']);

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let p = u.pathname.replace(/^\/+/, '') || 'jang.html';
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
  if (p === 'chat') {
    const after = Number(u.searchParams.get('after'));
    return send(200, types['.json'], JSON.stringify({ boot, seq, status, likes, items: Number.isFinite(after) ? feed.filter(x => x.n > after) : [] }));
  }
  // Bayroq rasmlari (flagcdn.com) xotirada keshlanadi
  const fm = p.match(/^flags\/([a-z]{2})\.png$/);
  if (fm) return flagPng(fm[1]).then(b => send(200, 'image/png', b), () => send(404, 'text/plain', 'topilmadi'));
  if (!ALLOWED.has(p)) return send(404, 'text/plain', 'topilmadi');
  if (p === 'data/donations.json') return donations().then(b => b ? send(200, types['.json'], b) : send(404, 'text/plain', 'topilmadi'));
  fs.readFile(path.join(root, p), (err, buf) => err ? send(404, 'text/plain', 'topilmadi') : send(200, types[path.extname(p)] || 'application/octet-stream', buf));
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Davlatlar jangi: http://localhost:${PORT}/   (sinov: http://localhost:${PORT}/?demo=1)`);
  if (VID && !KEY) console.error('API kalit topilmadi (.env: YT_API_KEY)');
  else if (VID) { chatLoop(); likeLoop(); }
});
