import fs from 'node:fs';
const l = JSON.parse(fs.readFileSync('../data/live.json', 'utf8'));
const top = l.channels.slice(0, 16);
const av = (c, i) => `<div class="a r${i < 3 ? i + 1 : ''}"><img src="${c.avatar.replace(/=s\d+/, '=s240')}"><b>${i + 1}</b></div>`;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1280px;height:720px;overflow:hidden;font-family:'Segoe UI',Arial,sans-serif;color:#fff;position:relative;
 background:radial-gradient(ellipse at 78% 45%,#10543d 0,transparent 58%),radial-gradient(ellipse at 10% 100%,#5a0f1c 0,transparent 50%),linear-gradient(135deg,#040a1c,#0a1633 60%,#040a1c)}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:48px 48px}
.live{position:absolute;left:46px;top:38px;background:#e5162b;border-radius:14px;padding:8px 24px 8px 18px;font-size:34px;font-weight:900;letter-spacing:2px;display:flex;align-items:center;gap:12px;box-shadow:0 0 36px rgba(229,22,43,.7)}
.live i{width:18px;height:18px;border-radius:50%;background:#fff}
.t{position:absolute;left:46px;top:106px;width:590px}
.t1{white-space:nowrap;font-size:166px;font-weight:900;line-height:.9;letter-spacing:-4px;background:linear-gradient(180deg,#fff 15%,#ffe27a 55%,#ffb400);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 8px 30px rgba(255,180,0,.45))}
.t2{font-size:46px;font-weight:900;line-height:1.05;margin-top:10px;color:#fff;letter-spacing:1px}
.t2 span{color:#3ddc84}
.t3{font-size:25px;font-weight:700;margin-top:12px;color:#c9d6ff}
.ph{position:absolute;left:46px;bottom:40px;display:flex;align-items:center;gap:18px}
.btn{background:#ff0033;border-radius:16px;padding:14px 30px;font-size:44px;font-weight:900;letter-spacing:1px;box-shadow:0 0 40px rgba(255,0,51,.65);display:flex;align-items:center;gap:12px}
.bell{width:76px;height:76px;border-radius:50%;background:#fff;color:#111;font-size:44px;display:grid;place-items:center;box-shadow:0 0 30px rgba(255,255,255,.5)}
.pl{position:absolute;right:34px;top:44px;width:600px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px 14px}
.a{position:relative;aspect-ratio:1;border-radius:50%;border:5px solid rgba(255,255,255,.35);overflow:visible;background:#222}
.a img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.a b{position:absolute;left:-6px;top:-6px;min-width:40px;height:40px;border-radius:20px;background:#0b1a3a;border:3px solid #3ddc84;font-size:24px;display:grid;place-items:center;padding:0 6px}
.r1{border-color:#ffd60a;box-shadow:0 0 36px rgba(255,214,10,.8)}.r2{border-color:#e6e9f0;box-shadow:0 0 28px rgba(230,233,240,.6)}.r3{border-color:#ff9d4d;box-shadow:0 0 28px rgba(255,157,77,.6)}
.r1 b{background:#ffd60a;color:#111;border-color:#fff}.r2 b{background:#e6e9f0;color:#111}.r3 b{background:#ff9d4d;color:#111}
.more{position:absolute;right:34px;bottom:34px;width:600px;text-align:center;font-size:30px;font-weight:900;color:#ffd60a;letter-spacing:2px;text-shadow:0 0 20px rgba(255,214,10,.4)}
</style></head><body><div class="grid"></div>
<div class="live"><i></i>LIVE 24/7</div>
<div class="t"><div class="t1">TOP 50</div><div class="t2">MOST SUBSCRIBED<br><span>YOUTUBE CHANNELS</span></div><div class="t3">Live subscriber race · Jonli poyga</div></div>
<div class="ph"><div class="btn">▶ SUBSCRIBE</div><div class="bell">🔔</div></div>
<div class="pl">${top.map(av).join('')}</div>
<div class="more">+ 34 MORE · WATCH THE RACE LIVE</div>
</body></html>`;
fs.writeFileSync('muqova.html', html);
