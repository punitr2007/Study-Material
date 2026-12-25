import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { renderRichText } from '../src/lib/richText.ts';

const pub = new URL('../public/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, pub), 'utf8');
const catalog = JSON.parse(read('gate_ece_catalog.json'));
const { questions } = JSON.parse(read('gate_ece_bank.json'));
const year = (q: any) => Number(q.tagYear.match(/\d{4}/)[0]);
const topics = catalog.subjects.flatMap((s: any) => s.topics);

test('marks per subject and topic match the questions', () => {
  const [from, to] = catalog.marksYears;
  assert.equal(to, Math.max(...questions.map(year)));
  const recent = questions.filter((q: any) => year(q) >= from);
  const papers = new Set(recent.map((q: any) => q.tagYear));
  const perPaper = (list: any[]) => [...papers].map((p) => list.filter((q) => q.tagYear === p).reduce((sum, q) => sum + q.marks, 0));
  const average = (list: any[]) => perPaper(list).reduce((a, b) => a + b, 0) / papers.size;

  assert.ok(Math.abs(average(recent) - 85) < 1, 'the technical part has 85 marks');
  for (const s of catalog.subjects) {
    const own = recent.filter((q: any) => q.subjectSlug === s.slug);
    assert.ok(Math.abs(average(own) - s.marksAvg) < 0.051, s.name);
    assert.deepEqual([s.marksMin, s.marksMax], [Math.min(...perPaper(own)), Math.max(...perPaper(own))], s.name);
    for (const t of s.topics) {
      assert.ok(Math.abs(average(own.filter((q: any) => q.topicSlug === t.slug)) - t.marksAvg) < 0.051, t.title);
      assert.equal(t.lastAsked, Math.max(...questions.filter((q: any) => q.subjectSlug === s.slug && q.topicSlug === t.slug).map(year)), t.title);
    }
  }
});

test('guides and formula sheets exist, render and link only to the web', () => {
  assert.ok(catalog.handbooks.some((h: any) => h.category === 'Guides'));
  for (const h of catalog.handbooks) {
    assert.ok(existsSync(new URL(h.url.slice(1), pub)), h.url);
    if (!h.url.endsWith('.md')) continue;
    const text = read(h.url.slice(1));
    const html = renderRichText(text);
    assert.doesNotMatch(html, /katex-error/, h.url);
    assert.doesNotMatch(html.replace(/<annotation[\s\S]*?<\/annotation>/g, ''), /\*\*|\]\(/, `${h.url}: Markdown left unrendered`);
    for (const [, link] of text.matchAll(/\]\(([^)]+)\)/g)) assert.match(link, /^https:\/\/\S+$/, h.url);
  }
});

test('the guide lists exactly the topics outside the syllabus, with the right years', () => {
  const guide = read('gate_guides/GATE_2027_EC_Syllabus_Changes.md').split('## Old question topics')[1].split('\n## ')[0];
  const listed = [...guide.matchAll(/^\| .+ \| (\d{4}) \|$/gm)].map((m) => Number(m[1]));
  assert.deepEqual(listed.sort(), topics.filter((t: any) => !t.inSyllabus).map((t: any) => t.lastAsked).sort());
});
