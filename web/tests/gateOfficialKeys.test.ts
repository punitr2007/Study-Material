import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

// gate_official_keys.json: question id -> accepted answers from the IIT answer keys of 2012 and 2014 to 2026.
// Option letters follow the order on the site. Questions with "marks to all" are left out.
test('GATE bank agrees with the official IIT answer keys', () => {
  const bank = new Map<string, any>(read('../public/gate_ece_bank.json').questions.map((q: any) => [q.id, q]));
  const keys = Object.entries<(string | [number, number])[]>(read('./gate_official_keys.json'));
  const wrong = keys.filter(([id, accepted]) => {
    const q = bank.get(id);
    const letters = q.correctAnswers.map((i: number) => 'ABCD'[i]).join('');
    return !accepted.some((a) => (typeof a === 'string' ? a === letters : a[0] === q.ansMin && a[1] === q.ansMax));
  });
  assert.deepEqual(wrong.map(([id]) => id), []);
  assert.ok(keys.length > 1150);
});
