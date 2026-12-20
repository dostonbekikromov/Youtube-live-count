// Bayroq viktorinasi va kun chempioni (events.mjs ishlatadi; test/quiz.mjs tekshiradi)
export const QUIZ_EVERY = 300000, QUIZ_OPEN = 150000, BONUS = 10;
export const POOL = 'jp br in us gb fr de it es ca mx ar tr kr cn ru ua pl nl se ch gr eg sa za ng ke ma id vn th ph pk bd au nz pt no co pe cl uz kz'.split(' ');
const day = at => new Date(at).toISOString().slice(0, 10);   // kun UTC bo'yicha

export function tick(state, now = Date.now(), pool = POOL, rnd = Math.random) {
  if (!state.today || state.today.date !== day(now)) {
    const best = Object.entries(state.today?.score || {}).sort((a, b) => b[1] - a[1])[0];
    if (best) state.yesterday = { cc: best[0], n: best[1] };
    state.today = { date: day(now), score: {} };
  }
  if (!state.quiz || now >= state.quiz.next) {
    const list = pool.filter(c => c !== state.quiz?.cc);
    state.quiz = { id: (state.quiz?.id || 0) + 1, cc: list[rnd() * list.length | 0], until: now + QUIZ_OPEN, next: now + QUIZ_EVERY, winner: null };
  }
}

export function record(state, cc, who, now = Date.now()) {
  tick(state, now);
  const name = String(who || '').slice(0, 24), key = '~' + name;
  const q = state.quiz, open = !q.winner && now < q.until;
  state.home = state.home || {}; state.fans = state.fans || {}; state.score = state.score || {};
  let to = cc, w = (state.boostUntil || 0) > now ? 2 : 1;
  if (open && name && cc === q.cc) {          // birinchi to'g'ri javob: +10 o'z davlatiga
    to = state.home[key] || cc; w = BONUS;
    q.winner = { name, to, at: now };
  } else if (!open && name) state.home[key] = cc;   // viktorina ochiqligidagi taxminlar "o'z davlati"ni o'zgartirmaydi
  if (!state.home[key] && name) state.home[key] = to;
  state.voteNo = (state.voteNo || 0) + 1;
  state.votes = [...(Array.isArray(state.votes) ? state.votes : []), { n: state.voteNo, cc: to, name, w }].slice(-300);
  state.score[to] = (state.score[to] || 0) + w;
  state.today.score[to] = (state.today.score[to] || 0) + w;
  if (name) state.fans[key] = { n: (state.fans[key]?.n || 0) + w, cc: to };
  if (Object.keys(state.fans).length > 600) state.fans = Object.fromEntries(Object.entries(state.fans).sort((x, y) => y[1].n - x[1].n).slice(0, 300));
  if (Object.keys(state.home).length > 2000) state.home = Object.fromEntries(Object.entries(state.home).slice(-1000));
}
