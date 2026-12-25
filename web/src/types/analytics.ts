export type Exam = 'mid' | 'end';

export interface AnalysedTopic {
  unit: number;
  topic: string;
  /** Positions in SubjectAnalytics.papers. */
  papers: number[];
  /** How the questions are put, with the number of papers that put them so. */
  kinds: Record<string, number>;
}

export interface SubjectAnalytics {
  name: string;
  code: string;
  semester: number;
  /** Files in the archive, copies and unreadable scans included. */
  files: number;
  /** Different papers that could be read, newest first. */
  papers: { path: string; exam: Exam; year: string }[];
  topics: AnalysedTopic[];
}

/** Written by analyze_exam_papers.py. */
export interface AnalyticsData {
  generated: string;
  subjects: Record<string, SubjectAnalytics>;
}
