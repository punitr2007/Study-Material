import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogData, CatalogDocument } from '../types/catalog';
import type { Exam } from '../types/analytics';
import type { CourseQuestions } from '../types/questions';
import { useJson } from '../hooks/useJson';
import { EXAMS, paperLabel } from '../lib/analytics';
import { listQuestions, loadDone, saveDone } from '../lib/examQuestions';
import { hueStyle, subjectHue } from '../lib/hues';
import { semesterOf } from '../lib/semesters';
import { examImage } from '../lib/questionImages';
import { LoadState } from './LoadState';
import { QuestionImage } from './QuestionImage';
import { SemesterPicker } from './SemesterPicker';

interface ExamQuestionsViewProps {
  catalog: CatalogData;
  /** Course codes that have questions. */
  codes: string[];
  /** 'ALL' or a subject id. */
  subjectId: string;
  /** Topic to open with, when Analytics sent the student here. */
  topic?: string;
  onSelectSubject: (id: string) => void;
  onPreview: (doc: CatalogDocument) => void;
}

export const ExamQuestionsView: React.FC<ExamQuestionsViewProps> = ({ catalog, codes, subjectId, topic, onSelectSubject, onPreview }) => {
  const subjects = catalog.subjects.filter((s) => codes.includes(s.code));
  const chosen = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  if (!chosen) return <LoadState what="the exam questions" error="No course has questions yet." onRetry={() => window.location.reload()} />;
  return (
    <div className="view hue" style={hueStyle(subjectHue(chosen.id))}>
      <header className="view-head">
        <div>
          <h1>Exam questions</h1>
          <p>Mid-sem and end-sem papers, one question at a time.</p>
        </div>
      </header>
      <SemesterPicker subjects={subjects} value={semesterOf(chosen)} onChange={(n) => onSelectSubject(subjects.find((s) => semesterOf(s) === n)!.id)} />
      <Course
        key={chosen.code}
        code={chosen.code}
        topic={topic}
        onOpenPaper={(path) => {
          const doc = catalog.documents.find((d) => d.relative_path === path);
          if (doc) onPreview(doc);
        }}
        picker={
          <label>
            <span className="sr-only">Subject</span>
            <select value={chosen.id} onChange={(e) => onSelectSubject(e.target.value)}>
              {subjects.filter((s) => semesterOf(s) === semesterOf(chosen)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        }
      />
    </div>
  );
};

const Course: React.FC<{ code: string; topic?: string; picker: React.ReactNode; onOpenPaper: (path: string) => void }> = ({ code, topic, picker, onOpenPaper }) => {
  const { data, error, retry } = useJson<CourseQuestions>(`/pyq/${code}.json`);
  const [exam, setExam] = useState<Exam | 'all'>('all');
  const [paper, setPaper] = useState('all');
  const [topicName, setTopicName] = useState(topic ?? 'all');
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(loadDone);
  useEffect(() => saveDone(done), [done]);

  const questions = useMemo(() => (data ? listQuestions(data, { exam, paper, topic: topicName }) : []), [data, exam, paper, topicName]);
  if (!data) return <>{picker}<LoadState what="the questions" error={error} onRetry={retry} /></>;

  const question = questions[Math.min(index, questions.length - 1)];
  const choose = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setIndex(0);
  };
  const papers = data.papers.filter((p) => exam === 'all' || p.exam === exam);
  const id = question && `${code}/${question.paper.key}/${question.name}`;
  const doneHere = questions.filter((q) => done.has(`${code}/${q.paper.key}/${q.name}`)).length;

  return (
    <>
      <div className="an-controls">
        {picker}
        <div className="view-tabs" role="group" aria-label="Which exam">
          {(['all', 'mid', 'end'] as const).map((e) => (
            <button key={e} type="button" aria-current={exam === e ? 'true' : undefined} onClick={() => { choose(setExam)(e); setPaper('all'); }}>{e === 'all' ? 'All' : EXAMS[e]}</button>
          ))}
        </div>
      </div>
      <div className="an-controls">
        <label>
          <span className="sr-only">Paper</span>
          <select value={paper} onChange={(e) => choose(setPaper)(e.target.value)}>
            <option value="all">All {papers.length} papers</option>
            {papers.map((p) => <option key={p.key} value={p.key}>{paperLabel(p)} ({p.questions.length})</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Topic</span>
          <select value={topicName} onChange={(e) => choose(setTopicName)(e.target.value)}>
            <option value="all">All topics</option>
            {data.topics.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>

      {!question ? (
        <div className="load-state">
          <h2>No questions match</h2>
          <p>Choose another paper or topic.</p>
          <button type="button" className="btn-action" onClick={() => { setPaper('all'); setTopicName('all'); setExam('all'); setIndex(0); }}>Show all questions</button>
        </div>
      ) : (
        <article className="qz-card">
          <header className="qz-card-head">
            <span className="qz-count">Question <strong>{Math.min(index, questions.length - 1) + 1}</strong> of {questions.length}</span>
            <span className="qz-meta">{paperLabel(question.paper)}, no. {question.name}. {doneHere} done</span>
            <button type="button" className="btn-quiet" onClick={() => onOpenPaper(question.paper.path)}>Whole paper</button>
          </header>
          <div className="qz-prompt">
            <QuestionImage key={id} src={examImage(code, question.paper.key, question.name)} width={question.width} height={question.height} text={question.text} />
          </div>
          {question.topics.length > 0 && <p className="question-topics">{question.topics.map((t) => <span key={t}>{data.topics[t]}</span>)}</p>}
          <footer className="qz-actions">
            <button type="button" className="btn-quiet" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ChevronLeft size={18} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className={done.has(id) ? 'btn-action' : 'btn-quiet'}
              aria-pressed={done.has(id)}
              onClick={() => setDone((d) => { const next = new Set(d); if (!next.delete(id)) next.add(id); return next; })}
            >
              {done.has(id) ? 'Done' : 'Mark as done'}
            </button>
            <button type="button" className="btn-quiet" disabled={index >= questions.length - 1} onClick={() => setIndex(index + 1)}>
              <span>Next</span>
              <ChevronRight size={18} />
            </button>
          </footer>
        </article>
      )}
      <p className="panel-note">The questions were cut from the scans by a program. Papers it could not separate cleanly are missing here: find them under Materials. A number such as &quot;2b-c&quot; means two questions stayed together.</p>
    </>
  );
};
