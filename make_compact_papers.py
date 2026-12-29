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
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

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
    if gate.FIRST <= int(path.parent.name):
        questions = [compact.Question(f'{n}.', [(document, page, area) for page, area in places]) for n, places in gate.areas(document)]
        compact.without_watermark(document)
        # Two sessions in one file: each starts with question 1.
        for i in [i for i, q in enumerate(questions) if q.number == '1.' and i][::-1]:
            questions.insert(i, 'Next session')
        return questions, None
    compact.without_watermark(document)
    reader = compact.Reader(document, scanned=False, hindi=False)
    found = compact.find_questions(reader)
    # General Aptitude, then the subject. The numbers after that are the lines of the answer key.
    parts = [i for i, q in enumerate(found) if q == ''] + [len(found)] * 2
    return ['Electronics' if q == '' else q for q in found[:parts[1]]], reader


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


def gate_answers(year):
    questions = [q for q in json.loads(gate.OUTPUT.read_text()) if q['year'] == year] if gate.OUTPUT.exists() else []
    return [(q['name'], q['key'].replace('MTA*', 'MTA')) for q in questions]


def isro_answers(name):
    bank = json.loads(isro.OUTPUT.read_text())
    paper = next((p['id'] for p in bank['papers'] if p['file'].endswith(f'{name}.pdf')), None)
    return [(str(q['number']), ' or '.join('ABCD'[i] for i in q['correct'])) for q in bank['questions'] if q['paper'] == paper]


def papers():
    """[(source, title, reader, answers)]"""
    result = [(p / f'GATE_EC_{p.name}_Question_Paper.pdf', f'GATE EC {p.name}', gate_paper, gate_answers(int(p.name)))
              for p in sorted(gate.PAPERS.glob('20*')) if int(p.name) >= gate.FIRST]
    for pattern, reader in (('*/*/ICRB_*', icrb_paper), ('*/*/SHAR_202[24]*', shar_paper)):
        for path in sorted(ISRO.glob(pattern + '.pdf')):
            if not re.search('Answer_Key|_Compact', path.name):
                title = path.stem.replace('ICRB', 'ISRO').replace('SHAR', 'ISRO SHAR').replace('_', ' ')
                result.append((path, title.replace(' SC ', ' Scientist/Engineer SC ').replace(' TA ', ' Technical Assistant '), reader, isro_answers(path.stem)))
    return result


def output_of(path):
    return path.with_name(path.stem.replace('_Question_Paper', '') + '_Compact.pdf')


def make(job):
    path, title, reader, answers = job
    document = pymupdf.open(path)
    pages = len(document)
    questions, words = reader(path, document)
    target = output_of(path)
    original = pymupdf.open(path)
    for q in questions:
        if isinstance(q, compact.Question) and q.areas[0][0] is document and compact.lost_by_cleaning(original, document, [(n, r) for _, n, r in q.areas]) > 0.02:
            return f'{title}: NOT WRITTEN, taking out the watermark damaged question {q.number}'
    count, doubtful = compact.write(target, title, 'Print version: English, original questions', questions, words, answers)
    doubtful = [d for d in doubtful if (path.stem, d[0]) not in SEEN]
    if doubtful:
        target.unlink()
    return f"{title}: {sum(q.__class__ is compact.Question for q in questions)} questions, {pages} pages -> {count}" + (f', NOT WRITTEN, look at {doubtful[:12]}' if doubtful else f', {target.stat().st_size // 1024} KB' if target.exists() else '')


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
