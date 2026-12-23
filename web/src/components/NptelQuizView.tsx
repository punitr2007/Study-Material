import React, { useMemo, useState } from 'react';
import type { QuizDatabase, QuizQuestion } from '../types/quiz';
import type { LectureSummariesDatabase } from '../types/lectures';
import { useAuth } from '../context/AuthContext';
import { useJson } from '../hooks/useJson';
import { useQuizSession } from '../hooks/useQuizSession';
import { subjectHue } from '../lib/hues';
import { grade } from '../lib/grading';
import { attemptKey } from '../services/storage';
import { KaTeXRenderer } from './KaTeXRenderer';
import { LectureSummaryModal } from './LectureSummaryModal';
import { LoadState } from './LoadState';
import { NptelLectureSummariesView } from './NptelLectureSummariesView';
import { QuizRunner, optionLetter } from './QuizRunner';

type Source = 'master_bank_200' | 'scenario_bank_100' | 'all_practice_300' | 'assignments';
type TypeFilter = 'ALL' | 'MSQ' | 'MCQ' | 'True/False';
type NptelQuestion = QuizQuestion & { type: string };

const SOURCES: { id: Source; label: string }[] = [
  { id: 'master_bank_200', label: 'Master bank (200)' },
  { id: 'scenario_bank_100', label: 'Case studies (100)' },
  { id: 'all_practice_300', label: 'Both practice banks (300)' },
  { id: 'assignments', label: 'Weekly assignments (200)' },
];

const TYPE_NAMES: Record<string, string> = { MCQ: 'MCQ', MSQ: 'MSQ, select all that apply', 'True/False': 'True or false' };

interface NptelQuizViewProps {
  onPreviewPdf: (url: string, title: string) => void;
}

const typed = (db: QuizDatabase): NptelQuestion[] => db.questions.map((q) => ({ ...q, type: q.questionType ?? 'MCQ' }));

export const NptelQuizView: React.FC<NptelQuizViewProps> = ({ onPreviewPdf }) => {
  const master = useJson<QuizDatabase>('/nptel_master_bank_200.json');
  const scenarios = useJson<QuizDatabase>('/nptel_scenario_bank_100.json');
  const assignments = useJson<QuizDatabase>('/nptel_quizzes.json');
  const lectures = useJson<LectureSummariesDatabase>('/nptel_lecture_summaries.json');
  const loads = [master, scenarios, assignments, lectures];

  const { progress, saveQuizScore, toggleFlagQuestion } = useAuth();
  const session = useQuizSession<NptelQuestion>('nptel');

  const [subView, setSubView] = useState<'quiz' | 'lectures'>('quiz');
  const [source, setSource] = useState<Source>('master_bank_200');
  const [week, setWeek] = useState(1);
  const [type, setType] = useState<TypeFilter>('ALL');
  const [search, setSearch] = useState('');
  const [autoCheck, setAutoCheck] = useState(false);
  const [modalLecture, setModalLecture] = useState<number | null>(null);
  const [activeLecture, setActiveLecture] = useState(1);

  const allQuestions = useMemo(() => {
    if (!master.data || !scenarios.data || !assignments.data) return [];
    switch (source) {
      case 'master_bank_200': return typed(master.data);
      case 'scenario_bank_100': return typed(scenarios.data);
      case 'all_practice_300': return [...typed(master.data), ...typed(scenarios.data)];
      case 'assignments': return typed(assignments.data);
    }
  }, [source, master.data, scenarios.data, assignments.data]);

  const questions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allQuestions.filter(
      (q) =>
        (week === 0 || q.week === week) &&
        (type === 'ALL' || q.type === type) &&
        (!query ||
          [q.scenario, q.prompt, q.lectureRef, q.conceptualJustification ?? '', ...q.options].some((field) => field.toLowerCase().includes(query)))
    );
  }, [allQuestions, week, type, search]);

  if (!master.data || !scenarios.data || !assignments.data || !lectures.data) {
    const failed = loads.filter((l) => l.error);
    return <LoadState what="NPTEL questions" error={failed[0]?.error} onRetry={() => failed.forEach((l) => l.retry())} />;
  }

  const weeks = (source === 'assignments' ? assignments.data : source === 'scenario_bank_100' ? scenarios.data : master.data).weeks;
  const pdfUrl = source === 'assignments' ? weeks.find((w) => w.week === week)?.pdfUrl : undefined;
  const bankFile = source === 'scenario_bank_100'
    ? 'NPTEL-Master-Scenario-Question-Bank-100-Questions.md'
    : 'NPTEL-Master-Practice-Bank-200-Questions.md';

  const weekLabel = (w: number, title: string) => {
    const best = progress.nptelProgress[attemptKey(source, w)];
    const count = allQuestions.filter((q) => w === 0 || q.week === w).length;
    return `${title} (${count})${best ? `, best ${best.highestScore}/${best.totalQuestions}` : ''}`;
  };

  const correctCount = (qs: NptelQuestion[]) => qs.filter((q) => grade(q, session.answers[q.id]) === 'correct').length;

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>NPTEL Soft Skills</h1>
          <p>Developing Soft Skills and Personality, Prof. T. Ravichandran, IIT Kanpur. Course 109104107.</p>
        </div>
        <nav className="view-tabs" aria-label="NPTEL sections">
          <button type="button" aria-current={subView === 'quiz' ? 'page' : undefined} onClick={() => setSubView('quiz')}>Questions</button>
          <button type="button" aria-current={subView === 'lectures' ? 'page' : undefined} onClick={() => setSubView('lectures')}>
            Lecture notes ({lectures.data.lectures.length})
          </button>
        </nav>
      </header>

      {subView === 'lectures' ? (
        <NptelLectureSummariesView
          lectureDb={lectures.data}
          initialLectureNumber={activeLecture}
          initialWeek={lectures.data.lectures.find((l) => l.lectureNumber === activeLecture)?.week ?? 1}
        />
      ) : (
        <>
          {!session.exam && (
            <div className="qz-filters">
              <select aria-label="Question bank" value={source} onChange={(e) => setSource(e.target.value as Source)}>
                {SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <select aria-label="Week" value={week} onChange={(e) => setWeek(Number(e.target.value))}>
                <option value={0}>{weekLabel(0, 'All weeks')}</option>
                {weeks.map((w) => <option key={w.week} value={w.week}>{weekLabel(w.week, `Week ${w.week}: ${w.title}`)}</option>)}
              </select>
              <select aria-label="Question type" value={type} onChange={(e) => setType(e.target.value as TypeFilter)}>
                <option value="ALL">All types</option>
                <option value="MCQ">MCQ</option>
                <option value="MSQ">MSQ</option>
                <option value="True/False">True or false</option>
              </select>
              <input
                type="search"
                aria-label="Search questions"
                placeholder="Search questions and concepts"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <label className="qz-toggle">
                <input type="checkbox" checked={autoCheck} onChange={(e) => setAutoCheck(e.target.checked)} />
                Check on select
              </label>
              <button type="button" className="btn-quiet" disabled={questions.length === 0} onClick={() => session.startExam(questions)}>
                Start {questions.length}-question exam
              </button>
            </div>
          )}

          {questions.length === 0 && !session.exam ? (
            <div className="load-state">
              <h2>No questions match</h2>
              <p>Try another type or a shorter search.</p>
              <button type="button" className="btn-action" onClick={() => { setType('ALL'); setSearch(''); }}>Clear filters</button>
            </div>
          ) : (
            <QuizRunner
              key={session.exam?.startedAt ?? `${source}/${week}/${type}/${search}`}
              session={session}
              questions={questions}
              flagged={progress.flaggedQuestionIds}
              onToggleFlag={toggleFlagQuestion}
              autoCheck={autoCheck}
              hueOf={(q) => subjectHue(String(q.week))}
              renderMeta={(q) => `Week ${q.week}. ${TYPE_NAMES[q.type]}`}
              renderPrompt={(q) => (
                <>
                  {q.scenario && <p className="qz-scenario">{q.scenario}</p>}
                  <p className="qz-question">{q.prompt}</p>
                </>
              )}
              renderSolution={(q) => <Explanation question={q} onOpenLecture={setModalLecture} />}
              examHeadline={(qs) => `${correctCount(qs)} of ${qs.length} correct, ${Math.round((correctCount(qs) / qs.length) * 100)}%`}
              onSubmitExam={(qs) => {
                // A filtered subset would overwrite the score of the whole week.
                if (type !== 'ALL' || search.trim()) return;
                const wrong = qs.filter((q) => grade(q, session.answers[q.id]) !== 'correct').map((q) => q.id);
                saveQuizScore(week, qs.length - wrong.length, qs.length, wrong, source);
              }}
            />
          )}

          {!session.exam && (
            <div className="qz-extras">
              {pdfUrl && (
                <button type="button" className="btn-link" onClick={() => onPreviewPdf(pdfUrl, `Week ${week} assignment`)}>
                  Open the week {week} assignment PDF
                </button>
              )}
              {source !== 'assignments' && <a className="btn-link" href={`/${bankFile}`} download={bankFile}>Download this bank as Markdown</a>}
              <button
                type="button"
                className="btn-link"
                onClick={() =>
                  window.confirm(`Clear your practice answers for these ${questions.length} questions?`) &&
                  session.clearPractice(questions.map((q) => q.id))
                }
              >
                Clear my answers for this set
              </button>
            </div>
          )}
        </>
      )}

      {modalLecture !== null && (
        <LectureSummaryModal
          lectureDb={lectures.data}
          lectureNumber={modalLecture}
          onClose={() => setModalLecture(null)}
          onOpenFullSummaries={(n) => {
            setActiveLecture(n);
            setModalLecture(null);
            setSubView('lectures');
          }}
        />
      )}
    </div>
  );
};

function Explanation({ question, onOpenLecture }: { question: NptelQuestion; onOpenLecture: (lecture: number) => void }) {
  const lecture = question.lectureRef?.match(/\d+/)?.[0];
  return (
    <>
      <h3>Why</h3>
      <KaTeXRenderer content={question.conceptualJustification || question.explanation} />
      {question.optionBreakdown && question.optionBreakdown.length > 0 && (
        <ul className="qz-breakdown">
          {question.optionBreakdown.map((item, i) => (
            <li key={i} className={item.isCorrect ? 'is-correct' : ''}>
              <strong>{optionLetter(i)}. {item.isCorrect ? 'Correct' : 'Not correct'}</strong>
              <span>{item.explanation}</span>
            </li>
          ))}
        </ul>
      )}
      {question.disputeNotes && <p className="qz-note"><strong>Note on the answer key.</strong> {question.disputeNotes}</p>}
      {lecture && (
        <button type="button" className="btn-link" onClick={() => onOpenLecture(Number(lecture))}>
          Read the notes for lecture {Number(lecture)}
        </button>
      )}
    </>
  );
}
