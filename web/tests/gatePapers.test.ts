import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { GATE_PAPERS } from '../src/lib/gatePapers.mjs';

test('every listed GATE paper and key is in the repository and has questions to solve', () => {
  const bank = JSON.parse(readFileSync(new URL('../public/gate_ece_bank.json', import.meta.url), 'utf8')).questions;
  assert.equal(GATE_PAPERS.length, 20);
  for (const { year, paperUrl, keyUrl } of GATE_PAPERS) {
    for (const url of [paperUrl, keyUrl]) {
      if (url) assert.ok(existsSync(new URL(`../../${url.split('@main/')[1]}`, import.meta.url)), url);
    }
    assert.ok(bank.some((q: any) => q.tagYear.startsWith(`GATE EC ${year}`)), `${year}`);
  }
});
