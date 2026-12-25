export type GateQuestionType = 'MCQ' | 'MSQ' | 'NAT';

export interface GateQuestion {
  id: string;
  rawId: number;
  globalIndex: number;
  number: number;
  subjectOrder: number;
  subjectSlug: string;
  subjectName: string;
  topicSlug: string;
  topicTitle: string;
  type: GateQuestionType;
  marks: number;
  tagYear: string;
  tagTopic: string;
  text: string;
  options: string[];
  correct: number | null;
  correctAnswers: number[];
  ansMin: number | null;
  ansMax: number | null;
  solution: string;
}

export interface GateTopic {
  id: string;
  title: string;
  slug: string;
  subjectSlug: string;
  subjectName: string;
  questionCount: number;
  mcqCount: number;
  msqCount: number;
  natCount: number;
  /** Average marks per paper in the years of GateCatalog.marksYears. */
  marksAvg: number;
  lastAsked: number;
  /** Papers and questions counted over GateCatalog.analysis. */
  papersAsked: number;
  recentQuestions: number;
  /** What the questions ask, with how many of them. Found by wording, so one question can count twice. */
  kinds: [string, number][];
  /** Whether the current official syllabus still covers the topic. */
  inSyllabus: boolean;
  pdfQuesUrl?: string;
  pdfAnsUrl?: string;
}

export interface GateSubject {
  order: number;
  name: string;
  slug: string;
  topicsCount: number;
  questionCount: number;
  marksAvg: number;
  marksMin: number;
  marksMax: number;
  /** One value per year of GateCatalog.analysis. */
  marksByYear: number[];
  /** Questions of each type in the years of GateCatalog.marksYears. */
  recentTypes: Record<GateQuestionType, number>;
  topics: GateTopic[];
}

export interface GateHandbook {
  id: string;
  title: string;
  filename: string;
  url: string;
  category: string;
  description: string;
}

export interface GateCatalog {
  title: string;
  exam: string;
  branch: string;
  totalQuestions: number;
  totalSubjects: number;
  totalTopics: number;
  typeCounts: {
    MCQ: number;
    NAT: number;
    MSQ: number;
  };
  subjects: GateSubject[];
  /** First and last year behind the marks averages. */
  marksYears: [number, number];
  /** The years and number of papers behind the topic counts. */
  analysis: { from: number; to: number; papers: number };
  handbooks?: GateHandbook[];
}

export interface GateDatabase extends GateCatalog {
  questions: GateQuestion[];
}

export type GateFilterType = 'ALL' | 'MCQ' | 'MSQ' | 'NAT';
export type GateQuizMode = 'practice' | 'exam';
