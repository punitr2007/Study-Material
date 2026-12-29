#!/usr/bin/env python3
"""Looks for the official GATE EC paper and answer key of the next exam on the sites of the organising institutes.

    python3 fetch_gate_papers.py                 fetches the next year's paper, or a corrected key of the last one
    python3 fetch_gate_papers.py --find 2026     only shows what it finds for a year

Some of the sites let no program in. Then put the two PDFs into GATE_ECE_Previous_Year_Papers/<year>/ under the usual
names, GATE_EC_<year>_Question_Paper.pdf and GATE_EC_<year>_Answer_Key.pdf, and run it: it does the rest.

The site of an exam is gate<year>.<institute>.ac.in, and the institute changes every year, so all eight are tried.
A PDF counts only when its content is right: 65 EC questions, or a key with 65 lines that add up to 100 marks.
What it adds: GATE_ECE_Previous_Year_Papers/<year>/, the year in web/src/lib/gatePapers.mjs, and the single questions.
"""
import argparse
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

import pymupdf
import requests

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE / 'web/scripts'))
import extract_gate_questions as questions_tool  # noqa: E402

PAPERS = questions_tool.PAPERS
LIST = BASE / 'web/src/lib/gatePapers.mjs'
INSTITUTES = ('iisc', 'iitb', 'iitd', 'iitg', 'iitk', 'iitkgp', 'iitm', 'iitr')
# The sites block a computer that asks for much at once.
PAUSE = 2
MAX_PAGES = 25
# Some sites are one program: their addresses are in index-<number>.js.
WORTH_A_LOOK = re.compile(r'(paper|key|qp|question|answer|download|previous|archive)[^/]*/?$|/(index|main|app)[^/]*\.js$', re.I)
OTHER_FILE = re.compile(r'\.(css|png|jpe?g|svg|gif|webp|ico|pdf|zip|docx?|xlsx?)$', re.I)
# EC.pdf, EC2025.pdf, EC24S7.pdf, ec_2022.pdf, EC1.pdf, EC_Keys.pdf, ECFinalAnswerKey.pdf, 2027_EC.pdf
EC_FILE = re.compile(r'(?:^|[^a-z])ec(?:[^a-z]|$|final|key|ans|qp)', re.I)


class Refused(Exception):
    """The site asks for a human. That is respected: no second try, no way around it."""


def get(url):
    time.sleep(PAUSE)
    try:
        response = requests.get(url, timeout=30, headers={'User-Agent': 'Mozilla/5.0 (compatible; paper-watch)'})
    except requests.RequestException:
        return None
    if len(response.content) < 5000 and 'captcha' in response.text.lower():
        raise Refused(url)
    return response if response.ok else None


def pdf_links(site, home):
    """Every PDF address on the first page of a site and on its pages about papers and keys."""
    host, seen, found, waiting = urlparse(site).netloc, {site}, [], [home]
    while waiting:
        page = waiting.pop(0)
        if not page or not re.search('html|javascript|json', page.headers.get('content-type', '')):
            continue
        found += [urljoin(page.url, link.replace('\\/', '/')) for link in re.findall(r'''[^"'`()<>\\\s=]+\.pdf''', page.text, re.I)]
        for link in re.findall(r'''(?:href|src)=["']([^"'#]+)''', page.text):
            link = urljoin(page.url, link).partition('#')[0]
            if urlparse(link).netloc == host and link not in seen and WORTH_A_LOOK.search(link) and not OTHER_FILE.search(link) and len(seen) < MAX_PAGES:
                seen.add(link)
                waiting.append(get(link))
    return list(dict.fromkeys(found))


def is_of(url, year):
    """Later sites also list the older papers: another year in the address rules a file out."""
    name = unquote(urlparse(url).path)
    years = re.findall(r'(?<!\d)(20[0-3]\d)(?!\d)', name)
    return bool(EC_FILE.search(name.rpartition('/')[2].rpartition('.')[0])) and (str(year) in years or not years)


def classify(pdf):
    """'paper', 'key' or None, by content."""
    with tempfile.NamedTemporaryFile(suffix='.pdf') as file:
        file.write(pdf)
        file.flush()
        try:
            with pymupdf.open(file.name) as opened:
                text = '\n'.join(page.get_text() for page in opened)
            if len({int(n) for n in re.findall(r'^\s*Q\. ?(\d{1,2})\b', text, re.M)} & set(range(1, 66))) == 65 and re.search(r'\(EC\d?\)', text):
                return 'paper'
            for sessions in (1, 2):
                try:
                    if any(r['section'] == 'EC' for r in questions_tool.read_key(Path(file.name), sessions)[0].values()):
                        return 'key'
                except AssertionError:
                    continue
        except (RuntimeError, ValueError, subprocess.CalledProcessError):
            pass  # not a PDF that can be opened
    return None


def words_of(pdf):
    with pymupdf.open(stream=pdf, filetype='pdf') as opened:
        return ' '.join(' '.join(page.get_text().split()) for page in opened)


def find(year):
    """({'paper': [(url, pdf)], 'key': [...]}) of the first site that has both, else what there is."""
    older = {words_of(p.read_bytes()) for p in PAPERS.glob('20*/*.pdf') if p.parent.name != str(year)}
    best = {'paper': [], 'key': []}
    # The site of the year after also lists this paper; it helps when the first one is switched off.
    for site in [f'https://gate{y}.{institute}.ac.in/' for y in (year, year + 1) for institute in INSTITUTES]:
        home = get(site)
        if not home:
            continue
        links = [u for u in pdf_links(site, home) if is_of(u, year)]
        print(f'{site}: {len(links)} PDFs that could be EC {year}', flush=True)
        found = {'paper': [], 'key': []}
        for url in links:
            response = get(url)
            kind = response and classify(response.content)
            if kind and words_of(response.content) not in older | {words_of(p) for _, p in found[kind]}:
                found[kind].append((url, response.content))
                print(f'  {kind}: {url}', flush=True)
        if found['paper'] and found['key']:
            return found
        best = max(best, found, key=lambda f: len(f['paper']) + len(f['key']))
    return best


def joined(files):
    """An exam in two sessions has two papers. They are kept as one file, like those of the older years."""
    if len(files) == 1:
        return files[0][1]
    with pymupdf.open() as whole:
        for _, pdf in sorted(files):
            with pymupdf.open(stream=pdf, filetype='pdf') as part:
                whole.insert_pdf(part)
        return whole.tobytes(garbage=3, deflate=True, no_new_id=True)


def last_year():
    return int(re.search(r'const LAST = (\d+);', LIST.read_text())[1])


def add_to_list(year, solvable, printable):
    text = re.sub(r'const LAST = \d+;', f'const LAST = {max(year, last_year())};', LIST.read_text())
    for name, applies in (('SOLVABLE', solvable), ('PRINTABLE', printable)):
        years = {int(y) for y in re.search(rf'const {name} = \[(.*?)\];', text)[1].split(',')} | ({year} if applies else set())
        text = re.sub(rf'const {name} = \[.*?\];', f"const {name} = [{', '.join(map(str, sorted(years)))}];", text)
    LIST.write_text(text)


def file_of(year, kind):
    return PAPERS / str(year) / f"GATE_EC_{year}_{'Question_Paper' if kind == 'paper' else 'Answer_Key'}.pdf"


def cut_questions(year):
    try:
        questions_tool.main([year])
        return True
    except AssertionError as problem:  # the layout changed: students still get the PDFs
        print(f'The paper could not be cut into questions: {problem}')
        return False


def make_print_version(year):
    """Two columns for printing. It is left out when a question would be damaged; the message then says which."""
    import make_compact_papers
    for job in make_compact_papers.papers():
        if job[0] == file_of(year, 'paper'):
            print(make_compact_papers.make(job))
    return make_compact_papers.output_of(file_of(year, 'paper')).exists()


def main():
    parser = argparse.ArgumentParser(description='Fetches the next official GATE EC paper.')
    parser.add_argument('--find', type=int, metavar='YEAR', help='only show what is found for this year')
    args = parser.parse_args()
    if args.find:
        found = find(args.find)
        sys.exit(0 if found['paper'] and found['key'] else f'Paper and key of {args.find} were not both found.')

    last = last_year()
    by_hand = all(file_of(last + 1, kind).exists() for kind in ('paper', 'key'))
    found = {'paper': [], 'key': []} if by_hand else find(last + 1)
    if by_hand or found['paper'] and found['key']:
        file_of(last + 1, 'paper').parent.mkdir(exist_ok=True)
        for kind in ('paper', 'key'):
            if not by_hand:
                file_of(last + 1, kind).write_bytes(joined(found[kind]))
        solvable = cut_questions(last + 1)
        add_to_list(last + 1, solvable, solvable and make_print_version(last + 1))
        print(f'GATE {last + 1} was added.')
        return
    print(f"GATE {last + 1}: {'the paper is there, the key is not' if found['paper'] else 'not published yet'}")

    # First a provisional key appears, weeks later the final one.
    keys = find(last)['key']
    if keys and words_of(joined(keys)) != words_of(file_of(last, 'key').read_bytes()):
        file_of(last, 'key').write_bytes(joined(keys))
        if cut_questions(last):
            make_print_version(last)
        print(f'The answer key of GATE {last} has changed.')


if __name__ == '__main__':
    try:
        main()
    except Refused as refused:
        print(f'{refused} asks for a human.')
        sys.exit(3)
