#!/usr/bin/env python3
"""Sets the questions of a paper in two narrow columns, for cheap printing.

Nothing is retyped. Every word, formula and figure is a piece of the original PDF, moved to its new place, so it stays exact and sharp.
A question comes in as areas of source pages. Its text is taken apart into lines and words and broken again for the narrow column;
figures, tables and displayed formulas stay whole. Short options go side by side.
"""
import difflib
import hashlib
import io
import json
import os
import re
import subprocess
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field

import numpy as np
import pymupdf
from PIL import Image, ImageFilter

ZOOM = 3  # pixels per point when looking for ink
DARK = 150
PAGE = pymupdf.paper_rect('a4')
MARGIN, GUTTER, TOP, BOTTOM = 30, 16, 46, 30
COLUMNS = 2
WIDTH = (PAGE.width - 2 * MARGIN - (COLUMNS - 1) * GUTTER) / COLUMNS
TEXT_SIZE = 8.6  # what the text of the source is scaled to
INDENT = 17
WORD = re.compile(r'\b(?!sin|cos|tan|log|exp|lim|max|min)([A-Za-z]{3,}|is|of|to|in|as|at|an|by|on|or|if|be|it|we|are)\b')
ITEM = re.compile(r'^(\(?[A-Ea-e1-9][).]|\([ivx]+\)|[ivx]+[).]|[PQRS][.:]$|S\d:)')
OPTION = re.compile(r'^/?\(?([A-Da-d])[).]$')


@dataclass
class Question:
    number: str
    areas: list  # (document, page number, rectangle)
    numbered: bool = True  # whether the areas show the number; it is printed anew
    uncut: bool = False  # show the areas as they are, with their own number


@dataclass
class Row:
    """One line of the source: x0, x1, y0, y1 in points of the source page, and the words as (x0, x1)."""
    area: tuple
    box: tuple
    baseline: float
    words: list
    figure: bool = False
    item: bool = False  # starts with (a), 1. or the like
    stray: bool = False  # a word stands clearly above or below the line, like the limit of a sum that lost its sum
    floating: bool = False  # the upper limit of a sum that sits between the letters of the line above


@dataclass
class Piece:
    """Something to draw: a clip of the source, or a label."""
    area: tuple
    clip: pymupdf.Rect
    x: float
    y: float
    scale: float


@dataclass
class Block:
    height: float
    pieces: list = field(default_factory=list)
    labels: list = field(default_factory=list)  # (x, baseline, text, bold)
    width: float = 0


def page_ink(page):
    """The dark pixels between header and footer."""
    height = page.rect.height
    pixels = page.get_pixmap(dpi=100, clip=pymupdf.Rect(0, 0.1 * height, page.rect.width, 0.9 * height), colorspace=pymupdf.csGRAY)
    return np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < 110


def with_lost_letters(document, font='/usr/share/fonts/liberation/LiberationSerif-Regular.ttf'):
    """The official paper of 2016 lacks the shapes of some letters: no viewer shows them, but the text of the file has them.
    They are printed at their place in a font of the same widths."""
    count = 0
    for page in document:
        pixels = page.get_pixmap(dpi=216, colorspace=pymupdf.csGRAY)
        ink = np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < 200
        for span in [s for b in page.get_text('rawdict')['blocks'] if b['type'] == 0 for line in b['lines'] for s in line['spans']]:
            for letter in span['chars']:
                x0, y0, x1, y1 = (max(0, round(v * 3)) for v in letter['bbox'])
                third = (x1 - x0) // 4  # the neighbours may reach into the box
                if ord(letter['c']) > 32 and x1 > x0 and not ink[y0:y1 + 1, x0 + third:x1 - third + 1].any():
                    page.insert_text(letter['origin'], letter['c'], fontname='lost', fontfile=font, fontsize=span['size'])
                    count += 1
    return count


def level_words(page):
    """How many words stand level between header and footer; a slanted watermark does not count."""
    height = page.rect.height
    lines = [line for b in page.get_text('dict')['blocks'] for line in b.get('lines', []) if abs(line['dir'][1]) < 0.01]
    return sum(len(s['text'].split()) for line in lines if 0.1 * height < line['bbox'][1] < 0.9 * height for s in line['spans'])


def without_watermark(document, grey=False):
    """Word and Acrobat mark headers, footers and watermarks as "Pagination". They are taken out of the pages.
    `grey`: the watermark darkens the pictures it lies on, so less ink is no sign of lost content."""
    for page in document:
        contents = page.get_contents()
        if not contents:
            continue
        stream = page.read_contents()
        large = {(i['width'], i['height']) for i in page.get_image_info() if pymupdf.Rect(i['bbox']).get_area() > 0.3 * page.rect.get_area()}
        # What a taken-out part opened or closed for the rest of the page has to stay.
        balance = lambda m: b' q ' * (d := len(re.findall(rb'(?<!\S)q(?!\S)', m[0])) - len(re.findall(rb'(?<!\S)Q(?!\S)', m[0]))) or b' Q ' * -d
        cleaned = re.sub(rb'/Artifact\s*<<(?:[^<>]|<[0-9A-Fa-f]*>)*?/Pagination(?:[^<>]|<[0-9A-Fa-f]*>)*?>>\s*BDC.*?EMC', balance, stream, flags=re.S)
        if cleaned != stream:
            old, dark = [document.xref_stream(x) for x in contents], page_ink(page)
            words = level_words(page)
            document.update_stream(contents[0], cleaned)
            for other in contents[1:]:
                document.update_stream(other, b' ')
            if (not grey and (dark & ~page_ink(page)).sum() > 0.02 * dark.sum()) or level_words(page) < words:
                for x, content in zip(contents, old):  # some files mark real text that way too
                    document.update_stream(x, content)
                continue
            # The picture of the watermark would still be copied with every page.
            shown = {(i['width'], i['height']) for i in page.get_image_info()}
            for image in page.get_images(full=True):
                if image[2:4] in large - shown:
                    page.delete_image(image[0])
    return document


FRAMES = {}


def frame_of(document, number):
    """x of the vertical lines around questions and options: those that most pages of the document have at about the same place."""
    if id(document) not in FRAMES:
        pages = [sorted({round((d['rect'].x0 + d['rect'].x1) / 2) for d in page.get_drawings() if d['rect'].width < 2.5 and d['rect'].height > 8}) for page in document]
        near = lambda x: sum(any(abs(x - other) <= 12 for other in page) for page in pages)
        usual = {x: near(x) for page in pages for x in page}
        framed = [[x for x in page if usual[x] > 0.4 * len(pages)] for page in pages]
        width = document[0].rect.width
        both = sum(any(x < 0.25 * width for x in page) and any(x > 0.8 * width for x in page) for page in framed)
        # A page that draws its frame in another way gets the usual places.
        common = max(framed, key=lambda page: sum(page == other for other in framed))
        FRAMES[id(document)] = [page if len(page) >= len(common) else common for page in framed] if both > 0.6 * len(pages) else [[] for _ in pages]
    return FRAMES[id(document)][number]


def no_frame(document):
    """For papers whose lines are column lines and tables, not a frame around each question."""
    FRAMES[id(document)] = [[] for _ in document]


def runs(flags, gap=0):
    """[(start, end)] of the True stretches. Stretches closer than gap are joined."""
    edges = np.flatnonzero(np.diff(np.concatenate(([0], flags.astype(np.int8), [0]))))
    result = []
    for start, end in zip(edges[::2], edges[1::2]):
        if result and start - result[-1][1] <= gap:
            result[-1][1] = end
        else:
            result.append([start, end])
    return result


class Area:
    """A part of a source page: its ink, words, figures and table lines."""

    def __init__(self, document, number, rect, words=None):
        self.key = (document, number)
        page = document[number]
        self.rect = pymupdf.Rect(rect) & page.rect
        pixels = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), clip=self.rect, colorspace=pymupdf.csGRAY)
        self.ink = np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < DARK
        self.x0, self.y0 = pixels.x / ZOOM, pixels.y / ZOOM
        inside = lambda box: self.rect.contains(pymupdf.Point((box[0] + box[2]) / 2, (box[1] + box[3]) / 2))
        self.words = [w[:5] for w in (words if words is not None else page.get_text('words')) if inside(w)]
        self.baselines = [(s['origin'][1], s['bbox'][0], s['bbox'][2] - s['bbox'][0], s['size']) for b in page.get_text('dict', clip=self.rect)['blocks'] if b['type'] == 0
                          for line in b['lines'] for s in line['spans'] if s['text'].strip()]
        self.plain = [(s['origin'][1], s['size']) for b in page.get_text('dict', clip=self.rect)['blocks'] if b['type'] == 0
                      for line in b['lines'] for s in line['spans'] if WORD.search(s['text'])]
        self.borders = self.remove_table_lines()
        visible = [d for d in page.get_drawings() if d['type'] != 'f' or d['fill'] and min(d['fill']) < 0.97]
        shapes = [pymupdf.Rect(d['rect']) for d in visible] + [pymupdf.Rect(i['bbox']) for i in page.get_image_info()]
        self.bars = [s for s in shapes if s.height < 1.6 and 3 < s.width < 160 and inside(s)]
        self.figures = [s for s in shapes if s.width > 14 and s.height > 14 and s.width * s.height < 0.6 * page.rect.width * page.rect.height
                        and inside(s) and s.width < 0.93 * self.rect.width
                        and not any(abs(s.x1 - x) < 4 for x in frame_of(document, number)[-1:])] + self.tables(page)

    def tables(self, page):
        """The space between the vertical lines of a table inside a question."""
        frame = frame_of(*self.key)
        lines = [d['rect'] for d in page.get_drawings() if d['rect'].width < 2.5 and d['rect'].height > 8 and self.rect.y0 < d['rect'].y0 < self.rect.y1
                 and not any(abs(d['rect'].x0 - x) < 4 for x in frame)]
        if len({round(line.x0 / 3) for line in lines}) < 2 or len(lines) < 4:
            return []
        return [pymupdf.Rect(min(l.x0 for l in lines), min(l.y0 for l in lines), max(l.x1 for l in lines), max(l.y1 for l in lines))]

    def remove_table_lines(self):
        """Takes the frame around question and options out of the ink. Returns the heights of its horizontal lines."""
        frame = frame_of(*self.key)
        if len(frame) < 2:
            return []
        middle = [x for x in frame if frame[0] + 12 < x < frame[-1] - 12]
        left, right = (round((x - self.x0) * ZOOM) for x in (middle[-1] if middle else frame[0], frame[-1]))
        lines = self.ink[:, left + 6:right - 6].mean(axis=1) > 0.95
        for y in np.flatnonzero(lines):
            self.ink[max(0, y - 2):y + 3] = False
        rows = np.flatnonzero(self.ink.any(axis=1))
        height = rows[-1] - rows[0] + 1 if len(rows) else 1
        for x in frame:
            x = round((x - self.x0) * ZOOM)
            self.ink[:, max(0, x - 8):x + 9] &= self.ink[:, max(0, x - 8):x + 9].sum(axis=0) < 0.3 * height
        self.ink[:, right:] = False
        return [self.y0 + (a + b) / 2 / ZOOM for a, b in runs(lines, 3)]

    def size(self):
        sizes = [s for _, _, width, s in self.baselines for _ in range(int(width))]
        return float(np.median(sizes)) if sizes else 0


def baseline_of(area, top, bottom, ink):
    """Where the letters stand: from the text of the PDF, or the height under which the ink thins out."""
    inside = [(width, y) for y, _, width, size in area.baselines if top < y <= bottom + 1]
    if inside:
        weight = {}
        for width, y in inside:
            weight[round(y, 1)] = weight.get(round(y, 1), 0) + width
        return max(weight, key=weight.get)
    # Letters without a tail stand on the line.
    standing = [w[3] for w in area.words if top < (w[1] + w[3]) / 2 < bottom and re.fullmatch(r'[A-Za-fh-ik-or-xzA-PR-Z0-9]{2,}', w[4])]
    if standing:
        return float(np.median(standing))
    profile = ink.sum(axis=1).astype(float)
    drop = profile[:-1] - profile[1:]
    half = len(profile) // 2
    return top + (half + int(np.argmax(drop[half:])) + 1) / ZOOM if len(drop) > half else bottom


def lines_of(ink, size, bars=(), plain=(), small=()):
    """[(top, bottom)] of the lines. The bar of a fraction binds what is above and below it, and a numerator, index or limit
    that floats close to a wider line belongs to that line."""
    unit = size * ZOOM
    found = [[a, b, *(np.flatnonzero(ink[a:b].any(axis=0))[[0, -1]])] for a, b in runs(ink.any(axis=1), 1)]
    if not found:
        return []
    left = min(line[2] for line in found)
    joined = [False] * len(found)  # with the line above
    for i, (top, bottom, x0, x1) in enumerate(found):
        above = top - found[i - 1][1] if i else 1e9
        below = found[i + 1][0] - bottom if i + 1 < len(found) else 1e9
        if bottom - top < 0.16 * unit:
            if x1 - x0 > 25 * unit:
                continue  # a rule across the page
            if above < (0.62 if below < 0.62 * unit else 0.4) * unit and above < 2.5 * below:
                joined[i] = True
            if below < (0.62 if above < 0.62 * unit else 0.4) * unit and i + 1 < len(found):
                joined[i + 1] = True
            continue
        if bottom - top < 0.35 * unit and below < 0.4 * unit and below < above:
            joined[i + 1] = True  # hats, dots and arrows over letters
            continue
        nearest = i - 1 if above <= below else i + 1
        if min(above, below) < 0.7 * unit and any(top < y <= bottom + 3 for y in small) and not any(top < y <= bottom + 3 for y in plain) and x1 - x0 < 3 * unit:
            joined[i if nearest < i else i + 1] = True  # the limit of a sum or an integral
            continue
        if min(above, below) < 0.4 * unit:
            other = found[nearest]
            if any(top < y <= bottom + 3 for y in plain) and any(other[0] < y <= other[1] + 3 for y in plain):
                continue  # both hold words: a short last line of a paragraph
            if bottom - top < 1.05 * unit and x1 - x0 < 0.5 * (other[3] - other[2]) and x0 > left + unit and (bottom - top < 0.62 * unit or min(above, below) < 0.6 * max(above, below)):
                joined[i if nearest < i else i + 1] = True
    # Bars that are drawn: the nearest ink above and below them is numerator and denominator. An underline has nothing close below.
    for y, x0, x1 in bars:
        near = [i for i, line in enumerate(found) if ink[line[0]:line[1], max(0, x0 - 3):x1 + 3].any() and line[1] > y - 0.55 * unit and line[0] < y + 0.45 * unit]
        if near and found[near[0]][0] < y - 0.3 * unit and found[near[-1]][1] > y + 0.3 * unit:
            for i in range(near[0] + 1, near[-1] + 1):
                joined[i] = True
    result = []
    for line, join in zip(found, joined):
        if join and result:
            result[-1][1] = line[1]
        else:
            result.append(line[:2])
    return [tuple(line) for line in result]


def glued(words, line, size):
    """The columns of a matrix, its brackets and stacked fractions next to each other stay together at the end of a line."""
    def tall(word):
        rows = np.flatnonzero(line[:, word[0]:word[1]].any(axis=1))
        span = rows[-1] - rows[0] if len(rows) else 0
        return span > 1.6 * size * ZOOM or span > size * ZOOM and np.diff(rows).max() > 0.25 * size * ZOOM  # a plus under a minus
    result, before = [], False
    for word in words:
        now = tall(word)
        if result and now and before and word[0] - result[-1][1] < 1.5 * size * ZOOM:
            result[-1] = (result[-1][0], word[1])
        else:
            result.append(tuple(word))
        before = now
    return result


def rows_of(area, top, bottom, left):
    """The lines between two heights, right of the label column."""
    a, b, c = (round((v) * ZOOM) for v in (top - area.y0, bottom - area.y0, left - area.x0))
    ink = area.ink[max(0, a):b, max(0, c):]
    offset_y, offset_x = area.y0 + max(0, a) / ZOOM, area.x0 + max(0, c) / ZOOM
    result = []
    size = area.size() or text_size(area.words) or 11
    bars = [(round((r.y0 - offset_y) * ZOOM), round((r.x0 - offset_x) * ZOOM), round((r.x1 - offset_x) * ZOOM)) for r in area.bars if r.y0 > offset_y and r.y1 < offset_y + len(ink) / ZOOM]
    plain = [round((y - offset_y) * ZOOM) for y, s in area.plain if s > 0.8 * size]
    normal = {round((y - offset_y) * ZOOM) for y, _, _, s in area.baselines if s > 0.8 * size}
    small = [y for y in (round((y - offset_y) * ZOOM) for y, _, _, s in area.baselines if s <= 0.8 * size) if y not in normal]
    lines, floating = lines_of(ink, size, bars, plain, small), []
    edge = lines[-1][1] if lines else 0
    for start, end in lines:
        if end - start < 0.16 * size * ZOOM and ink[start:end].any(axis=0).sum() > 25 * size * ZOOM:
            area.ink[max(0, a) + start:max(0, a) + end] = False
            continue
        pieces = [(start, end)]
        # Lines that touch, because of a long letter or an index, come as one. The text of the PDF tells them apart.
        y0, y1 = offset_y + start / ZOOM, offset_y + end / ZOOM
        # A line of text has words. The rows of a matrix and the two halves of a fraction have none.
        starts = sorted({round(y) for y, s in area.plain if y0 < y <= y1 + 1 and s > 0.8 * size})
        heights = [y for i, y in enumerate(starts) if i == 0 or y - starts[i - 1] > 0.9 * size]
        if len(heights) > 1 and not any(f.y0 < y1 and f.y1 > y0 for f in area.figures):
            cuts = []
            for upper, lower in zip(heights, heights[1:]):
                p, q = round((upper - offset_y) * ZOOM), round((lower - 0.4 * size - offset_y) * ZOOM)
                cuts.append(p + int(np.argmin(ink[p:q].sum(axis=1))) if q > p else p)
            edges = [start, *cuts, end]
            pieces = list(zip(edges, edges[1:]))
        for start, end in pieces:
            line = ink[start:end]
            words = runs(line.any(axis=0), round(0.2 * size * ZOOM))
            if not words or (end - start < 2 and len(words) == 1 and words[0][1] - words[0][0] < 4):
                continue
            y0, y1 = offset_y + start / ZOOM, offset_y + end / ZOOM
            standing = baseline_of(area, y0, y1, line)
            low = [w for w in words if y0 + int(np.argmax(line[:, w[0]:w[1]].any(axis=1))) / ZOOM > standing + 0.12 * size and line[:, w[0]:w[1]].any(axis=1).sum() > 0.2 * size * ZOOM]  # not a blank to fill in
            # Only small letters can be a limit; in a scan nothing tells.
            low = [w for w in low if any(y0 < y <= y1 + 1 and s < 0.85 * size and x < offset_x + w[1] / ZOOM and x + wide > offset_x + w[0] / ZOOM for y, x, wide, s in area.baselines)]
            if low and len(low) < len(words) and end != edge:
                for p, q in low:
                    top = y0 + int(np.argmax(line[:, p:q].any(axis=1))) / ZOOM
                    floating.append(Row(area.key, (offset_x + p / ZOOM, offset_x + q / ZOOM, top, y1), y1, [(offset_x + p / ZOOM, offset_x + q / ZOOM)], floating=True))
                words = [w for w in words if w not in low]
            words = glued(words, line, size)
            words = [(offset_x + p / ZOOM, offset_x + q / ZOOM) for p, q in words]
            thin = y1 - y0 < 2 and sum(b - a for a, b in words) > 90 or all(b - a < 1.6 for a, b in words)
            if thin and not any(y0 - 1 < y <= y1 + 1 for y, *_ in area.baselines) and not any(f.y0 - 2 < y1 and f.y1 + 2 > y0 for f in area.figures):
                continue  # a rule under the header or above the footer, or a rest of the frame
            figure = any(f.y0 < y1 - 1 and f.y1 > y0 + 1 and f.x0 < words[-1][1] and f.x1 > words[0][0] for f in area.figures)
            item = any(ITEM.match(w[4]) and abs(w[0] - words[0][0]) < 0.4 * size and y0 - 1 < (w[1] + w[3]) / 2 < y1 + 1 for w in area.words)
            stray = False
            for a, b in words:
                height = np.flatnonzero(line[:, max(0, round((a - offset_x) * ZOOM)):round((b - offset_x) * ZOOM) + 1].any(axis=1))
                stray |= len(height) > 0.2 * size * ZOOM and (y0 + height[-1] / ZOOM < standing - 0.5 * size or y0 + height[0] / ZOOM > standing + 0.08 * size)
            result.append(Row(area.key, (words[0][0], words[-1][1], y0, y1), standing, words, figure, item, stray))
            result += floating
            floating = []
    return result


def find_options(area):
    """[(letter, word)] when the four options stand below each other, else []."""
    labels = [(OPTION.match(w[4])[1].upper(), w) for w in area.words if OPTION.match(w[4])]
    # A table in the question can have rows (a) to (d) too. The options stand furthest to the left.
    for first in sorted((w for letter, w in labels if letter == 'A'), key=lambda w: round(w[0] / 9)):
        chain = [('A', first)]
        for wanted in 'BCD':
            after = [(l, w) for l, w in labels if l == wanted and w[1] > chain[-1][1][3] - 3 and abs(w[0] - first[0]) < 9]
            if not after:
                break
            chain.append(min(after, key=lambda o: o[1][1]))
        if len(chain) == 4 and len({w[4].isupper() for _, w in chain}) == 1:
            return chain
    return []


def framed_segments(question, words_of=None):
    """[(label or '', rows)]: the question, then its options."""
    result = [('', [])]
    pending = 'ABCD'
    size = 0
    for document, number, rect in question.areas:
        area = Area(document, number, rect, words_of and words_of(document, number))
        size = size or area.size()
        options = find_options(area)
        if not options and pending != 'ABCD' or not options:
            # A question can go on, on the next page, with the rest of its options.
            options = [(l, w) for l in pending for w in area.words if (m := OPTION.match(w[4])) and m[1].upper() == l and w[0] < area.rect.x0 + 0.3 * area.rect.width]
            options = options if len({l for l, _ in options}) == len(options) and [l for l, _ in options] == sorted(l for l, _ in options) else []
            if options and options[0][0] == 'A' and len(options) < 4 and (document, number, rect) == question.areas[-1]:
                options = []
        q = next((w for w in area.words if re.match(r'^Q\.?\d*$', w[4]) and w[0] < area.rect.x0 + 0.25 * area.rect.width), None) if (document, number, rect) == question.areas[0] else None
        separator = [x for x in frame_of(document, number)[1:-1] if x < area.rect.x0 + 0.25 * area.rect.width]
        column = separator[-1] + 0.8 if separator else max([w[2] for w in area.words if q and w[1] < q[3] and w[3] > q[1] and w[2] < q[0] + 40] + [area.x0]) + 1 if q else area.x0
        tops = []
        everything = rows_of(area, area.rect.y0, area.rect.y1, area.x0)
        for letter, w in options:
            middle, above = (w[1] + w[3]) / 2, tops[-1] if tops else area.rect.y0
            border = [b for b in area.borders if above < b <= w[1] + 1]
            row = next((r for r in everything if r.box[2] - 1 <= middle <= r.box[3] + 1), None)
            tops.append(max(border) if border else max(above, row.box[2] - 0.5 if row else w[1]))
        ends = [*tops, area.rect.y1]
        result[-1][1].extend(rows_of(area, area.rect.y0, ends[0], column if separator or not result[-1][0] else area.x0))
        for (letter, w), top, end in zip(options, tops, ends[1:]):
            result.append((letter, rows_of(area, top, end, w[2] + 0.7)))
            pending = pending.replace(letter, '')
    return result, size or 11


def free_segments(question, words_of=None):
    """The same for papers without a frame, where options can also stand side by side."""
    rows, labels, size, first = [], [], 0, True
    for document, number, rect in question.areas:
        area = Area(document, number, rect, words_of and words_of(document, number))
        size = size or area.size() or text_size(area.words)
        top = min((w[1] for w in area.words), default=0)
        name = next((w for w in sorted(area.words, key=lambda w: w[0]) if first and question.numbered and re.sub(r'\D', '', w[4]) in ('', question.number.strip('.')) and re.match(r'^(Q\.?(No\.?)?)?\W*\d*[.)]?$', w[4]) and (w[1] < top + 1.5 * size or w[4].startswith('Q') and re.search(r'\d', w[4]) and w[0] < area.x0 + 0.2 * area.rect.width)), None)
        left = area.x0
        if name:
            # "Q. 12" can come as two words.
            left = max(w[2] for w in area.words if w is name or abs((w[1] + w[3]) / 2 - (name[1] + name[3]) / 2) < 0.5 * size and w[0] < name[2] + 0.6 * size and re.match(r'^[QNo\d.)]*$', w[4])) + 0.8
        first = False
        for row in rows_of(area, area.rect.y0, area.rect.y1, left):
            rows.append(row)
            for w in area.words:
                m = OPTION.match(w[4])
                if m and row.box[2] - 1 < (w[1] + w[3]) / 2 < row.box[3] + 1:
                    labels.append((len(rows) - 1, w[0], w[2], m[1], w[4]))
    labels.sort()
    size = size or 11
    chain = []
    for i, label in enumerate(labels):
        if label[3] in 'Aa':
            attempt, order = [label], 'ABCD' if label[3] == 'A' else 'abcd'
            for later in labels[i + 1:]:
                if len(attempt) < 4 and later[4] == label[4].replace(label[3], order[len(attempt)]):  # "(B)" after "(A)", not the "B." at the end of a sentence
                    attempt.append(later)
            if len(attempt) == 4:
                chain = attempt  # the last complete row of labels: a question can name (A) and (B) in its text
    if not chain:
        return [('', rows)], size
    lower = chain[0][3] == 'a'
    chain = [(at, x0, x1, letter.upper()) for at, x0, x1, letter, _ in chain]
    result = [('', rows[:chain[0][0]])] + [(letter, []) for letter in 'ABCD']
    columns = []
    for i in range(chain[0][0], len(rows)):
        row, here = rows[i], [(x0, x1, letter) for at, x0, x1, letter in chain if at == i]
        columns = here or columns
        before = [w for w in row.words if here and w[1] < here[0][0]]
        if before and i == chain[0][0]:
            result[0][1].append(Row(row.area, (before[0][0], before[-1][1], *row.box[2:]), row.baseline, before, row.figure))
        for k, (x0, x1, letter) in enumerate(columns):
            end = columns[k + 1][0] - 1 if k + 1 < len(columns) else 1e9
            start = x1 + 0.3 if here else x0 - 2 if k else -1
            words = [(max(a, start), b) for a, b in row.words if b > start + 0.5 and a < end and (a + b) / 2 > start]
            if words:
                result['ABCD'.index(letter) + 1][1].append(Row(row.area, (words[0][0], words[-1][1], *row.box[2:]), row.baseline, words, row.figure))
    return [(letter.lower() if lower else letter, found) for letter, found in result], size


def text_size(words):
    """The height of the letters tells the size when the page is a picture."""
    sizes = []
    for w in words:
        if re.fullmatch('[A-Za-z]{3,}', w[4]):
            up, down = re.search('[A-Zbdfhklt]', w[4]), re.search('[gjpqy]', w[4])
            sizes.append((w[3] - w[1]) / (0.9 if up and down else 0.68 if up or down else 0.46))
    return float(np.median(sizes)) if sizes else 0


def without_hindi(rows, other, words):
    """Leaves out the Hindi lines, and the Hindi half of "Hindi / English". Doubtful words stay."""
    result = []
    for row in rows:
        x0, x1, y0, y1 = row.box
        inside = lambda w: y0 - 1 < (w[1] + w[3]) / 2 < y1 + 1 and w[2] > x0 - 1 and w[0] < x1 + 1
        hindi = sorted((w for w in other(row.area) if inside(w)), key=lambda w: w[0])
        english = [w for w in words(row.area) if inside(w) and re.search('[A-Za-z]{3}', w[4]) and not any(overlap(w, h) > 0.4 for h in hindi)]
        if not hindi or row.figure or len(hindi) < 0.25 * len(english) and len(english) > 3:
            result.append(row)
            continue
        slash = [w for w in words(row.area) if inside(w) and '/' in w[4] and w[0] > hindi[0][0]] + [w for w in hindi if '/' in w[4]]
        cut = max([h[2] for h in hindi])
        after = [w for w in english if w[0] > cut - 2]
        if after and (slash or len(after) >= 3):
            left = min(w[0] for w in after)
            kept = [w for w in row.words if w[1] > left - 1]
            if kept:
                kept[0] = (max(kept[0][0], left - 0.5), kept[0][1])
                result.append(Row(row.area, (kept[0][0], kept[-1][1], y0, y1), row.baseline, kept))
    return result


def flow(rows, scale, width, right):
    """Breaks the rows again for a width. right: where the text of the source ends; a line that reaches it goes on in the next."""
    if not rows:
        return []
    left = min(r.box[0] for r in rows)
    size = TEXT_SIZE / scale
    blocks, paragraph, figure = [], [], []
    space = 0.28 * size

    def end_figure():
        if not figure:
            return
        for group in grouped(figure):
            limits = [r for r in group if r.floating]
            group = [r for r in group if not r.floating] or group
            x0, x1 = min(r.box[0] for r in group), max(r.box[1] for r in group)
            y0, y1 = min(r.box[2] for r in group), max(r.box[3] for r in group)
            s = min(scale, (width - 2) / (x1 - x0))
            indent = max(0, min((x0 - left) * scale, (width - (x1 - x0) * s) / 2))
            block = Block((y1 - y0) * s + 5, width=indent + (x1 - x0) * s)
            block.pieces.append(Piece(group[0].area, pymupdf.Rect(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5), indent - 0.5 * s, 2.5 - 0.5 * s, s))
            for r in limits:
                if r not in group:
                    a, b, c, d = r.box
                    block.pieces.append(Piece(r.area, pymupdf.Rect(a - 0.3, c - 0.3, b + 0.3, d + 0.3), indent + (a - x0 - 0.3) * s, 2.5 + (c - y0 - 0.3) * s, s))
            blocks.append(block)
        figure.clear()

    def end_paragraph():
        if not paragraph:
            return
        line, x, lines = [], paragraph[0][0], []
        for _, row, (x0, x1), gap in paragraph:
            step = gap * scale if line else 0
            if line and x + step + (x1 - x0) * scale > width:
                lines.append(line)
                line, x, step = [], paragraph[0][0] if paragraph[0][0] else 0, 0
            line.append((x + step, row, x0, x1))
            x += step + (x1 - x0) * scale
        lines.append(line)
        for line in lines:
            above = max(row.baseline - row.box[2] for _, row, _, _ in line) * scale
            below = max(row.box[3] - row.baseline for _, row, _, _ in line) * scale
            above, below = max(above, 0.72 * TEXT_SIZE), max(below, 0.22 * TEXT_SIZE)
            block = Block(above + below + 1.7, width=max(x + (x1 - x0) * scale for x, _, x0, x1 in line))
            for x, row, x0, x1 in line:
                previous = block.pieces[-1] if block.pieces else None
                # Neighbours that kept their distance are drawn as one piece.
                if previous and previous.area == row.area and previous.clip.y0 == row.box[2] - 0.4 and abs(previous.x + (x0 - previous.clip.x0) * scale - x) < 0.02:
                    previous.clip.x1 = x1 + 0.4
                    continue
                y = above + 0.8 - (row.baseline - row.box[2]) * scale
                block.pieces.append(Piece(row.area, pymupdf.Rect(x0 - 0.4, row.box[2] - 0.4, x1 + 0.4, row.box[3] + 0.4), x - 0.4 * scale, y - 0.4 * scale, scale))
            blocks.append(block)
        blocks[-1].height += 1.2
        paragraph.clear()

    before = None
    # Columns of numbers without lines around them: at least two lines that both have wide gaps.
    gaps_of = lambda row, least: sum(b[0] - a[1] > least * size for a, b in zip(row.words, row.words[1:]))
    wide = [gaps_of(row, 1.2) >= 2 or gaps_of(row, 0.75) >= 3 for row in rows]
    table = [w and (i > 0 and wide[i - 1] or i + 1 < len(rows) and wide[i + 1]) for i, w in enumerate(wide)]
    # Labels above or below a drawing stand apart from each other.
    drawn = [row.figure or row.box[3] - row.box[2] > 3.4 * size for row in rows]
    table = [t or gaps_of(rows[i], 2.5) > 0 and any(0 <= k < len(rows) and drawn[k] and rows[k].area == rows[i].area for k in (i - 1, i + 1)) for i, t in enumerate(table)]
    for i, row in enumerate(rows):
        x0, x1, y0, y1 = row.box
        whole = table[i] or max(b - a for a, b in row.words) * scale > width - 2 or row.floating or row.figure or y1 - y0 > 3.4 * size or (x0 - left > 1.2 * size and x1 < right - 0.12 * (right - left) and not (before and before.box[1] > right - 0.13 * (right - left) and before.box[0] > left + 0.6 * size))
        if whole:
            end_paragraph()
            figure.append(row)
            before = None
            continue
        end_figure()
        indent = min(INDENT, (x0 - left) * scale) if x0 - left > 0.6 * size else 0
        same_page = before and before.area == row.area
        joined = before and not row.item and before.box[1] > right - 0.13 * (right - left) and (abs(x0 - left) < 0.6 * size or x0 > before.box[0] - 0.6 * size) and (not same_page or row.baseline - before.baseline < 2.6 * size)
        if not joined:
            end_paragraph()
        previous = None
        gaps = [b[0] - a[1] for a, b in zip(row.words, row.words[1:])]
        # In a line that was stretched to the margin the wide gaps mean nothing.
        stretched = x1 > right - 0.05 * (right - left) and len(gaps) > 1 and max(gaps) < 4 * float(np.median(gaps)) and x0 - left < 0.6 * size
        for word in row.words:
            gap = space if stretched or previous is None else min(word[0] - previous, 0.55 * size) if word[0] - previous < 1.5 * size else min(word[0] - previous, 2 * size)
            paragraph.append((indent, row, word, gap))
            previous = word[1]
        before = row
    end_paragraph()
    end_figure()
    return blocks


HINDI = re.compile('[\u0900-\u097f]')
CACHE = os.environ.get('COMPACT_CACHE')


def without_shadow(black):
    """Clears the shadow of the book at the left side: in every row, what reaches from the border inwards up to a white gap."""
    reach = black.shape[1] // 14
    strip = black[:, :reach]
    white = np.lib.stride_tricks.sliding_window_view(~strip, 7, axis=1).all(axis=2)
    # The shadow may start a few dots inside the page.
    touches = strip[:, :reach // 3].any(axis=1)
    begins = np.where(strip.any(axis=1), strip.argmax(axis=1), 0)
    for row in np.flatnonzero(touches):
        gaps = np.flatnonzero(white[row, begins[row]:])
        end = begins[row] + gaps[0] if len(gaps) else 0  # no gap: part of a drawing, leave it
        black[row, :end] = False


def clean_scan(document, darker=0.68):
    """A new document with every page straight, black on white. That also saves ink."""
    from extract_exam_questions import straight
    result = pymupdf.open()
    for page in document:
        pixels = page.get_pixmap(dpi=300, colorspace=pymupdf.csGRAY)
        image = straight(Image.frombytes('L', (pixels.width, pixels.height), pixels.samples))
        paper = image.resize((image.width // 8, image.height // 8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(6)).resize(image.size)
        black = np.asarray(image, np.int16) < darker * np.asarray(paper, np.int16)
        without_shadow(black)
        without_shadow(black[:, ::-1])
        out = io.BytesIO()
        Image.fromarray(~black).save(out, 'PNG', optimize=True)
        result.new_page(width=page.rect.width, height=page.rect.height).insert_image(page.rect, stream=out.getvalue())
    return result


def from_pictures(pictures):
    """A document with one page per picture, for questions that exist as pictures already."""
    result = pymupdf.open()
    for picture in pictures:
        out = io.BytesIO()
        picture.convert('L').save(out, 'JPEG', quality=80)
        page = result.new_page(width=picture.width / 2, height=picture.height / 2)
        page.insert_image(page.rect, stream=out.getvalue())
    return result


def recognise(document, number, languages):
    """Words of a page as tesseract reads them: (x0, y0, x1, y1, text, confidence)."""
    pixels = document[number].get_pixmap(dpi=300, colorspace=pymupdf.csGRAY)
    picture = pixels.tobytes('png')
    kept = CACHE and f'{CACHE}/{hashlib.md5(picture).hexdigest()}-{languages}.json'
    if kept and os.path.exists(kept):
        return json.load(open(kept))
    out = subprocess.run(['tesseract', '-', '-', '-l', languages, '--psm', '4', 'tsv'], input=picture, capture_output=True, env={**os.environ, 'OMP_THREAD_LIMIT': '1'}).stdout.decode(errors='ignore')
    words = []
    for line in out.splitlines()[1:]:
        c = line.split('\t')
        if len(c) == 12 and c[11].strip():
            x, y, w, h = (int(v) * 72 / 300 for v in c[6:10])
            words.append((x, y, x + w, y + h, c[11].strip(), float(c[10])))
    if kept:
        json.dump(words, open(kept, 'w'))
    return words


class Reader:
    """The words of a document, from its text or by reading the picture, and the boxes that hold Hindi."""

    def __init__(self, document, scanned, hindi):
        self.document, self.scanned = document, scanned
        pages = range(len(document))
        if not scanned:
            self.words = [[w[:5] for w in page.get_text('words')] for page in document]
            self.other = [[w for w in words if HINDI.search(w[4])] for words in self.words]
            return
        with ThreadPoolExecutor(4) as pool:
            english = list(pool.map(lambda n: recognise(document, n, 'eng'), pages))
            both = list(pool.map(lambda n: recognise(document, n, 'hin+eng'), pages)) if hindi else [[] for _ in pages]
        self.words = [[w for w in words] for words in english]
        self.other = []
        for words, mixed in zip(english, both):
            sure = [w for w in words if w[5] > 70 and re.search('[A-Za-z]{3}', w[4])]
            self.other.append([w for w in mixed if HINDI.search(w[4]) and not any(overlap(w, e) > 0.5 for e in sure)])

    def __call__(self, document, number):
        return self.words[number]


def overlap(a, b):
    """Share of the smaller box that lies in the other."""
    width, height = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    return width * height / max(0.1, min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]))) if width > 0 and height > 0 else 0


def text_rows(words, size=8):
    """[(y0, y1, text, words)] from top to bottom."""
    rows = []
    for w in sorted(words, key=lambda w: (w[1] + w[3]) / 2):
        middle = (w[1] + w[3]) / 2
        if rows and middle - rows[-1][0] < 0.45 * size:
            rows[-1][1].append(w)
        else:
            rows.append([middle, [w]])
    return [(min(w[1] for w in ws), max(w[3] for w in ws), ' '.join(w[4] for w in sorted(ws, key=lambda w: w[0])), sorted(ws, key=lambda w: w[0])) for _, ws in rows]


def page_rules(page):
    """Heights of the lines that run across the page, under the header and above the footer."""
    pixels = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), colorspace=pymupdf.csGRAY)
    ink = np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < DARK
    # A rule in a scan is seldom quite level: look at four rows at a time.
    thick = ink.copy()
    for k in range(1, 5):
        thick[k:] |= ink[:-k]
    return [(a + b) / 2 / ZOOM for a, b in runs(thick.mean(axis=1) > 0.6, 4) if b - a < 6 * ZOOM]


def margins(reader):
    """(top, bottom) of every page without the header and footer: the lines that most pages repeat at the same height."""
    pages = [text_rows(words) for words in reader.words]
    plain = lambda text: re.sub(r'[\W\d_]+', ' ', text).strip().lower()
    result = []
    for number, rows in enumerate(pages):
        height = reader.document[number].rect.height
        top, bottom = 0, height
        for y in page_rules(reader.document[number]):
            top, bottom = (max(top, y + 1.5), bottom) if y < 0.13 * height else (top, min(bottom, y - 1.5)) if y > 0.86 * height else (top, bottom)
        for y0, y1, text, _ in rows:
            if y1 < 0.12 * height and len(text) < 14 and re.search(r'EC\b|20\d\d', text):
                top = max(top, y1 + 3)
            if y0 > 0.85 * height and re.fullmatch(r'(EC\W*)?(EC)?\W*\d{1,2} ?/ ?\d{2}(\W*EC)?\W*', text.strip()):
                bottom = min(bottom, y0 - 1)  # "EC 18/28"
            if 0.17 * height < y0 < 0.88 * height:
                continue
            same = sum(any(abs(o[0] - y0) < 8 and (difflib.SequenceMatcher(None, plain(o[2]), plain(text)).ratio() > 0.6 or not plain(text) and not plain(o[2])) for o in other) for other in pages)
            if same > 0.4 * len(pages):
                if y0 < height / 2:
                    top = max(top, y1 + 1)
                else:
                    bottom = min(bottom, y0 - 1)
        result.append((top, bottom))
    return result


HEADING = re.compile(r'END OF|carr(y|ies)|\bto\s+Q|Q\.? ?\d+\s*(–|-|to)\s*Q', re.I)


SHARED = re.compile(r'(common|linked)\s+(data|answer|questions)|statement\s+for|carr(y|ies)\b.*\bmarks?|general aptitude.*questions', re.I)


def items_of(reader, pages, last, label=r'Q\W{0,2}(\d{1,2})\W?', clip=None):
    """Everything on some pages, in order: the questions 1 to last, and the texts that several questions share.
    A question whose follower was not found holds that one too, and is therefore shown as it is.
    Returns (items, numbers that were not found)."""
    limits = margins(reader)
    marks, found = [], {}
    for page in pages:
        for y0, y1, text, words in text_rows([w for w in reader.words[page] if w[1] >= limits[page][0] - 1 and w[3] <= limits[page][1] + 2]):
            if SHARED.search(text):
                marks.append((page, y0, None))
                continue
            if re.match(r'\W*END OF THE', text):
                marks.append((page, y0, 0))
                continue
            for i, w in enumerate(words):
                if w[0] > 0.2 * reader.document[page].rect.width:
                    break
                m = re.fullmatch(label, w[4]) or i + 1 < len(words) and re.fullmatch(label, f'{w[4]} {words[i + 1][4]}')
                if m:
                    marks.append((page, w[1], int(m[1])))
                    break
    # The longest chain of rising numbers; a misread number does not fit in.
    numbers = [(i, m[2]) for i, m in enumerate(marks) if m[2] and m[2] <= last]
    best = {}
    for k, (i, n) in enumerate(numbers):
        before = max((best[j] for j, _ in numbers[:k] if best[j][-1][1] < n and n - best[j][-1][1] < 6), key=len, default=[])
        best[i] = before + [(i, n)]
    chain = dict(max(best.values(), key=len)) if best else {}
    marks = [(*m[:2], chain.get(i, m[2])) for i, m in enumerate(marks) if not m[2] or i in chain]
    items = []
    end = (pages[-1] + 1, 0, None)
    cut = lambda page, y: quiet_row(reader.document, page, y)
    for (page, y, number), following in zip(marks, [*marks[1:], end]):
        areas = []
        for p in range(page, min(following[0], pages[-1]) + 1):
            top, bottom = limits[p]
            start = cut(p, y) if p == page else top
            stop = cut(p, following[1]) if p == following[0] else bottom
            if stop - start > 4:
                areas.append((reader.document, p, pymupdf.Rect(0, start, reader.document[p].rect.width, stop)))
        follower = next((m[2] for m in marks[marks.index((page, y, number)) + 1:] if m[2]), last + 1)
        if not areas or number == 0:
            continue
        items.append(Question(f'{number}.' if number else '', areas, uncut=number is None or follower != number + 1))
    return items, sorted(set(range(1, last + 1)) - set(chain.values()))


def quiet_row(document, number, y, x0=0, x1=1e9):
    """Where to cut above a line at height y: in the clear space above it, which can be higher when the line holds a matrix.
    Without a clear space, where the cut touches the least ink."""
    page = document[number]
    area = pymupdf.Rect(x0, max(0, y - 45), min(x1, page.rect.width), y + 4)
    pixels = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), clip=area, colorspace=pymupdf.csGRAY)
    if pixels.height < 3:
        return y
    ink = (np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < DARK).sum(axis=1)
    top = pixels.y / ZOOM
    for start, end in runs(ink == 0)[::-1]:
        if end - start > 1.5 * ZOOM or start == 0:
            return top + end / ZOOM - 1
    near = range(max(0, len(ink) - 11 * ZOOM), len(ink))
    return top + (min(near, key=lambda i: (ink[i], abs(top + i / ZOOM - y))) + 0.5) / ZOOM


def find_questions(reader, label=r'(?:Q\.? ?)?(\d{1,3})\W{0,2}', first_page=0, column=(0, 1), last=None):
    """The questions of a paper by their numbers, which stand in one column and count up. A new 1 starts a new part."""
    limits = margins(reader)
    found = defaultdict(list)
    headings = []
    for number in range(first_page, len(reader.document)):
        width = reader.document[number].rect.width
        inside = [w for w in reader.words[number] if column[0] * width <= w[0] < column[1] * width and limits[number][0] <= w[1] and w[3] <= limits[number][1] + 2]
        for y0, y1, text, words in text_rows(inside):
            if HEADING.search(text) and len(text) < 120:
                headings.append((number, y0))
                continue
            for size in (1, 2):
                m = re.fullmatch(label, ' '.join(w[4] for w in words[:size]))
                if m:
                    found[round(words[0][0] / 14)].append((number, y0, words[0][0], int(m[1])))
                    break
    best = []
    for x in found:
        marks = sorted(m for near in (x - 1, x, x + 1) for m in found.get(near, []))
        for start in [i for i, m in enumerate(marks) if m[3] == 1][:4] or [0]:
            chain = []
            for m in marks[start:]:
                if not chain or m[3] == chain[-1][3] + 1 or m[3] == 1 and chain[-1][3] >= 5 or chain[-1][3] + 1 < m[3] <= chain[-1][3] + 3 and m[3] > 3:
                    chain.append(m)
            if len(chain) > len(best):
                best = chain
    questions = []
    for i, (page, y, x, number) in enumerate(best):
        following = best[i + 1] if i + 1 < len(best) else (len(reader.document), 0)
        if last and number == last:
            following = (page, limits[page][1]) if following[0] > page else following
        stop = min([h for h in headings if (page, y) < h < following[:2]], default=following[:2])
        areas = []
        for p in range(page, min(stop[0], len(reader.document) - 1) + 1):
            top, bottom = limits[p]
            width = reader.document[p].rect.width
            start, end = quiet_row(reader.document, p, y) if p == page else top, quiet_row(reader.document, p, stop[1]) if p == stop[0] and stop[1] else 0 if p == stop[0] else bottom
            if end - start > 8:
                areas.append((reader.document, p, pymupdf.Rect(column[0] * width if column[0] else 0, start, column[1] * width, end)))
        if number == 1 and questions:
            questions.append('')
        questions.append(Question(f'{number}.', areas))
    return questions


def grouped(rows):
    """Rows of a figure that belong together: on one page and close to each other."""
    groups = []
    for row in rows:
        if groups and groups[-1][-1].area == row.area and row.box[2] - groups[-1][-1].box[3] < 30:
            groups[-1].append(row)
        else:
            groups.append([row])
    return groups


def stacked(blocks, x=0):
    whole = Block(0)
    for b in blocks:
        for p in b.pieces:
            whole.pieces.append(Piece(p.area, p.clip, p.x + x, p.y + whole.height, p.scale))
        whole.labels += [(lx + x, ly + whole.height, *rest) for lx, ly, *rest in b.labels]
        whole.width = max(whole.width, b.width + x)
        whole.height += b.height
    return whole


def set_question(question, words_of=None, strict=False):
    """The blocks of a question from top to bottom, with short options side by side."""
    parts, size = (framed_segments if frame_of(*question.areas[0][:2]) else free_segments)(question, words_of)
    if words_of and any(words_of.other):
        other, words = (lambda area: words_of.other[area[1]]), (lambda area: words_of.words[area[1]])
        parts = [(letter, without_hindi(rows, other, words)) for letter, rows in parts]
    torn = torn_lines(parts, size, words_of, strict)
    scale = TEXT_SIZE / size
    right = max((r.box[1] for _, rows in parts for r in rows), default=0)
    stem = flow(parts[0][1], scale, WIDTH - INDENT, right) or [Block(TEXT_SIZE)]
    stem = [stacked([b], INDENT) for b in stem]
    stem[0].labels.append((0, 0.72 * TEXT_SIZE + 0.8, question.number, True))
    options = []
    for letter, rows in parts[1:]:
        blocks = flow(rows, scale, WIDTH - 2 * INDENT, right)
        block = stacked(blocks, 14)
        first = blocks[0].pieces[0] if blocks and blocks[0].pieces else None
        middle = blocks[0].height / 2 + 0.25 * TEXT_SIZE if first and rows[0].figure else None
        baseline = middle or (first.y + (rows[0].baseline - first.clip.y0) * first.scale if first else 0.72 * TEXT_SIZE)
        block.labels.append((0, baseline, f'({letter})', False))
        options.append(block)
    room = WIDTH - INDENT
    widest = max((o.width for o in options), default=0) + 8
    per_row = 4 if widest < room / 4 else 2 if widest < room / 2 else 1
    rows = []
    for i in range(0, len(options), per_row):
        line = options[i:i + per_row]
        # Options side by side stand on one line.
        base = max(o.labels[-1][1] for o in line)
        row = Block(max(o.height + base - o.labels[-1][1] for o in line))
        for k, o in enumerate(line):
            down, x = base - o.labels[-1][1], INDENT + k * room / per_row
            row.pieces += [Piece(p.area, p.clip, p.x + x, p.y + down, p.scale) for p in o.pieces]
            row.labels += [(lx + x, ly + down, *rest) for lx, ly, *rest in o.labels]
        rows.append(row)
    blocks = [*stem, *rows]
    blocks[-1].height += 5
    return blocks, torn


def torn_lines(parts, size, words_of=None, strict=False):
    """Signs that a line was taken apart or two were taken for one: [(option or '', what)]. Then words can be in the wrong order."""
    result = []
    for letter, rows in parts:
        if letter and not rows:
            result.append((letter, 'empty'))
        if strict and letter and len(rows) > 1 and not rows[0].figure and rows[0].box[1] - rows[0].box[0] < 2.5 * size:
            result.append((letter, 'loose piece'))  # the upper limit of a sum
        for upper, lower in zip(rows, rows[1:]):
            if upper.area == lower.area and not (upper.figure or lower.figure or lower.floating or upper.floating) and lower.baseline - upper.baseline < 0.95 * size and lower.box[2] < upper.box[3] + 0.35 * size:
                result.append((letter, 'close'))
        left = min((row.box[0] for row in rows), default=0)
        if strict and sum(not row.figure and any(b[0] - a[1] > 2 * size for a, b in zip(row.words, row.words[1:])) for row in rows) > 1:
            result.append((letter, 'columns'))  # a list to match: its lines must not run into each other
        for row in rows:
            if strict and not row.figure and row.box[3] - row.box[2] < 0.35 * size and len(row.words) > 1:
                result.append((letter, 'bars alone'))  # bars over letters: they must not move
            if strict and row.stray and not row.figure:
                result.append((letter, 'stray word'))
            if strict and not row.figure and row.box[1] - row.box[0] < 2.5 * size and row.box[0] - left > 1.2 * size:
                result.append((letter, 'loose piece'))  # half of a fraction, a limit
            if not row.figure and row.box[3] - row.box[2] > 1.7 * size:
                words = words_of(*row.area) if words_of else row.area[0][row.area[1]].get_text('words')
                inside = [w for w in words if row.box[0] - 1 < w[0] < row.box[1] and row.box[2] - 2 < (w[1] + w[3]) / 2 < row.box[3] + 2 and WORD.search(w[4])]
                heights = sorted((w[1] + w[3]) / 2 for w in inside)
                if heights and heights[-1] - heights[0] > 0.8 * size:
                    result.append((letter, 'two lines'))
    return result


def moved_words(question, blocks, words_of=None):
    """How many words do not stand in their old order."""
    before, after, pages = [], [], {}
    inside = lambda words, box: [w for w in words if pymupdf.Point((w[0] + w[2]) / 2, (w[1] + w[3]) / 2) in box and re.search('[A-Za-z]{3}', w[4])]
    for document, number, rect in question.areas:
        pages[document, number] = words_of(document, number) if words_of else document[number].get_text('words')
        before += [w[4] for row in text_rows(inside(pages[document, number], pymupdf.Rect(rect)), 9) for w in row[3]]
    for piece in (p for block in blocks for p in block.pieces):
        after += [w[4] for row in text_rows(inside(pages[piece.area], piece.clip), 9) for w in row[3]]
    same = sum(m.size for m in difflib.SequenceMatcher(None, before, after, autojunk=False).get_matching_blocks())
    return max(len(before), len(after)) - same


def cut_words(question, blocks, words_of=None):
    """The words that the pieces show only in part, such as the label of an axis left of the option it belongs to."""
    result = []
    for key in question.areas:
        words = words_of(*key[:2]) if words_of else key[0][key[1]].get_text('words')
        clips = [p.clip for b in blocks for p in b.pieces if p.area[:2] == key[:2]]
        for w in words:
            box = pymupdf.Rect(w[:4])
            if box.width < 1 or len(re.findall(r'[A-Za-z0-9]', w[4])) < 2 or OPTION.match(w[4]) or (box.tl + box.br) / 2 not in pymupdf.Rect(key[2]):
                continue
            middle = (box.y0 + box.y1) / 2
            spans = sorted((max(c.x0, box.x0), min(c.x1, box.x1)) for c in clips if c.y0 <= middle <= c.y1 and c.x0 < box.x1 and c.x1 > box.x0)
            shown, end = 0, box.x0
            for a, b in spans:
                shown, end = shown + max(0, b - max(a, end)), max(end, b)
            if spans and shown < 0.75 * box.width:
                result.append(w[4])
    return result


def lost_by_cleaning(original, cleaned, areas):
    """The largest share of dark ink that an area lost when the watermark was taken out."""
    def ink(document, number, rect):
        pixels = document[number].get_pixmap(dpi=144, clip=rect, colorspace=pymupdf.csGRAY)
        return np.frombuffer(pixels.samples, np.uint8).reshape(pixels.height, pixels.stride)[:, :pixels.width] < 110
    worst = 0
    for number, rect in areas:
        before, after = ink(original, number, rect), ink(cleaned, number, rect)
        worst = max(worst, (before & ~after).sum() / max(1, before.sum()))
    return worst


def missing_ink(question, blocks, words_of=None):
    """Share of the ink of a question that is in none of its pieces. Labels are printed anew, so a little is normal."""
    total = lost = 0
    for key in question.areas:
        area = Area(*key, words_of and words_of(*key[:2]))
        ink = area.ink.copy()
        for w in area.words:
            if OPTION.match(w[4]) or w[0] < area.rect.x0 + 0.25 * area.rect.width and re.match(r'^(Q\.?)?\d*[.)]?$', w[4]):
                ink[round((w[1] - area.y0) * ZOOM):round((w[3] - area.y0) * ZOOM) + 1, max(0, round((w[0] - area.x0) * ZOOM) - 1):round((w[2] - area.x0) * ZOOM) + 2] = False
        size = area.size() or 11
        for a, b in runs(ink.any(axis=1), 1):
            if b - a < 0.16 * size * ZOOM and ink[a:b].any(axis=0).sum() > 25 * size * ZOOM:
                ink[a:b] = False
        total += ink.sum()
        for piece in (p for b in blocks for p in b.pieces if p.area == area.key):
            c = piece.clip
            ink[max(0, round((c.y0 - area.y0) * ZOOM) - 1):max(0, round((c.y1 - area.y0) * ZOOM) + 1), max(0, round((c.x0 - area.x0) * ZOOM) - 1):max(0, round((c.x1 - area.x0) * ZOOM) + 1)] = False
        lost += ink.sum()
    return lost / max(1, total)


def as_it_is(question, words_of=None):
    """The question without re-breaking its lines, only smaller and with less empty space. Nothing can get out of order."""
    parts = [Area(*key, words_of and words_of(*key[:2])) for key in question.areas]
    boxes = []
    for area in parts:
        size = area.size() or text_size(area.words) or 11
        lines = runs(area.ink.any(axis=1), round(0.75 * size * ZOOM))
        for a, b in lines:
            columns = np.flatnonzero(area.ink[a:b].any(axis=0))
            if len(columns) and not (b - a < 0.16 * size * ZOOM and len(columns) > 25 * size * ZOOM):
                boxes.append((area, size, area.x0 + columns[0] / ZOOM, area.x0 + (columns[-1] + 1) / ZOOM, area.y0 + a / ZOOM, area.y0 + b / ZOOM))
    if not boxes:
        return []
    lefts = {id(area): min(b[2] for b in boxes if b[0] is area) for area in parts if any(b[0] is area for b in boxes)}
    widest = max(b[3] - lefts[id(b[0])] for b in boxes)
    # Without its own number in the picture, the number is printed beside it.
    x = 0 if question.numbered or not question.number else INDENT
    scale = min(TEXT_SIZE / max(boxes[0][1], 10.5), (WIDTH - x) / (widest + 1))
    blocks = []
    for area, _, x0, x1, y0, y1 in boxes:
        blocks.append(Block((y1 - y0) * scale + 3.2, [Piece(area.key, pymupdf.Rect(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5), x + (x0 - lefts[id(area)] - 0.5) * scale, 1 - 0.5 * scale, scale)]))
    if x:
        blocks[0].labels.append((0, 0.72 * TEXT_SIZE + 1, question.number, True))
    blocks[-1].height += 5
    return blocks


def write(path, title, subtitle, questions, words_of=None, answers=(), fall_back=False):
    """questions: Question objects, or strings for headings. answers: [(number, answer)], printed at the end.
    fall_back: look twice, and show doubtful questions as they are.
    Returns the number of pages and the questions a person should look at: [(number, % of ink missing, torn lines)]."""
    output = pymupdf.open()
    state = {'page': None, 'column': COLUMNS, 'y': 0}
    floor = PAGE.height - BOTTOM

    def next_column():
        state['column'] += 1
        if state['column'] >= COLUMNS:
            page = output.new_page(width=PAGE.width, height=PAGE.height)
            page.insert_text((MARGIN, 30), title, fontname='hebo', fontsize=10)
            page.insert_text((PAGE.width - MARGIN - pymupdf.get_text_length(subtitle, 'helv', 7.5), 30), subtitle, fontname='helv', fontsize=7.5, color=(0.3, 0.3, 0.3))
            page.draw_line((MARGIN, 36), (PAGE.width - MARGIN, 36), width=0.5)
            for c in range(1, COLUMNS):
                x = MARGIN + c * (WIDTH + GUTTER) - GUTTER / 2
                page.draw_line((x, 42), (x, floor), width=0.3, color=(0.6, 0.6, 0.6))
            number = str(len(output))
            page.insert_text((PAGE.width / 2 - 3, PAGE.height - 14), number, fontname='helv', fontsize=7.5)
            state.update(page=page, column=0)
        state['y'] = TOP

    def place(block):
        if state['page'] is None or state['y'] + block.height > floor:
            next_column()
        x, y, page = MARGIN + state['column'] * (WIDTH + GUTTER), state['y'], state['page']
        for p in block.pieces:
            target = pymupdf.Rect(x + p.x, y + p.y, x + p.x + p.clip.width * p.scale, y + p.y + p.clip.height * p.scale)
            page.show_pdf_page(target, p.area[0], p.area[1], clip=p.clip)
        for lx, ly, text, bold in block.labels:
            page.insert_text((x + lx, y + ly), text, fontname='tibo' if bold else 'tiro', fontsize=TEXT_SIZE)
        state['y'] += block.height

    incomplete = []
    next_column()
    for q in questions:
        if isinstance(q, str):
            if state['y'] + 60 > floor:
                next_column()
            place(Block(15, labels=[(0, 9, q, True)]))
        else:
            blocks, torn = (as_it_is(q, words_of), []) if q.uncut else set_question(q, words_of, fall_back)
            if not blocks:
                continue
            share = missing_ink(q, blocks, words_of)
            moved = moved_words(q, blocks, words_of)
            if moved > (0 if fall_back else 1):
                torn = [*torn, ('', f'{moved} words moved')]
            if fall_back and not q.uncut and (cut := cut_words(q, blocks, words_of)):
                torn = [*torn, ('', f'cut words {cut[:4]}')]
            if share > 0.03 or torn:
                incomplete.append((q.number, round(100 * share), torn))
                if fall_back:
                    blocks = as_it_is(q, words_of)
            room = floor - state['y']
            # A question moves to the next column as a whole, unless that leaves much paper empty.
            if sum(b.height for b in blocks) > room and (room < 0.16 * PAGE.height or blocks[0].height > 0.7 * room):
                next_column()
            for block in blocks:
                place(block)
    if answers:
        if state['y'] + 60 > floor:
            next_column()
        place(Block(20, labels=[(0, 14, 'Answers', True)]))
        line, x = Block(10), 0
        for number, answer in answers:
            text = f'{number}  {answer}'
            length = max(38, pymupdf.get_text_length(text, 'tiro', TEXT_SIZE) + 9)
            if x + length > WIDTH + 9:
                place(line)
                line, x = Block(10), 0
            line.labels.append((x, 7.5, text, False))
            x += length
        place(line)
    output.set_metadata({'title': f'{title}, {subtitle}'})
    output.subset_fonts()
    output.ez_save(str(path))
    return len(output), incomplete
