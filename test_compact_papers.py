"""python3 -m unittest test_compact_papers  (needs pymupdf, pillow, numpy, fonttools)"""
import tempfile
import unittest
from pathlib import Path

import numpy as np
import pymupdf

import compact_papers as compact
import make_compact_papers as make


class Lines(unittest.TestCase):
    def picture(self, *boxes):
        ink = np.zeros((200, 600), bool)
        for y0, y1, x0, x1 in boxes:
            ink[y0:y1, x0:x1] = True
        return ink

    def test_a_fraction_is_one_line(self):
        ink = self.picture((10, 40, 100, 130), (48, 50, 95, 135), (58, 88, 100, 130), (150, 180, 0, 500))
        self.assertEqual(compact.lines_of(ink, 12), [(10, 88), (150, 180)])

    def test_two_lines_of_text_stay_two(self):
        ink = self.picture((10, 40, 0, 500), (52, 82, 0, 500))
        self.assertEqual(len(compact.lines_of(ink, 12)), 2)


class Questions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.path = make.gate.PAPERS / '2022/GATE_EC_2022_Question_Paper.pdf'
        cls.document = pymupdf.open(cls.path)
        cls.questions = {q.number: q for q in make.gate_paper(cls.path, cls.document)[0]}

    def test_words_keep_their_order_and_nothing_is_missing(self):
        for number in ('6.', '9.', '12.', '49.', '53.'):
            blocks, torn = compact.set_question(self.questions[number])
            self.assertEqual(torn, [], number)
            self.assertLess(compact.missing_ink(self.questions[number], blocks), 0.02, number)
            self.assertLessEqual(compact.moved_words(self.questions[number], blocks), 1, number)

    def test_a_lost_piece_is_noticed(self):
        blocks, _ = compact.set_question(self.questions['6.'])
        self.assertGreater(compact.missing_ink(self.questions['6.'], blocks[:3]), 0.3)
        self.assertGreater(compact.moved_words(self.questions['6.'], blocks[:3]), 10)

    def test_short_options_stand_side_by_side(self):
        blocks, _ = compact.set_question(self.questions['2.'])
        self.assertEqual([label[2] for label in blocks[-1].labels], ['(A)', '(B)', '(C)', '(D)'])

    def test_the_paper_gets_short(self):
        with tempfile.TemporaryDirectory() as folder:
            pages, doubtful = compact.write(Path(folder) / 'x.pdf', 'Title', 'Note', [self.questions[f'{n}.'] for n in range(1, 9)], answers=[('1', 'A'), ('2', 'B')])
        self.assertEqual((pages, doubtful), (1, []))


class Hindi(unittest.TestCase):
    def test_only_sure_hindi_is_left_out(self):
        row = lambda y, *words: compact.Row(('d', 0), (words[0][0], words[-1][1], y, y + 10), y + 8, list(words))
        rows = [row(0, (0, 40), (45, 80)), row(20, (0, 40), (45, 50), (55, 120)), row(40, (0, 40), (45, 90))]
        hindi = [(0, 0, 40, 10, 'पथ'), (45, 0, 80, 10, 'क्या'), (0, 20, 40, 30, 'धारिता')]
        words = [(45, 20, 50, 30, '/'), (55, 20, 120, 30, 'capacitances'), (0, 40, 40, 50, 'What'), (45, 40, 90, 50, 'current')]
        kept = compact.without_hindi(rows, lambda area: hindi, lambda area: words)
        self.assertEqual([r.words for r in kept], [[(55, 120)], [(0, 40), (45, 90)]])


if __name__ == '__main__':
    unittest.main()
