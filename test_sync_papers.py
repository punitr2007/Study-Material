"""python3 -m unittest test_sync_papers  (needs what requirements.txt lists)"""
import json
import unittest

import sync_drive_pyqs as sync

COURSES = sync.load_courses()


def course(code):
    return next(c for c in COURSES if code in c.codes)


class DrivePath(unittest.TestCase):
    def test_exam_and_year_come_from_the_folder(self):
        for path, expected in {
            'ODD SEM 2024/MID SEM - SEP 2024/EAEPC14_2024.pdf': ('Mid', '2024', False),
            'ODD SEM NOV-DEC 2025/END SEM/NOV-DEC/ECECC07.pdf': ('End', '2025', False),
            'MID SEM (EVEN) SEMESTER -2026/MID SEM FEBRUARY -2026/EAEPC404.pdf': ('Mid', '2026', False),
            'ODD/nov-dec end/EAEPC05_2023.pdf': ('End', '2023', False),
            'Summer (End) semester July 2026/ECECC19.pdf': ('End', '2026', True),
            'B.TECH - END SEMESTER - 2026 (Summer).pdf': ('End', '2026', True),
            'MID-Sem. (2025).pdf': ('Mid', '2025', False),
            'New folder/EAEPC14.pdf': (None, None, False),
        }.items():
            self.assertEqual(sync.exam_from(path), expected, path)

    def test_names_that_the_site_can_read(self):
        self.assertEqual(sync.file_name('End', '2026', True, ['ECECC19']), '2026_Summer_End_Semester_ECECC19_ECE_Branch')
        self.assertEqual(sync.file_name('Mid', '2025', False, ['EAEPC401', 'EACPC09']), '2025_Mid_Semester_EAEPC401_EACPC09')


class Head(unittest.TestCase):
    def test_codes_as_tesseract_reads_them(self):
        for text, code in (('Course Code: EAEPC404', 'EAEPC404'), ('Code - EAEP C404', 'EAEPC404'), ('EAEPCI18', 'EAEPC18'),
                           ('EAEPCO403', 'EAEPC403'), ('EAEPEGO', 'EAEPE60'), ('CBCPE 24', 'CBCPE24')):
            self.assertEqual(course(code).codes_in(text), [code], text)
        self.assertEqual(course('EAEPC18').codes_in('Course Code: EAEPC181'), [])

    def test_a_bad_code_counts_only_with_the_right_title(self):
        iot = course('EAEPE57')
        self.assertEqual(sync.course_of('Course Title: Internet of Things Course Code: EAEPEST Time', COURSES), (['EAEPE57'], iot))
        self.assertEqual(sync.course_of('Course Title: Internet of Things Course Code: CICPC403', COURSES), ([], None), 'the course of another branch')
        self.assertEqual(sync.course_of('Course Title: Data Structures Course Code: EAEPEST', COURSES), ([], None))

    def test_the_title_decides_when_a_misread_code_fits_two_courses(self):
        head = 'Course Title: Communication Engineering Course Code: EAEPCA05 Time: 1.5 Hours'
        self.assertEqual(sync.course_of(head, COURSES), (['EAEPC405'], course('EAEPC405')))
        head = 'Course Title: Digital Circuits and Systems Course Code: EAEPC 405 Duration: 3:00 Hours'
        self.assertEqual(sync.course_of(head, COURSES), (['EAEPC305'], course('EAEPC305')))
        self.assertEqual(sync.course_of('Course Title: Signals and Systems Course Code: EAEPCO05', COURSES)[0], ['EAEPC05'])

    def test_a_bundle_is_cut_at_the_heads(self):
        pages = ['Total no. of Pages: 2 Course Code: EAEPC404 Course Title: Microprocessor', '4a Explain the second pass', 'Course Code: CICPC603 Compiler', 'Course Code: EAEPE60 Fuzzy']
        self.assertEqual([(n, codes) for n, codes, _ in sync.paper_starts(pages, COURSES)], [(0, ['EAEPC404']), (2, []), (3, ['EAEPE60'])])

    def test_a_paper_of_another_course_is_not_accepted(self):
        self.assertFalse(course('EPMTC301').accepts('Course Code: CMMTC13 Course Title: Probability and Statistics'))
        self.assertFalse(course('EAEPC503').accepts('Course Code: EAEPCS03 Course Title: Control Systems Time: 3 Hours'))
        self.assertTrue(course('EPMTC301').accepts('Course Code: EPMTC301 Course Title: Mathematics for Machine Learning'))


class Copies(unittest.TestCase):
    def test_the_same_paper_is_not_added_twice(self):
        text = ' '.join(f'question{chr(97 + i % 26)}{chr(97 + i // 26)} about something' for i in range(60))
        half = ' '.join(text.split()[:40]) + ' ' + ' '.join(f'unread{chr(97 + i % 26)}{chr(97 + i // 26)}' for i in range(80))
        have = {'x/2026_End_Semester_EAEPC404.pdf': text}
        self.assertTrue(sync.same_paper(half, '2026_End_Semester_EAEPC404', ['EAEPC404'], have))
        self.assertIsNone(sync.same_paper(half, '2025_End_Semester_EAEPC404', ['EAEPC404'], have), 'another year needs more in common')


class Config(unittest.TestCase):
    def test_every_code_belongs_to_one_course(self):
        codes = [code for c in COURSES for code in c.codes]
        self.assertEqual(len(codes), len(set(codes)))
        for folder in json.loads(sync.CONFIG.read_text())['subjects']:
            self.assertTrue((sync.BASE / folder).is_dir(), folder)


if __name__ == '__main__':
    unittest.main()
