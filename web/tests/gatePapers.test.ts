import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { GATE_PAPERS } from '../src/lib/gatePapers.mjs';
import { grade } from '../src/lib/grading.ts';
import { gateImage } from '../src/lib/questionImages.ts';

const read = (file: string) => JSON.parse(readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8'));
const inRepo = (url: string) => new URL(`../../${url.split('@main/')[1]}`, import.meta.url);
const official = read('gate_official_questions.json');

test('every listed GATE paper and key is in the repository and can be solved', () => {
  const bank = read('gate_ece_bank.json').questions;
  assert.deepEqual(GATE_PAPERS.map((p) => p.year), Array.from({ length: GATE_PAPERS.length }, (_, i) => GATE_PAPERS[0].year - i));
  assert.equal(GATE_PAPERS.at(-1)!.year, 2007);
  for (const { year, paperUrl, keyUrl, printUrl } of GATE_PAPERS) {
    for (const url of [paperUrl, keyUrl, printUrl]) if (url) assert.ok(existsSync(inRepo(url)), url);
    // The bank with worked solutions ends with 2026; later years come from the nightly watcher.
    if (year <= 2026) assert.ok(bank.some((q: any) => q.tagYear.startsWith(`GATE EC ${year}`)), `${year}`);
  }
});

test('official papers: 65 questions and 100 marks per session, a picture for each', () => {
  const years = GATE_PAPERS.filter((p) => p.solvable).map((p) => p.year);
  assert.deepEqual([...new Set(official.map((q: any) => q.year))].sort(), years.sort());
  for (const year of years) {
    const questions = official.filter((q: any) => q.year === year);
    assert.equal(questions.length % 65, 0);
    assert.equal(questions.reduce((sum: number, q: any) => sum + q.marks, 0) / (questions.length / 65), 100);
    assert.equal(questions.filter((q: any) => q.section === 'GA').length / (questions.length / 65), 10);
  }
  for (const q of official) {
    assert.ok(statSync(inRepo(gateImage(q.year, q.name))).size > 500, q.id);
    assert.ok(!/Key\/Range/.test(q.text), `${q.id} shows the answer key`);
    assert.match(q.text, /^(Q\.\d|.{0,120}Q\.\d)/s, `${q.id} does not start with its number`);
    assert.ok(!/Graduate Aptitude Test/.test(q.text), `${q.id} shows the banner`);
    if (q.type === 'NAT') assert.ok(q.marksToAll || q.ansMin <= q.ansMax, q.id);
    else assert.ok(q.correctAnswers.length > 0, q.id);
  }
});

test('the text of question 8 of 2022 starts above its number and is still whole', () => {
  assert.match(official.find((q: any) => q.id === 'gate-2022-8').text, /Four points P/);
  assert.doesNotMatch(official.find((q: any) => q.id === 'gate-2022-7').text, /Four points/);
});

test('official answers are graded as the key says', () => {
  const q = (id: string) => official.find((x: any) => x.id === id);
  assert.equal(grade(q('gate-2023-63'), '250'), 'correct');
  assert.equal(grade(q('gate-2023-63'), '500'), 'correct', '250 to 250 OR 500 to 500');
  assert.equal(grade(q('gate-2023-63'), '300'), 'wrong');
  assert.equal(grade(q('gate-2024-56'), [0, 3]), 'correct');
  assert.equal(grade(q('gate-2024-56'), [0, 2, 3]), 'correct', 'A;D OR A;C;D');
  assert.equal(grade(q('gate-2024-56'), [0, 1]), 'wrong');
  assert.equal(grade(q('gate-2025-8'), [2]), 'correct', 'marks to all');
  assert.equal(grade(q('gate-2025-8'), undefined), 'unanswered');
  assert.equal(grade(q('gate-2026-28'), [0]), 'partial', 'A;B');
});
