import type { Subject } from '../types/catalog';

/** 'ALL', a semester number, or 0 for guides that cover the whole programme. */
export type Semester = 'ALL' | number;

/** Catalogs from before the other semesters were added list Semester 3 subjects only. */
export const semesterOf = (subject: Subject) => subject.semester ?? 3;

export const semesterLabel = (semester: Semester) =>
  semester === 'ALL' ? 'All' : semester === 0 ? 'Programme' : `Semester ${semester}`;

export function listSemesters(subjects: Subject[]): number[] {
  const found = [...new Set(subjects.map(semesterOf))].sort((a, b) => a - b);
  return [...found.filter((s) => s > 0), ...found.filter((s) => s === 0)];
}

const KEY = 'nsut_hub_semester';

export function loadSemester(): Semester {
  const saved = localStorage.getItem(KEY);
  return saved === 'ALL' ? 'ALL' : /^[0-8]$/.test(saved ?? '') ? Number(saved) : 3;
}

export const saveSemester = (semester: Semester) => localStorage.setItem(KEY, String(semester));
