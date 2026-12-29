import React, { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useJson } from '../hooks/useJson';
import { useQuizSession } from '../hooks/useQuizSession';
import { scoreGateExam } from '../lib/grading';
import { gateImage } from '../lib/questionImages';
import type { OfficialGateQuestion } from '../types/questions';
import { LoadState } from './LoadState';
import { QuestionImage } from './QuestionImage';
import { QuizRunner } from './QuizRunner';

const EXAM_LENGTH = 65;
const OPTIONS = ['Option A', 'Option B', 'Option C', 'Option D'];
const TYPE_NAMES = { MCQ: 'MCQ', MSQ: 'MSQ, one or more correct', NAT: 'Numerical answer' };

/** One official paper, question by question, with General Aptitude. */
export const GateOfficialQuiz: React.FC<{ year: number; onBack: () => void }> = ({ year, onBack }) => {
  const { data, error, retry } = useJson<OfficialGateQuestion[]>('/gate_official_questions.json');
  const { progress, toggleFlagQuestion } = useAuth();
  const questions = useMemo(() => (data ?? []).filter((q) => q.year === year).map((q) => ({ ...q, options: OPTIONS })), [data, year]);
  const session = useQuizSession<(typeof questions)[number]>('gate-official');
  if (questions.length === 0) return <LoadState what={`the questions of GATE ${year}`} error={error} onRetry={retry} />;

  const sessions = questions.length / EXAM_LENGTH;

  return (
    <>
      {!session.exam && (
        <div className="an-controls">
          <button type="button" className="btn-quiet" onClick={onBack}>All year papers</button>
          {Array.from({ length: sessions }, (_, i) => (
            <button key={i} type="button" className="btn-quiet" onClick={() => session.startExam(questions.slice(i * EXAM_LENGTH, (i + 1) * EXAM_LENGTH))}>
              Start {sessions > 1 && `session ${i + 1} `}as exam ({EXAM_LENGTH} questions)
            </button>
          ))}
        </div>
      )}
      <QuizRunner
        key={session.exam?.startedAt ?? year}
        session={session}
        questions={questions}
        flagged={progress.flaggedQuestionIds}
        onToggleFlag={toggleFlagQuestion}
        autoCheck={false}
        hueOf={() => 212}
        renderMeta={(q) => `GATE EC ${q.year}, ${q.section === 'GA' ? 'General Aptitude' : 'Electronics'}. No. ${q.name}. ${TYPE_NAMES[q.type]}, ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}
        renderPrompt={(q) => <QuestionImage key={q.id} src={gateImage(q.year, q.name)} width={q.width} height={q.height} text={q.text} />}
        renderSolution={(q) => <p>{q.marksToAll ? 'The official key gives marks to all for this question.' : `Official key: ${q.key}. The IITs publish no worked solutions.`}</p>}
        examHeadline={(qs) => {
          const { score, maxScore } = scoreGateExam(qs, session.answers);
          return `${score} of ${maxScore} marks`;
        }}
      />
    </>
  );
};
