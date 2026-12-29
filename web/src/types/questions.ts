/** A question kept as a picture cut from the paper. text is what a program read in it: for search and screen readers only. */
interface QuestionPicture {
  width: number;
  height: number;
  text: string;
}

/** Written by web/scripts/extract_isro_questions.py. */
export interface IsroBank {
  papers: { id: string; title: string; branch: string; file: string; questionCount: number }[];
  questions: (QuestionPicture & { id: string; paper: string; number: number; correct: number[]; marks: number; negative: boolean })[];
}

export interface ExamQuestion extends QuestionPicture {
  /** The number in the paper, such as "2b", or "2b-3a" when the scan did not allow a clean cut. */
  name: string;
  /** Positions in CourseQuestions.topics. */
  topics: number[];
}

/** One file per course, written by extract_exam_questions.py. */
export interface CourseQuestions {
  topics: string[];
  papers: { path: string; exam: 'mid' | 'end'; year: string; key: string; questions: ExamQuestion[] }[];
}
