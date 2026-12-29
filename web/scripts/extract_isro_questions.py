#!/usr/bin/env python3
"""Cuts the ISRO papers that have official answers into single questions.

Writes ISRO_Previous_Year_Papers/Questions/<paper>/<number>.webp and web/public/isro_questions.json.
Every question stays a picture of the original, so formulas and circuits are exact.
Needs: pip install pymupdf pillow, and tesseract (its text is used for search and screen readers only).
"""
import io
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops

NOTES = Path(__file__).resolve().parents[2]
PAPERS = NOTES / 'ISRO_Previous_Year_Papers'
IMAGES = PAPERS / 'Questions'
OUTPUT = NOTES / 'web/public/isro_questions.json'

SC, TA = 'Scientist_Engineer_SC', 'Technical_Assistant'
# id, title, branch, file, reader
SOURCES = [
    ('icrb-2025-electronics', 'ISRO central 2025: Scientist/Engineer SC', 'Electronics', f'{SC}/Electronics/ICRB_2025_SC_Electronics', 'icrb'),
    ('icrb-2025-cs', 'ISRO central 2025: Scientist/Engineer SC', 'Computer Science', f'{SC}/Computer_Science/ICRB_2025_SC_Computer_Science', 'icrb'),
    ('shar-2024-ece', 'SHAR 2024: Technical Assistant', 'Electronics', f'{TA}/Electronics/SHAR_2024_TA_ECE', 'shar'),
    ('shar-2024-cs', 'SHAR 2024: Scientific Assistant', 'Computer Science', f'{TA}/Computer_Science/SHAR_2024_Scientific_Assistant_Computer_Science', 'shar'),
    ('shar-2022-ece', 'SHAR 2022: Technical Assistant', 'Electronics', f'{TA}/Electronics/SHAR_2022_TA_ECE', 'shar'),
    ('shar-2022-instrumentation', 'SHAR 2022: Technical Assistant (instrumentation)', 'Electronics', f'{TA}/Electronics/SHAR_2022_TA_Electronics_Instrumentation', 'shar'),
    ('shar-2022-cse', 'SHAR 2022: Technical Assistant', 'Computer Science', f'{TA}/Computer_Science/SHAR_2022_TA_CSE', 'shar'),
    ('shar-2022-cs', 'SHAR 2022: Scientific Assistant', 'Computer Science', f'{TA}/Computer_Science/SHAR_2022_Scientific_Assistant_Computer_Science', 'shar'),
]


def trimmed(image, margin=12):
    image = image.convert('RGB')
    box = ImageChops.difference(image, Image.new('RGB', image.size, 'white')).convert('L').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not box:
        return image
    return image.crop((max(0, box[0] - margin), max(0, box[1] - margin), min(image.width, box[2] + margin), min(image.height, box[3] + margin)))


def is_tick(image):
    """The tick of the correct option is green, the crosses are red."""
    green = red = 0
    for r, g, b in image.convert('RGB').getdata():
        green += g > r + 40 and g > b + 40
        red += r > g + 40 and r > b + 40
    assert green or red, 'neither a tick nor a cross'
    return green > red


def read_shar(path):
    """One picture per question, then a tick or cross before each of its four options."""
    with pymupdf.open(path) as pdf:
        blocks = []
        for page in pdf:
            for info in sorted(page.get_image_info(xrefs=True), key=lambda i: i['bbox'][1]):
                picture = Image.open(io.BytesIO(pdf.extract_image(info['xref'])['image']))
                if info['width'] <= 40 and info['height'] <= 40:
                    if not blocks:
                        continue  # the legend on the first page
                    blocks[-1][1].append(is_tick(picture))
                else:
                    blocks.append((picture, []))
        text = '\n'.join(page.get_text() for page in pdf)
    blocks = [b for b in blocks if b[1]]
    assert all(len(marks) == 4 and sum(marks) == 1 for _, marks in blocks), [(i, m) for i, (_, m) in enumerate(blocks) if len(m) != 4 or sum(m) != 1][:5]
    if 'Question Number :' in text:
        # The 2024 papers print every question in English and then in Hindi.
        numbers = [int(n) for n in re.findall(r'Question Number : (\d+)', text)]
        assert numbers == [n for n in range(1, len(blocks) // 2 + 1) for _ in range(2)], numbers[:12]
        english, hindi = blocks[::2], blocks[1::2]
        assert all(e[1] == h[1] for e, h in zip(english, hindi)), 'the two languages disagree on an answer'
        blocks = english
    return [(n, picture, [marks.index(True)]) for n, (picture, marks) in enumerate(blocks, 1)]


def read_key(path):
    """{number: options} for set A. Some questions accept two options. Questions that ISRO excluded are missing."""
    text = subprocess.run(['pdftotext', '-layout', str(path), '-'], capture_output=True, text=True, check=True).stdout
    key = {int(n): ['abcd'.index(o) for o in options.split(' or ')] for n, options in re.findall(r'^\s+(\d+)\.\s+\(([a-d](?: or [a-d])*)\)', text, re.M)}
    excluded = {int(n) for n in re.findall(r'^\s+(\d+)\(\*\)\.', text, re.M)}
    assert sorted([*key, *excluded]) == list(range(1, len(key) + len(excluded) + 1)), 'a line of the answer key was not understood'
    return key


def blank_row_above(image, y):
    """A formula can reach above the line of the question number."""
    grey = image.convert('L')
    while y > 0 and grey.crop((0, y - 1, grey.width, y)).getextrema()[0] < 200:
        y -= 1
    return y


def read_icrb(path):
    """Two columns: Hindi left, English right. A question reaches from its number to the next number or the footer."""
    key = read_key(path.with_name(path.stem + '_Answer_Key_Revised.pdf'))
    found = []
    with pymupdf.open(path) as pdf:
        for page in pdf:
            words = page.get_text('words')
            # The instructions on the cover are numbered too, but further left.
            starts = sorted((w[1], int(w[4][:-1]), w[0]) for w in words if re.fullmatch(r'\d{1,2}\.', w[4]) and 307 < w[0] < 312)
            bottom = min([w[1] for w in words if w[1] > 650 and 'ICRB' in w[4]], default=720) - 4
            if not starts:
                continue
            pixels = page.get_pixmap(dpi=170, clip=pymupdf.Rect(starts[0][2] + 16, 100, page.rect.width - 40, bottom))
            column = Image.frombytes('RGB', (pixels.width, pixels.height), pixels.samples)
            cuts = [blank_row_above(column, round((top + 1 - 100) * 170 / 72)) for top, _, _ in starts] + [column.height]
            for (_, number, _), top, end in zip(starts, cuts, cuts[1:]):
                inside = [w[4].lower() for w in words if w[0] > 307 and top - 3 <= (w[1] - 100) * 170 / 72 < end]
                assert all(f'({o})' in inside for o in 'abcd'), f'question {number} does not have all four options: {inside[-12:]}'
                found.append((number, column.crop((0, top, column.width, end))))
    assert [n for n, _ in found] == list(range(1, len(found) + 1)), [n for n, _ in found]
    assert set(key) <= {n for n, _ in found}, 'the key has questions the paper does not'
    return [(n, picture, key[n]) for n, picture in found if n in key]


def save(paper, number, picture):
    picture = trimmed(picture)
    if picture.width > 1100:
        picture = picture.resize((1100, round(picture.height * 1100 / picture.width)), Image.LANCZOS)
    folder = IMAGES / paper
    folder.mkdir(parents=True, exist_ok=True)
    picture.save(folder / f'{number}.webp', quality=70, method=6)
    png = io.BytesIO()
    picture.save(png, 'PNG')
    text = subprocess.run(['tesseract', '-', '-', '--psm', '6'], input=png.getvalue(), capture_output=True).stdout.decode(errors='ignore')
    return picture.width, picture.height, ' '.join(text.split())


def main():
    papers, questions = [], []
    with ThreadPoolExecutor(5) as pool:
        for paper, title, branch, file, reader in SOURCES:
            found = {'icrb': read_icrb, 'shar': read_shar}[reader](PAPERS / f'{file}.pdf')
            saved = pool.map(lambda q: save(paper, q[0], q[1]), found)
            for (number, _, correct), (width, height, text) in zip(found, saved):
                # Part B of the central paper is aptitude: 1 or 2 marks, printed in the question, and no negative marks.
                aptitude = reader == 'icrb' and number > 80
                marks = int(re.search(r'\((\d) ?marks?', text)[1]) if aptitude else 1
                questions.append({'id': f'isro-{paper}-{number}', 'paper': paper, 'number': number, 'width': width, 'height': height, 'correct': correct, 'marks': marks, 'negative': not aptitude, 'text': text})
            papers.append({'id': paper, 'title': title, 'branch': branch, 'file': f'{file}.pdf', 'questionCount': len(found)})
            print(f'{title}, {branch}: {len(found)} questions')
    OUTPUT.write_text(json.dumps({'papers': papers, 'questions': questions}, ensure_ascii=False, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
