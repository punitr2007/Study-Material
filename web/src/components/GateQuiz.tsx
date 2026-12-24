import React, { useMemo, useState } from 'react';
import type { GateCatalog, GateDatabase, GateFilterType, GateQuestion } from '../types/gate';
import { useAuth } from '../context/AuthContext';
import { useJson } from '../hooks/useJson';
import type { useQuizSession } from '../hooks/useQuizSession';
import { subjectHue } from '../lib/hues';
import { scoreGateExam } from '../lib/grading';
import { KaTeXRenderer } from './KaTeXRenderer';
import { LoadState } from './LoadState';
import { QuizRunner } from './QuizRunner';

/** A real GATE paper has 65 questions. */
const EXAM_LENGTH = 65;

const TYPE_NAMES: Record<string, string> = { MCQ: 'MCQ', MSQ: 'MSQ, one or more correct', NAT: 'Numerical answer' };

interface GateQuizProps {
  catalog: GateCatalog;
  session: ReturnType<typeof useQuizSession<GateQuestion>>;
  subject: string;
  topic: string;
  search: string;
  onSelect: (subject: string, topic: string) => void;
  onSearch: (search: string) => void;
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const GateQuiz: React.FC<GateQuizProps> = ({ catalog, session, subject, topic, search, onSelect, onSearch }) => {
  const { data: bank, error, retry } = useJson<GateDatabase>('/gate_ece_bank.json');
  const { progress, toggleFlagQuestion } = useAuth();
  const [type, setType] = useState<GateFilterType>('ALL');
  const [autoCheck, setAutoCheck] = useState(false);

  const topics = catalog.subjects.find((s) => s.slug === subject)?.topics ?? [];

  const questions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (bank?.questions ?? []).filter(
      (q) =>
        (subject === 'ALL' || q.subjectSlug === subject) &&
        (topic === 'ALL' || q.topicSlug === topic) &&
        (type === 'ALL' || q.type === type) &&
        (!query || [q.text, q.topicTitle, q.tagYear, q.subjectName].some((field) => field.toLowerCase().includes(query)))
    );
  }, [bank, subject, topic, type, search]);

  if (!bank) return <LoadState what="GATE questions" error={error} onRetry={retry} />;

  const examLength = Math.min(EXAM_LENGTH, questions.length);

  return (
    <>
      {!session.exam && (
        <div className="qz-filters">
          <select aria-label="Subject" value={subject} onChange={(e) => onSelect(e.target.value, 'ALL')}>
            <option value="ALL">All subjects ({catalog.totalQuestions})</option>
            {catalog.subjects.map((s) => (
              <option key={s.slug} value={s.slug}>{s.name} ({s.questionCount})</option>
            ))}
          </select>
          {topics.length > 0 && (
            <select aria-label="Topic" value={topic} onChange={(e) => onSelect(subject, e.target.value)}>
              <option value="ALL">All topics</option>
              {topics.map((t) => (
                <option key={t.slug} value={t.slug}>{t.title} ({t.questionCount})</option>
              ))}
            </select>
          )}
          <select aria-label="Question type" value={type} onChange={(e) => setType(e.target.value as GateFilterType)}>
            <option value="ALL">All types</option>
            <option value="MCQ">MCQ</option>
            <option value="MSQ">MSQ</option>
            <option value="NAT">Numerical</option>
          </select>
          <input
            type="search"
            aria-label="Search questions"
            placeholder="Search, e.g. Norton or 2025"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
          <label className="qz-toggle">
            <input type="checkbox" checked={autoCheck} onChange={(e) => setAutoCheck(e.target.checked)} />
            Check on select
          </label>
          <button
            type="button"
            className="btn-quiet"
            disabled={examLength === 0}
            onClick={() => session.startExam(shuffled(questions).slice(0, examLength))}
          >
            Start {examLength}-question exam
          </button>
        </div>
      )}

      {questions.length === 0 && !session.exam ? (
        <div className="load-state">
          <h2>No questions match</h2>
          <p>Try another type or a shorter search.</p>
          <button
            type="button"
            className="btn-action"
            onClick={() => {
              setType('ALL');
              onSearch('');
              onSelect('ALL', 'ALL');
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <QuizRunner
          key={session.exam?.startedAt ?? `${subject}/${topic}/${type}/${search}`}
          session={session}
          questions={questions}
          flagged={progress.flaggedQuestionIds}
          onToggleFlag={toggleFlagQuestion}
          autoCheck={autoCheck}
          hueOf={(q) => subjectHue(q.subjectSlug)}
          renderMeta={(q) => `${q.tagYear}, ${q.topicTitle}. ${TYPE_NAMES[q.type]}, ${q.marks} ${q.marks === 1 ? 'mark' : 'marks'}`}
          renderPrompt={(q) => <KaTeXRenderer content={q.text} />}
          renderSolution={(q) => (
            <>
              <h3>Solution</h3>
              {q.solution ? <KaTeXRenderer content={q.solution} /> : <p>No worked solution is available for this question yet.</p>}
            </>
          )}
          examHeadline={(qs) => {
            const { score, maxScore } = scoreGateExam(qs, session.answers);
            return `${score} of ${maxScore} marks`;
          }}
        />
      )}
    </>
  );
};
