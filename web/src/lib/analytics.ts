import type { AnalysedTopic, Exam, SubjectAnalytics } from '../types/analytics';

export const EXAMS: Record<Exam, string> = { mid: 'Mid-sem', end: 'End-sem' };

/** The same exam exists for several branches, told apart by the course code in the file name. */
export const paperLabel = ({ path, exam, year }: { path: string; exam: Exam; year: string }) =>
  [EXAMS[exam], year, path.split('/').pop()!.match(/[A-Z]{5}\d{2,3}/)?.[0]].filter(Boolean).join(' ');

/** With fewer papers, how often a topic returns says nothing yet. */
export const ENOUGH_PAPERS = 5;

export interface TopicCount extends AnalysedTopic {
  /** Papers of the chosen exam that asked the topic. */
  asked: number[];
  share: number;
}

/** How many papers of one exam, or of all, asked each topic. Most asked first. */
export function countTopics(subject: SubjectAnalytics, exam: Exam | 'all'): { total: number; topics: TopicCount[] } {
  const counts = (i: number) => exam === 'all' || subject.papers[i].exam === exam;
  const total = subject.papers.filter((_, i) => counts(i)).length;
  const topics = subject.topics
    .map((t) => {
      const asked = t.papers.filter(counts);
      return { ...t, asked, share: total ? asked.length / total : 0 };
    })
    .filter((t) => t.asked.length > 0)
    .sort((a, b) => b.share - a.share);
  return { total, topics };
}

const GROUPS = [
  { title: 'Core topics', note: 'Asked in more than half of the papers. Learn these first.' },
  { title: 'Often asked', note: 'Asked in a quarter to half of the papers.' },
  { title: 'Sometimes asked', note: 'Asked in less than a quarter of the papers.' },
];

/** Splits topics into the groups above. More than half means more than half: exactly half is "often". */
export function groupByShare<T extends { share: number }>(topics: T[]) {
  const group = (share: number) => (share > 0.5 ? 0 : share >= 0.25 ? 1 : 2);
  return GROUPS.map((g, i) => ({ ...g, topics: topics.filter((t) => group(t.share) === i) })).filter((g) => g.topics.length > 0);
}

/** Splits topics, most marks first, into those that bring half of all marks, the next ones up to 85%, and the rest. */
export function groupByMarks<T extends { marksAvg: number }>(topics: T[]) {
  const ranked = [...topics].sort((a, b) => b.marksAvg - a.marksAvg);
  const all = ranked.reduce((sum, t) => sum + t.marksAvg, 0);
  const groups: T[][] = [[], [], []];
  let before = 0;
  for (const t of ranked) {
    groups[before < all * 0.5 ? 0 : before < all * 0.85 ? 1 : 2].push(t);
    before += t.marksAvg;
  }
  return groups;
}

/** For each unit, how many mid-sem and end-sem papers had at least one question from it. */
export function countUnits(subject: SubjectAnalytics) {
  const papersOf = (exam: Exam) => subject.papers.filter((p) => p.exam === exam).length;
  const units = [...new Set(subject.topics.map((t) => t.unit))].sort((a, b) => a - b).map((unit) => {
    const asked = new Set(subject.topics.filter((t) => t.unit === unit).flatMap((t) => t.papers));
    const of = (exam: Exam) => [...asked].filter((i) => subject.papers[i].exam === exam).length;
    return { unit, mid: of('mid'), end: of('end') };
  });
  return { mid: papersOf('mid'), end: papersOf('end'), units };
}
