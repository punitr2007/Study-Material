import test from 'node:test';
import assert from 'node:assert/strict';
import { grade, scoreGateExam } from '../src/lib/grading.ts';

const mcq = { type: 'MCQ', correctAnswers: [1], marks: 2 };
const msq = { type: 'MSQ', correctAnswers: [0, 3], marks: 2 };
const nat = { type: 'NAT', correctAnswers: [], marks: 1, ansMin: -0.55, ansMax: -0.45 };

test('MCQ', () => {
  assert.equal(grade(mcq, undefined), 'unanswered');
  assert.equal(grade(mcq, []), 'unanswered');
  assert.equal(grade(mcq, [1]), 'correct');
  assert.equal(grade(mcq, [0]), 'wrong');
  assert.equal(grade({ type: 'MCQ', correctAnswers: [0, 2] }, [2]), 'correct', 'duplicated option');
});

test('MSQ needs the exact set', () => {
  assert.equal(grade(msq, [3, 0]), 'correct');
  assert.equal(grade(msq, [0]), 'partial');
  assert.equal(grade(msq, [0, 1]), 'wrong');
  assert.equal(grade(msq, [0, 3, 1]), 'wrong');
});

test('NAT range and input parsing', () => {
  assert.equal(grade(nat, '-0.5'), 'correct');
  assert.equal(grade(nat, '\u22120.5'), 'correct');
  assert.equal(grade(nat, ' -0.45 '), 'correct');
  assert.equal(grade(nat, '-0.5abc'), 'wrong');
  assert.equal(grade(nat, '0.5'), 'wrong');
  assert.equal(grade(nat, '  '), 'unanswered');
});

test('GATE negative marking applies to MCQ only', () => {
  const qs = [{ id: 'a', ...mcq }, { id: 'b', ...msq }, { id: 'c', ...nat }, { id: 'd', ...mcq }];
  assert.deepEqual(scoreGateExam(qs, { a: [0], b: [0], c: '9' }), {
    score: -0.67, maxScore: 7, correct: 0, wrong: 3, unanswered: 1,
  });
  assert.equal(scoreGateExam(qs, { a: [1], b: [0, 3], c: '-0.5', d: [0] }).score, 4.33);
});
