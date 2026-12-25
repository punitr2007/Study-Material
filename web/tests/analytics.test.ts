import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countTopics, countUnits, groupByMarks, groupByShare } from '../src/lib/analytics.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { subjects } = JSON.parse(read('public/analytics.json'));
const catalog = JSON.parse(read('public/catalog.json'));
const gate = JSON.parse(read('public/gate_ece_catalog.json'));

const subject: any = {
  papers: [{ exam: 'mid' }, { exam: 'mid' }, { exam: 'end' }, { exam: 'end' }],
  topics: [
    { unit: 1, topic: 'a', papers: [0, 1, 2], kinds: {} },
    { unit: 1, topic: 'b', papers: [0], kinds: {} },
    { unit: 5, topic: 'c', papers: [2, 3], kinds: {} },
  ],
};

test('topics are counted within the chosen exam', () => {
  assert.deepEqual(countTopics(subject, 'all').topics.map((t) => [t.topic, t.share]), [['a', 0.75], ['c', 0.5], ['b', 0.25]]);
  const end = countTopics(subject, 'end');
  assert.equal(end.total, 2);
  assert.deepEqual(end.topics.map((t) => [t.topic, t.asked]), [['c', [2, 3]], ['a', [2]]]);
});

test('a paper with two topics of one unit counts once for the unit', () => {
  assert.deepEqual(countUnits(subject), { mid: 2, end: 2, units: [{ unit: 1, mid: 2, end: 1 }, { unit: 5, mid: 0, end: 2 }] });
});

test('exactly half of the papers is "often", not "core"', () => {
  const groups = groupByShare([{ share: 0.51 }, { share: 0.5 }, { share: 0.25 }, { share: 0.24 }]);
  assert.deepEqual(groups.map((g) => g.topics.length), [1, 2, 1]);
});

test('core GATE topics bring half of the marks, and one topic fewer would not', () => {
  const topics = gate.subjects.flatMap((s: any) => s.topics).filter((t: any) => t.inSyllabus && t.papersAsked > 0);
  const sum = (list: any[]) => list.reduce((n, t) => n + t.marksAvg, 0);
  const [core, next, rest] = groupByMarks<any>(topics);
  assert.equal(core.length + next.length + rest.length, topics.length);
  assert.ok(sum(core) >= sum(topics) / 2 && sum(core.slice(0, -1)) < sum(topics) / 2);
});

test('semester analysis: every finding points to a paper of that subject', () => {
  const paths = new Map(catalog.documents.map((d: any) => [d.relative_path, d.subject_id]));
  let missing = 0;
  for (const [id, s] of Object.entries<any>(subjects)) {
    assert.ok(catalog.subjects.some((c: any) => c.id === id && c.code === s.code), id);
    assert.equal(new Set(s.papers.map((p: any) => p.path)).size, s.papers.length, `${id}: a paper counted twice`);
    for (const p of s.papers) {
      if (paths.get(p.path) !== id) missing++;
      assert.match(p.exam, /^(mid|end)$/);
    }
    for (const t of s.topics) {
      assert.ok(t.papers.length > 0 && t.papers.every((i: number) => i >= 0 && i < s.papers.length), `${id}: ${t.topic}`);
      assert.equal(new Set(t.papers).size, t.papers.length);
      assert.ok(Object.values<number>(t.kinds).every((n) => n <= t.papers.length), `${id}: ${t.topic}`);
    }
  }
  // The nightly sync may drop a file before the analysis is run again, but not many.
  assert.ok(missing <= 5, `${missing} analysed papers are no longer in the catalog`);
});

test('GATE analysis: counts fit the number of papers and questions', () => {
  const years = gate.analysis.to - gate.analysis.from + 1;
  for (let i = 0; i < years; i++) {
    const marks = gate.subjects.reduce((n: number, s: any) => n + s.marksByYear[i], 0);
    assert.ok(Math.abs(marks - 85) <= 2, `${gate.analysis.from + i}: ${marks} marks`);
  }
  for (const s of gate.subjects) {
    assert.equal(s.marksByYear.length, years);
    for (const t of s.topics) {
      assert.ok(t.papersAsked <= gate.analysis.papers && t.papersAsked <= t.recentQuestions, t.title);
      assert.ok(t.kinds.every(([, n]: [string, number]) => n > 0 && n <= t.recentQuestions), t.title);
    }
  }
});
