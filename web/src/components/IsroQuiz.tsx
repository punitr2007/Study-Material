import React, { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useJson } from '../hooks/useJson';
import { useQuizSession } from '../hooks/useQuizSession';
import { scoreGateExam } from '../lib/grading';
import { isroImage } from '../lib/questionImages';
import type { IsroBank } from '../types/questions';
import { LoadState } from './LoadState';
import { QuestionImage } from './QuestionImage';
import { QuizRunner } from './QuizRunner';

const OPTIONS = ['Option A', 'Option B', 'Option C', 'Option D'];

/** One ISRO paper with official answers, question by question. */
export const IsroQuiz: React.FC<{ paperId: string; onBack: () => void }> = ({ paperId, onBack }) => {
  const { data: bank, error, retry } = useJson<IsroBank>('/isro_questions.json');
  const { progress, toggleFlagQuestion } = useAuth();
  const questions = useMemo(
    () =>
      (bank?.questions ?? [])
        .filter((q) => q.paper === paperId)
        // Only the type MCQ loses marks for a wrong answer.
        .map((q) => ({ ...q, type: q.negative ? 'MCQ' : 'APTITUDE', options: OPTIONS, correctAnswers: q.correct })),
    [bank, paperId]
  );
  const session = useQuizSession<(typeof questions)[number]>('isro');
  const paper = bank?.papers.find((p) => p.id === paperId);
  if (!bank || !paper) return <LoadState what="the ISRO questions" error={error} onRetry={retry} />;

  return (
    <>
      {!session.exam && (
        <div className="an-controls">
          <button type="button" className="btn-quiet" onClick={onBack}>All ISRO papers</button>
          <button type="button" className="btn-quiet" onClick={() => session.startExam(questions)}>Start as exam ({questions.length} questions)</button>
        </div>
      )}
      <QuizRunner
        key={session.exam?.startedAt ?? paperId}
        session={session}
        questions={questions}
        flagged={progress.flaggedQuestionIds}
        onToggleFlag={toggleFlagQuestion}
        autoCheck={false}
        hueOf={() => 212}
        renderMeta={(q) => `${paper.title}, ${paper.branch}. No. ${q.number}, ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}
        renderPrompt={(q) => <QuestionImage key={q.id} src={isroImage(q.paper, q.number)} width={q.width} height={q.height} text={q.text} />}
        renderSolution={(q) => <p>Official answer: option {q.correct.map((i) => 'ABCD'[i]).join(' or ')}. ISRO publishes no worked solutions.</p>}
        examHeadline={(qs) => {
          const { score, maxScore } = scoreGateExam(qs, session.answers);
          return `${Math.round(score * 100) / 100} of ${maxScore} marks`;
        }}
      />
    </>
  );
};
