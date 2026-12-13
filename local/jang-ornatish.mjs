// Davlatlar jangi: yangi kompyuterda bir martalik o'rnatish (OBS profili, sahnasi va .env).
// Kalit va parollar bu yerda YO'Q: ularni o'zingiz kiritasiz. Mavjud fayllarga tegilmaydi.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const say = t => console.log(t);
if (Number(process.versions.node.split('.')[0]) < 20) { say('Node.js 20 yoki yangirogi kerak: https://nodejs.org'); process.exit(1); }

const create = (file, text) => {
  if (fs.existsSync(file)) return say('  bor, tegilmadi: ' + file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  say('  yaratildi: ' + file);
};

const obs = path.join(process.env.APPDATA || '', 'obs-studio');
if (!fs.existsSync(obs)) say('OBS topilmadi. OBS Studio ornating, bir marta ochib yoping va bu faylni qayta ishga tushiring.');
else {
  let running = false;
  try { running = /obs64\.exe/i.test(execFileSync('tasklist', { encoding: 'utf8' })); } catch {}
  if (running) { say('OBS ochiq. Uni yoping va qayta ishga tushiring.'); process.exit(1); }
  let nvidia = false;
  try { execFileSync('nvidia-smi', ['-L'], { stdio: 'ignore' }); nvidia = true; } catch {}

  say('OBS profili va sahnasi:');
  create(path.join(obs, 'basic', 'profiles', 'Davlatlar_jangi', 'basic.ini'), [
    '[General]', 'Name=Davlatlar jangi', '',
    '[Output]', 'Mode=Simple', '',
    '[SimpleOutput]', 'VBitrate=3000', 'ABitrate=160', 'StreamEncoder=' + (nvidia ? 'nvenc' : 'x264'), 'Preset=veryfast', '',
    '[Video]', 'BaseCX=1920', 'BaseCY=1080', 'OutputCX=1280', 'OutputCY=720', 'FPSType=0', 'FPSCommon=30', ''].join('\r\n'));

  const music = path.join(root, 'audio', 'music.wav').replace(/\\/g, '/');
  const src = (id, name, settings) => ({ id, versioned_id: id, name, uuid: randomUUID(), enabled: true, muted: false, volume: 1, mixers: 255, settings });
  const web = src('browser_source', 'Davlatlar jangi', { url: 'http://localhost:5174/', width: 1920, height: 1080, reroute_audio: true });
  const song = src('ffmpeg_source', 'Musiqa', { local_file: music, looping: true });
  const items = [web, song].map((s, i) => ({ name: s.name, source_uuid: s.uuid, id: i + 1, visible: true, locked: false, rot: 0, align: 5, bounds_type: 0, pos: { x: 0, y: 0 }, scale: { x: 1, y: 1 } }));
  const scene = { ...src('scene', 'Jang', { id_counter: 2, items }), mixers: 0 };
  create(path.join(obs, 'basic', 'scenes', 'Davlatlar_jangi.json'), JSON.stringify({
    name: 'Davlatlar jangi', current_scene: 'Jang', current_program_scene: 'Jang',
    scene_order: [{ name: 'Jang' }], sources: [web, song, scene], resolution: { x: 1920, y: 1080 },
  }, null, 2));
}

say('Kalit fayli:');
const envFile = path.join(root, '.env');
create(envFile, '# Faqat shu kompyuterda qoladi, git ga kirmaydi.\r\n# Ishxona uchun alohida Google loyihasidan kalit olsangiz, kvota Top 50 bilan boshqa-boshqa boladi.\r\nJANG_API_KEY=\r\n');
if (!/^\s*(JANG|YT)_API_KEY\s*=\s*\S/m.test(fs.readFileSync(envFile, 'utf8'))) {
  say('  .env ochiladi: JANG_API_KEY= dan keyin kalitni yozib saqlang.');
  if (process.platform === 'win32' && !process.env.JANG_NO_EDITOR) spawn('notepad', [envFile], { detached: true, stdio: 'ignore' }).unref();
}

say(`
Keyin:
  1. OBS oching: "Профиль" -> Davlatlar jangi, "Коллекция сцен" -> Davlatlar jangi.
  2. OBS Настройки -> Трансляция -> YouTube akkauntini ulang (bir marta).
  3. local\\JANG-BOSHLASH.bat ni ishga tushiring, so'ng OBS da efirni boshlang.`);
