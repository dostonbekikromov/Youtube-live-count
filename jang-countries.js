// Davlatlar ro'yxati va chat matnidan davlatni aniqlash. Sahifa, jang.mjs va events.mjs birga ishlatadi.
(function (g) {
  // kod | ko'rinadigan nom | qabul qilinadigan yozuvlar (vergul bilan)
  const RAW = `
uz|Uzbekistan|uzbekistan,uzbekiston,uzbekuston,ozbekiston,o'zbekiston,uzb,uz,ozbek,o'zbek,uzbek,узбекистан,ўзбекистон,узб
kz|Kazakhstan|kazakhstan,kazakstan,qazaqstan,qozogiston,qozog'iston,kazakh,qozoq,kz,казахстан,қазақстан,қозоғистон
kg|Kyrgyzstan|kyrgyzstan,kirgizstan,qirgiziston,qirg'iziston,kyrgyz,kg,киргизия,кыргызстан,қирғизистон
tj|Tajikistan|tajikistan,tojikiston,tojik,tj,таджикистан,тоҷикистон,тожикистон
tm|Turkmenistan|turkmenistan,turkmaniston,turkmen,туркмения,туркменистан,туркманистон
ru|Russia|russia,rossiya,россия,russian,рф
tr|Turkey|turkey,turkiye,türkiye,turkiya,turk,tr,турция,туркия
az|Azerbaijan|azerbaijan,azerbaycan,ozarbayjon,azeri,az,азербайджан,озарбайжон
in|India|india,hindiston,hindustan,bharat,indian,индия,भारत,इंडिया,ҳиндистон
pk|Pakistan|pakistan,pokiston,pakistani,pk,пакистан,پاکستان,покистон
bd|Bangladesh|bangladesh,bangla,bd,бангладеш,বাংলাদেশ
np|Nepal|nepal,nepali,непал,नेपाल
lk|Sri Lanka|srilanka,sri lanka,shri-lanka,shri lanka
af|Afghanistan|afghanistan,afgoniston,afg'oniston,afghan,афганистан,افغانستان,афғонистон
ir|Iran|iran,eron,irani,иран,ایران,эрон
iq|Iraq|iraq,iroq,ирак,العراق
sa|Saudi Arabia|saudi,saudiarabia,saudi arabia,saudiya,ksa,السعودية,саудовская
ae|UAE|uae,dubai,baa,emirates,оаэ,الإمارات
eg|Egypt|egypt,misr,masr,египет,مصر,миср
ma|Morocco|morocco,maroc,marokash,марокко,المغرب
dz|Algeria|algeria,algerie,jazoir,алжир,الجزائر
ng|Nigeria|nigeria,nigeriya,naija,нигерия
za|South Africa|south africa,southafrica,юар,jar
ke|Kenya|kenya,keniya,кения
us|USA|usa,us,america,united states,amerika,aqsh,сша,америка,америка қўшма штатлари
ca|Canada|canada,kanada,канада
mx|Mexico|mexico,méxico,meksika,мексика
br|Brazil|brazil,brasil,braziliya,br,бразилия
ar|Argentina|argentina,аргентина
co|Colombia|colombia,kolumbiya,колумбия
pe|Peru|peru,перу
gb|UK|uk,england,britain,united kingdom,angliya,британия,англия,britaniya
de|Germany|germany,deutschland,germaniya,германия
fr|France|france,fransiya,франция
es|Spain|spain,españa,espana,ispaniya,испания
it|Italy|italy,italia,italiya,италия
pt|Portugal|portugal,portugaliya,португалия
pl|Poland|poland,polska,polsha,польша
ua|Ukraine|ukraine,ukraina,украина,україна
by|Belarus|belarus,беларусь,белоруссия
cn|China|china,xitoy,китай,中国,хитой
jp|Japan|japan,yaponiya,япония,日本
kr|South Korea|korea,koreya,south korea,корея,한국,жанубий корея
id|Indonesia|indonesia,indoneziya,индонезия
ph|Philippines|philippines,pilipinas,filippin,филиппины
vn|Vietnam|vietnam,viet nam,vyetnam,вьетнам
th|Thailand|thailand,tailand,таиланд,ไทย
my|Malaysia|malaysia,malayziya,малайзия
au|Australia|australia,avstraliya,австралия`;

  const list = RAW.trim().split('\n').map(l => { const [code, name, al] = l.split('|'); return { code, name, aliases: al.split(',') }; });
  const byCode = Object.fromEntries(list.map(c => [c.code, c]));
  const norm = s => String(s).toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/[^\p{L}\p{M}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const byAlias = new Map();
  for (const c of list) for (const a of [...c.aliases, c.name]) byAlias.set(norm(a), c.code);
  // Ekranda davlat yonida ko'rsatiladigan qisqa kodlar ham ishlashi shart. by, my, it, ma oddiy so'z bo'lgani uchun yo'q.
  for (const c of 'uz kz kg tj tm ru tr az in pk bd np af ir iq sa ae eg dz ng za ke us ca mx br ar co pe gb de fr es pt pl ua cn jp kr id ph vn th au'.split(' ')) byAlias.set(c, c);
  // Qisqa kodlar (uz, us, br...) faqat xabarning o'zi shu kod bo'lsa sanaladi: "us", "in" kabi oddiy so'zlar adashtirmasin.
  const SHORT = 2;

  // Ro'yxatda yo'q davlatning bayrog'i ham qabul qilinadi (nomi brauzerdan olinadi)
  let region = null;
  try { region = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }); } catch {}
  // Eskirgan (bu, su...) va texnik (zz, xa...) kodlar davlat emas
  const real = code => !['zz', 'qo', 'xa', 'xb', 'ez'].includes(code) && Intl.getCanonicalLocales('und-' + code.toUpperCase())[0] === 'und-' + code.toUpperCase();
  const get = code => byCode[code] || (real(code) && region?.of(code.toUpperCase()) ? { code, name: region.of(code.toUpperCase()) } : null);

  // Qolgan hamma davlatlar nomi bilan ham taniladi (inglizcha, ruscha, o'zbekcha)
  const locales = [];
  for (const l of ['en', 'ru', 'uz', 'uz-Cyrl']) try { locales.push(new Intl.DisplayNames([l], { type: 'region', fallback: 'none' })); } catch {}
  const AZ = 'abcdefghijklmnopqrstuvwxyz';
  for (const a of AZ) for (const b of AZ) {
    const code = a + b;
    if (!get(code)) continue;
    for (const d of locales) { const k = norm(d.of(code.toUpperCase()) || ''); if (k.length > 2 && !byAlias.has(k)) byAlias.set(k, code); }
  }

  // Qolgan davlatlarning 2 harfli kodi ham ovoz. Chatdagi oddiy so'z yoki qisqartmaga o'xshaganlari (no, my, it, gg, gm...) va
  // davlat bo'lmaganlari (eu, un...) qo'shilmaydi: ular nomi yoki bayrog'i bilan taniladi.
  const SKIP = new Set(('ac ad ai am an as at bb be bf by cc cp dg do ea eh er eu gf gg gl gm gn hm ic im io is it je ki la li ma me mm mo mr ms my na ne no ' +
    'pa pm qo re sh si so sr st ta to tv um un va ye').split(' '));
  for (const a of AZ) for (const b of AZ) { const c = a + b; if (!SKIP.has(c) && get(c) && !byAlias.has(c)) byAlias.set(c, c); }

  // "am" oddiy so'z, shuning uchun Armaniston kodi "arm". Faqat xabarning o'zi shu bo'lsa sanaladi ("my arm" emas).
  const OWN = { am: 'arm' };

  function detect(text) {
    const s = String(text || '');
    const flag = s.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (flag) {
      const code = [...flag[0]].map(ch => String.fromCharCode(ch.codePointAt(0) - 0x1F1E6 + 97)).join('');
      if (get(code)) return code;
    }
    const t = norm(s);
    if (!t) return null;
    for (const [cc, k] of Object.entries(OWN)) if (t.split(' ').every(x => x === k)) return cc;
    if (byAlias.has(t)) return byAlias.get(t);
    const w = t.split(' ');
    if (w.every(x => byAlias.has(x))) return byAlias.get(w[0]);   // "kz kz", "kz, uz": birinchisi sanaladi
    for (let n = 3; n >= 1; n--) for (let i = 0; i + n <= w.length; i++) {
      const k = w.slice(i, i + n).join(' ');
      if (k.length > SHORT && byAlias.has(k)) return byAlias.get(k);
    }
    // Qo'shimchali shakllar: "o'zbekistondanman", "qozog'istonlik" (uzun nomlar uchungina)
    for (const x of w) for (const [al, code] of byAlias) if (al.length >= 7 && x.startsWith(al)) return code;
    return null;
  }

  g.JANG = { list, byCode, get, detect, code: cc => OWN[cc] || (detect(cc) === cc ? cc : '') };
})(typeof globalThis !== 'undefined' ? globalThis : this);

// Bayroq viktorinasi: savol soatga qarab tanlanadi (har 5 daqiqa, 150 s ochiq), sahifa ma'lumot kutmaydi
(function (g) {
  const POOL = 'jp br in us gb fr de it es ca mx ar tr kr cn ru ua pl nl se ch gr eg sa za ng ke ma id vn th ph pk bd au nz pt no co pe cl uz kz'.split(' ');
  g.JANG.quizAt = now => {
    const id = Math.floor(now / 300000);
    return { id, cc: POOL[(Math.imul(id, 2654435761) >>> 8) % POOL.length], until: id * 300000 + 150000 };
  };
})(globalThis);
