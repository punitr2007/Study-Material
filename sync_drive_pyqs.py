#!/usr/bin/env python3
"""Fetches new semester papers from the two Google Drive folders and files them under their course.

    python3 sync_drive_pyqs.py [--dry-run] [--report report.md]

Folder 1 holds one PDF per paper, named by course code, in a folder per exam ("ODD SEM 2024/MID SEM - SEP 2024").
Folder 2 holds one PDF per exam of the East Campus with the papers of all courses in it. These are cut by course.
The courses and their codes are in subjects_config.json.

A paper is published only when its own head names the course. The others are listed in the report for a person to decide.
data/drive_files.json remembers every Drive file that was looked at, so each is downloaded once.
"""
import argparse
import difflib
import hashlib
import io
import json
import os
import re
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from pypdf import PdfReader, PdfWriter

import analyze_exam_papers as papers_tool

BASE = Path(__file__).resolve().parent
CONFIG = BASE / 'subjects_config.json'
STATE = BASE / 'data/drive_files.json'
WORKERS = 4
# A paper has one to three sheets. More pages without a new head mean that a head was not recognised.
MAX_PAGES = 6

CODE = re.compile(r'(?<![A-Z])[A-Z]{2,5}\d{2,4}(?!\d)')
# What tesseract makes of a character in a course code.
MISREAD = {'0': '0OQD', '1': '1IL|', '2': '2Z', '5': '5S', '6': '6G', '8': '8B', 'O': 'O0Q', 'I': 'I1L|', 'S': 'S5', 'B': 'B8', 'C': 'CGO(', 'E': 'EF'}
# An ECAM paper whose course was not found. The courses of the first year are not on the site.
OURS_UNREAD = re.compile(r'\bECAM\b|\b[EB]A[EB]P[CE]')
FIRST_YEAR = re.compile(r'EA[EC]PC[\s.\-IAO]{0,2}(?:[0O][1-4\]]|[2Z][0O]\w)')
PAPER_HEAD = re.compile(r'course ?(code|title|name)|semester examination|(mid|end).{0,3}sem\w* exam|max\w*\.? ?marks|supplementary exam|total no\.? ?of page|\broll ?no', re.I)


def code_pattern(code):
    letters, digits = ([f'[{re.escape(MISREAD.get(c, c))}]' for c in part] for part in re.fullmatch(r'(\D+)(\d+)', code).groups())
    gap = r'[\s.\-_]{0,2}'
    # "EAEPC18" is often read as "EAEPCI18" or "EAEPCO18".
    return re.compile(r'(?<![A-Z0-9])' + gap.join(letters) + gap + '[IAO]?' + gap.join(digits) + r'(?![0-9])')


def head_of(text):
    """The part with course code and title. On crumpled or turned pages tesseract may read it after the first questions."""
    text = ' '.join(text.split())
    found = PAPER_HEAD.search(text)
    start = max(0, found.start() - 350) if found else 0
    return text[start:start + 1300]


def title_words(head):
    """The longer words after "Course Title:", up to the next line of the head. Empty when the title cannot be read."""
    found = re.search(r't[il1]t[il1]e\b\W*(.{3,110})', head, re.I)
    title = re.split(r'\b(?:course|code|time|duration|max|note|roll|semester|total|degree|marks)\b', found[1], flags=re.I)[0] if found else ''
    return re.findall(r'[a-z]{5,}', title.lower())


class Course:
    def __init__(self, folder, info):
        self.folder, self.name = folder, info['name']
        self.codes = [c for c in info['code_aliases'] if CODE.fullmatch(c)]
        self.patterns = {c: code_pattern(c) for c in self.codes}
        self.titles = [re.findall(r'[a-z]{5,}', title.lower()) for title in [info['name'], *info.get('title_keywords', [])]]

    def codes_in(self, head):
        return [c for c, p in self.patterns.items() if p.search(head.upper())]

    def title_fit(self, head):
        """How many words of one of our titles are in the title of the paper, when all of them are. 0 else."""
        read = title_words(head)
        return max((len(title) for title in self.titles if title and all(difflib.get_close_matches(word, read, 1, 0.85) for word in title)), default=0)

    def closest_code(self, head, least=0.7):
        """For a code that was read badly, such as EAEPEST for EAEPE57."""
        read = re.findall(r'[A-Z][A-Z0-9(]{5,8}', re.sub(r'([A-Z]{4,5})[ .\-]+(?=[0-9OISGB]{2,3}\b)', r'\1', head.upper()))
        likeness, code = max((difflib.SequenceMatcher(None, word, code).ratio(), code) for word in [*read, ''] for code in self.codes)
        return [code] if likeness > least else self.codes[:1] if 'ECAM' in head else []

    def accepts(self, text):
        """Whether the paper's own head says that it belongs here: by its title, or by its code when the title says nothing else."""
        head = head_of(text)
        ours = {word for title in self.titles for word in title}
        other_title = title_words(head) and not any(difflib.get_close_matches(word, ours, 1, 0.85) for word in title_words(head))
        return bool(self.title_fit(head) or self.codes_in(head) and not other_title)


def load_courses():
    return [Course(folder, info) for folder, info in json.loads(CONFIG.read_text())['subjects'].items()]


def course_of(head, courses):
    """(codes, course) that the head of a paper names, or ([], None). Codes are misread more easily than titles: "EAEPC305" as
    "EAEPC405", or "EAEPC405" as "EAEPCA05", which looks like EAEPC05. So a course whose whole title is there comes first."""
    by_code = [(codes, c) for c in courses if (codes := c.codes_in(head))]
    by_title = sorted((c for c in courses if c.title_fit(head)), key=lambda c: -c.title_fit(head))
    for codes, c in by_code:
        if c in by_title:
            return codes, c
    for c in by_title:
        # Other branches have courses with the same titles. One of our codes, or something close to one, must be there as well.
        if codes := c.closest_code(head, 0 if by_code and c.title_fit(head) > 1 else 0.7):
            return codes, c
    return by_code[0] if by_code else ([], None)


def exam_from(path):
    """('End', '2024', False) from the Drive path: exam, year and whether it was a summer exam. None where the path does not say."""
    folder, _, name = path.lower().rpartition('/')
    # The innermost folder decides: "MID SEM (EVEN) SEMESTER -2026/MID SEM FEBRUARY -2026".
    kinds = re.findall(r'(?<![a-z])(mid|end)(?![a-z])', folder or name)
    years = re.findall(r'(?<!\d)20[12]\d(?!\d)', folder) or re.findall(r'(?<!\d)20[12]\d(?!\d)', name)
    return kinds[-1].title() if kinds else None, years[-1] if years else None, 'summer' in path.lower()


def file_name(exam, year, summer, codes):
    """The site reads year and exam from it: 2025_Mid_Semester_ECECC502_ECE_Branch"""
    branch = '_ECE_Branch' if all(c.startswith('EC') for c in codes) else ''
    return f"{year}_{'Summer_' if summer else ''}{exam}_Semester_{'_'.join(codes)}{branch}"


def paper_starts(pages, courses):
    """[(first page, codes, course)] for each paper of a bundle, in order. course is None for the courses of other branches."""
    starts = []
    for number, text in enumerate(pages):
        head = head_of(text)
        if PAPER_HEAD.search(head):
            starts.append((number, *course_of(head, courses)))
    return starts


def sequences(text):
    words = papers_tool.words(text)
    return set(zip(words, words[1:], words[2:]))


def same_paper(text, name, codes, others):
    """The copy we have of this paper. Two scans share many three-word sequences, even when tesseract reads them differently.
    Different papers of one course reach 0.3. Papers of one exam and one code are the same one far below that."""
    mine, exam = sequences(text), name.partition('_Semester_')[0]
    for path, other in others.items():
        theirs = sequences(other)
        twin = f'/{exam}_Semester_' in path and any(c in path.rpartition('/')[2] for c in codes)
        if min(len(mine), len(theirs)) >= 20 and len(mine & theirs) > (0.2 if twin else 0.35) * min(len(mine), len(theirs)):
            return path
    return None


class Library:
    """The papers in the repository."""

    def __init__(self, dry_run):
        self.dry_run, self.texts, self.hashes = dry_run, {}, {}

    def load(self, course):
        if course.folder not in self.texts:
            files = [p for p in (BASE / course.folder / 'downloaded_pyqs').rglob('*') if p.is_file() and not p.name.startswith('.')]
            self.hashes.update({hashlib.md5(p.read_bytes()).hexdigest(): p.relative_to(BASE).as_posix() for p in files})
            self.texts[course.folder] = {p: papers_tool.paper_text(p) for p in (f.relative_to(BASE).as_posix() for f in files)}

    def add(self, course, pdf, text, exam, year, summer, codes):
        """Files a paper. Returns (path, whether it is new)."""
        self.load(course)
        name, copy = file_name(exam, year, summer, codes), 1
        known = self.hashes.get(hashlib.md5(pdf).hexdigest()) or same_paper(text, name, codes, self.texts[course.folder])
        if known:
            return known, False
        folder = f"{course.folder}/downloaded_pyqs/{'Summer' if summer else exam}_Semester"
        # A year can have two exams of one course: a regular one and one for backlogs.
        while (path := f"{folder}/{name}{f'_{copy}' if copy > 1 else ''}.pdf") in self.texts[course.folder]:
            copy += 1
        self.texts[course.folder][path] = text
        if not self.dry_run:
            (BASE / folder).mkdir(parents=True, exist_ok=True)
            (BASE / path).write_bytes(pdf)
            papers_tool.keep_text(path, text)
        return path, True


def list_folder(folder_id):
    import gdown
    for attempt in range(3):
        try:
            files = gdown.download_folder(id=folder_id, skip_download=True, quiet=True)
            if files:
                return [(f.id, f.path) for f in files if f.path.lower().endswith('.pdf')]
        except Exception as error:
            print(f'Drive did not list {folder_id}: {error}', file=sys.stderr)
        time.sleep(30 * (attempt + 1))
    sys.exit(f'Google Drive did not list the folder {folder_id}. Nothing was changed.')


def download(file_id):
    """The PDF, or None when Drive refuses it now; the next run tries again."""
    for url in (f'https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t',
                f'https://drive.google.com/uc?export=download&confirm=t&id={file_id}'):
        try:
            content = requests.get(url, timeout=120).content
        except requests.RequestException:
            continue
        if b'%PDF' in content[:1024]:
            return content
    return None


def read(pdf):
    with tempfile.NamedTemporaryFile(suffix='.pdf') as file:
        file.write(pdf)
        file.flush()
        return papers_tool.read_paper(Path(file.name))


def cut_pages(pdf, first, last):
    reader, writer, out = PdfReader(io.BytesIO(pdf)), PdfWriter(), io.BytesIO()
    for page in reader.pages[first:last]:
        writer.add_page(page)
    writer.write(out)
    return out.getvalue()


def link(file_id):
    return f'https://drive.google.com/file/d/{file_id}/view'


def sync_single(files, courses, library, state, report):
    """Folder 1: the file name gives the course."""
    wanted = []
    for file_id, path in files:
        codes = CODE.findall(re.sub(r'[\s\-]', '', path.rpartition('/')[2].upper()))
        course = next((c for c in courses if set(codes) & set(c.codes)), None)
        if course and file_id not in state:
            wanted.append((file_id, path, course, [c for c in dict.fromkeys(codes) if c in course.codes]))
    print(f'Single papers: {len(files)} in Drive, {len(wanted)} not seen before', flush=True)

    def fetch(item):
        pdf = download(item[0])
        return item, pdf, read(pdf) if pdf else ''

    with ThreadPoolExecutor(WORKERS) as pool:
        for (file_id, path, course, codes), pdf, text in pool.map(fetch, wanted):
            exam, year, summer = exam_from(path)
            if not pdf:
                print(f'  not downloaded, will be tried again: {path}')
            elif not (exam and year and course.accepts(text)):
                state[file_id] = {'from': path, 'result': 'to check'}
                report.append((path, link(file_id), course.name))
            else:
                paper, new = library.add(course, pdf, text, exam, year, summer, codes)
                state[file_id] = {'from': path, 'result': 'added' if new else 'already here', 'files': [paper]}
                if new:
                    print(f'  new: {paper}', flush=True)


def sync_bundles(files, courses, library, state, report):
    """Folder 2: every page is read, and the heads of the papers give the courses."""
    # The PhD bundles hold no papers of our courses.
    wanted = [(i, p) for i, p in files if i not in state and not p.upper().startswith('PHD')]
    print(f'Bundles: {len(files)} in Drive, {len(wanted)} not seen before', flush=True)
    for file_id, path in wanted:
        exam, year, summer = exam_from(path)
        if not (exam and year):
            state[file_id] = {'from': path, 'result': 'to check'}
            report.append((path, link(file_id), 'an exam and a year in the name of the bundle'))
            continue
        pdf = download(file_id)
        if not pdf:
            print(f'  not downloaded, will be tried again: {path}')
            continue
        count = len(PdfReader(io.BytesIO(pdf)).pages)
        with ThreadPoolExecutor(WORKERS) as pool:
            pages = list(pool.map(lambda n: read(cut_pages(pdf, n, n + 1)), range(count)))
        starts, filed = paper_starts(pages, courses), []
        for (first, codes, course), after in zip(starts, [*(s[0] for s in starts[1:]), count]):
            text = '\f'.join(pages[first:after])
            where, head = f'{path}, pages {first + 1} to {after}', head_of(pages[first]).upper()
            if not course:
                if OURS_UNREAD.search(head) and not FIRST_YEAR.search(head):
                    report.append((where, link(file_id), 'an ECAM course'))
                continue
            if after - first > MAX_PAGES or not course.accepts(text):
                report.append((where, link(file_id), course.name))
                continue
            paper, new = library.add(course, cut_pages(pdf, first, after), text, exam, year, summer, codes)
            filed.append({'pages': f'{first + 1}-{after}', 'file': paper, 'new': new})
            if new:
                print(f'  new: {paper}', flush=True)
        state[file_id] = {'from': path, 'result': f'{len(starts)} papers, {len(filed)} of our courses', 'files': filed}
        print(f"  {path}: {count} pages, {state[file_id]['result']}", flush=True)


def main():
    parser = argparse.ArgumentParser(description='Fetches new semester papers from Google Drive.')
    parser.add_argument('--dry-run', action='store_true', help='read everything, but change no file')
    parser.add_argument('--report', type=Path, help='where to write what a person should check, when there is something')
    args = parser.parse_args()
    os.environ['OMP_THREAD_LIMIT'] = '1'

    courses, library, report = load_courses(), Library(args.dry_run), []
    sources = json.loads(CONFIG.read_text())['drive_sources']
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    for source, sync in (('individual_pyqs_folder', sync_single), ('merged_pyqs_folder', sync_bundles)):
        sync(list_folder(sources[source]['folder_id']), courses, library, state, report)
        if not args.dry_run:
            STATE.write_text(json.dumps(state, indent=1, ensure_ascii=False) + '\n')
    for what, _, course in report:
        print(f'  to check: {what} ({course})')
    if args.report and report:
        lines = [f'- [{what}]({url}): expected {course}' for what, url, course in report]
        args.report.write_text('The name of these Drive files fits one of our courses, but the paper itself could not confirm it, '
                               'so they were not published. To add one, download it and put it into the course folder.\n\n' + '\n'.join(lines) + '\n')


if __name__ == '__main__':
    main()
