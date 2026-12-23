import test from 'node:test';
import assert from 'node:assert/strict';
import { renderRichText } from '../src/lib/richText.ts';

test('Markdown never rewrites TeX', () => {
  const html = renderRichText('[latex]a*b*c[/latex] and *really* **bold**');
  assert.match(html, /<annotation[^>]*>a\*b\*c<\/annotation>/);
  assert.match(html, /<em>really<\/em> <strong>bold<\/strong>/);
});

test('plain multiplication is not italics', () => {
  assert.doesNotMatch(renderRichText('x*y*z'), /<em>/);
});

test('long formula stays inline mid-sentence, becomes a block on its own line', () => {
  const long = `[latex]${'x + '.repeat(20)}y[/latex]`;
  assert.doesNotMatch(renderRichText(`If ${long} then`), /katex-display/);
  assert.match(renderRichText(`Given:<br>${long}<br>then`), /katex-display/);
});

test('diagrams are not nested in <p>', () => {
  const html = renderRichText('See <div class="gate-img-wrapper"><img src="/a.png" /></div> now');
  assert.doesNotMatch(html, /<p[ >]/);
});

test('code is escaped and untouched', () => {
  const html = renderRichText('```\n<b> *x* $y$\n```');
  assert.match(html, /&lt;b&gt; \*x\* \$y\$/);
});

test('table with inline math', () => {
  const html = renderRichText('| a | b |\n|---|--:|\n| $x$ | 2 |\nafter');
  assert.match(html, /<th class="md-th" style="text-align:left">a<\/th>/);
  assert.match(html, /<td class="md-td" style="text-align:right">2<\/td>/);
  assert.match(html, /<div class="md-p">after<\/div>/);
});

test('a matrix in a sentence stays inline, a derivation is a block', () => {
  const matrix = String.raw`[latex]M=\begin{bmatrix}1&2\\3&4\end{bmatrix}[/latex]`;
  assert.doesNotMatch(renderRichText(`Let ${matrix}.`), /katex-display/);
  assert.match(renderRichText(String.raw`So [latex]\begin{aligned}a&=1\\b&=2\end{aligned}[/latex]`), /katex-display/);
});

test('web links work, repository links become text, TeX brackets are left alone', () => {
  assert.match(renderRichText('[NPTEL](https://nptel.ac.in)'), /<a href="https:\/\/nptel.ac.in"[^>]*>NPTEL<\/a>/);
  assert.match(renderRichText('See [`SYLLABUS.md`](./x/SYLLABUS.md)'), /See <code[^>]*>SYLLABUS.md<\/code>/);
  assert.match(renderRichText('x[n](n+1)'), /x\[n\]\(n\+1\)/);
  assert.doesNotMatch(renderRichText('[x](javascript:alert(1))'), /href/);
});
