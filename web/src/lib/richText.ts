import katex from 'katex';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const STARTS_LINE = /(^|\n|<br\s*\/?>|<\/div>)\s*$/i;
const ENDS_LINE = /^\s*($|\n|<br|<div)/i;

/**
 * Renders the Markdown + TeX subset used by the question banks, lecture notes and handbooks.
 * Trusted input only: the HTML in the source (our own static JSON) is passed through, not sanitised.
 */
export function renderRichText(content: string): string {
  // Finished HTML is swapped for a token so the Markdown rules below can never rewrite it.
  const stash: string[] = [];
  const keep = (html: string) => `\uE000${stash.push(html) - 1}\uE001`;

  const math = (tex: string, displayMode: boolean) => {
    const html = katex.renderToString(tex.trim(), { displayMode, throwOnError: false, strict: false });
    return keep(displayMode ? `<div class="katex-display-scroll">${html}</div>` : html);
  };

  let text = content
    .replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => keep(`<pre class="md-code-block"><code>${escapeHtml(code)}</code></pre>`))
    .replace(/\[latex\]([\s\S]*?)\[\/latex\]/gi, (match, tex: string, offset: number, whole: string) => {
      const tall = /\\begin|\\\\/.test(tex);
      const derivation = /\\begin\{(aligned|align|gathered|split|cases)/.test(tex);
      const standalone = STARTS_LINE.test(whole.slice(0, offset)) && ENDS_LINE.test(whole.slice(offset + match.length));
      if (derivation || (standalone && (tall || tex.trim().length > 60))) return math(tex, true);
      // A matrix inside a sentence stays inline, but may be wider than a phone.
      return tall ? keep(`<span class="katex-inline-scroll">${math(tex, false)}</span>`) : math(tex, false);
    })
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => math(tex, true))
    .replace(/\$([^$\n]+?)\$/g, (_, tex) => math(tex, false))
    .replace(/`([^`\n]+)`/g, (_, code) => keep(`<code class="md-inline-code">${escapeHtml(code)}</code>`))
    .replace(/\[cite:\s*\d+\]/gi, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"<>]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    // Links between repository files do not work on the site, so only their text is kept.
    .replace(/\[([^\]]+)\]\((?:\.{0,2}\/|#)[^)]*\)/g, '$1');

  text = text
    .replace(/^(#{1,5}) (.*)$/gm, (_, hashes: string, title) => `<h${hashes.length} class="md-h${hashes.length}">${title}</h${hashes.length}>`)
    .replace(/^---$/gm, '<hr class="md-hr" />')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\w)/gm, '$1<em>$2</em>')
    .replace(/^>\s*(.*)$/gm, '<blockquote class="md-blockquote">$1</blockquote>')
    .replace(/^\s*[-*•≡]\s+(.*)$/gm, '<li class="md-li">$1</li>')
    .replace(/^\s*(\d+)\.\s+(.*)$/gm, '<li class="md-li md-ordered"><span class="md-list-num">$1.</span> $2</li>');

  let html = groupBlocks(text.split('\n'));
  // Stashed HTML may itself hold tokens (math inside inline code), hence the loop.
  while (html.includes('\uE000')) html = html.replace(/\uE000(\d+)\uE001/g, (_, i) => stash[Number(i)]);
  return html;
}

function groupBlocks(rawLines: string[]): string {
  const out: string[] = [];
  let paragraph: string[] = [];
  let inList = false;

  const flushParagraph = () => {
    // <div>, not <p>: a paragraph may contain block-level formulas and diagrams.
    if (paragraph.length > 0) out.push(`<div class="md-p">${paragraph.join(' ')}</div>`);
    paragraph = [];
  };
  const flushList = () => {
    if (inList) out.push('</ul>');
    inList = false;
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();

    if (isTableRow(line) && /^\|(\s*:?-+:?\s*\|)+$/.test(rawLines[i + 1]?.trim() ?? '')) {
      flushParagraph();
      flushList();
      const aligns = cells(rawLines[i + 1].trim()).map((c) =>
        c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left'
      );
      const row = (source: string, tag: 'th' | 'td') =>
        `<tr>${cells(source).map((c, n) => `<${tag} class="md-${tag}" style="text-align:${aligns[n] ?? 'left'}">${c}</${tag}>`).join('')}</tr>`;
      let body = '';
      for (i += 2; i < rawLines.length && isTableRow(rawLines[i].trim()); i++) body += row(rawLines[i].trim(), 'td');
      out.push(
        `<div class="md-table-wrapper"><table class="md-table"><thead>${row(line, 'th')}</thead><tbody>${body}</tbody></table></div>`
      );
      i--;
    } else if (!line) {
      flushParagraph();
      flushList();
      out.push('<div class="md-spacer"></div>');
    } else if (line.startsWith('<li')) {
      flushParagraph();
      if (!inList) out.push('<ul class="md-ul">');
      inList = true;
      out.push(line);
    } else {
      flushList();
      if (/^<(h[1-5r]|div|pre|blockquote|img|table)\b/.test(line)) {
        flushParagraph();
        out.push(line);
      } else {
        paragraph.push(line);
      }
    }
  }
  flushParagraph();
  flushList();
  return out.join('\n');
}

const isTableRow = (line: string) => line.length > 1 && line.startsWith('|') && line.endsWith('|');
const cells = (line: string) => line.split('|').slice(1, -1).map((c) => c.trim());
