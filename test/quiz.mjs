import assert from 'node:assert';
import { tick, record } from '../jang-quiz.js';
const J = globalThis.JANG, s = {}, t = Math.ceil(Date.parse('2026-12-20T10:00:00Z') / 300000) * 300000;
const ans = J.quizAt(t).cc, other = ans === 'uz' ? 'kz' : 'uz';
record(s, other, 'Ali', t + 200000);                       // viktorina yopiq: oddiy ovoz
assert.equal(s.score[other], 1); assert.equal(s.home['~Ali'], other);
const n = t + 300000, a2 = J.quizAt(n).cc, wrong = ['de', 'fr', 'it'].find(c => c !== a2 && c !== other);
record(s, wrong, 'Ali', n + 1); assert.equal(s.home['~Ali'], other);    // noto'g'ri taxmin
record(s, a2, 'Ali', n + 2); assert.equal(s.lastWin.to, other); assert.equal(s.score[other], a2 === other ? 12 : 11);
const before = s.score[a2]; record(s, a2, 'Vali', n + 3); assert.equal(s.score[a2], (before || 0) + 1);   // ikkinchi javob bonus olmaydi
s.boostUntil = n + 9999; const x = s.score.ng || 0; if (a2 !== 'ng') { record(s, 'ng', 'Vali', n + 4); assert.equal(s.score.ng, x + 2); }
assert.equal(new Set(Array.from({ length: 300 }, (_, i) => J.quizAt(i * 300000).cc)).size > 30, true);
tick(s, t + 24 * 3600000); assert.ok(s.yesterday.cc); assert.deepEqual(s.today.score, {});
console.log('quiz: OK');
