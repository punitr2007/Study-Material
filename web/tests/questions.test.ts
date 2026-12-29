import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { ISRO_PAPERS } from '../src/lib/isroPapers.mjs';
import { scoreGateExam } from '../src/lib/grading.ts';
import { listQuestions } from '../src/lib/examQuestions.ts';
import { examImage, isroImage } from '../src/lib/questionImages.ts';

const repo = new URL('../../', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, repo), 'utf8'));
const inRepo = (url: string) => new URL(url.split('@main/')[1], repo);
const isro = read('web/public/isro_questions.json');

test('ISRO questions: a picture, a valid answer and a listed paper for each', () => {
  assert.deepEqual(isro.papers.map((p: any) => p.id).sort(), ISRO_PAPERS.flatMap((g) => g.papers).flatMap((p) => p.quizId ?? []).sort());
  for (const p of isro.papers) {
    assert.ok(existsSync(new URL(`ISRO_Previous_Year_Papers/${p.file}`, repo)), p.file);
    assert.equal(isro.questions.filter((q: any) => q.paper === p.id).length, p.questionCount);
  }
  assert.equal(new Set(isro.questions.map((q: any) => q.id)).size, isro.questions.length);
  for (const q of isro.questions) {
    assert.ok(statSync(inRepo(isroImage(q.paper, q.number))).size > 500, q.id);
    assert.ok(q.correct.length > 0 && q.correct.every((i: number) => i >= 0 && i < 4), q.id);
  }
});

test('ISRO answers agree with the published key', () => {
  const answer = (paper: string, n: number) => isro.questions.find((q: any) => q.paper === paper && q.number === n)?.correct;
  assert.deepEqual(answer('icrb-2025-electronics', 1), [1]);
  assert.deepEqual(answer('icrb-2025-electronics', 95), [0]);
  assert.equal(answer('icrb-2025-electronics', 44), undefined, 'excluded by ISRO');
  assert.deepEqual(answer('icrb-2025-cs', 13), [0, 1], 'ISRO accepts a or b');
  assert.deepEqual(answer('shar-2022-ece', 1), [3]);
  assert.deepEqual(answer('shar-2024-ece', 2), [3]);
});

test('ISRO scoring: minus a third in the subject part, nothing in the aptitude part', () => {
  const questions = [
    { id: 'a', type: 'MCQ', marks: 1, correctAnswers: [0, 1] },
    { id: 'b', type: 'MCQ', marks: 1, correctAnswers: [2] },
    { id: 'c', type: 'APTITUDE', marks: 2, correctAnswers: [2] },
  ];
  const { score, maxScore } = scoreGateExam(questions, { a: [1], b: [0], c: [0] });
  assert.equal(maxScore, 4);
  assert.ok(Math.abs(score - 2 / 3) < 0.01);
});

test('exam questions: every picture exists and every paper and topic is known', () => {
  const catalog = read('web/public/catalog.json');
  const paths = new Set(catalog.documents.map((d: any) => d.relative_path));
  const codes: string[] = read('web/public/pyq/index.json');
  assert.deepEqual(readdirSync(new URL('web/public/pyq/', repo)).filter((f) => f !== 'index.json').map((f) => f.replace('.json', '')).sort(), codes);
  let gone = 0;
  for (const code of codes) {
    assert.ok(catalog.subjects.some((s: any) => s.code === code), code);
    const course = read(`web/public/pyq/${code}.json`);
    for (const paper of course.papers) {
      if (!paths.has(paper.path)) gone++;
      assert.ok(paper.questions.length >= 5, paper.path);
      assert.equal(new Set(paper.questions.map((q: any) => q.name)).size, paper.questions.length, paper.path);
      for (const q of paper.questions) {
        assert.ok(statSync(inRepo(examImage(code, paper.key, q.name))).size > 300, `${paper.path} ${q.name}`);
        assert.ok(q.topics.every((t: number) => t < course.topics.length));
      }
    }
  }
  assert.ok(gone <= 5, `${gone} papers are no longer in the catalog`);
});

test('exam questions can be chosen by exam, paper and topic', () => {
  const q = (name: string, topics: number[]) => ({ name, topics, width: 1, height: 1, text: '' });
  const course = {
    topics: ['x', 'y'],
    papers: [
      { path: '1', exam: 'mid' as const, year: '2025', key: 'k1', questions: [q('1a', [0]), q('1b', [0, 1])] },
      { path: '2', exam: 'end' as const, year: '2024', key: 'k2', questions: [q('1a', [1])] },
    ],
  };
  const names = (filter: Partial<Parameters<typeof listQuestions>[1]>) => listQuestions(course, { exam: 'all', paper: 'all', topic: 'all', ...filter }).map((x) => x.paper.key + x.name);
  assert.deepEqual(names({}), ['k11a', 'k11b', 'k21a']);
  assert.deepEqual(names({ topic: 'y' }), ['k11b', 'k21a']);
  assert.deepEqual(names({ exam: 'mid', topic: 'y' }), ['k11b']);
  assert.deepEqual(names({ paper: 'k2' }), ['k21a']);
  assert.deepEqual(names({ topic: 'unknown' }), []);
});
