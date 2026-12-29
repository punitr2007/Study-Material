import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { ISRO_PAPERS } from '../src/lib/isroPapers.mjs';
import { PREVIEW_LIMIT } from '../src/lib/preview.ts';

const folder = new URL('../../ISRO_Previous_Year_Papers/', import.meta.url);

test('the ISRO list and the folder hold the same files, small enough to preview', () => {
  const listed = ISRO_PAPERS.flatMap((g) => g.papers).flatMap((p) => [p.paperUrl, p.keyUrl, p.printUrl].filter(Boolean)).map((url) => url!.split('/ISRO_Previous_Year_Papers/')[1]);
  const stored = readdirSync(folder, { recursive: true }).map(String).filter((f) => f.includes('/') && f.endsWith('.pdf'));
  assert.deepEqual(listed.sort(), stored.sort());
  assert.deepEqual(readdirSync(folder).sort(), ['ICRB_2026_FAQ_Eligibility.pdf', 'Questions', 'README.md', 'Scientist_Engineer_SC', 'Technical_Assistant']);
  const readme = readFileSync(new URL('README.md', folder), 'utf8');
  for (const file of stored) {
    assert.ok(statSync(new URL(file, folder)).size <= PREVIEW_LIMIT, file);
    if (file.endsWith('_Compact.pdf')) continue; // made from the paper beside it
    assert.ok(readme.includes(`| ${file} |`), `${file} has no source in the README`);
  }
});

test('ISRO papers are newest first and have different titles', () => {
  for (const { title, papers } of ISRO_PAPERS) {
    assert.deepEqual(papers.map((p) => p.year), papers.map((p) => p.year).sort((a, b) => b - a), title);
    assert.equal(new Set(papers.map((p) => p.title)).size, papers.length, title);
  }
});
