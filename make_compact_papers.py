#!/usr/bin/env python3
"""Makes the print versions of GATE and ISRO papers: two columns, English only, no empty space, answers at the end.

    python3 make_compact_papers.py              every paper in the list that has no print version yet
    python3 make_compact_papers.py 2026 SHAR    makes those again whose name contains one of the words

Any other PDF with a text layer, one question number per line start and options (a) to (d) can be tried like this:
    python3 make_compact_papers.py --try paper.pdf out.pdf

A paper is written only when nothing of its questions is missing. compact_papers.py explains how the pieces are moved.
Needs: pip install pymupdf pillow numpy fonttools, and tesseract for the SHAR papers, which are pictures.
"""
import json
import re
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pymupdf

import compact_papers as compact

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE / 'web/scripts'))
import extract_gate_questions as gate  # noqa: E402
import extract_isro_questions as isro  # noqa: E402

ISRO = isro.PAPERS
# Questions the check complains about although they are right: programs, block diagrams and stacked fractions. Compared with the paper by eye.
SEEN = {
    ('GATE_EC_2022_Question_Paper', '25.'), ('GATE_EC_2023_Question_Paper', '39.'), ('SHAR_2022_TA_Electronics_Instrumentation', '52.'), ('SHAR_2022_TA_Electronics_Instrumentation', '54.'), ('SHAR_2024_TA_ECE', '61.'), ('GATE_EC_2024_Question_Paper', '15.'),
    ('SHAR_2024_Scientific_Assistant_Computer_Science', '16.'), ('SHAR_2024_Scientific_Assistant_Computer_Science', '79.'),
    ('SHAR_2022_TA_CSE', '5.'), ('SHAR_2022_TA_CSE', '51.'), ('SHAR_2022_TA_CSE', '53.'), ('SHAR_2022_TA_ECE', '50.'), ('SHAR_2022_TA_ECE', '64.'),
}


def gate_paper(path, document):
    questions = [compact.Question(f'{n}.', [(document, page, area) for page, area in places]) for n, places in gate.areas(document)]
    compact.without_watermark(document)
    # Two sessions in one file: each starts with question 1.
    for i in [i for i, q in enumerate(questions) if q.number == '1.' and i][::-1]:
        questions.insert(i, 'Next session')
    return questions, None


def icrb_paper(path, document):
    """Hindi stands in the left column, English in the right one."""
    compact.no_frame(document)
    questions = []
    for number, page in enumerate(document):
        words = page.get_text('words')
        starts = sorted((w[1], w[4], w[2]) for w in words if re.fullmatch(r'\d{1,2}\.', w[4]) and 306 < w[0] < 313)
        footer = min([w[1] for w in words if w[1] > 650 and 'ICRB' in w[4]], default=720) - 4
        cuts = [compact.quiet_row(document, number, y, 307) for y, _, _ in starts] + [footer]
        questions += [compact.Question(label, [(document, number, pymupdf.Rect(x + 1.5, top, page.rect.width - 30, end))], numbered=False)
                      for (_, label, x), top, end in zip(starts, cuts, cuts[1:])]
    return questions, None


def shar_paper(path, document):
    """Every question is a picture. The PDF shows some of them out of proportion, so the pictures themselves are used."""
    found = isro.read_shar(path)
    pictures = compact.from_pictures([picture for _, picture, _ in found])
    compact.no_frame(pictures)
    return [compact.Question(f'{n}.', [(pictures, i, pictures[i].rect)], numbered=False) for i, (n, _, _) in enumerate(found)], compact.Reader(pictures, scanned=True, hindi=False)


# The papers before 2022 have other layouts. title, first and last page, number of questions. In 2013 all four sessions
# have the same questions in another order, so the first is enough.
PARTS = {
    2007: [('', 2, 22, 85)], 2008: [('', 2, 24, 85)], 2009: [('', 2, 16, 60)], 2010: [('', 2, 16, 65)], 2011: [('', 2, 17, 65)],
    2012: [('', 2, 14, 65)], 2013: [('', 3, 19, 65)],
    2014: [(f'{title}, set {k}', first, last, count) for k, aptitude, main in ((1, (6, 7), (8, 18)), (2, (25, 26), (27, 38)), (3, (45, 47), (48, 61)), (4, (68, 69), (70, 82)))
           for title, (first, last), count in (('General Aptitude', aptitude, 10), ('Electronics', main, 55))],
    2016: [(f'{title}, set {k}', first, last, count) for k, aptitude, main in ((1, (1, 2), (3, 19)), (2, (22, 24), (25, 38)), (3, (41, 43), (44, 62)))
           for title, (first, last), count in (('General Aptitude', aptitude, 10), ('Electronics', main, 55))],
    2018: [('General Aptitude', 1, 3, 10), ('Electronics', 4, 20, 55)],
    2019: [('General Aptitude', 1, 5, 10), ('Electronics', 6, 28, 55)],
    2020: [('General Aptitude', 1, 2, 10), ('Electronics', 3, 18, 55)],
    2021: [('General Aptitude', 1, 7, 10), ('Electronics', 8, 36, 55)],
}
# Scans, and how dark a dot must be to stay: the print of 2007 is faint.
SCANS = {2007: 0.82, 2008: 0.75, 2009: 0.8, 2010: 0.68, 2011: 0.68, 2019: 0.68, 2021: 0.68}
KEY_PAGES = {2012: [15, 16], 2014: [19, 39, 62, 83], 2016: [20, 21, 39, 40, 63, 64], 2017: [24, 25, 56, 57], 2018: [21, 22, 23], 2019: [29, 30, 31], 2020: [19, 20]}
KEY_ROW = re.compile(r'^(\d{1,2}) (?:\d )?(?:MCQ|MSQ|NAT|McQ) (GA|EC)\S* (.+?(?<! to)) ([12])(?: \S*)?$')


def older_gate_paper(path, document):
    year = int(path.parent.name)
    if year in (2015, 2017):
        return picture_paper(document)
    if year in SCANS:
        document = compact.clean_scan(document, SCANS[year])
    if year == 2016:
        compact.with_lost_letters(document)
    if year == 2014:
        compact.without_watermark(document, grey=True)
    reader = compact.Reader(document, scanned=year in SCANS or year == 2020, hindi=False)
    questions = []
    for title, first, last, count in PARTS[year]:
        label = r'Q\W{0,2}N[o0]\W{0,2} ?(\d{1,2})\W?' if year == 2020 else r'Q\W{0,2}(\d{1,2})\W?'
        items, missing = compact.items_of(reader, range(first - 1, last), count, label)
        for q in items:
            q.uncut |= year == 2020  # question and options are pictures of different size
        questions += [title] * bool(title) + items
        if missing:
            print(f'  GATE {year} {title}: numbers {missing} were not recognised, they stand in the question before')
    return questions, reader


def picture_paper(document):
    """2015 and 2017: "Question Number : 7" is text, the question is a picture. Then come the options with ticks, which give the answer."""
    compact.no_frame(document)
    usual = Counter(tuple(round(v) for v in i['bbox']) for page in document for i in page.get_image_info())
    questions, collecting, last = [], False, 99
    for number, page in enumerate(document):
        things = [(row[0], 0, row[2]) for row in compact.text_rows(page.get_text('words'))]
        things += [(i['bbox'][1], 1, pymupdf.Rect(i['bbox'])) for i in page.get_image_info() if usual[tuple(round(v) for v in i['bbox'])] < 6]  # more often: a watermark
        for _, picture, thing in sorted(things, key=lambda t: t[:2]):
            if picture and collecting:
                questions[-1].areas.append((document, number, thing))
            elif not picture and (m := re.search(r'uestion Number ?: ?(\d+)', thing)):
                n = int(m[1])
                if n < last - 20:
                    questions.append(f'Set {sum(isinstance(q, str) for q in questions) + 1}')
                questions.append(compact.Question(f'{n}.', [], numbered=False))
                collecting, last = True, n
            elif not picture and re.search(r'Options ?:|Correct Answer|Q\. ?No', thing):
                collecting = False
    return questions, compact.Reader(document, scanned=True, hindi=False)


def key_lines(document, pages, scanned):
    reader = compact.Reader(compact.clean_scan(document), True, False) if scanned else None
    for p in pages:
        for row in compact.text_rows(reader.words[p - 1] if scanned else document[p - 1].get_text('words')):
            yield row[2].replace('|', ' ').strip()


def older_answers(year):
    """[(number, answer)] from the official key, or [] when there is none. "GA 3" is General Aptitude, "2: 14" the second set."""
    folder = gate.PAPERS / str(year)
    document = pymupdf.open(folder / f"GATE_EC_{year}_{'Answer_Key' if year == 2021 else 'Question_Paper'}.pdf")
    if year == 2015:
        return ticked_answers(document)
    pages = range(1, len(document) + 1) if year == 2021 else KEY_PAGES.get(year, [])
    result, session, sessions = [], 0, {2014: 4, 2016: 3, 2017: 2}.get(year, 1)
    for line in key_lines(document, pages, year in (2019, 2021)):
        line = ' '.join(line.split())
        if year == 2012:
            found = [('EC', m[1], m[2]) for m in [re.match(r'EC (\d+) (Marks to All|[A-D])', line)] if m]
        elif year == 2014:
            session += line == 'GATE 2014'
            found = [(m[1], m[2], m[3]) for m in re.finditer(r'(GA|EC) (\d{1,2}) (.+?) [12](?= (?:GA|EC) |$)', line)]
        elif year == 2021:  # a picture whose first column is read badly, but the rows are in order
            m = re.match(r'^\S+ (?:\S+ )?(?:MCQ|McQ|NAT) (GA|EC) (.+?) [12] (?:1/3|2/3|0)$', line)
            found = [(m[1], str(len(result) + 1 - 10 * (len(result) >= 10)), m[2])] if m else []
        else:
            found = [(m[2], m[1], m[3]) for m in [KEY_ROW.match(line)] if m]
            if found and found[0][:2] == (('EC', '1') if year == 2017 and not any(k[1] == 'GA' for k in result if k[0] == session) or year == 2017 else ('GA', '1')):
                session += 1
        result += [(max(session, 1), *f) for f in found]
    expected = sessions * 65
    assert not pages or len(result) == expected and len(set(r[:3] for r in result)) == expected, f'{year}: {len(result)} answers found, {expected} expected'
    if year in SCANS and pages:
        # The answers of the scanned keys were checked against the paper once and are kept as a test of the question bank.
        checked = json.loads((BASE / 'web/tests/gate_official_keys.json').read_text())
        for i, (s, part, n, key) in enumerate(result):
            known = checked.get(f'gate-14{year % 100}{s}{int(n):02}') if part == 'EC' else None
            if (year, part, n) == (2019, 'EC', '23'):
                key = '1.98 to 2.02'  # read by eye
            if known:
                key = ' OR '.join(k if isinstance(k, str) else f'{k[0]:.10g} to {k[1]:.10g}' for k in known)
            result[i] = (s, part, n, key.upper() if len(key) == 1 else key)
            assert re.fullmatch(r'MTA|[A-D]|-?[\d.]+ to -?[\d.]+', key.split(' OR ')[0].upper().replace('TO', 'to')), f'{year} {part} {n}: "{key}"'
    assert not any(re.search(r'(\bto|:)\W*$', r[3]) for r in result), f'{year}: half an answer'
    result.sort(key=lambda r: (r[0], r[1] != 'GA' or year == 2017, int(r[2])))
    clean = lambda key: re.sub(r'\s*(:|to)\s*', ' to ', key.replace('\u2010', '-').replace('\u2212', '-').replace('Marks to All', 'MTA').replace('MTA*', 'MTA'))
    return [(f"{f'{s}: ' if sessions > 1 else ''}{'GA ' if part == 'GA' and year != 2017 else ''}{n}", clean(key)) for s, part, n, key in result]


def ticked_answers(document):
    result, session, last, options = [], 0, 99, []
    for page in document:
        things = [(row[0], 0, row[2]) for row in compact.text_rows(page.get_text('words'))] + [(i['bbox'][1], 1, pymupdf.Rect(i['bbox'])) for i in page.get_image_info()]
        for _, picture, thing in sorted(things, key=lambda t: t[:2]):
            if not picture and (m := re.search(r'uestion Number ?: ?(\d+)', thing)):
                session += int(m[1]) < last - 20
                last, options, reading = int(m[1]), [], False
            elif not picture and 'Options' in thing:
                reading = True
            elif not picture and last < 99 and (m := re.search(r'(?:Correct Answer ?:\s*|^\s*)(-?[\d.]+)(?:\s*to\s*(-?[\d.]+))?\s*$', thing)):
                result.append((f'{session}: {last}', f'{m[1]} to {m[2]}' if m[2] else m[1]))
            elif picture and last < 99 and reading:
                pixels = page.get_pixmap(dpi=100, clip=thing)
                rgb = np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width * 3].reshape(pixels.height, pixels.width, 3).astype(int)
                green, red = ((rgb[..., 1] > rgb[..., 0] + 40) & (rgb[..., 1] > rgb[..., 2] + 40)).sum(), ((rgb[..., 0] > rgb[..., 1] + 40) & (rgb[..., 0] > rgb[..., 2] + 40)).sum()
                options.append(green > red)
                if len(options) == 4:
                    result.append((f'{session}: {last}', ' or '.join('ABCD'[i] for i, right in enumerate(options) if right)))
                    reading = False
    assert len(result) == 195 and all(a for _, a in result), f'2015: {len(result)} answers, {[r for r in result if not r[1]]}'
    return result


def gate_answers(year):
    questions = [q for q in json.loads(gate.OUTPUT.read_text()) if q['year'] == year] if gate.OUTPUT.exists() else []
    return [(q['name'], q['key'].replace('MTA*', 'MTA')) for q in questions]


def isro_answers(name):
    bank = json.loads(isro.OUTPUT.read_text())
    paper = next((p['id'] for p in bank['papers'] if p['file'].endswith(f'{name}.pdf')), None)
    return [(str(q['number']), ' or '.join('ABCD'[i] for i in q['correct'])) for q in bank['questions'] if q['paper'] == paper]


def papers():
    """[(source, title, reader, answers)]"""
    result = []
    for folder in sorted(gate.PAPERS.glob('20*')):
        year = int(folder.name)
        older = year < gate.FIRST
        result.append((folder / f'GATE_EC_{year}_Question_Paper.pdf', f'GATE EC {year}', older_gate_paper if older else gate_paper, older_answers if older else gate_answers))
    for pattern, reader in (('*/*/ICRB_*', icrb_paper), ('*/*/SHAR_202[24]*', shar_paper)):
        for path in sorted(ISRO.glob(pattern + '.pdf')):
            if not re.search('Answer_Key|_Compact', path.name):
                title = path.stem.replace('ICRB', 'ISRO').replace('SHAR', 'ISRO SHAR').replace('_', ' ')
                result.append((path, title.replace(' SC ', ' Scientist/Engineer SC ').replace(' TA ', ' Technical Assistant '), reader, isro_answers))
    return result


def output_of(path):
    return path.with_name(path.stem.replace('_Question_Paper', '') + '_Compact.pdf')


def make(job):
    path, title, reader, answers = job
    document = pymupdf.open(path)
    pages = len(document)
    questions, words = reader(path, document)
    older = reader is older_gate_paper
    answers = answers(path.stem if reader in (icrb_paper, shar_paper) else int(path.parent.name))
    target = output_of(path)
    original = pymupdf.open(path)
    for q in questions:
        if isinstance(q, compact.Question) and not older and q.areas[0][0] is document and compact.lost_by_cleaning(original, document, [(n, r) for _, n, r in q.areas]) > 0.02:
            return f'{title}: NOT WRITTEN, taking out the watermark damaged question {q.number}'
    count, doubtful = compact.write(target, title, 'Print version: original questions' if older else 'Print version: English, original questions', questions, words, answers, fall_back=older)
    uncut = len(doubtful) + sum(isinstance(q, compact.Question) and q.uncut for q in questions) if older else 0
    doubtful = [] if older else [d for d in doubtful if (path.stem, d[0]) not in SEEN]
    if doubtful:
        target.unlink()
    return f"{title}: {sum(isinstance(q, compact.Question) and bool(q.number) for q in questions)} questions, {pages} pages -> {count}" + (f', {uncut} pieces shown uncut' if uncut else '') + (f', {len(answers)} answers' if older else '') + (f', NOT WRITTEN, look at {doubtful[:12]}' if doubtful else f', {target.stat().st_size // 1024} KB' if target.exists() else '')


def main(names):
    if names[:1] == ['--try']:
        document = compact.without_watermark(pymupdf.open(names[1]))
        reader = compact.Reader(document, scanned=False, hindi=False)
        print(compact.write(names[2], Path(names[1]).stem.replace('_', ' '), 'Print version', compact.find_questions(reader), reader))
        return
    jobs = [job for job in papers() if (any(n in job[0].name for n in names) if names else not output_of(job[0]).exists())]
    with ProcessPoolExecutor(4) as pool:
        for line in pool.map(make, jobs):
            print(line, flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
