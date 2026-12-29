/** Selected option indexes for MCQ/MSQ, or the typed text for a numerical answer. */
export type Answer = number[] | string;
export type Verdict = 'unanswered' | 'correct' | 'partial' | 'wrong';

export interface Gradable {
  correctAnswers: number[];
  type?: string;
  marks?: number;
  ansMin?: number | null;
  ansMax?: number | null;
  /** Other answers that count too: some official keys say "250 to 250 OR 500 to 500". */
  also?: Pick<Gradable, 'correctAnswers' | 'ansMin' | 'ansMax'>[];
  /** The question was withdrawn: every answer gets the marks. */
  marksToAll?: boolean;
}

export const isAnswered = (answer: Answer | undefined): answer is Answer =>
  typeof answer === 'string' ? answer.trim() !== '' : (answer?.length ?? 0) > 0;

export function grade(q: Gradable, answer: Answer | undefined): Verdict {
  if (!isAnswered(answer)) return 'unanswered';
  if (q.marksToAll || q.also?.some((other) => grade({ ...q, ...other, also: undefined }, answer) === 'correct')) return 'correct';

  if (typeof answer === 'string') {
    // Number(), not parseFloat(): "12abc" is not 12. Phone keyboards may type U+2212 for minus.
    const value = Number(answer.trim().replace('\u2212', '-'));
    const inRange = q.ansMin != null && q.ansMax != null && value >= q.ansMin && value <= q.ansMax;
    return inRange ? 'correct' : 'wrong';
  }

  const hits = answer.filter((i) => q.correctAnswers.includes(i)).length;
  if (hits < answer.length) return 'wrong';
  // An MCQ lists several correct indexes only when the paper repeats the same option.
  return q.type === 'MCQ' || hits === q.correctAnswers.length ? 'correct' : 'partial';
}

export interface ExamResult {
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  unanswered: number;
}

/** GATE marking: a wrong MCQ costs a third of its marks; MSQ and NAT carry no penalty or partial credit. */
export function scoreGateExam(questions: (Gradable & { id: string })[], answers: Record<string, Answer>): ExamResult {
  const result: ExamResult = { score: 0, maxScore: 0, correct: 0, wrong: 0, unanswered: 0 };
  for (const q of questions) {
    const marks = q.marks ?? 1;
    const verdict = grade(q, answers[q.id]);
    result.maxScore += marks;
    if (verdict === 'unanswered') result.unanswered++;
    else if (verdict === 'correct') {
      result.correct++;
      result.score += marks;
    } else {
      result.wrong++;
      if (q.type === 'MCQ') result.score -= marks / 3;
    }
  }
  result.score = Math.round(result.score * 100) / 100;
  return result;
}
