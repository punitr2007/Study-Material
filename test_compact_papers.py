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


class OlderPapers(unittest.TestCase):
    """Papers before 2022: what cannot be set anew without a doubt is shown as it is."""

    def paper(self, *lines):
        document = pymupdf.open()
        page = document.new_page()
        for y, x, text in lines:
            page.insert_text((x, y), text, fontsize=11)
        return document, compact.Reader(document, scanned=False, hindi=False)

    def test_a_number_that_was_not_found_stays_in_the_question_before(self):
        document, reader = self.paper((170, 40, 'Q.1'), (170, 80, 'What is one?'), (230, 40, 'Q.2'), (230, 80, 'What is two?'),
                                      (290, 40, 'O.3'), (290, 80, 'What is three?'), (350, 40, 'Q.4'), (350, 80, 'What is four?'))
        items, lost = compact.items_of(reader, [0], 4)
        self.assertEqual(lost, [3])
        self.assertEqual([(q.number, q.uncut) for q in items], [('1.', False), ('2.', True), ('4.', False)])
        inside = document[0].get_text(clip=items[1].areas[0][2])
        self.assertIn('two', inside)
        self.assertIn('three', inside)

    def test_a_list_to_match_keeps_its_columns(self):
        document, reader = self.paper((120, 40, 'Q.1'), (120, 80, 'Match the two lists.'), (140, 80, 'P: Newton'), (140, 300, 'K: Roots'), (160, 80, 'Q: Simpson'), (160, 300, 'L: Area'))
        question = compact.Question('1.', [(document, 0, pymupdf.Rect(0, 100, 595, 170))])
        self.assertNotIn(('', 'columns'), compact.set_question(question, reader)[1])
        self.assertIn(('', 'columns'), compact.set_question(question, reader, strict=True)[1])

    def test_a_label_cut_in_half_is_noticed(self):
        document, _ = self.paper((120, 80, 'voltage across'))
        x0, y0, x1, y1 = document[0].get_text('words')[0][:4]
        question = compact.Question('1.', [(document, 0, pymupdf.Rect(0, 100, 595, 130))])
        block = lambda left: compact.Block(10, [compact.Piece((document, 0), pymupdf.Rect(left, y0, 500, y1), 0, 0, 1)])
        self.assertEqual(compact.cut_words(question, [block(x0)]), [])
        self.assertEqual(compact.cut_words(question, [block((x0 + x1) / 2)]), ['voltage'])

    def test_the_slanted_watermark_goes_and_the_words_stay(self):
        path = make.gate.PAPERS / '2014/GATE_EC_2014_Question_Paper.pdf'
        source = pymupdf.open()
        source.insert_pdf(pymupdf.open(path), from_page=6, to_page=6)  # it lies on a coloured chart
        words = compact.level_words(source[0])
        self.assertIn('GA03', source[0].get_text())
        compact.without_watermark(source, grey=True)
        self.assertNotIn('GA03', source[0].get_text())
        self.assertEqual(compact.level_words(source[0]), words)

    def test_answers_of_the_official_keys(self):
        answers = dict(make.older_answers(2018))
        self.assertEqual(len(answers), 65)
        self.assertRegex(answers['22'], r'^2(\.0)? to 2(\.0)?$')
        self.assertEqual(len(make.older_answers(2015)), 195)
        self.assertEqual(make.older_answers(2013), [])


if __name__ == '__main__':
    unittest.main()
