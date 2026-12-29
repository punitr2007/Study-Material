#!/usr/bin/env python3
"""Reads the semester question papers and writes web/public/analytics.json: how many papers asked each topic.

The nightly workflow runs it after new papers arrived:  python3 analyze_exam_papers.py
Needs pdftotext, pdftoppm (poppler), tesseract and pip install pillow. The text of a paper is kept in data/paper_text/,
so only new papers are read. Delete a text there to have its paper read again. Topics and their wordings are in data/exam_topics.txt.
"""
import hashlib
import json
import os
import re
import subprocess
import tempfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from PIL import Image

BASE = Path(__file__).resolve().parent
CACHE = BASE / 'data/paper_text'
CATALOG = BASE / 'web/public/catalog.json'
OUTPUT = BASE / 'web/public/analytics.json'

# Two texts of one subject that share this part of their three-word sequences are the same paper.
SAME_PAPER = 0.5
MIN_WORDS = 50

COMMON = set('find determine explain discuss derive system question marks attempt time what with that from given using '
             'following signal function each prove obtain write design show between draw examination semester course code '
             'title note missing data assumed random variable matrix output input value state define describe circuit '
             'figure shown equation where which have'.split())
# Lines of the paper's head. The course title there would count as a topic.
HEAD = re.compile(r'course|title|^\W*[a-z]{5} ?\d{2,3}\b|\bcode|semester|examination|roll|max|b\.? ?tech|time ?[:-]|hours|total no|note ?[:-]')
KINDS = [
    ('Write code', r'\b(write|develop) .{0,25}(vhdl|verilog|code|program|pseudo)|vhdl|verilog|assembly'),
    ('Derive or prove', r'derive|derivation|\bprove|proof|show that|verify'),
    ('Design or draw', r'\bdesign|\bdraw|sketch|\bplot|implement|reali[sz]e|construct|block diagram'),
    ('Explain or compare', r'explain|describe|discuss|define|compare|differentiat|distinguish|what (is|are|do)|why|state (the|and)|short note|list|advantages|difference between'),
    ('Calculate', r'\bfind|calculat|determin|comput|evaluat|obtain|solve|minimi[sz]e|simplif|estimate|what (value|will)|convert|check (if|whether)|reduce'),
]
KINDS = [(name, re.compile(p)) for name, p in KINDS]


def words(text):
    return re.findall(r'[a-z]{4,}', text.lower())


def quality(text):
    found = words(text)
    return sum(w in COMMON for w in found) * 3 + len(found)


def is_upright(text):
    """A page read upside down gives many words too, but not the usual ones of an exam."""
    found = words(text)
    return quality(text) > 150 and sum(w in COMMON for w in found) > len(found) / 12


def run(*command):
    return subprocess.run(command, capture_output=True).stdout.decode(errors='ignore')


def read_image(path):
    """Text of one page image. Scans that lie on their side are turned."""
    best = ''
    for turn in ('0', '90', '270', '180'):
        page = str(path)
        if turn != '0':
            page = f'{path}.turned.png'
            Image.open(path).rotate(-int(turn), expand=True).save(page)
        text = run('nice', 'tesseract', page, '-', '--psm', '4')
        if quality(text) > quality(best):
            best = text
        if is_upright(best):
            break
    return best


def read_paper(source, pages=8):
    with tempfile.TemporaryDirectory() as folder:
        text = ''
        if source.suffix.lower() == '.pdf':
            text = run('pdftotext', '-layout', str(source), '-')
            run('pdftoppm', '-r', '250', '-gray', '-l', str(pages), str(source), f'{folder}/page')
        elif source.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'):
            Image.open(source).convert('L').save(f'{folder}/page.jpg')
        scanned = '\f'.join(read_image(page) for page in sorted(Path(folder).glob('page*')))
        # Many scans carry a hidden text layer of poor quality.
        return max(text, scanned, key=quality)


def kept_text(relative_path):
    return CACHE / (hashlib.md5(relative_path.encode()).hexdigest()[:12] + '.txt')


def keep_text(relative_path, text):
    CACHE.mkdir(exist_ok=True)
    kept_text(relative_path).write_text(text)


def paper_text(relative_path):
    kept = kept_text(relative_path)
    if kept.exists():
        return kept.read_text()
    if not (BASE / relative_path).exists():
        return ''
    text = read_paper(BASE / relative_path)
    keep_text(relative_path, text)
    return text


def load_topics():
    topics, only = defaultdict(list), {}
    for line in (BASE / 'data/exam_topics.txt').read_text().splitlines():
        if line.startswith('['):
            code = line.strip('[]')
        elif line.startswith('only :: '):
            only[code] = re.compile(line.removeprefix('only :: '))
        elif line and not line.startswith('#'):
            unit, title, pattern = line.split(' :: ')
            topics[code].append((int(unit), title, re.compile(pattern)))
    return topics, only


def exam_of(text, doc):
    """The paper's own head decides, because some files lie in the wrong folder."""
    for source in (' '.join(text.lower().split())[:1500], doc['filename'].lower(), doc['sub_category'].lower()):
        found = re.search(r'(mid|end).{0,3}(sem|term)', source)
        if found:
            return found.group(1)
    return 'end'


def year_of(doc, text):
    if doc['year']:
        return doc['year']
    found = re.findall(r'\b20[12]\d\b', text[:1500])
    return found[0] if found else ''


def questions_text(text):
    lines = [' '.join(line.lower().split()) for line in text.splitlines()]
    return '\n'.join(line for i, line in enumerate(lines) if line and not (i < 40 and HEAD.search(line)))


def kinds_around(text, match):
    """How the question is put: the instruction nearest before the topic, else right after it."""
    before, after = text[max(0, match.start() - 160):match.end()], text[match.end():match.end() + 80]
    nearest = [(max(m.start() for m in found), name) for name, p in KINDS if (found := list(p.finditer(before)))]
    if nearest:
        return max(nearest)[1]
    following = [(m.start(), name) for name, p in KINDS if (m := p.search(after))]
    return min(following)[1] if following else None


def damaged(relative_path):
    """A PDF that was once saved as text has these marks all over: its pages stay blank."""
    source = BASE / relative_path
    return source.exists() and source.read_bytes().count('\ufffd'.encode()) > 200


def belongs(doc, text, only):
    head = ' '.join(text.split())[:600].lower()
    return only is None or bool(only.search(doc['filename'].lower()) or only.search(head))


def one_copy_each(papers):
    """Keeps the best-read copy of every paper."""
    kept = []
    for paper in sorted(papers, key=lambda p: -quality(p['text'])):
        w = words(paper['text'])
        paper['sequences'] = set(zip(w, w[1:], w[2:]))
        if not any(len(paper['sequences'] & k['sequences']) > SAME_PAPER * min(len(paper['sequences']), len(k['sequences'])) for k in kept):
            kept.append(paper)
    return kept


def analyse(subject, docs, texts, topics, only):
    readable = []
    for doc in docs:
        text = texts[doc['relative_path']]
        if len(words(text)) >= MIN_WORDS and quality(text) >= MIN_WORDS + 30 and belongs(doc, text, only) and not damaged(doc['relative_path']):
            readable.append({'doc': doc, 'text': text})
    papers = one_copy_each(readable)
    for p in papers:
        p['exam'], p['year'], p['body'] = exam_of(p['text'], p['doc']), year_of(p['doc'], p['text']), questions_text(p['text'])
    papers.sort(key=lambda p: (p['year'], p['exam']), reverse=True)

    result = []
    for unit, title, pattern in topics:
        asked, kinds = [], Counter()
        for i, p in enumerate(papers):
            matches = list(pattern.finditer(p['body']))
            if matches:
                asked.append(i)
                kinds.update({k for m in matches if (k := kinds_around(p['body'], m))})
        if asked:
            result.append({'unit': unit, 'topic': title, 'papers': asked, 'kinds': dict(kinds.most_common())})
    result.sort(key=lambda t: -len(t['papers']))
    return {
        'name': subject['name'], 'code': subject['code'], 'semester': subject['semester'],
        'files': len(docs), 'papers': [{'path': p['doc']['relative_path'], 'exam': p['exam'], 'year': p['year']} for p in papers],
        'topics': result,
    }


def main():
    os.environ['OMP_THREAD_LIMIT'] = '1'
    catalog = json.loads(CATALOG.read_text())
    topics, only = load_topics()
    docs = defaultdict(list)
    for doc in catalog['documents']:
        if doc['category'] == 'downloaded_pyqs':
            docs[doc['subject_id']].append(doc)
    paths = [d['relative_path'] for group in docs.values() for d in group]
    with ThreadPoolExecutor(4) as pool:
        texts = dict(zip(paths, pool.map(paper_text, paths)))

    subjects = {}
    for subject in catalog['subjects']:
        if docs[subject['id']] and topics.get(subject['code']):
            subjects[subject['id']] = analyse(subject, docs[subject['id']], texts, topics[subject['code']], only.get(subject['code']))
    OUTPUT.write_text(json.dumps({'generated': date.today().isoformat(), 'subjects': subjects}, ensure_ascii=False, separators=(',', ':')) + '\n')
    for s in subjects.values():
        print(f"{s['code']}: {len(s['papers'])} different papers from {s['files']} files, {len(s['topics'])} topics")


if __name__ == '__main__':
    main()
