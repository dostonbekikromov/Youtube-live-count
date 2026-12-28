// Efirga chiqadigan chat matnini tozalaydi: havola, maxsus emoji kodi, so'kinish o'tmaydi.
const BAD = /\b(f+u+c+k\w*|shit\w*|bitch\w*|n[i1]gg\w*|cunt|dick|pussy|porn\w*|sex|nazi|hitler|kill yourself|qotoq|qo'toq|jalab\w*|am(ing|ga)\w*|sik(ay|ding|ti)\w*|dalbayob|pidor\w*|pidar\w*|kotak|yban)\b|бля|хуй|хуе|пизд|ебал|ебан|ёбан|сука|пидор|пидар|гандон|шлюх|долбо|қўтоқ|жалаб/i;
export function cleanText(s) {
  const t = String(s || '')
    .replace(/UC[\w-]{20,}\/[\w-]+/g, ' ')                       // kanalning maxsus emojilari
    .replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!t || /(https?:|www\.|t\.me|\b[\w-]+\.(com|ru|uz|net|org|io|me|ly|gg|xyz)\b)/i.test(t) || BAD.test(t)) return '';
  return [...t].slice(0, 60).join('');
}
