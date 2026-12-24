#!/usr/bin/env python3
"""
Catalog Manifest Generator for Study-Material Web Portal
=========================================================
Scans all course subjects and generates web/public/catalog.json
with jsDelivr CDN preview links and GitHub direct download links.
Includes deep recursive scanning, intelligent title cleanup, and
granular sub-category tagging for Practice Material and Textbooks.
"""

import os
import re
import json
import urllib.parse
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "web" / "public"
OUTPUT_FILE = PUBLIC_DIR / "catalog.json"

REPO_OWNER = "punitr2007"
REPO_NAME = "Study-Material"
BRANCH = "main"

SUBJECT_TITLES = {
    "01_Signals_and_Systems_EAEPC302": "Signals and Systems (EAEPC302 / ECECC302)",
    "02_Probability_Theory_and_Random_Process_EAEPC303": "Probability Theory and Random Process (EAEPC303 / ECECC303)",
    "03_Microelectronics_Circuits_and_Applications_EAEPC304": "Microelectronics Circuits and Applications (EAEPC304 / ECECC304)",
    "04_Digital_Circuits_and_Systems_EAEPC305": "Digital Circuits and Systems (EAEPC305 / ECECC305)",
    "05_Mathematics_For_Machine_Learning_EPMTC301": "Mathematics for Machine Learning (EPMTC301)",
    "06_NPTEL_Developing_Soft_Skills_and_Personality_NPTEL109104107": "Developing Soft Skills and Personality (NPTEL 109104107)",
}

CATEGORY_LABELS = {
    "Mid_Semester": "Mid-Semester PYQ",
    "End_Semester": "End-Semester PYQ",
    "Summer_Semester": "Summer / Special Exam",
    "downloaded_pyqs": "Question Papers",
    "downloaded_notes": "Lecture Notes",
    "Practice_Material": "Practice Material",
    "Linear_Algebra_Done_Right": "Linear Algebra Done Right (4th Ed)",
    "Textbooks": "Textbooks & References",
    "Textbooks_and_References": "Textbooks & References",
    "Complete_Course_Reference": "Master Course Guides",
    "NPTEL_Courses": "NPTEL Courses",
    "MIT_OCW_18.06_Linear_Algebra": "MIT OCW 18.06",
    "Miami_MTH210_Linear_Algebra": "Miami MTH 210",
    "Abstract_Proof_Based_Linear_Algebra": "Proof-Based Problem Bank",
    "EPMTC301_Matching_Assignments": "EPMTC301 Mapped Assignments",
    "Unit_1_Linear_Algebra": "Unit 1 Practice Problems",
    "Unit_2_Matrix_Theory": "Unit 2 Practice Problems",
    "Unit_1": "Unit 1 Notes",
    "Unit_2": "Unit 2 Notes",
    "Unit_3": "Unit 3 Notes",
    "Unit_4": "Unit 4 Notes",
    "Unit_5": "Unit 5 Notes",
    "Assignments": "Assignments & Tutorials",
    "Assignments_and_Tutorials": "Assignments & Tutorials",
    "Lab_Manuals_and_Experiments": "Lab Manuals & Experiments",
    "Handwritten_Notes": "Handwritten Notes",
    "Lecture_Slides": "Lecture Slides",
    "Lecture_Slides_Prof_Razavi": "Prof. Razavi Slides",
    "Syllabus": "Syllabus & Course Info",
    "Guides": "Guides",
    "Official_Documents": "Official NSUT Documents"
}

# Folders named "01_..." hold the original Semester 3 subjects. Other semesters use Semester_0N_ECAM/<CODE>_<Name>/,
# with the same category folders inside (downloaded_pyqs/Mid_Semester, downloaded_notes, Assignments, ...).
NUMBERED_SUBJECTS_SEMESTER = 3
ELECTIVES_DIR = "ECAM_Electives_and_MOOCs"
OFFICIAL_DIR = "ECAM_Official_Scheme_and_Regulations"
PROGRAMME_GUIDE = "ECAM_COMPLETE_CURRICULUM_AND_REGULATIONS.md"


def format_size(bytes_size: int) -> str:
    if bytes_size < 1024:
        return f"{bytes_size} B"
    elif bytes_size < 1024 * 1024:
        return f"{bytes_size / 1024:.1f} KB"
    else:
        return f"{bytes_size / (1024 * 1024):.2f} MB"


def clean_display_title(filename: str, rel_path: str = "") -> str:
    name = Path(filename).stem
    p_lower = rel_path.lower()

    # MIT OCW specific titles
    if "mit_ocw" in p_lower:
        name_clean = name.upper()
        if "EXAM1_S10_SOL" in name_clean or "EXAM1 S10 SOL" in name_clean:
            return "Exam 1 Solutions (Spring 2010)"
        elif "EXAM1_S10" in name_clean or "EXAM1 S10" in name_clean:
            return "Exam 1 (Spring 2010)"
        elif "EXAM2_S10_SOL" in name_clean or "EXAM2 S10 SOL" in name_clean:
            return "Exam 2 Solutions (Spring 2010)"
        elif "EXAM2_S10" in name_clean or "EXAM2 S10" in name_clean:
            return "Exam 2 (Spring 2010)"
        elif "EXAM3_S10_SOL" in name_clean or "EXAM3 S10 SOL" in name_clean:
            return "Exam 3 Solutions (Spring 2010)"
        elif "EXAM3_S10" in name_clean or "EXAM3 S10" in name_clean:
            return "Exam 3 (Spring 2010)"
        elif "FINAL_ANSWERS" in name_clean or "FINAL ANSWERS" in name_clean:
            return "Final Exam Solutions (Spring 2010)"
        elif "FINAL_EXAM" in name_clean or "FINAL EXAM" in name_clean:
            return "Final Exam (Spring 2010)"
        
        m_pset_sol = re.search(r"PSET(\d+)[_\s]+S10[_\s]+SOL", name_clean)
        if m_pset_sol:
            return f"Problem Set {m_pset_sol.group(1)} Solutions (Spring 2010)"
        m_pset = re.search(r"PSET(\d+)[_\s]+S10", name_clean)
        if m_pset:
            return f"Problem Set {m_pset.group(1)} (Spring 2010)"

    # Miami MTH210 titles
    if "miami_mth210" in p_lower or "mth210" in p_lower:
        m_hw = re.search(r"hw0?(\d+)", name.lower())
        if m_hw:
            return f"Homework {m_hw.group(1)} (Spring 2023)"
        if "midterm1_actual_exam_solutions" in name.lower():
            return "Midterm 1 Actual Exam Solutions"
        if "midterm2_actual_exam_solutions" in name.lower():
            return "Midterm 2 Actual Exam Solutions"
        if "practice_midterm1_solutions" in name.lower():
            return "Practice Midterm 1 Solutions"
        if "practice_midterm1" in name.lower():
            return "Practice Midterm 1"
        if "practice_midterm2_solutions" in name.lower():
            return "Practice Midterm 2 Solutions"
        if "practice_midterm2" in name.lower():
            return "Practice Midterm 2"
        if "practice_final_exam_solutions" in name.lower():
            return "Practice Final Exam Solutions"
        if "practice_final_exam" in name.lower():
            return "Practice Final Exam"

    # Linear Algebra Done Right titles
    if "linear_algebra_done_right" in p_lower:
        if "complete_solutions" in name.lower():
            return "Linear Algebra Done Right (4th Ed) — Complete Solutions Manual (Axler)"
        m_ch = re.search(r"Chapter[_\s]+(\d+)[_\s]+(.*)", name, re.IGNORECASE)
        if m_ch:
            ch_num = m_ch.group(1)
            ch_topic = m_ch.group(2).replace("_", " ").strip()
            return f"Chapter {ch_num}: {ch_topic} (LADR 4th Ed Solutions)"

    # ECE321 microelectronics titles
    if "ece321" in p_lower or "ece321" in name.lower():
        m_lec = re.search(r"ECE321[_\s]+Lecture[_\s]+(\d+)", name, re.IGNORECASE)
        if m_lec:
            return f"ECE 321 Lecture {int(m_lec.group(1)):02d}: Microelectronics Slide Deck"
        m_pset_sol = re.search(r"ECE321[_\s]+Problem[_\s]+Set[_\s]+(\d+)[_\s]+Detailed[_\s]+Solutions", name, re.IGNORECASE)
        if m_pset_sol:
            return f"ECE 321 Problem Set {int(m_pset_sol.group(1)):02d} (Detailed Solutions)"
        m_pset_q = re.search(r"ECE321[_\s]+Problem[_\s]+Set[_\s]+(\d+)[_\s]+Questions", name, re.IGNORECASE)
        if m_pset_q:
            return f"ECE 321 Problem Set {int(m_pset_q.group(1)):02d} (Questions)"

    # Specific clean titles for standard textbooks and solutions
    title_overrides = {
        "Probability_and_Stochastic_Processes_2nd_Ed_Yates_Goodman": "Probability & Stochastic Processes (2nd Ed) — Yates & Goodman",
        "Probability_and_Stochastic_Processes_2nd_Ed_Solutions_Yates_Goodman": "Probability & Stochastic Processes (2nd Ed) Solutions Manual — Yates & Goodman",
        "Probability_and_Stochastic_Processes_3rd_Ed_Solutions_Yates": "Probability & Stochastic Processes (3rd Ed) Solutions Manual — Yates & Goodman",
        "Fundamentals_of_Probability_with_Stochastic_Processes_3rd_Ed_Ghahramani": "Fundamentals of Probability with Stochastic Processes (3rd Ed) — Ghahramani",
        "Schaums_Outline_Probability_Random_Variables_Processes_Hsu": "Schaum's Outline of Probability, Random Variables & Random Processes — Hwei Hsu",
        "Schaums_Outline_Probability_and_Statistics_4th_Ed_Spiegel": "Schaum's Outline of Probability & Statistics (4th Ed) — Spiegel, Schiller & Srinivasan",
        "Probability_and_Statistics_for_Engineers_Scientists_9th_Ed_Walpole": "Probability & Statistics for Engineers and Scientists (9th Ed) — Walpole & Myers",
        "Probability_and_Statistics_for_Engineers_Scientists_9th_Ed_Solutions_Walpole": "Probability & Statistics for Engineers & Scientists (9th Ed) Solutions Manual — Walpole",
        "Applied_Statistics_and_Probability_for_Engineers_3rd_Ed_Montgomery": "Applied Statistics and Probability for Engineers (3rd Ed) — Montgomery & Runger",
        "Probability_and_Statistical_Inference_Hogg_Tanis": "Probability and Statistical Inference — Hogg & Tanis",
        "Probability_and_Statistical_Inference_Marcel_Dekker": "Probability and Statistical Inference — Marcel Dekker",
        "Fundamentals_of_Electric_Circuits_4th_Ed_Alexander_Sadiku": "Fundamentals of Electric Circuits (4th Ed) — Alexander & Sadiku",
        "Electronic_Communications_4th_Ed_Roddy_Coolen": "Electronic Communications (4th Ed) — Roddy & Coolen",
        "Discrete_Mathematics_and_Its_Applications_8th_Ed_Rosen": "Discrete Mathematics and Its Applications (8th Ed) — Kenneth Rosen",
        "Learn_to_Program_in_Arduino_C_Digital_Interfacing_Osborne": "Learn to Program in Arduino C (Digital Interfacing) — Osborne",
        "C_Programming_for_Arduino_Embedded_Systems_Bayle": "C Programming for Arduino & Embedded Systems — Julien Bayle",
        "Multivariable_Calculus_7th_Ed_Stewart": "Multivariable Calculus (7th Ed) — James Stewart",
        "Thomas_Calculus_13th_Ed_Thomas_Weir_Hass": "Thomas' Calculus: Early Transcendentals (13th Ed) — Thomas, Weir & Hass",
        "Thomas_Calculus_13th_Ed_Solutions_Manual": "Thomas' Calculus (13th Ed) Complete Solutions Manual",
        "Schaums_Outline_3000_Solved_Problems_in_Calculus_Mendelson": "Schaum's Outline: 3,000 Solved Problems in Calculus — Elliott Mendelson",
        "Schaums_Outline_Differential_Equations_3rd_Ed_Bronson": "Schaum's Outline of Differential Equations (3rd Ed) — Bronson & Costa",
        "Differential_Equations_and_Boundary_Value_Problems_6th_Ed_Edwards": "Differential Equations & Boundary Value Problems (6th Ed) — Edwards, Penney & Calvis",
        "Differential_Equations_with_Applications_and_Historical_Notes_3rd_Ed_Simmons": "Differential Equations with Applications & Historical Notes (3rd Ed) — George Simmons",
        "Partial_Differential_Equations_An_Introduction_2nd_Ed_Strauss": "Partial Differential Equations: An Introduction (2nd Ed) — Walter A. Strauss",
        "Numerical_Methods_for_Engineers_7th_Ed_Chapra_Canale": "Numerical Methods for Engineers (7th Ed) — Steven Chapra & Raymond Canale",
        "Numerical_Methods_for_Engineers_and_Scientists_2nd_Ed_Hoffman": "Numerical Methods for Engineers and Scientists (2nd Ed) — Joe D. Hoffman",
        "Schaums_Outline_Mathematical_Handbook_Formulas_Tables": "Schaum's Outline: Mathematical Handbook of Formulas and Tables — Spiegel",
        "Introduction_to_Algorithms_3rd_Ed_CLRS": "Introduction to Algorithms (3rd Ed) — Cormen, Leiserson, Rivest & Stein (CLRS)",
        "Algorithms_4th_Ed_Sedgewick_Wayne": "Algorithms (4th Ed) — Robert Sedgewick & Kevin Wayne",
        "Principles_of_Data_Structures_Using_C_and_CPP_Das": "Principles of Data Structures Using C and C++ — Vinu V. Das",
        "The_CPP_Programming_Language_4th_Ed_Bjarne_Stroustrup": "The C++ Programming Language (4th Ed) — Bjarne Stroustrup",
        "C_How_to_Program_7th_Ed_Deitel": "C: How to Program (7th Ed) — Paul Deitel & Harvey Deitel",
        "CPP_How_to_Program_10th_Ed_Deitel": "C++: How to Program (10th Ed) — Paul Deitel & Harvey Deitel",
        "Python_Crash_Course_2nd_Ed_Eric_Matthes": "Python Crash Course (2nd Ed) — Eric Matthes",
        "Learning_OpenCV3_Computer_Vision_Kaehler_Bradski": "Learning OpenCV 3: Computer Vision in C++ — Adrian Kaehler & Gary Bradski",
        "Fundamentals_of_Physics_10th_Ed_Halliday_Resnick": "Fundamentals of Physics (10th Ed) — Halliday, Resnick & Walker",
        "Fundamentals_of_Physics_Extended_10th_Ed_Solutions_Halliday_Resnick": "Fundamentals of Physics Extended (10th Ed) Solutions Manual — Halliday & Resnick",
        "Schaums_Outline_3000_Solved_Problems_in_Physics_Oman": "Schaum's Outline: 3,000 Solved Problems in Physics — Alvin Halpern & Robert Oman",
        "Signals_and_Systems_2nd_Ed_Oppenheim_Willsky_Nawab": "Signals & Systems (2nd Ed) — Alan V. Oppenheim, Alan S. Willsky & S. Hamid Nawab",
        "Signals_and_Systems_2nd_Ed_Solutions_Manual_Oppenheim": "Signals & Systems (2nd Ed) Complete Solutions Manual — Oppenheim & Willsky",
        "Signals_Systems_Transforms_DSP_MATLAB_Corinthios": "Signals, Systems, Transforms & DSP with MATLAB — Michael Corinthios",
        "Fundamentals_of_Signals_and_Systems_MATLAB_3rd_Ed_Kamen_Heck": "Fundamentals of Signals & Systems with MATLAB (3rd Ed) — Edward Kamen & Bonnie Heck",
        "Sedra_and_Smith_Microelectronic_Circuits_Complete_Solutions_Manual": "Microelectronic Circuits Complete Solutions Manual (Sedra & Smith)",
        "Sedra_and_Smith_Microelectronic_Circuits_8th_International_Edition_Complete_Instructor_Solutions_Manual": "Microelectronic Circuits (8th Int. Ed) Complete Instructor's Solutions Manual — Sedra & Smith",
        "Behzad_Razavi_Design_of_Analog_CMOS_Integrated_Circuits_Complete_Solutions_Manual": "Design of Analog CMOS Integrated Circuits Complete Solutions Manual — Behzad Razavi",
        "The_Art_of_Electronics_3rd_Ed_Horowitz_Hill": "The Art of Electronics (3rd Ed) — Paul Horowitz & Winfield Hill",
        "Microelectronic_Circuit_Design_4th_Ed_Jaeger_Blalock": "Microelectronic Circuit Design (4th Ed) — Richard Jaeger & Travis Blalock",
        "Microelectronic_Circuits_5th_Ed_Sedra_Smith": "Microelectronic Circuits (5th Ed) — Adel Sedra & Kenneth Smith",
        "Designing_Audio_Power_Amplifiers_Bob_Cordell": "Designing Audio Power Amplifiers — Bob Cordell",
        "Sedra_Smith_Microelectronic_Circuits_LaTeX_Notes_Ch3_to_Ch6": "Microelectronic Circuits Detailed Notes: Ch 3–6 BJTs & MOSFETs (Kevin Wang)",
        "01_Analog_Design_Basics": "Analog IC Design: Core Principles & Biasing Guide",
        "02_Digital_Circuits_Basics": "Digital Circuits Basics: Logic Families, Propagation Delays & Inverters",
        "03_PLLs": "Phase-Locked Loops (PLL): Architecture, Phase Detectors & VCO Design",
        "04_ADCs": "Analog-to-Digital Converters (ADC): Flash, SAR, Pipelined & Sigma-Delta",
        "05_LDOs": "Low Dropout Regulators (LDO): Stability, PSRR & Error Amplifiers",
        "06_RF_Rx": "RF Receiver Architectures: LNAs, Mixers & Direct Conversion",
        "07_IO_transceivers": "High-Speed I/O Transceivers & Driver Topologies",
        "08_Analog_IC_Layout_Basics": "Analog IC Layout & Matching Techniques (Common Centroid, Interdigitation)",
        "OSEE_Analog_Electronics_Curriculum": "Open-Source Electrical Engineering (OSEE) Analog Core Curriculum",
        "ECE321_Midterm_Exam_1_with_Solutions": "ECE 321 Midterm Exam 1 with Detailed Solutions (Transistor Biasing & Small-Signal)",
        "ECE321_Midterm_Exam_1_Questions": "ECE 321 Midterm Exam 1 Questions",
        "ECE321_Midterm_Exam_2_Questions": "ECE 321 Midterm Exam 2 Questions (High-Frequency Models & Miller Effect)",
        "ECE321_Midterm_Exam_3_Questions": "ECE 321 Midterm Exam 3 Questions (Differential Pairs & Output Stages)",
        "ECE321_Final_Exam_Questions": "ECE 321 Comprehensive Final Exam Questions",
        "EEXAM": "Comprehensive Electronics Exam Practice Archive",
        "NPTEL_109104107_Developing_Soft_Skills_and_Personality_Complete_Guide": "NPTEL 109104107: Developing Soft Skills & Personality (Complete 750+ Pg Master Guide)",
        "NPTEL_Soft_Skills_Complete_8_Weeks_Master_Summary_Notes": "Complete 8-Week Master Summary Notes (All Modules 1–8)",
        "Week_01_Lecture_Slides_Learning_Planning_Self_Actualisation": "Week 1 Lecture Slides: Learning Approach, Planning & Self-Actualisation",
        "Week_01_Summary_Notes_Learning_and_Goal_Setting": "Week 1 Summary Notes: Learning, Planning & Goal Setting",
        "Week_02_Lecture_Slides_Conflict_Resolution_and_Stress": "Week 2 Lecture Slides: Conflict Resolution & Stress Management",
        "Week_02_Summary_Notes_Conflict_and_Stress_Regulation": "Week 2 Summary Notes: Conflict Resolution & Stress Regulation",
        "Week_03_Lecture_Slides_Habit_Cycle_and_Productivity": "Week 3 Lecture Slides: Habit Cycles, Breaking Bad Habits & Zeigarnik Effect",
        "Week_03_Summary_Notes_Habits_and_Success_Patterns": "Week 3 Summary Notes: Habits of Success & Personal Growth",
        "Week_04_Lecture_Slides_Listening_and_Telephone_Communication": "Week 4 Lecture Slides: Active Listening & Telephone Communication Skills",
        "Week_04_Summary_Notes_Listening_and_Telephone_Etiquette": "Week 4 Summary Notes: Listening Barriers & Telephone Etiquette",
        "Week_05_Lecture_Slides_Digital_Personality_and_Netiquette": "Week 5 Lecture Slides: Technology, Digital Personality & Netiquette",
        "Week_05_Summary_Notes_Technology_and_Email_Etiquette": "Week 5 Summary Notes: Email Principles & Netiquette",
        "Week_06_Lecture_Slides_Communication_Barriers_and_Assessment": "Week 6 Lecture Slides: Effective Communication & Interpersonal Barriers",
        "Week_06_Summary_Notes_Effective_Communication_and_Barriers": "Week 6 Summary Notes: Overcoming Communication Barriers",
        "Week_07_Lecture_Slides_NonVerbal_Cues_and_Interviews": "Week 7 Lecture Slides: Non-Verbal Cues, Body Language & Interview Prep",
        "Week_07_Summary_Notes_NonVerbal_Communication_and_Body_Language": "Week 7 Summary Notes: Non-Verbal Communication & Body Language",
        "Week_08_Lecture_Slides_Professional_Presentations_and_Group_Discussion": "Week 8 Lecture Slides: Professional Presentations, Group Discussions & Integrity",
        "Week_08_Summary_Notes_Presentation_Skills_and_Integrity": "Week 8 Summary Notes: Presentation Skills, Reading Habits & Integrity",
    }
    if name in title_overrides:
        return title_overrides[name]

    # General numbered prefixes cleanup: "01_Sheet1_...", "02_Miami_..."
    m_prefix = re.match(r"^\d{2}_(.*)$", name)
    if m_prefix:
        name = m_prefix.group(1)

    # Clean underscores and multiple dashes
    name = name.replace("_", " ").replace("-", " ")
    name = re.sub(r"\s+", " ", name).strip()
    return name


def extract_year(text: str) -> str:
    match = re.search(r"(?<!\d)(201[5-9]|202[0-9])(?!\d)", text)
    return match.group(1) if match else ""


def determine_sub_category(rel_path_parts: tuple, cat_name: str) -> str:
    """Returns a clean user-facing subcategory label."""
    if len(rel_path_parts) <= 2:
        return cat_name

    sub_parts = rel_path_parts[2:-1]  # intermediate folders
    sub_str = "/".join(sub_parts).lower()
    fname = rel_path_parts[-1].lower()

    if "linear_algebra_done_right" in sub_str or "linear_algebra_done_right" in fname:
        return "Linear Algebra Done Right (4th Ed)"
    elif "mit_ocw" in sub_str:
        if "exam" in sub_str:
            return "MIT OCW 18.06 (Exams)"
        elif "problem_set" in sub_str:
            return "MIT OCW 18.06 (Problem Sets)"
        return "MIT OCW 18.06"
    elif "miami_mth210" in sub_str:
        if "exam" in sub_str:
            return "Miami MTH210 (Exams)"
        elif "homework" in sub_str:
            return "Miami MTH210 (Homeworks)"
        return "Miami MTH210 Archive"
    elif "abstract_proof" in sub_str:
        return "Abstract Proof Problem Bank"
    elif "stanford_cme106" in sub_str:
        return "Stanford CME 106 Cheatsheets"
    elif "ecen303" in sub_str:
        return "ECEN303 Texas A&M Problem Sets"
    elif "sedra_and_smith" in sub_str or "sedra_smith" in sub_str:
        if "latex" in sub_str or "notes" in sub_str:
            return "Sedra & Smith LaTeX Notes"
        return "Sedra & Smith Solutions Manual"
    elif "analog_design_basics" in sub_str:
        return "Analog IC Design Guides"
    elif "ece321" in sub_str:
        if "lecture" in sub_str:
            return "ECE 321 Lecture Slides"
        elif "homework" in sub_str or "hw" in sub_str:
            return "ECE 321 Homework Problem Sets"
        elif "exam" in sub_str:
            return "ECE 321 Midterm & Final Exams"
        return "ECE 321 University Course Archive"
    elif "open_source_electrical_engineering" in sub_str or "osee" in sub_str:
        return "Open-Source EE Analog Core"
    elif "unit_1_probability" in sub_str:
        return "Unit 1 Probability & RVs"
    elif "unit_2_joint" in sub_str:
        return "Unit 2 Joint RVs & Gaussian"
    elif "unit_3_transformations" in sub_str:
        return "Unit 3 Transformations, Inequalities & CLT"
    elif "unit_1_linear_algebra" in sub_str or "unit_1" in sub_str:
        return "Unit 1 Practice Problems"
    elif "unit_2_matrix_theory" in sub_str or "unit_2" in sub_str:
        return "Unit 2 Practice Problems"
    elif "solution" in fname or "solutions" in fname or "manual" in fname:
        return "Solution Manuals"
    elif "schaum" in fname:
        return "Schaum's Outlines & Solved Problems"
    elif "textbooks" in sub_str or cat_name in ["Textbooks", "Textbooks_and_References"]:
        return "Textbooks & References"
    elif "mid_semester" in sub_str or cat_name == "Mid_Semester":
        return "Mid-Semester PYQ"
    elif "end_semester" in sub_str or cat_name == "End_Semester":
        return "End-Semester PYQ"

    return rel_path_parts[2] if len(rel_path_parts) > 2 else cat_name


def category_files(subject_dir: Path) -> list:
    """(category, file) pairs of a subject: its syllabus, then everything inside its category folders."""
    pairs = []
    if (subject_dir / "SYLLABUS.md").is_file():
        pairs.append(("Syllabus", subject_dir / "SYLLABUS.md"))
    if not subject_dir.is_dir():
        return pairs
    for cat_dir in sorted(d for d in subject_dir.iterdir() if d.is_dir() and not d.name.startswith(".")):
        for root, dirs, files in os.walk(cat_dir):
            dirs[:] = [d for d in dirs if not d.startswith(".")]
            for f_name in sorted(files):
                if f_name.startswith(".") or f_name.endswith(".tex") or f_name in ("README.md", "SYLLABUS.md"):
                    continue
                pairs.append((cat_dir.name, Path(root) / f_name))
    return pairs


def split_code(folder_name: str) -> tuple:
    """"EAEPC401_Machine_Learning_and_AI" -> ("EAEPC401", "Machine Learning and AI")"""
    code, _, name = folder_name.partition("_")
    return code, name.replace("_", " ")


def discover_subjects() -> list:
    subjects = []

    def add(subject_dir, code, name, semester, kind, files, title=None):
        subjects.append({
            "id": subject_dir.relative_to(BASE_DIR).as_posix(),
            "number": "",
            "code": code,
            "name": name,
            "title": title or f"{name} ({code})",
            "semester": semester,
            "kind": kind,
            "files": files,
            "dir": subject_dir,
        })

    for d in sorted(d for d in BASE_DIR.iterdir() if d.is_dir() and d.name[:2].isdigit()):
        parts = d.name.split("_")
        add(d, parts[-1], " ".join(parts[1:-1]), NUMBERED_SUBJECTS_SEMESTER, "core", category_files(d), SUBJECT_TITLES.get(d.name))

    for sem_dir in sorted(BASE_DIR.glob("Semester_0[1-8]_*")):
        semester = int(sem_dir.name[10])
        for d in sorted(d for d in sem_dir.iterdir() if d.is_dir() and not d.name.startswith(".")):
            add(d, *split_code(d.name), semester, "core", category_files(d))
        guides = [("Guides", f) for f in sorted(sem_dir.glob("*.md"))]
        if guides:
            add(sem_dir, f"SEM{semester}", f"Semester {semester} guide", semester, "guide", guides, f"Semester {semester} guide")

    electives = BASE_DIR / ELECTIVES_DIR
    for sem_dir in sorted(electives.glob("Sem_0[1-8]_Electives")):
        # An elective is a syllabus file, a folder of material with the same name, or both.
        for stem in sorted({f.stem if f.is_file() else f.name for f in sem_dir.iterdir() if f.is_dir() or f.suffix == ".md"}):
            syllabus = sem_dir / f"{stem}.md"
            files = [("Syllabus", syllabus)] if syllabus.is_file() else []
            add(sem_dir / stem, *split_code(stem), int(sem_dir.name[5]), "elective", files + category_files(sem_dir / stem))

    programme = [("Guides", f) for f in [BASE_DIR / PROGRAMME_GUIDE, *sorted(electives.glob("*.md")), BASE_DIR / OFFICIAL_DIR / "README.md"] if f.is_file()]
    programme += [("Official_Documents", f) for f in sorted((BASE_DIR / OFFICIAL_DIR).glob("*.pdf"))]
    if programme:
        add(electives, "ECAM", "Curriculum and electives", 0, "guide", programme, "Curriculum, regulations and electives")

    # By semester, with electives after core subjects, then guides; programme-wide guides come last
    order = {"core": 0, "elective": 1, "guide": 2}
    subjects.sort(key=lambda s: (s["semester"] or 9, order[s["kind"]]))
    for number, subject in enumerate(subjects, start=1):
        subject["number"] = f"{number:02d}"
    return subjects


def document_title(subject: dict, category: str, f_path: Path, rel_path: str) -> str:
    if category == "Syllabus" and f_path.suffix == ".md":
        return f"Syllabus: {subject['name']}"
    if f_path.name == PROGRAMME_GUIDE:
        return "Curriculum and regulations"
    if f_path.parent.name == OFFICIAL_DIR and f_path.name == "README.md":
        return "Official documents: what NSUT has published"
    if f_path.name == "README.md":
        return f"Semester {subject['semester']} overview" if subject["semester"] else "Electives overview"
    return clean_display_title(f_path.name, rel_path)


def build_catalog() -> dict:
    all_documents = []
    subject_list = []

    for subject in discover_subjects():
        for cat_name, f_path in subject["files"]:
            rel_path = f_path.relative_to(BASE_DIR).as_posix()
            inside = f_path.relative_to(subject["dir"]).parts if f_path.is_relative_to(subject["dir"]) else (f_path.name,)
            size_b = f_path.stat().st_size
            encoded = urllib.parse.quote(rel_path)
            is_text = cat_name in ("Syllabus", "Guides") and f_path.suffix == ".md"
            all_documents.append({
                "id": f"{subject['code']}_{len(all_documents) + 1}",
                "filename": f_path.name,
                "title": document_title(subject, cat_name, f_path, rel_path),
                "subject_id": subject["id"],
                "subject_name": subject["name"],
                "subject_code": subject["code"],
                "category": cat_name,
                "category_label": CATEGORY_LABELS.get(cat_name, cat_name.replace("_", " ")),
                "sub_category": cat_name if is_text else determine_sub_category((subject["id"], *inside), cat_name),
                "relative_path": rel_path,
                "size_bytes": size_b,
                "size_formatted": format_size(size_b),
                "file_type": f_path.suffix.upper().replace(".", "") or "FILE",
                "year": extract_year(f_path.name) or extract_year(f_path.parent.name) or extract_year(rel_path),
                "preview_url": f"https://cdn.jsdelivr.net/gh/{REPO_OWNER}/{REPO_NAME}@{BRANCH}/{encoded}",
                "download_url": f"https://raw.githubusercontent.com/{REPO_OWNER}/{REPO_NAME}/{BRANCH}/{encoded}",
            })
        subject_list.append({
            **{k: v for k, v in subject.items() if k not in ("files", "dir")},
            "document_count": len(subject["files"]),
        })

    return {
        "repository": f"{REPO_OWNER}/{REPO_NAME}",
        "branch": BRANCH,
        "generated_at": datetime.now().isoformat(),
        "total_subjects": len(subject_list),
        "total_documents": len(all_documents),
        "subjects": subject_list,
        "documents": all_documents,
    }


def write_catalog() -> None:
    catalog = build_catalog()
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=2)
    print(f"[✓] Successfully generated catalog manifest at: {OUTPUT_FILE}")
    print(f"    - Subjects indexed: {catalog['total_subjects']}")
    print(f"    - Documents indexed: {catalog['total_documents']}")


if __name__ == "__main__":
    write_catalog()
