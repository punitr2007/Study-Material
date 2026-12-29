"""python3 -m unittest test_extract_exam_questions  (needs pymupdf and pillow)"""
import unittest

from PIL import Image, ImageDraw

import extract_exam_questions as x


def marks(*labels):
    """One mark per label, 100 pixels apart: "2b", "b" (number unread) or "2" (letter unread or heading)."""
    result = []
    for i, label in enumerate(labels):
        m = x.LABEL.match(label)
        result.append((0, 200, 100 * i, int(m[1]) if m[1] and m[1].isdigit() else None, m[2], ''))
    return result


def names(found):
    _, pattern, matched = x.fit(found)
    return {f'{pattern[j][0]}{pattern[j][1] or ""}': m[2] // 100 for j, m in matched.items()}


class Numbering(unittest.TestCase):
    def test_labels_as_tesseract_reads_them(self):
        for text, number, letter in (('1a', '1', 'a'), ('Q.2(b)', '2', 'b'), ('la', 'l', 'a'), ('(c)', None, 'c'), ('Q3', '3', None)):
            m = x.LABEL.match(text)
            self.assertEqual((m[1], m[2]), (number, letter), text)
        self.assertIsNone(x.LABEL.match('Define'))

    def test_an_unread_letter_leaves_a_gap_instead_of_shifting_the_rest(self):
        found = names(marks('1a', '1b', '2a', '3a', '3b', '4a', '4b', '5a', '5b'))
        self.assertEqual(found['2a'], 2)
        self.assertNotIn('2b', found)
        self.assertEqual(found['5b'], 8)

    def test_c_read_as_e(self):
        found = names(marks('1a', '1b', '1e', '2a', '2b', '2c', '3a', '3b', '3e', '4a', '4b', '4c', '5a', '5b', '5c'))
        self.assertEqual((found['1c'], found['3c']), (2, 8))

    def test_letters_restart_under_every_heading(self):
        found = names(marks('1', '1a', '1b', '2', '1a', '1b', '3', '1a', '1b', '4', '1a', '1b', '5', '1a', '1b'))
        self.assertEqual((found['2a'], found['5b']), (4, 14))


    def test_a_heading_is_no_question(self):
        found = marks('1', '1a', '1b', '2', '2b', '3', '3a', '3b', '4', '4a', '4b', '5', '5a', '5b')
        found = [(*m[:5], 'Attempt any two parts') if m[4] is None else m for m in found]
        self.assertNotIn('2a', names(found))


class Cutting(unittest.TestCase):
    def page(self):
        image = Image.new('L', (1200, 400), 255)
        draw = ImageDraw.Draw(image)
        for y in (100, 140, 220):
            for left in range(150, 1000, 25):  # letters
                draw.rectangle((left, y, left + 6, y + 20), fill=0)
        draw.line((300, 0, 300, 400), fill=0, width=3)  # a line of the table
        return image

    def test_cuts_between_text_rows(self):
        row, clean = x.boundary(self.page(), 218)
        self.assertTrue(160 < row < 220 and clean)

    def test_a_number_in_the_middle_of_its_table_row(self):
        image = self.page()
        ImageDraw.Draw(image).line((0, 90, 1200, 90), fill=0, width=3)
        self.assertNotAlmostEqual(x.boundary(image, 222)[0], 90, delta=3)
        self.assertAlmostEqual(x.boundary(image, 222, floor=20)[0], 90, delta=3)

    def test_a_cut_through_text_is_noticed(self):
        image = Image.new('L', (1200, 200), 255)
        for left in range(0, 1200, 40):  # a bent page: the text rows run at an angle
            ImageDraw.Draw(image).line((left, 0, left + 200, 200), fill=0, width=5)
        self.assertFalse(x.boundary(image, 120)[1])

    def test_the_last_question_ends_at_the_first_clear_gap(self):
        self.assertTrue(160 <= x.end_of_ink(self.page(), 120) <= 180)


if __name__ == '__main__':
    unittest.main()
