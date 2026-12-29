"""python3 -m unittest test_fetch_gate_papers  (needs pymupdf, pillow and pdftotext)"""
import unittest
from unittest import mock

import fetch_gate_papers as gate

ADDRESS = 'https://gate2026.iitg.ac.in/doc/download/'


class Links(unittest.TestCase):
    def test_which_files_can_be_the_paper(self):
        for name in ('2026/QPs/EC.pdf', '2026/Keys/EC_Keys.pdf', 'EC1.pdf', '2026_EC.pdf', '2026/ECFinalAnswerKey.pdf'):
            self.assertTrue(gate.is_of(ADDRESS + name, 2026), name)
        for name in ('2025/EC2025.pdf', '2026/QPs/CS.pdf', '2026/QPs/ECO.pdf', '2026/Technical.pdf'):
            self.assertFalse(gate.is_of(ADDRESS + name, 2026), name)

    def test_a_captcha_stops_the_run(self):
        page = mock.Mock(content=b'x', text='<form action="/captcha_resp">', ok=True)
        with mock.patch.object(gate.requests, 'get', return_value=page), mock.patch.object(gate.time, 'sleep'):
            self.assertRaises(gate.Refused, gate.get, 'https://example.org/')


class Files(unittest.TestCase):
    def test_paper_and_key_are_told_apart_by_content(self):
        for year in (2022, 2026):
            for kind in ('paper', 'key'):
                self.assertEqual(gate.classify(gate.file_of(year, kind).read_bytes()), kind, f'{year} {kind}')
        self.assertIsNone(gate.classify(b'<html>not found</html>'))

    def test_two_sessions_become_one_paper(self):
        one = gate.file_of(2026, 'key').read_bytes()
        both = gate.joined([('EC1', one), ('EC2', one)])
        self.assertEqual(gate.classify(both), 'key')

    def test_answers(self):
        read = gate.questions_tool.read_answer
        self.assertEqual(read('MCQ', 'B'), {'correctAnswers': [1]})
        self.assertEqual(read('MSQ', 'A;C OR A'), {'correctAnswers': [0, 2], 'also': [{'correctAnswers': [0]}]})
        self.assertEqual(read('NAT', '-2.1 to -1.9'), {'correctAnswers': [], 'ansMin': -2.1, 'ansMax': -1.9})
        self.assertTrue(read('MCQ', 'MTA*')['marksToAll'])
        self.assertRaises(AssertionError, read, 'MCQ', 'E')


if __name__ == '__main__':
    unittest.main()
