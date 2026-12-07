// Taps "So'nggi donatlar" vidjetidan donatlarni oladi va data/donations.json ga yig'adi (yangisi birinchi).
// GitHub Actions ("Donatlar" workflow) ishga tushiradi; token faqat Secret'da (TAPS_TOKEN), omborga yozilmaydi.
//   TAPS_TOKEN  — vidjet tokeni (pro.taps.so/w/statistics?token=...)
//   LISTEN_MIN  — necha daqiqa ulanib turadi (default 13)
//   GIT_PUSH=1  — o'zgarish bo'lsa darhol commit + push qiladi (Actions'da)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(root, 'data', 'donations.json');
// Token: muhit o'zgaruvchisi yoki mahalliy .env (git'ga kirmaydi) ichidagi TAPS_TOKEN=...
let token = process.env.TAPS_TOKEN;
if (!token) {
  try { token = fs.readFileSync(path.join(root, '.env'), 'utf8').match(/^\s*TAPS_TOKEN\s*=\s*(\S+)/m)?.[1]; } catch {}
}
if (!token) { console.error("TAPS_TOKEN topilmadi (muhit o'zgaruvchisi yoki .env)"); process.exit(1); }
const deadline = Date.now() + (Number(process.env.LISTEN_MIN) || 13) * 60000;
const RS = '\x1e';

let store = { updated: null, items: [] };
try { store = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
const byId = new Map((store.items || []).map(i => [i.id, i]));
let fileExists = fs.existsSync(file);

const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'pipe' }).toString();
function save() {
  const items = [...byId.values()].sort((a, b) => String(b.time).localeCompare(String(a.time))).slice(0, 1000);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ updated: new Date().toISOString(), items }, null, 1) + '\n');
  fileExists = true;
  if (process.env.GIT_PUSH !== '1') return;
  try {
    git('add', 'data/donations.json');
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
      'commit', '-m', 'Donatlar yangilandi [skip ci]');
  } catch (e) { console.warn('commit xato:', String(e.message).split('\n')[0]); return; }
  for (let k = 1; k <= 4; k++) {
    try {
      git('pull', '--rebase', '--autostash', '-q'); git('push', '-q'); console.log('push OK');
      // Sayt (Pages) ham darhol yangilansin: GITHUB_TOKEN push'i workflow'ni o'zi ishga tushirmaydi
      if (process.env.GIT_PUSH === '1') {
        try { execFileSync('gh', ['workflow', 'run', 'live.yml'], { cwd: root, stdio: 'pipe' }); console.log('Pages yangilash buyrug\'i berildi'); }
        catch (e) { console.warn('live.yml ishga tushmadi:', String(e.message).split('\n')[0]); }
      }
      return;
    }
    catch (e) { console.warn('push urinish', k, 'xato'); }
  }
}

function onItems(items) {
  let added = 0;
  for (const it of items) {
    if (!it.donationId || byId.has(it.donationId)) continue;
    byId.set(it.donationId, {
      id: it.donationId,
      name: it.isAnonymous ? 'Anonim' : String(it.name || 'Anonim').slice(0, 40),
      anonymous: !!it.isAnonymous,
      amount: Number(it.amount) || 0,
      currency: it.currency || 'UZS',
      message: String(it.message || '').slice(0, 140),
      time: it.time || new Date().toISOString().slice(0, 19),
    });
    added++;
  }
  console.log('Taps yangilandi, yangi donat:', added);
  if (added || !fileExists) save();
}

function connect() {
  if (Date.now() >= deadline) { console.log('vaqt tugadi'); process.exit(0); }
  const ws = new WebSocket('wss://api.taps.so/widgets?token=' + encodeURIComponent(token));
  let ping, gotClose = false, openedAt = 0;
  ws.onopen = () => { openedAt = Date.now(); console.log('ulandi'); ws.send('{"protocol":"json","version":1}' + RS); ping = setInterval(() => ws.readyState === 1 && ws.send('{"type":6}' + RS), 15000); };
  ws.onmessage = ev => {
    for (const part of String(ev.data).split(RS).filter(Boolean)) {
      let m; try { m = JSON.parse(part); } catch { continue; }
      if (m.type === 7) { console.error('Taps yopdi:', JSON.stringify(m).slice(0, 300)); gotClose = true; try { ws.close(); } catch {} return; }
      if (m.type === 1 && m.target === 'statistics-refresh') onItems(m.arguments?.[0]?.items || []);
    }
  };
  ws.onerror = e => console.error('WebSocket xato', e?.message || '');
  ws.onclose = ev => { clearInterval(ping); console.log('yopildi', ev?.code, ev?.reason || ''); setTimeout(connect, gotClose ? 30000 : 5000); };
  setTimeout(() => { try { ws.close(); } catch {} }, Math.max(1000, deadline - Date.now()));
}
connect();
