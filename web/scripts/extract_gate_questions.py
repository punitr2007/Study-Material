#!/usr/bin/env python3
"""Cuts the official GATE EC papers into single questions with their official answers, General Aptitude included.

    python3 extract_gate_questions.py [year ...]     without a year: every paper that is not in the list yet

Writes GATE_ECE_Previous_Year_Papers/<year>/Questions/<number>.webp and web/public/gate_official_questions.json.
Every question stays a picture of the paper, so formulas and circuits are exact.
Papers from 2022 on carry their text. Older ones are scans or have another layout, and are left out.
Needs: pip install pymupdf pillow, and pdftotext.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageFilter

from extract_isro_questions import trimmed

NOTES = Path(__file__).resolve().parents[2]
PAPERS = NOTES / 'GATE_ECE_Previous_Year_Papers'
OUTPUT = NOTES / 'web/public/gate_official_questions.json'
FIRST = 2022
LENGTH = 65
DPI = 150

NUMBER = r'-?\d+(?:\.\d+)?'
KEY_LINE = re.compile(r'^\s*(\d{1,2})\s+(\d+)\s+(MCQ|MSQ|NAT)\s+([A-Z]{2})\s+(\S.*?)\s+([12])\s*$', re.M)


def read_answer(kind, key):
    """The key as the site grades it. "OR" separates answers that are all accepted; MTA means marks to all."""
    if key.startswith('MTA'):
        return {'correctAnswers': [] if kind == 'NAT' else [0, 1, 2, 3], 'marksToAll': True}
    accepted = []
    for part in re.split(r'\s+OR\s+', key):
        if kind == 'NAT':
            low, high = (float(v) for v in re.fullmatch(rf'({NUMBER})\s+to\s+({NUMBER})', part).groups())
            accepted.append({'correctAnswers': [], 'ansMin': min(low, high), 'ansMax': max(low, high)})
        else:
            assert re.fullmatch(r'[A-D](\s*[;,]\s*[A-D])*', part), f'answer not understood: {key}'
            accepted.append({'correctAnswers': ['ABCD'.index(o) for o in re.findall('[A-D]', part)]})
    if kind == 'MCQ':
        return {'correctAnswers': sorted({i for a in accepted for i in a['correctAnswers']})}
    return accepted[0] | ({'also': accepted[1:]} if len(accepted) > 1 else {})


def read_key(path, sessions=1):
    """[{number: {...}}] per session."""
    text = subprocess.run(['pdftotext', '-layout', str(path), '-'], capture_output=True, text=True, check=True).stdout
    rows = [{'number': int(n), 'section': section, 'type': kind, 'marks': int(marks), 'key': ' '.join(key.split()), **read_answer(kind, key)}
            for n, _, kind, section, key, marks in KEY_LINE.findall(text)]
    keys = [{r['number']: r for r in rows[i:i + LENGTH]} for i in range(0, len(rows), LENGTH)]
    assert len(rows) == sessions * LENGTH and all(sorted(k) == list(range(1, LENGTH + 1)) and sum(r['marks'] for r in k.values()) == 100 for k in keys), \
        f'{len(rows)} lines of the answer key {path.name} were understood, {sessions * LENGTH} expected'
    return keys


def without_empty_rows(image):
    """Cuts off what lies under the last text or figure: empty table rows, and the watermark, which is paler."""
    dark = image.convert('L').point(lambda v: 255 if v < 120 else 0)
    # The lines of the table: columns and rows that are dark almost throughout.
    columns = dark.resize((dark.width, 1), Image.BOX).point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(5))
    dark.paste(0, mask=columns.resize(dark.size))
    rows = dark.resize((1, dark.height), Image.BOX).tobytes()
    last = max((y for y, v in enumerate(rows) if 0 < v < 128), default=0)
    return image.crop((0, 0, image.width, min(image.height, last + 14))) if last else None


def page_marks(page):
    """(y, question number, or None for a heading like "Q.1 - Q.5 Carry ONE mark") from top to bottom, and where the content of the page starts and ends."""
    lines = {}
    for x0, y0, _, y1, word, *_ in page.get_text('words'):
        lines.setdefault(round(y0 / 4), []).append((x0, y0, y1, word))
    marks, bottom = [], page.rect.height
    # The logo of the institute.
    top = max((i['bbox'][3] for i in page.get_image_info() if i['bbox'][1] < 60 and i['bbox'][3] < 120), default=0)
    borders = [(d['rect'].y0 + d['rect'].y1) / 2 for d in page.get_drawings() if d['rect'].height < 2 and d['rect'].width > 150]
    for line in lines.values():
        line.sort()
        text, y0, y1 = ' '.join(w[3] for w in line), min(w[1] for w in line), max(w[2] for w in line)
        if re.search(r'^Page \d+|Page \d+ of|Organi[sz]ing Institute', text):
            bottom = min(bottom, y0)
        elif y0 < 75 and re.search(r'\((EC\d?|GA)\)|Engineering|GATE', text) and not text.startswith('Q'):
            top = max(top, y1)
        if re.search(r'END OF|Answer Key|Key/Range|^Q\. ?No\b', text):  # some papers have the key on their last pages
            marks.append((y0, None))
            continue
        found = re.match(r'Q\. ?(\d{1,2})\b', text)
        if found and line[0][0] < 115:
            # Tall letters and formulas beside the number reach above it.
            y0 = min(w[1] for w in page.get_text('words') if w[1] < y1 and w[3] > y0 + 2 and w[1] > y0 - 12)
            # The number can stand in the middle of its table row. The row starts at the line above it.
            y0 = max([b + 5 for b in borders if y0 - 60 < b < y0 + 4], default=y0)
            marks.append((y0, None if re.search(r'Carry|Q\. ?\d+.{1,9}Q\. ?\d+', text) else int(found[1])))
        elif re.match(r'(General Aptitude|Electronics .{1,30}Engineering|Part|Section)\b', text) and y0 > 75 and len(line) < 9:
            marks.append((y0, None))
    return sorted(marks, key=lambda m: m[0]), top, bottom


def areas(pdf):
    """[(number, [(page, rectangle)])] in the order of the paper."""
    questions = []
    for page in pdf:
        marks, top, bottom = page_marks(page)
        new_session = next((number for _, number in marks if number), None) == 1
        pieces = [(top, 'continued'), *((y - 4, number) for y, number in marks), (bottom, None)]
        for (start, number), (end, _) in zip(pieces, pieces[1:]):
            through = [w[4] for w in page.get_text('words') if w[1] + 0.3 * (w[3] - w[1]) < start < w[3] - 0.3 * (w[3] - w[1])]
            assert number is None or number == 'continued' or not through, f'page {page.number + 1}: the cut above question {number} runs through "{" ".join(through)}"'
            if number is None:
                questions.append(None)  # after a heading nothing belongs to the question before
            elif number != 'continued':
                questions.append((number, []))
            elif new_session or not questions or not questions[-1] or end - start < 12:
                continue
            if number is not None:
                questions[-1][1].append((page.number, pymupdf.Rect(0, start, page.rect.width, end)))
    return [q for q in questions if q]


def cut(path):
    """[(number, picture, text)] in the order of the paper."""
    result = []
    with pymupdf.open(path) as pdf:
        for number, places in areas(pdf):
            parts, texts = [], []
            for page, area in places:
                pixels = pdf[page].get_pixmap(dpi=DPI, clip=area)
                parts.append(Image.frombytes('RGB', (pixels.width, pixels.height), pixels.samples))
                texts.append(' '.join(pdf[page].get_text(clip=area).split()))
            parts = [trimmed(p) for p in map(without_empty_rows, parts) if p]
            # Trimming cuts each part to its own ink; the left edges have to line up again.
            picture = Image.new('RGB', (max(p.width for p in parts), sum(p.height for p in parts)), 'white')
            y = 0
            for part in parts:
                picture.paste(part, (0, y))
                y += part.height
            result.append((number, picture, ' '.join(texts).strip()))
    return result


def extract(year):
    folder = PAPERS / str(year)
    found = cut(folder / f'GATE_EC_{year}_Question_Paper.pdf')
    numbers, sessions = [n for n, *_ in found], len(found) // LENGTH
    assert sessions and numbers == list(range(1, LENGTH + 1)) * sessions, f'{year}: the questions do not run from 1 to {LENGTH}: {numbers}'
    keys, questions = read_key(folder / f'GATE_EC_{year}_Answer_Key.pdf', sessions), []
    (folder / 'Questions').mkdir(exist_ok=True)
    for i, (number, picture, text) in enumerate(found):
        session = i // LENGTH + 1
        name = f'{session}-{number}' if sessions > 1 else str(number)
        if picture.width > 1100:
            picture = picture.resize((1100, round(picture.height * 1100 / picture.width)), Image.LANCZOS)
        picture.save(folder / 'Questions' / f'{name}.webp', quality=70, method=6)
        questions.append({'id': f'gate-{year}-{name}', 'year': year, 'name': name, **keys[session - 1][number], 'width': picture.width, 'height': picture.height, 'text': text})
    print(f'GATE {year}: {len(questions)} questions')
    return questions


def main(years):
    kept = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else []
    years = years or sorted({int(p.name) for p in PAPERS.glob('20*') if int(p.name) >= FIRST} - {q['year'] for q in kept})
    questions = [q for q in kept if q['year'] not in years] + [q for year in years for q in extract(year)]
    questions.sort(key=lambda q: -q['year'])
    OUTPUT.write_text(json.dumps(questions, ensure_ascii=False, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main([int(y) for y in sys.argv[1:]])
