// update.mjs ni soxta API bilan sinash:  node test/mock-api.mjs
// Soxta server 60 ta kanal qaytaradi (3 ta muhim raqamga yaxlitlab), so'ng update.mjs ni ikki marta ishga tushiradi.
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cand = JSON.parse(fs.readFileSync(path.join(root, 'data', 'candidates.json'), 'utf8'));
let tick = 0;
const round3 = n => { const d = Math.pow(10, String(n).length - 3); return Math.floor(n / d) * d; };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.get('key') !== 'TEST') { res.writeHead(403).end(JSON.stringify({ error: { message: 'bad key' } })); return; }
  const ids = u.searchParams.get('id').split(',');
  const items = ids.map(id => {
    const i = cand.indexOf(id);
    const real = (500e6 - i * 7e6) + tick * 2000 * (i % 5 + 1);
    return { id, snippet: { title: 'Kanal ' + i, thumbnails: { default: { url: 'about:blank' } } },
      statistics: { subscriberCount: String(round3(real)), hiddenSubscriberCount: false } };
  });
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ items }));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const live = path.join(root, 'data', 'live.json');
fs.rmSync(live, { force: true });
// spawnSync serverni bloklab qo'yadi, shuning uchun asinxron ishga tushiramiz
const spawnAsync = (key) => new Promise(resolve => {
  const p = spawn(process.execPath, [path.join(root, 'update.mjs')], { env: { ...process.env, YT_API_KEY: key, API_BASE: base } });
  let stdout = '', stderr = '';
  p.stdout.on('data', d => stdout += d); p.stderr.on('data', d => stderr += d);
  p.on('close', status => resolve({ status, stdout, stderr }));
});
const run = () => spawnAsync('TEST');
const a = await run(); console.log('1:', a.stdout.trim(), a.stderr.trim());
tick = 5000;
const b = await run(); console.log('2:', b.stdout.trim(), b.stderr.trim());
const out = JSON.parse(fs.readFileSync(live, 'utf8'));
console.log('kanal:', out.channels.length, '| birinchi:', out.channels[0].name, out.channels[0].subs, '| own:', !!out.own);
const bad = await spawnAsync('XATO');
console.log('xato kalit -> chiqish kodi:', bad.status, '| live.json saqlandi:', fs.existsSync(live));
fs.rmSync(live, { force: true });
server.close();
