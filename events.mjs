// Efir hodisalari: like soni va chatga yozganlar ismi -> GitHub'dagi "live-events" tarmog'iga events.json yoziladi.
// Sahifa uni GitHub API orqali o'qiydi (Pages qayta chiqarilishi shart emas).
// Kerak: .env ichida YT_API_KEY, gh (GitHub'ga kirilgan). Kalit omborga yozilmaydi.
//   VIDEO_ID     — efir video ID (default Q-_LlDZ6pMg)
//   POLL_SEC     — like so'rovi oralig'i, default 30 (videos.list = 1 birlik)
//   CHAT_SEC     — chat so'rovi oralig'i, default 60 (liveChat = 5 birlik; kuniga ~10 000 kvota)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './jang-countries.js';
import { scrapeChat } from './chat-scrape.mjs';
import { tick, record } from './jang-quiz.js';
import { cleanText } from './chat-filter.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const env = k => process.env[k] || (() => { try { return fs.readFileSync(path.join(root, '.env'), 'utf8').match(new RegExp('^\\s*' + k + '\\s*=\\s*(\\S+)', 'm'))?.[1]; } catch {} })();
const KEY = env('YT_EVENTS_KEY') || env('YT_API_KEY'), VID = env('VIDEO_ID') || 'Q-_LlDZ6pMg';
const POLL = Math.max(30, Number(env('POLL_SEC')) || 30) * 1000;
const CHAT_MS = Math.max(30, Number(env('CHAT_SEC')) || 60) * 1000;   // chat jim bo'lganda
const FAST_MS = Math.max(5, Number(env('FAST_SEC')) || 10) * 1000;    // ovoz kelib turganda (kechikishni kamaytiradi)
const BUDGET = Number(env('EVENTS_BUDGET')) || 8500;                  // kvota birligi / 24 soat (limit 10 000, qolgani Pages uchun)
let spent = 0, spentSince = Date.now(), lastVoteAt = 0, lastVid = 0;
const REPO = 'dostonbekikromov/Youtube-live-count', BRANCH = 'live-events', FILE = 'events.json';
if (!KEY) { console.error('YT_API_KEY topilmadi (.env)'); process.exit(1); }

const gh = (args, input) => execFileSync('gh', args, { cwd: root, input, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
const api = async (p, q) => { spent += p === 'liveChat/messages' ? 5 : 1; const r = await fetch('https://www.googleapis.com/youtube/v3/' + p + '?' + new URLSearchParams({ ...q, key: KEY })); const j = await r.json(); if (!r.ok) throw new Error(p + ' ' + r.status + ' ' + (j.error?.errors?.[0]?.reason || '')); return j; };

let chatIdNow = null;
// CHAT_SOURCE=scrape: chatni kalitsiz (kvotasiz, tez) o'qiydi; ishlamasa rasmiy API'ga o'zi qaytadi.
const SCRAPE = env('CHAT_SOURCE') === 'scrape';
let scrapeAlive = false;
function onScraped(m) {
  if (m.owner) return;
  state.chat.push({ id: m.id, name: String(m.name || '').slice(0, 30), sub: false, text: cleanText(m.text) });
  authors.set(m.id, m.channelId); if (authors.size > 500) authors.delete(authors.keys().next().value);
  state.chat = state.chat.slice(-30);
  const cc = globalThis.JANG.detect(m.text), at = m.at || Date.now();
  if (cc && at - (lastVote.get(m.channelId) || 0) >= 3000) {
    lastVote.set(m.channelId, at); lastVoteAt = Date.now(); recordVote(cc, m.name);
    console.log(new Date().toISOString(), 'scrape ovoz:', cc, m.name);
  }
}
let state = { updated: null, likes: null, viewers: null, startedAt: null, chat: [], votes: [], voteNo: 0 };
const authors = new Map();
// moderator o'chirgan xabar (yoki bloklangan odam) efirdan ham olinadi
function onDeleted({ id, author }) {
  state.chat = state.chat.filter(c => c.id !== id && (!author || authors.get(c.id) !== author));
}
// Ballar, bayroq viktorinasi va kun chempioni hisobi jang-quiz.js da
const recordVote = (cc, who) => record(state, cc, who);
let lastChat = 0, sha = null, pageToken = null, firstChat = true, lastPub = 0, lastKey = '';
const seen = new Set();
const lastVote = new Map();   // Davlatlar jangi: bitta odam 3 soniyada 1 ovoz

async function ensureBranch() {
  try { const o = JSON.parse(gh(['api', `repos/${REPO}/contents/${FILE}?ref=${BRANCH}`])); sha = o.sha; state = { ...state, ...JSON.parse(Buffer.from(o.content, 'base64').toString()) }; for (const c of state.chat || []) seen.add(c.id); if (!state.score) { state.score = {}; state.fans = {}; for (const x of state.votes || []) { state.score[x.cc] = (state.score[x.cc] || 0) + 1; if (x.name) { const f = state.fans['~' + x.name]; state.fans['~' + x.name] = { n: (f?.n || 0) + 1, cc: x.cc }; } } } return; }
  catch (e) { if (!/404|Not Found|No commit found|No ref/i.test(String(e.stderr || e.message))) throw e; }
  const main = JSON.parse(gh(['api', `repos/${REPO}/git/ref/heads/main`])).object.sha;
  try { gh(['api', '-X', 'POST', `repos/${REPO}/git/refs`, '-f', `ref=refs/heads/${BRANCH}`, '-f', `sha=${main}`]); } catch {}
  sha = null;
}
function publish() {
  state.updated = new Date().toISOString();
  const body = { message: 'events', branch: BRANCH, content: Buffer.from(JSON.stringify(state)).toString('base64') };
  if (sha) body.sha = sha;
  const out = JSON.parse(gh(['api', '-X', 'PUT', `repos/${REPO}/contents/${FILE}`, '--input', '-'], JSON.stringify(body)));
  sha = out.content.sha; lastPub = Date.now();
}

async function step() {
  if (Date.now() - spentSince > 24 * 3600000) { spent = 0; spentSince = Date.now(); }
  const over = spent >= BUDGET;
  // like/tomoshabin va chat ID: kamida POLL da bir marta (1 birlik), chat ID esda saqlanadi
  if (!lastVid || Date.now() - lastVid >= (over ? 180000 : POLL)) {
    const v = (await api('videos', { part: 'statistics,liveStreamingDetails', id: VID })).items?.[0];
    if (!v) throw new Error('video topilmadi (private bo\'lishi mumkin)');
    lastVid = Date.now();
    state.likes = Number(v.statistics?.likeCount ?? 0);
    state.viewers = Number(v.liveStreamingDetails?.concurrentViewers ?? 0);
    state.startedAt = v.liveStreamingDetails?.actualStartTime || state.startedAt;
    // har 50 like'da 2 daqiqa ×2 (sahifadagi LIKE GOAL bilan bir xil)
    const lvl = Math.floor(state.likes / 50);
    if (state.likeLevel != null && lvl > state.likeLevel) state.boostUntil = Date.now() + 120000;
    state.likeLevel = Math.max(state.likeLevel ?? lvl, lvl);
    chatIdNow = v.liveStreamingDetails?.activeLiveChatId || null;
  }
  let fresh = 0;
  const chatId = chatIdNow;
  const wantMs = over ? 180000 : Date.now() - lastVoteAt < 180000 ? FAST_MS : CHAT_MS;
  if (chatId && !scrapeAlive && Date.now() - lastChat >= wantMs) {
    lastChat = Date.now();
    const j = await api('liveChat/messages', { liveChatId: chatId, part: 'snippet,authorDetails', maxResults: '200', ...(pageToken ? { pageToken } : {}) });
    pageToken = j.nextPageToken;
    for (const m of j.items || []) {
      if (seen.has(m.id)) continue; seen.add(m.id);
      const a = m.authorDetails || {};
      if ((firstChat && !(Date.parse(m.snippet?.publishedAt) > since)) || m.snippet?.type !== 'textMessageEvent' || a.isChatOwner) continue;   // avval ko'rilgan davrdagi xabarlar va egasi o'tkazib yuboriladi
      state.chat.push({ id: m.id, name: String(a.displayName || '').slice(0, 30), sub: !!a.isChatSponsor, text: cleanText(m.snippet.displayMessage) });
      fresh++;
      const cc = globalThis.JANG.detect(m.snippet.displayMessage), at = Date.parse(m.snippet.publishedAt) || Date.now();
      if (cc && at - (lastVote.get(a.channelId) || 0) >= 3000) { lastVote.set(a.channelId, at); lastVoteAt = Date.now(); recordVote(cc, a.displayName); }
    }
    firstChat = false;
    state.chat = state.chat.slice(-30);
  }
  tick(state);
  const key = state.quiz.id + '|' + (state.quiz.winner?.name || '') + '|' + state.likes + '|' + state.startedAt + '|' + state.voteNo + '|' + state.chat.map(c => c.id).join();
  if (key !== lastKey || Date.now() - lastPub > 120000) { publish(); lastKey = key; console.log(new Date().toISOString(), 'yozildi: like', state.likes, 'yangi chat', fresh, 'tomoshabin', state.viewers); }
}

await ensureBranch();
// kuzatuvchi o'chiq paytda yozilgan xabarlar ham sanaladi: oxirgi yozilgan vaqtdan keyingilari
const since = Date.parse(state.updated) || Infinity;
if (SCRAPE) scrapeChat(VID, onScraped, t => { console.log(new Date().toISOString(), 'scrape:', t); scrapeAlive = t === 'connected' ? true : /^error/.test(t) ? false : scrapeAlive; }, undefined, onDeleted);
console.log('events kuzatuvchi boshlandi, video', VID, 'har', POLL / 1000, 's');
while (true) {
  try { await step(); } catch (e) { console.warn(new Date().toISOString(), 'xato:', String(e.message).split('\n')[0]); }
  await new Promise(r => setTimeout(r, 3000));
}
