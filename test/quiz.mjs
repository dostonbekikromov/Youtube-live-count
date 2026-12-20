import assert from 'node:assert';
import { tick, record, QUIZ_OPEN, QUIZ_EVERY } from '../jang-quiz.js';
const s = {}, t = Date.parse('2026-12-20T10:00:00Z');
tick(s, t, ['jp', 'br'], () => 0); assert.equal(s.quiz.cc, 'jp');
s.quiz.cc = 'fr'; record(s, 'uz', 'Ali', t - 0 + QUIZ_OPEN + 1);          // viktorina yopiq: oddiy ovoz
assert.equal(s.score.uz, 1); assert.equal(s.home['~Ali'], 'uz');
tick(s, t + QUIZ_EVERY, ['jp'], () => 0); assert.equal(s.quiz.id, 2);
record(s, 'br', 'Ali', t + QUIZ_EVERY + 1); assert.equal(s.home['~Ali'], 'uz');   // noto'g'ri taxmin
record(s, 'jp', 'Ali', t + QUIZ_EVERY + 2); assert.equal(s.score.uz, 11); assert.equal(s.quiz.winner.to, 'uz');
record(s, 'jp', 'Vali', t + QUIZ_EVERY + 3); assert.equal(s.score.jp, 1);          // ikkinchi javob bonus olmaydi
s.boostUntil = t + QUIZ_EVERY + 9999; record(s, 'de', 'Vali', t + QUIZ_EVERY + 4); assert.equal(s.score.de, 2);
tick(s, t + 24 * 3600000); assert.equal(s.yesterday.cc, 'uz'); assert.deepEqual(s.today.score, {});
console.log('quiz: OK');
