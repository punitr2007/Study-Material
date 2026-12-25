"""python3 -m unittest test_analyze_exam_papers"""
import re
import unittest

import analyze_exam_papers as a


class PaperReading(unittest.TestCase):
    def test_the_head_of_the_paper_beats_the_folder(self):
        doc = {'filename': 'MSE 2023.pdf', 'sub_category': 'Mid-Semester PYQ'}
        self.assertEqual(a.exam_of('B.Tech\nEND-SEMESTER EXAMINATION, Nov 2023', doc), 'end')
        self.assertEqual(a.exam_of('unreadable head', doc), 'mid')

    def test_course_title_is_not_a_question(self):
        body = a.questions_text('Course Title: Fuzzy Logic Design\n1a Explain defuzzification')
        self.assertNotIn('fuzzy logic', body)
        self.assertIn('defuzzification', body)

    def test_instruction_nearest_to_the_topic_wins(self):
        text = 'derive the gain. find the convolution of x and h'
        self.assertEqual(a.kinds_around(text, re.search('convolution', text)), 'Calculate')

    def test_copies_count_once(self):
        one = ' '.join(f'question{chr(97 + i % 26)}{chr(97 + i // 26)}' for i in range(120))
        papers = [{'text': one}, {'text': one + ' noise'}, {'text': one[::-1]}]
        self.assertEqual(len(a.one_copy_each(papers)), 2)

    def test_papers_of_other_courses_are_left_out(self):
        _, only = a.load_topics()
        rule = only['EPMTC301']
        self.assertTrue(a.belongs({'filename': 'EAMTC04_2023.pdf'}, '', rule))
        self.assertFalse(a.belongs({'filename': 'ITMTC301.pdf'}, 'Course title: Optimization Principles', rule))


if __name__ == '__main__':
    unittest.main()
