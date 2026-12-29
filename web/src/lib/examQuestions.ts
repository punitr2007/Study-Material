import type { Exam } from '../types/analytics';
import type { CourseQuestions, ExamQuestion } from '../types/questions';

export interface ListedQuestion extends ExamQuestion {
  paper: CourseQuestions['papers'][number];
}

/** paper: 'all' or its key. topic: 'all' or its name; a name the course does not have matches nothing. */
export function listQuestions(course: CourseQuestions, filter: { exam: Exam | 'all'; paper: string; topic: string }): ListedQuestion[] {
  const topic = course.topics.indexOf(filter.topic);
  return course.papers
    .filter((p) => (filter.exam === 'all' || p.exam === filter.exam) && (filter.paper === 'all' || p.key === filter.paper))
    .flatMap((paper) => paper.questions.map((q) => ({ ...q, paper })))
    .filter((q) => filter.topic === 'all' || q.topics.includes(topic));
}

const DONE_KEY = 'nsut_hub_exam_questions_done';

export function loadDone(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

export function saveDone(done: Set<string>) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...done]));
  } catch (err) {
    console.warn('[Exam questions] Done marks were not saved:', err);
  }
}
