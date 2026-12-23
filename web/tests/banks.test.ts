import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { renderRichText } from '../src/lib/richText.ts';

const pub = new URL('../public/', import.meta.url);
const read = (name: string) => JSON.parse(readFileSync(new URL(name, pub), 'utf8'));

test('GATE bank: every question can be answered', () => {
  const { questions } = read('gate_ece_bank.json');
  assert.equal(new Set(questions.map((q: any) => q.id)).size, questions.length);
  for (const q of questions) {
    assert.ok(q.text, q.id);
    if (q.type === 'NAT') {
      assert.ok(Number.isFinite(q.ansMin) && q.ansMin <= q.ansMax, q.id);
    } else {
      assert.ok(q.options.length >= 3, `${q.id} options`);
      assert.ok(q.correctAnswers.length > 0, `${q.id} key`);
      assert.ok(q.correctAnswers.every((i: number) => i >= 0 && i < q.options.length), `${q.id} key range`);
    }
  }
  const keys = Object.fromEntries(questions.map((q: any) => [q.rawId, q.correctAnswers]));
  assert.deepEqual(keys[1425121], [0, 3], 'arsenic and phosphorous are the n-type dopants');
  assert.deepEqual(keys[1425119], [0, 2], 'ideal op-amp');
});

test('GATE bank: diagrams exist and TeX renders', () => {
  const { questions } = read('gate_ece_bank.json');
  const broken: string[] = [];
  for (const q of questions) {
    for (const field of [q.text, q.solution, ...q.options]) {
      for (const [, src] of field.matchAll(/<img src="\/([^"]+)"/g)) assert.ok(existsSync(new URL(src, pub)), `${q.id} ${src}`);
      if (renderRichText(field).includes('katex-error')) broken.push(q.id);
    }
  }
  assert.deepEqual([...new Set(broken)], []);
});

for (const file of ['nptel_quizzes', 'nptel_master_bank_200', 'nptel_scenario_bank_100']) {
  test(`${file}: keys agree with types and breakdowns`, () => {
    for (const q of read(`${file}.json`).questions) {
      assert.ok(q.correctAnswers.length > 0 && q.correctAnswers.every((i: number) => i >= 0 && i < q.options.length), q.id);
      if (q.questionType !== 'MSQ') assert.equal(q.correctAnswers.length, 1, q.id);
      if (q.optionBreakdown?.length) {
        const marked = q.optionBreakdown.flatMap((o: any, i: number) => (o.isCorrect ? [i] : []));
        assert.deepEqual(marked, q.correctAnswers.toSorted(), q.id);
      }
    }
  });
}
