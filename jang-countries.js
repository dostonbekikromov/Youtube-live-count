// Davlatlar ro'yxati va chat matnidan davlatni aniqlash. Sahifa, jang.mjs va events.mjs birga ishlatadi.
(function (g) {
  // kod | ko'rinadigan nom | qabul qilinadigan yozuvlar (vergul bilan)
  const RAW = `
uz|O'zbekiston|uzbekistan,uzbekiston,ozbekiston,o'zbekiston,uzb,uz,ozbek,o'zbek,uzbek,узбекистан,ўзбекистон,узб
kz|Qozog'iston|kazakhstan,kazakstan,qazaqstan,qozogiston,qozog'iston,kazakh,qozoq,kz,казахстан,қазақстан,қозоғистон
kg|Qirg'iziston|kyrgyzstan,kirgizstan,qirgiziston,qirg'iziston,kyrgyz,kg,киргизия,кыргызстан,қирғизистон
tj|Tojikiston|tajikistan,tojikiston,tojik,tj,таджикистан,тоҷикистон,тожикистон
tm|Turkmaniston|turkmenistan,turkmaniston,turkmen,туркмения,туркменистан,туркманистон
ru|Rossiya|russia,rossiya,россия,russian,рф
tr|Turkiya|turkey,turkiye,türkiye,turkiya,turk,tr,турция,туркия
az|Ozarbayjon|azerbaijan,azerbaycan,ozarbayjon,azeri,az,азербайджан,озарбайжон
in|Hindiston|india,hindiston,hindustan,bharat,indian,индия,भारत,इंडिया,ҳиндистон
pk|Pokiston|pakistan,pokiston,pakistani,pk,пакистан,پاکستان,покистон
bd|Bangladesh|bangladesh,bangla,bd,бангладеш,বাংলাদেশ
np|Nepal|nepal,nepali,непал,नेपाल
lk|Shri-Lanka|srilanka,sri lanka
af|Afg'oniston|afghanistan,afgoniston,afg'oniston,afghan,афганистан,افغانستان,афғонистон
ir|Eron|iran,eron,irani,иран,ایران,эрон
iq|Iroq|iraq,iroq,ирак,العراق
sa|Saudiya|saudi,saudiarabia,saudi arabia,saudiya,ksa,السعودية,саудовская
ae|BAA|uae,dubai,baa,emirates,оаэ,الإمارات
eg|Misr|egypt,misr,masr,египет,مصر,миср
ma|Marokash|morocco,maroc,marokash,марокко,المغرب
dz|Jazoir|algeria,algerie,jazoir,алжир,الجزائر
ng|Nigeriya|nigeria,nigeriya,naija,нигерия
za|JAR|south africa,southafrica,юар
ke|Keniya|kenya,keniya,кения
us|AQSH|usa,us,america,united states,amerika,aqsh,сша,америка,америка қўшма штатлари
ca|Kanada|canada,kanada,канада
mx|Meksika|mexico,méxico,meksika,мексика
br|Braziliya|brazil,brasil,braziliya,br,бразилия
ar|Argentina|argentina,аргентина
co|Kolumbiya|colombia,kolumbiya,колумбия
pe|Peru|peru,перу
gb|Britaniya|uk,england,britain,united kingdom,angliya,британия,англия
de|Germaniya|germany,deutschland,germaniya,германия
fr|Fransiya|france,fransiya,франция
es|Ispaniya|spain,españa,espana,ispaniya,испания
it|Italiya|italy,italia,italiya,италия
pt|Portugaliya|portugal,portugaliya,португалия
pl|Polsha|poland,polska,polsha,польша
ua|Ukraina|ukraine,ukraina,украина,україна
by|Belarus|belarus,беларусь,белоруссия
cn|Xitoy|china,xitoy,китай,中国,хитой
jp|Yaponiya|japan,yaponiya,япония,日本
kr|Koreya|korea,koreya,south korea,корея,한국,жанубий корея
id|Indoneziya|indonesia,indoneziya,индонезия
ph|Filippin|philippines,pilipinas,filippin,филиппины
vn|Vyetnam|vietnam,viet nam,vyetnam,вьетнам
th|Tailand|thailand,tailand,таиланд,ไทย
my|Malayziya|malaysia,malayziya,малайзия
au|Avstraliya|australia,avstraliya,австралия`;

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

  function detect(text) {
    const s = String(text || '');
    const flag = s.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (flag) {
      const code = [...flag[0]].map(ch => String.fromCharCode(ch.codePointAt(0) - 0x1F1E6 + 97)).join('');
      if (get(code)) return code;
    }
    const t = norm(s);
    if (!t) return null;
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

  g.JANG = { list, byCode, get, detect };
})(typeof globalThis !== 'undefined' ? globalThis : this);
