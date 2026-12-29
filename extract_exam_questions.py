#!/usr/bin/env python3
"""Cuts the scanned semester papers into single questions.

The nightly workflow runs it after analyze_exam_papers.py, which chooses the papers:  python3 extract_exam_questions.py
Writes PYQ_Questions/<course>/<paper>/<question>.webp and web/public/pyq/<course>.json.
Only papers it has not tried before are cut; data/papers_without_questions.json lists those that failed.
After a change to the cutting or to data/exam_topics.txt, name the courses to cut them again:  ... EAEPC501 EAEPC502
Needs: pip install pymupdf pillow, and tesseract. Every question stays a picture of the scan, so nothing is retyped.

The papers print the question numbers in a column of their own and in a fixed order (1a, 1b, 1c, 2a ...).
A paper whose numbers cannot be followed is left out: students still have the PDF.
"""
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pymupdf
from PIL import Image, ImageFilter, ImageOps

import analyze_exam_papers as papers_tool

BASE = Path(__file__).resolve().parent
IMAGES = BASE / 'PYQ_Questions'
OUTPUT = BASE / 'web/public/pyq'
FAILED = BASE / 'data/papers_without_questions.json'

DPI = 200
MIN_QUESTIONS = 5
# Average agreement with the pattern; 2 is a perfect reading. Below this the numbering is partly guessed.
RELIABLE = 1.2
# How far a number may stand from the column of the others, in pixels.
COLUMN = 70
FOOTER = re.compile(r'^\W*note\b|scanned with|scanner|^page ?\d|p\.? ?t\.? ?o\b|^\W*\d{1,2}\W*$|good luck|all the best|^\W*end\W*$', re.I)
HEADING = re.compile(r'attempt|answer any|parts? (of|from)|following questions', re.I)
# A number as tesseract reads it: "1a", "Q.1(a)", "la", "Sa", "2(b)", "Q3", "i(b)", "(c)".
LABEL = re.compile(r'^[^\w(]*(?:q(?:ue|no)?s?\W{0,3})?([0-9lIiSsGBZ]|10)?\W{0,3}([a-e])?\W*$', re.I)
DIGIT = {'l': 1, 'i': 1, 's': 5, 'g': 6, 'b': 8, 'z': 2}


def ink(image):
    return image.convert('L').point(lambda v: 255 if v < 150 else 0)


def straight(image):
    """Turns the page by the angle that makes its text rows sharpest."""
    small = ink(image.resize((image.width // 4, image.height // 4)))

    def sharpness(angle):
        rows = small.rotate(angle, fillcolor=0).resize((1, small.height), Image.BOX).tobytes()
        return sum((a - b) ** 2 for a, b in zip(rows, rows[1:]))

    best = max((a / 4 for a in range(-14, 15)), key=sharpness)
    return image.rotate(best, Image.BICUBIC, fillcolor=255) if best else image


def read_words(image):
    png = io.BytesIO()
    image.save(png, 'PNG')
    out = subprocess.run(['nice', 'tesseract', '-', '-', '--psm', '4', 'tsv'], input=png.getvalue(), capture_output=True).stdout.decode(errors='ignore')
    words = []
    for line in out.splitlines()[1:]:
        c = line.split('\t')
        if len(c) == 12 and c[11].strip(' |_—-'):
            words.append({'x': int(c[6]), 'y': int(c[7]), 'w': int(c[8]), 'h': int(c[9]), 'text': c[11].strip(' |'), 'line': (c[2], c[3], c[4])})
    return words


def upright(image):
    """The page and its words, turned when the scan lies on its side."""
    best = (-1, image, [])
    for turn in (0, 90, 270, 180):
        turned = straight(image.rotate(turn, expand=True, fillcolor=255) if turn else image)
        words = read_words(turned)
        text = ' '.join(w['text'] for w in words)
        score = papers_tool.quality(text)
        if score > best[0]:
            best = (score, turned, words)
        if papers_tool.is_upright(text):
            break
    return best[1], best[2]


def load_pages(path):
    source = paper_file(path)
    if path.lower().endswith('.pdf'):
        with (pymupdf.open(source) if isinstance(source, Path) else pymupdf.open(stream=source.getvalue(), filetype='pdf')) as pdf:
            images = []
            for page in list(pdf)[:8]:
                pixels = page.get_pixmap(dpi=DPI, colorspace=pymupdf.csGRAY)
                images.append(Image.frombytes('L', (pixels.width, pixels.height), pixels.samples))
    else:
        image = ImageOps.exif_transpose(Image.open(source)).convert('L')
        images = [image.resize((1650, image.height * 1650 // image.width))]
    for image in images:
        image, words = upright(image)
        # Two pages side by side on one sheet.
        if image.width > image.height * 1.2:
            middle = image.width // 2
            for part in (image.crop((0, 0, middle, image.height)), image.crop((middle, 0, image.width, image.height))):
                yield part, read_words(part)
        else:
            yield image, words


def text_lines(words):
    lines = {}
    for w in words:
        lines.setdefault(w['line'], []).append(w)
    return sorted((sorted(line, key=lambda w: w['x']) for line in lines.values()), key=lambda line: min(w['y'] for w in line))


def candidates(words):
    """Places at the start of a text line that look like a question number: (x, y, number or None, letter or None, rest of the line)."""
    found = []
    for line in text_lines(words):
        for size in (3, 2, 1):
            if len(line) < size or line[size - 1]['x'] - line[0]['x'] > 90:
                continue
            m = LABEL.match(''.join(w['text'] for w in line[:size]))
            if m and (m[1] or m[2]):
                digit = m[1] and (int(m[1]) if m[1].isdigit() else DIGIT[m[1].lower()])
                rest = ' '.join(w['text'] for w in line[size:])
                found.append((line[0]['x'], min(w['y'] for w in line[:size]), digit, m[2] and m[2].lower(), rest))
                break
    return found


def agreement(number, letter, heading, slot):
    """How well a reading fits a place in the pattern. 0: not at all. heading: the last bare number above, as in "Q2" over "(a)"."""
    n, l = slot
    if l is None:
        return 1.5 if number == n and letter is None else 0
    letters = 1 if letter == l else 0.6 if {letter, l} in ({'c', 'e'}, {'b', 'd'}, {'a', 'e'}) else 0
    if number == n:
        return 1 + letters if letters else 0.8 if letter is None and l == 'a' else 0
    if number is None:
        return (1.8 if heading == n else 1.1) * letters
    if heading == n and letter == l:
        return 1.7  # some papers print 1a, 1b, 1c under every heading
    return 0.4 if letter == l else 0


def is_heading(mark):
    """"Q.2 Attempt any two parts" is no question."""
    return mark[4] is None and bool(HEADING.search(mark[5]))


def fit(marks):
    """Fits the marks to the usual pattern: a few questions that all have the same number of parts.
    Returns (score, pattern, {place in the pattern: mark})."""
    best = (0, [], {})
    headings, last_number = [], None
    for m in marks:
        if m[4] is None:
            last_number = m[3]
        headings.append(last_number)
    for parts in (1, 2, 3, 4, 5):
        for last in range(4, 9) if parts > 1 else range(5, 11):
            pattern = [(n, 'abcde'[k] if parts > 1 else None) for n in range(1, last + 1) for k in range(parts)]
            # table[j]: best (score, matches) after the first j places; one mark at a time, in reading order.
            table = [(-0.7 * j, ()) for j in range(len(pattern) + 1)]
            for i, m in enumerate(marks):
                if is_heading(m):
                    continue
                new = list(table)
                for j, slot in enumerate(pattern):
                    gain = agreement(m[3], m[4], headings[i], slot)
                    if gain and table[j][1]:
                        previous = marks[table[j][1][-1][1]]
                        if previous[0] == m[0] and m[2] - previous[2] < 28:
                            continue  # two readings of one line
                    if gain and table[j][0] + gain > new[j + 1][0]:
                        new[j + 1] = (table[j][0] + gain, (*table[j][1], (j, i)))
                for j in range(len(pattern)):
                    if new[j][0] - 0.7 > new[j + 1][0]:
                        new[j + 1] = (new[j][0] - 0.7, new[j][1])
                table = new
            if table[-1][0] > best[0]:
                best = (table[-1][0], pattern, {j: marks[i] for j, i in table[-1][1]})
    return best


def row_ink(image, top, bottom):
    """Share of dark pixels in each row, without the page edges and the vertical lines of the table."""
    side = image.width // 12
    if bottom <= top:
        return []
    window = ink(image.crop((side, top, image.width - side, bottom)))
    upright_lines = window.resize((window.width, 1), Image.BOX).point(lambda v: 255 if v > 190 else 0).filter(ImageFilter.MaxFilter(5))
    window.paste(0, mask=upright_lines.resize(window.size))
    return [v / 255 for v in window.resize((1, bottom - top), Image.BOX).tobytes()]


def boundary(image, y, floor=None):
    """Where to cut above a number at height y: (row, whether the cut is clean).
    A table line is best, else the emptiest row close by.
    floor: the number before. Some papers print a number in the middle of its table row, so the line can be far up."""
    top = max(0, y - 60)
    rows = row_ink(image, top, y + 3)
    if not rows:
        return top, True
    lines = [i for i, v in enumerate(rows) if v > 0.55]
    if lines:
        return top + lines[-1], True
    if floor is not None and floor < top:
        start = max(floor, y - 500)
        far = [i for i, v in enumerate(row_ink(image, start, top)) if v > 0.55]
        if far:
            return start + far[-1], True
    near = range(max(0, len(rows) - 30), len(rows))
    row = min(near, key=lambda i: (round(rows[i], 3), -i))
    return top + row, rows[row] < 0.012


def end_of_ink(image, y):
    """The last question has no number after it: follow its text and figure down to the first clear gap."""
    bottom = min(image.height, y + 600)
    rows = row_ink(image, y, bottom)
    last = 0
    for i, v in enumerate(rows):
        if v > 0.55:
            last = i  # the bottom line of the table
            break
        if v > 0.005:
            last = i
        elif i - last > 45:
            break
    return min(image.height, y + last + 12)


def paper_file(path):
    """The paper as a file, or its bytes from the repository when it is not on this computer."""
    if (BASE / path).exists():
        return BASE / path
    shown = subprocess.run(['git', 'show', f'origin/main:{path}'], cwd=BASE, capture_output=True, check=True)
    return io.BytesIO(shown.stdout)


def reread_column(image, x, page):
    """Reads only the strip with the numbers, enlarged and in three ways: each finds some that the others miss."""
    left, width = max(0, x - 45), 130
    strip = image.crop((left, 0, left + width, image.height))
    found = []
    for scale, mode, contrast in ((3, '6', None), (2, '11', 140), (3, '11', None)):
        shown = strip.point(lambda v: 0 if v < contrast else 255) if contrast else strip
        png = io.BytesIO()
        ImageOps.expand(shown.resize((width * scale, image.height * scale), Image.LANCZOS), 40, 255).save(png, 'PNG')
        out = subprocess.run(['nice', 'tesseract', '-', '-', '--psm', mode, '-c', 'tessedit_char_whitelist=Qq0123456789abcde().', 'tsv'],
                             input=png.getvalue(), capture_output=True).stdout.decode(errors='ignore')
        words = []
        for line in out.splitlines()[1:]:
            c = line.split('\t')
            if len(c) == 12 and c[11].strip():
                x0, y0, w, h = (int(v) for v in c[6:10])
                words.append({'x': left + (x0 - 40) // scale, 'y': (y0 - 40) // scale, 'w': w // scale, 'h': h // scale, 'text': c[11].strip(), 'line': (c[2], c[3], c[4])})
        found += [(page, *c) for c in candidates(words)]
    return found


def cut(path):
    """[(name, picture)] of a paper, or [] when its numbers cannot be followed."""
    pages = list(load_pages(path))
    marks = []
    for number, (_, words) in enumerate(pages):
        found = candidates(words)
        marks += [(number, *c) for c in found]
    if not marks:
        return []
    # The numbers stand in one column; the same shapes elsewhere are options, figures or marks.
    columns = [[m for m in marks if abs(m[1] - x) <= COLUMN] for x in {m[1] // 20 * 20 for m in marks if m[1] < 700}]
    if not columns:
        return []
    matched = max((fit(c) for c in columns), key=lambda f: f[0])[2]
    if len(matched) < 3:
        return []
    everywhere = sorted(m[1] for m in matched.values())
    for page in range(len(pages)):
        here = sorted(m[1] for m in matched.values() if m[0] == page) or everywhere
        middle = here[len(here) // 2]
        near = [m for m in marks if m[0] == page and abs(m[1] - middle) <= COLUMN]
        again = [m for m in reread_column(pages[page][0], middle, page) if all(abs(m[2] - n[2]) > 18 or not is_heading(n) and (m[3], m[4]) != (n[3], n[4]) for n in near)]
        marks = [m for m in marks if m[0] != page] + near + again
    marks.sort(key=lambda m: (m[0], m[2]))
    score, pattern, matched = fit(marks)
    if len(matched) < max(MIN_QUESTIONS, 0.7 * len(pattern)) or score < RELIABLE * len(pattern):
        print(f'  numbers unclear ({len(matched)} of {len(pattern)}, {score / len(pattern):.2f}): {path}', file=sys.stderr)
        return []
    # Some papers print "Q." above "2a": the question starts at the "Q.".
    for place, m in matched.items():
        above = [w['y'] for w in pages[m[0]][1] if re.fullmatch(r'\W*[QO]\W*', w['text']) and abs(w['x'] - m[1]) < 40 and 12 < m[2] - w['y'] < 50]
        if above:
            matched[place] = (m[0], m[1], min(above), *m[3:])
    # "Q.2 Attempt any two parts" is a heading. It only ends the question before it.
    headings = [(m[0], m[2]) for m in marks if is_heading(m)]
    questions = []
    places = sorted(matched)
    for place, following in zip(places, [*places[1:], None]):
        page, x, y = matched[place][:3]
        end = following is not None and (matched[following][0], matched[following][2])
        between = [h for h in headings if h > (page, y + 18) and (not end or h < end)]
        missing = pattern[place + 1:following]
        number, letter = pattern[place]
        name = f"{number}{letter or ''}"
        if missing:
            last = missing[-1]
            name += f"-{last[1] if last[0] == number and last[1] else str(last[0]) + (last[1] or '')}"
        # After a merged question the next heading may lie inside it.
        questions.append((name, (page, x, y), between[0] if between and not missing else end or None))
    result, cuts = [], []

    def cut_above(page, y):
        before = [m[2] for m in matched.values() if m[0] == page and m[2] < y - 15]
        # Above the first number of the paper stands its head, not a question.
        return boundary(pages[page][0], y, max(before) + 15 if before else 0 if page > questions[0][1][0] else None)

    for name, (page, x, y), end in questions:
        parts = []
        for p in range(page, (end[0] if end else page) + 1):
            image, all_words = pages[p]
            top, clean = cut_above(page, y) if p == page else (0, True)
            cuts.append(clean)
            bottom, clean = cut_above(p, end[1]) if end and p == end[0] else (image.height, True)
            cuts.append(clean)
            inside = [line for line in text_lines(all_words) if top - 4 <= min(w['y'] for w in line) < bottom - 8]
            inside = [line for line in inside if not FOOTER.search(' '.join(w['text'] for w in line)) or len(line) > 8]
            real = [w for line in inside for w in line if re.search(r'\w', w['text'])]
            if p > page and len(real) < 4:
                continue  # an empty or missing continuation
            low = bottom if end and p == end[0] else end_of_ink(image, max([w['y'] + w['h'] for w in real] or [y + 40]))
            if p > page:
                top = max(0, min(w['y'] for w in real) - 14)
            left = max(0, min([x, *(w['x'] for w in real)]) - 16)
            # As wide as the text of the page, so that a figure or a missed word at the side stays.
            right = min(image.width, max([w['x'] + w['w'] for w in all_words if re.search(r'\w', w['text'])] or [image.width]) + 24)
            if low - top > 12 and right - left > 12:
                parts.append(image.crop((left, top, right, low)))
        if not parts:
            continue
        picture = parts[0]
        if len(parts) > 1:
            picture = Image.new('L', (max(p.width for p in parts), sum(p.height for p in parts)), 255)
            y0 = 0
            for part in parts:
                picture.paste(part, (0, y0))
                y0 += part.height
        result.append((name, picture))
    # On a bent page straight cuts run through the text. Such a paper is better read as a PDF.
    if len(result) < MIN_QUESTIONS or cuts.count(False) > 0.15 * len(cuts):
        print(f'  {cuts.count(False)} of {len(cuts)} cuts not clean: {path}', file=sys.stderr)
        return []
    return result


def save(folder, name, picture):
    picture = ImageOps.autocontrast(picture, cutoff=(1, 40))
    if picture.width > 1100:
        picture = picture.resize((1100, round(picture.height * 1100 / picture.width)), Image.LANCZOS)
    folder.mkdir(parents=True, exist_ok=True)
    picture.save(folder / f'{name}.webp', quality=45, method=6)
    return picture.size


def paper_key(path):
    return hashlib.md5(path.encode()).hexdigest()[:8]


def extract(paper, code, topics):
    questions = []
    for name, picture in cut(paper['path']):
        text = '\n'.join(' '.join(w['text'] for w in line) for line in text_lines(read_words(picture)))
        if len(re.findall(r'[a-z]{3,}', text.lower())) < 2 and picture.height < 60:
            continue  # a scrap of a line
        width, height = save(IMAGES / code / paper_key(paper['path']), name, picture)
        body = papers_tool.questions_text(text)
        questions.append({'name': name, 'width': width, 'height': height, 'topics': [i for i, (_, _, pattern) in enumerate(topics) if pattern.search(body)], 'text': ' '.join(text.split())[:300]})
    return questions


def main(again=()):
    os.environ['OMP_THREAD_LIMIT'] = '1'
    analysis = json.loads((BASE / 'web/public/analytics.json').read_text())
    topics, _ = papers_tool.load_topics()
    OUTPUT.mkdir(exist_ok=True)
    failed = set(json.loads(FAILED.read_text())) if FAILED.exists() else set()
    with ThreadPoolExecutor(4) as pool:
        for subject in analysis['subjects'].values():
            code, file = subject['code'], OUTPUT / f"{subject['code']}.json"
            if again and code not in again:
                continue
            chosen = subject['papers']
            had = {p['key']: p['questions'] for p in json.loads(file.read_text())['papers']} if file.exists() and not again else {}
            new = [p for p in chosen if paper_key(p['path']) not in had and (again or p['path'] not in failed)]
            found = {paper_key(p['path']): q for p, q in zip(new, pool.map(lambda p: extract(p, code, topics[code]), new))}
            failed -= {p['path'] for p in new}
            failed |= {p['path'] for p in new if not found[paper_key(p['path'])]}
            questions = had | found
            papers = [{**{k: p[k] for k in ('path', 'exam', 'year')}, 'key': paper_key(p['path']), 'questions': q} for p in chosen if (q := questions.get(paper_key(p['path'])))]
            # A better scan of a paper can replace the one that was cut before.
            for folder in (IMAGES / code).glob('*'):
                if folder.name not in {p['key'] for p in papers}:
                    shutil.rmtree(folder)
            if papers:
                file.write_text(json.dumps({'topics': [t[1] for t in topics[code]], 'papers': papers}, ensure_ascii=False, separators=(',', ':')) + '\n')
            else:
                file.unlink(missing_ok=True)
            if new:
                print(f"{code}: {sum(len(q) for q in found.values())} questions from {sum(map(bool, found.values()))} of {len(new)} new papers", flush=True)
    FAILED.write_text(json.dumps(sorted(failed), ensure_ascii=False, indent=0) + '\n')
    # The site asks this list which courses have questions.
    codes = sorted(p.stem for p in OUTPUT.glob('*.json') if p.stem != 'index')
    (OUTPUT / 'index.json').write_text(json.dumps(codes) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])
