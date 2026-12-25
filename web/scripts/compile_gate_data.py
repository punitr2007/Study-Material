import os
import json
import re

QUESTIONS_ROOT = '/home/punit/Local_Codebase/Projects/Ideas/questions'
WEB_PUBLIC = '/home/punit/Local_Codebase/Projects/Extracted_Contents/notes/web/public'
GATE_IMAGES_DIR = os.path.join(WEB_PUBLIC, 'gate_images')
GATE_BOOKLETS_DIR = os.path.join(WEB_PUBLIC, 'gate_booklets')
OUTPUT_BANK_JSON = os.path.join(WEB_PUBLIC, 'gate_ece_bank.json')
OUTPUT_CATALOG_JSON = os.path.join(WEB_PUBLIC, 'gate_ece_catalog.json')

os.makedirs(GATE_IMAGES_DIR, exist_ok=True)
os.makedirs(GATE_BOOKLETS_DIR, exist_ok=True)

# Transcription errors in the scraped source, keyed by question id.
# text/solution: [(wrong, right), ...] on the cleaned text; options: [(index, right), ...].
# Each fix is backed by the question's own worked solution.
TEXT_FIXES = {
    1414206: {'options': [(3, 'in parallel with a current source')]},
    1414145: {'options': [
        (0, '[latex]0.2+0.8e^{-5t}[/latex]'),
        (1, '[latex]0.2-0.2e^{-5t}[/latex]'),
        (2, '[latex]0.8+0.2e^{-5t}[/latex]'),
        (3, '[latex]0.8-0.8e^{-5t}[/latex]'),
    ]},
    # The input matrix of the controllable form was printed as [1, 0]; with it no transfer function matches.
    1424143: {'options': [
        (0, r'[latex]\frac{d x}{d t}=\left[\begin{array}{cc}0 & 1 \\ -2 & -3\end{array}\right] x+\left[\begin{array}{l}0 \\ 1\end{array}\right] r, y=\left[\begin{array}{ll}1 & 2\end{array}\right] x[/latex]'),
        (1, r'[latex]\frac{d x}{d t}=\left[\begin{array}{cc}0 & 1 \\ -2 & -3\end{array}\right] x+\left[\begin{array}{l}0 \\ 1\end{array}\right] r, y=\left[\begin{array}{ll}0 & 2\end{array}\right] x[/latex]'),
    ]},
    # The scraped solution contradicts the answer key (A, D): with m(t) > 0 the envelope is A_c m(t).
    1425118: {'solution': [(
        'the carrier is suppressed, and therefore envelope detection fails. <br> So, Statement (i) is FALSE.',
        'the envelope is [latex] A_c |m(t)| = A_c m(t) [/latex], so an envelope detector recovers the message. <br> So, Statement (i) is TRUE.',
    )]},
    1417225: {'text': [('[latex ]', '[latex]')]},
    1414212: {'solution': [('[latex]A_{cm}  decreases.', '[latex]A_{cm}[/latex] decreases.')]},
    1414250: {'text': [('and [/latex] S_{2}', 'and [latex] S_{2}')]},
    1419117: {'solution': [('2,1,3[/latex]', '2,1,3')]},
    1420101: {'solution': [('<bt>', ' ')]},
    1423119: {'text': [('periodic}}', 'periodic}')]},
    # Option B of the official paper has XZ; the source printed option C twice.
    1417201: {'options': [(1, r'[latex]\bar{X}Y \bar{Z}+XZ+\bar{Y}Z[/latex]'), (3, r'[latex]\bar{X}\bar{Y}\bar{Z} +XZ+\bar{Y}Z[/latex]')]},
    1418129: {'options': [(3, r'[latex]\frac{6s+5}{s^{2}+4s+6}[/latex]')]},
    # The source used one side wall only. The junction has a bottom, two side walls and two end walls.
    1412151: {'solution': [
        (r'A&=1 \mu \mathrm{m} \times 0.2 \mu \mathrm{m}=0.2 \times 10^{-12} \mathrm{m}^{2}',
         r'A&=\underbrace{1 \times 0.2}_{\text{bottom}}+\underbrace{2(1 \times 0.2)}_{\text{sides}}+\underbrace{2(0.2 \times 0.2)}_{\text{ends}}=0.68 \, \mu\mathrm{m}^{2}=0.68 \times 10^{-12} \mathrm{m}^{2}'),
        (r'11.7 \times 0.2 \times 10^{-12}', r'11.7 \times 0.68 \times 10^{-12}'),
        (r'2.082 \times 10^{-15}', r'7.08 \times 10^{-15}'),
        (r'2 \mathrm{pF}', r'7 \mathrm{fF}'),
    ]},
    1415113: {'solution': [(r'&=\left.\int_{0}', r'&=\int_{0}'), (r'\right|_{0}^{\infty}', r'\Big|_{0}^{\infty}')]},
}

# Numerical-answer questions that the source lists as an MCQ with a single option, or with a wrong range.
NAT_FIXES = {
    1414108: (7.99, 8.01), 1414122: (7.99, 8.01),
    # Ranges that disagree with the official IIT answer key.
    1416305: (0.060, 0.063), 1420124: (6, 6), 1420125: (0.25, 0.25),
}

# MCQ keys that disagree with the official IIT answer key.
MCQ_KEY_FIXES = {1412151: 1}


def fixed_text(q, field):
    text = clean_html_and_images(q.get(field, ''))
    for wrong, right in TEXT_FIXES.get(q['id'], {}).get(field, []):
        assert wrong in text, f"{q['id']}: source text changed, review TEXT_FIXES"
        text = text.replace(wrong, right)
    return text


def apply_source_fixes(q):
    for index, right in TEXT_FIXES.get(q['id'], {}).get('options', []):
        q['options'][index:index + 1] = [right]
    if q['id'] in NAT_FIXES:
        q['type'], q['options'] = 'NAT', []
        q['ansMin'], q['ansMax'] = NAT_FIXES[q['id']]
    if q['id'] in MCQ_KEY_FIXES:
        q['correct'] = MCQ_KEY_FIXES[q['id']]


# Topics of the bank that the official GATE 2027 EC syllabus no longer names.
NOT_IN_SYLLABUS = {
    'numerical_methods', 'graph_theory_and_state_equations', 'ic_fabrication',
    'microprocessor_8085_programming', 'microprocessor_8085_interrupts', 'interfacing_and_peripheral_devices',
}
# Marks are averaged over this many of the latest years.
RECENT_YEARS = 5
# How often a topic returns, and what is asked in it, is counted from this year on.
ANALYSIS_FROM = 2016


def add_marks(subjects, questions):
    """Adds average marks per paper in the latest years to every subject and topic. Returns the years covered."""
    papers = {}  # paper name -> year; some years had several papers
    for q in questions:
        papers[q['tagYear']] = int(re.search(r'\d{4}', q['tagYear']).group())
    last = max(papers.values())
    recent = [p for p, year in papers.items() if year > last - RECENT_YEARS]

    def marks(paper, **where):
        return sum(q['marks'] for q in questions if q['tagYear'] == paper and all(q[k] == v for k, v in where.items()))

    for s in subjects:
        per_paper = [marks(p, subjectSlug=s['slug']) for p in recent]
        s['marksAvg'] = round(sum(per_paper) / len(recent), 1)
        s['marksMin'], s['marksMax'] = min(per_paper), max(per_paper)
        for t in s['topics']:
            where = {'subjectSlug': s['slug'], 'topicSlug': t['slug']}
            t['marksAvg'] = round(sum(marks(p, **where) for p in recent) / len(recent), 1)
            t['lastAsked'] = max(papers[q['tagYear']] for q in questions if all(q[k] == v for k, v in where.items()))
            t['inSyllabus'] = t['slug'] not in NOT_IN_SYLLABUS
    return [last - RECENT_YEARS + 1, last]


def add_analysis(subjects, questions):
    """Adds marks per year and question types to subjects, and to topics how many papers asked them and what for."""
    kinds = {}
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gate_question_kinds.txt'), encoding='utf-8') as f:
        for line in f:
            if line.strip() and not line.startswith('#'):
                slug, label, pattern = line.strip().split(' :: ')
                kinds.setdefault(slug, []).append((label, re.compile(pattern)))

    year = lambda q: int(re.search(r'\d{4}', q['tagYear']).group())
    counted = [q for q in questions if year(q) >= ANALYSIS_FROM]
    papers = {q['tagYear']: year(q) for q in counted}
    last = max(papers.values())
    for s in subjects:
        own = [q for q in counted if q['subjectSlug'] == s['slug']]
        # A year with two or three papers counts with their average.
        s['marksByYear'] = [
            round(sum(q['marks'] for q in own if year(q) == y) / sum(v == y for v in papers.values()), 1)
            for y in range(ANALYSIS_FROM, last + 1)
        ]
        s['recentTypes'] = {t: sum(q['type'] == t and year(q) > last - RECENT_YEARS for q in own) for t in ('MCQ', 'MSQ', 'NAT')}
        for t in s['topics']:
            asked = [q for q in own if q['topicSlug'] == t['slug']]
            t['papersAsked'] = len({q['tagYear'] for q in asked})
            t['recentQuestions'] = len(asked)
            found = []
            for label, pattern in kinds.get(t['slug'], []):
                n = sum(bool(pattern.search(re.sub(r'<[^>]+>', ' ', ' '.join([q['text'], *q['options']])).lower())) for q in asked)
                if n:
                    found.append([label, n])
            t['kinds'] = sorted(found, key=lambda k: -k[1])
    return {"from": ANALYSIS_FROM, "to": last, "papers": len(papers)}


def guide(slug, title, filename, description, category='Guides'):
    return {"id": slug, "title": title, "filename": filename, "url": f"/gate_guides/{filename}", "category": category, "description": description}


HANDBOOKS = [
    guide("gate-study-plan", "GATE EC study plan", "GATE_EC_Study_Plan.md",
          "A 7-week plan up to the 2027 exam, and a 12-month plan that follows the ECAM semesters."),
    guide("gate-exam-pattern", "GATE 2027 exam pattern and marking", "GATE_2027_Exam_Pattern.md",
          "Dates, marks and negative marking, and how to handle MCQ, MSQ and numerical questions."),
    guide("gate-past-papers-guide", "How to use GATE past papers", "How_to_Use_GATE_Past_Papers.md",
          "Three rounds of practice, and a mistake log that shows what to fix."),
    guide("gate-syllabus-changes", "What changed in the GATE 2027 EC syllabus", "GATE_2027_EC_Syllabus_Changes.md",
          "Seven topics added, one dropped, and old question topics you can skip."),
    guide("gate-free-lectures", "Free lectures for GATE EC", "GATE_EC_Free_Lectures.md",
          "NPTEL courses and YouTube playlists for each subject."),
    guide("gate-2027-ec-syllabus", "GATE 2027 EC syllabus (official)", "GATE_2027_EC_Syllabus_Official.pdf",
          "Published by IIT Madras, the organising institute.", "Syllabus"),
    guide("gate-2027-ga-syllabus", "GATE 2027 General Aptitude syllabus (official)", "GATE_2027_GA_Syllabus_Official.pdf",
          "15 of the 100 marks. The same for every branch.", "Syllabus"),
    {
        "id": "gate-formula-handbook",
        "title": "GATE ECE formula handbook",
        "filename": "GATE_ECE_Complete_Formula_Handbook.md",
        "url": "/gate_handbooks/GATE_ECE_Complete_Formula_Handbook.md",
        "category": "Handbooks",
        "description": "Key formulas of all nine subjects, with the topics added in the 2027 syllabus."
    },
    {
        "id": "calculus-cheat-sheet",
        "title": "Calculus Derivatives, Integrals & Series Reference",
        "filename": "Calculus_Cheat_Sheet_All.pdf",
        "url": "/gate_handbooks/Calculus_Cheat_Sheet_All.pdf",
        "category": "Mathematics",
        "description": "Full calculus cheatsheet: limits, differential calculus, multiple integrals, vector calculus, and Green's/Stokes' theorems."
    },
    {
        "id": "trig-cheat-sheet",
        "title": "Trigonometric Formulas & Identities Card",
        "filename": "Trigonometric_Formulas.pdf",
        "url": "/gate_handbooks/Trigonometric_Formulas.pdf",
        "category": "Mathematics",
        "description": "Quick reference for trigonometric transformations, angle identities, and hyperbolic trigonometric properties."
    },
    {
        "id": "fourier-cheat-sheet",
        "title": "Fourier Transforms & Continuous/Discrete Properties",
        "filename": "Fourier_Transforms_Cheat_Sheet.pdf",
        "url": "/gate_handbooks/Fourier_Transforms_Cheat_Sheet.pdf",
        "category": "Signals",
        "description": "CTFT, DTFT, DFT, and Z-transform pair tables, duality, convolution, Parseval's energy theorem, and frequency scaling."
    },
    {
        "id": "nyquist-guide",
        "title": "Nyquist Plots & Frequency Stability Guide",
        "filename": "Nyquist_Plots_Guide.pdf",
        "url": "/gate_handbooks/Nyquist_Plots_Guide.pdf",
        "category": "Control",
        "description": "Step-by-step encirclement analysis, mapping poles/zeros, gain margin, phase margin, and non-minimum phase systems."
    },
    {
        "id": "intel-8085-guide",
        "title": "Intel 8085 Microprocessor Instructions & Architecture",
        "filename": "Intel_8085_Microprocessor_Instructions_Detail.pdf",
        "url": "/gate_handbooks/Intel_8085_Microprocessor_Instructions_Detail.pdf",
        "category": "Microprocessors",
        "description": "Opcodes, addressing modes, T-states, flags and interrupts. The GATE 2027 syllabus does not name the 8085, so use this for college exams."
    }
]

def clean_html_and_images(text):
    if not text:
        return ""
    
    # Clean whitespace and strip stray newlines in tags
    text = re.sub(r'[\r\n]+', ' ', text)
    
    # Fix and normalize <img> tags
    def replace_img(match):
        raw_src = match.group(1).strip()
        cleaned_src = re.sub(r'\s+', '', raw_src)
        clean_name = re.sub(r'[^a-zA-Z0-9_\.]', '_', cleaned_src.lstrip('/'))
        stem, _ = os.path.splitext(clean_name)
        # WebP, because the repository ignores *.png. Convert new diagrams with:
        #   magick name.png -quality 86 name.webp
        local_src = f"/gate_images/{stem}.webp"
        assert os.path.exists(os.path.join(GATE_IMAGES_DIR, f"{stem}.webp")), f"missing diagram {stem}.webp"
        return f'<div class="gate-img-wrapper"><img src="{local_src}" alt="Diagram for this question" class="gate-diagram-img" loading="lazy" /></div>'

    text = re.sub(r'<img[^>]+src=[\'"]([^\'"]+)[\'"][^>]*\/?>', replace_img, text, flags=re.IGNORECASE)
    
    # Clean redundant consecutive line breaks
    text = re.sub(r'(?:<br\s*\/?>\s*){3,}', '<br><br>', text)
    
    # In TeX a bare % starts a comment and swallows the rest of the formula
    text = re.sub(r'\[latex\]([\s\S]*?)\[/latex\]', lambda m: re.sub(r'(?<!\\)%', r'\\%', m.group(0)), text)

    return text.strip()

def main():
    print("Reading topics catalog...")
    with open(os.path.join(QUESTIONS_ROOT, 'topics_catalog.json')) as f:
        catalog = json.load(f)

    all_questions = []
    subjects_meta = []
    
    global_index = 0
    total_mcqs = 0
    total_msqs = 0
    total_nats = 0

    for s_idx, subj in enumerate(catalog, start=1):
        s_slug = subj['subject_slug']
        s_name = subj['subject']
        subj_dir = os.path.join(QUESTIONS_ROOT, s_slug)

        subject_topics = []
        subj_q_count = 0

        for t_idx, topic in enumerate(subj['topics'], start=1):
            t_title = topic['title']
            t_slug = topic['slug']
            clean_t_slug = t_slug.replace('-', '_')
            topic_dir = os.path.join(subj_dir, clean_t_slug)
            json_path = os.path.join(topic_dir, 'questions.json')

            if not os.path.exists(json_path):
                print(f"Warning: {json_path} does not exist!")
                continue

            with open(json_path, encoding='utf-8') as f:
                raw_qs = json.load(f)

            topic_mcqs = 0
            topic_msqs = 0
            topic_nats = 0

            # Check booklets
            pdf_ques_name = f"{clean_t_slug}_ques.pdf"
            pdf_ans_name = f"{clean_t_slug}_ans.pdf"
            pdf_ques_path = os.path.join(GATE_BOOKLETS_DIR, s_slug, pdf_ques_name)
            pdf_ans_path = os.path.join(GATE_BOOKLETS_DIR, s_slug, pdf_ans_name)

            pdf_ques_url = f"/gate_booklets/{s_slug}/{pdf_ques_name}" if os.path.exists(pdf_ques_path) else None
            pdf_ans_url = f"/gate_booklets/{s_slug}/{pdf_ans_name}" if os.path.exists(pdf_ans_path) else None

            for q in raw_qs:
                global_index += 1
                qid = q.get('id')
                apply_source_fixes(q)
                qtype = q.get('type', 'MCQ')
                marks = q.get('marks', 1)
                num = q.get('number', len(all_questions) + 1)
                tag1 = q.get('tag1') or f"GATE EC {q.get('year', '')}".strip()
                tag2 = q.get('tag2') or s_name

                # Clean text and solution
                cleaned_text = fixed_text(q, 'text')
                cleaned_solution = fixed_text(q, 'solution')

                # Clean options
                raw_options = q.get('options') or []
                cleaned_options = [clean_html_and_images(opt) for opt in raw_options]

                # Correct answer logic
                correct = None
                correct_answers = []
                ans_min = None
                ans_max = None

                if qtype == 'MCQ':
                    topic_mcqs += 1
                    total_mcqs += 1
                    correct = q.get('correct')
                    assert isinstance(correct, int) and 0 <= correct < len(cleaned_options), f"{qid}: bad MCQ key"
                    # Some papers were transcribed with the same option twice: accept either copy.
                    correct_answers = [i for i, o in enumerate(cleaned_options) if o == cleaned_options[correct]]
                elif qtype == 'MSQ':
                    topic_msqs += 1
                    total_msqs += 1
                    correct_answers = sorted(q['correctSet'])
                    assert correct_answers and correct_answers[-1] < len(cleaned_options), f"{qid}: bad MSQ key"
                elif qtype == 'NAT':
                    topic_nats += 1
                    total_nats += 1
                    ans_min = q.get('ansMin')
                    ans_max = q.get('ansMax')
                    if ans_min is not None:
                        try:
                            ans_min = float(ans_min)
                        except (ValueError, TypeError):
                            ans_min = None
                    if ans_max is not None:
                        try:
                            ans_max = float(ans_max)
                        except (ValueError, TypeError):
                            ans_max = None

                q_entry = {
                    "id": f"gate-{qid}",
                    "rawId": qid,
                    "globalIndex": global_index,
                    "number": num,
                    "subjectOrder": s_idx,
                    "subjectSlug": s_slug,
                    "subjectName": s_name,
                    "topicSlug": clean_t_slug,
                    "topicTitle": t_title,
                    "type": qtype,
                    "marks": marks,
                    "tagYear": tag1,
                    "tagTopic": tag2,
                    "text": cleaned_text,
                    "options": cleaned_options,
                    "correct": correct,
                    "correctAnswers": correct_answers,
                    "ansMin": ans_min,
                    "ansMax": ans_max,
                    "solution": cleaned_solution
                }

                all_questions.append(q_entry)

            t_count = len(raw_qs)
            subj_q_count += t_count
            subject_topics.append({
                "id": clean_t_slug,
                "title": t_title,
                "slug": clean_t_slug,
                "subjectSlug": s_slug,
                "subjectName": s_name,
                "questionCount": t_count,
                "mcqCount": topic_mcqs,
                "msqCount": topic_msqs,
                "natCount": topic_nats,
                "pdfQuesUrl": pdf_ques_url,
                "pdfAnsUrl": pdf_ans_url
            })

        subjects_meta.append({
            "order": s_idx,
            "name": s_name,
            "slug": s_slug,
            "topicsCount": len(subject_topics),
            "questionCount": subj_q_count,
            "topics": subject_topics
        })

    marks_years = add_marks(subjects_meta, all_questions)
    analysis = add_analysis(subjects_meta, all_questions)

    master_bank = {
        "title": "GATE EC (Electronics & Communication Engineering) Master PYQ Bank",
        "exam": "GATE EC",
        "branch": "Electronics & Communication Engineering",
        "totalQuestions": len(all_questions),
        "totalSubjects": len(subjects_meta),
        "totalTopics": sum(len(s['topics']) for s in subjects_meta),
        "typeCounts": {
            "MCQ": total_mcqs,
            "NAT": total_nats,
            "MSQ": total_msqs
        },
        "subjects": subjects_meta,
        "marksYears": marks_years,
        "analysis": analysis,
        "handbooks": HANDBOOKS,
        "questions": all_questions
    }

    catalog_manifest = {
        "title": "GATE EC Master Curriculum & PYQ Catalog",
        "exam": "GATE EC",
        "branch": "Electronics & Communication Engineering",
        "totalQuestions": len(all_questions),
        "totalSubjects": len(subjects_meta),
        "totalTopics": sum(len(s['topics']) for s in subjects_meta),
        "typeCounts": {
            "MCQ": total_mcqs,
            "NAT": total_nats,
            "MSQ": total_msqs
        },
        "subjects": subjects_meta,
        "marksYears": marks_years,
        "analysis": analysis,
        "handbooks": HANDBOOKS
    }

    print(f"Writing master bank to {OUTPUT_BANK_JSON} ({len(all_questions)} questions)...")
    with open(OUTPUT_BANK_JSON, 'w', encoding='utf-8') as f:
        json.dump(master_bank, f, ensure_ascii=False, separators=(',', ':'))

    print(f"Writing catalog manifest to {OUTPUT_CATALOG_JSON}...")
    with open(OUTPUT_CATALOG_JSON, 'w', encoding='utf-8') as f:
        json.dump(catalog_manifest, f, ensure_ascii=False, indent=2)

    bank_size_mb = os.path.getsize(OUTPUT_BANK_JSON) / (1024 * 1024)
    cat_size_kb = os.path.getsize(OUTPUT_CATALOG_JSON) / 1024
    print(f"Done! Bank size: {bank_size_mb:.2f} MB, Catalog size: {cat_size_kb:.2f} KB")

if __name__ == '__main__':
    main()
