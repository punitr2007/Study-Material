import React, { useState } from 'react';
import type { CatalogData, CatalogDocument } from '../types/catalog';
import type { AnalyticsData, Exam } from '../types/analytics';
import { ENOUGH_PAPERS, EXAMS, countTopics, countUnits, groupByShare, paperLabel, type TopicCount } from '../lib/analytics';
import { hueStyle, subjectHue } from '../lib/hues';
import { GateAnalysis } from './GateAnalysis';
import { SemesterPicker } from './SemesterPicker';

interface AnalyticsViewProps {
  data: AnalyticsData;
  catalog: CatalogData;
  /** 'ALL' or a subject id. */
  subjectId: string;
  onSelectSubject: (id: string) => void;
  onPreview: (doc: CatalogDocument) => void;
  onSolveGate: (subject: string, topic: string) => void;
  /** Course codes whose papers can be read question by question. */
  questionCodes: string[];
  onShowQuestions: (subjectId: string, topic: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ onSolveGate, ...semester }) => {
  const [part, setPart] = useState<'semester' | 'gate'>('semester');
  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Analytics</h1>
          <p>Which topics the papers ask, how often, and in what way.</p>
        </div>
        <nav className="view-tabs" aria-label="Exam">
          <button type="button" aria-current={part === 'semester' ? 'page' : undefined} onClick={() => setPart('semester')}>Semester exams</button>
          <button type="button" aria-current={part === 'gate' ? 'page' : undefined} onClick={() => setPart('gate')}>GATE EC</button>
        </nav>
      </header>
      {part === 'gate' ? <GateAnalysis onSolve={onSolveGate} /> : <SemesterAnalysis {...semester} />}
    </div>
  );
};

const SemesterAnalysis: React.FC<Omit<AnalyticsViewProps, 'onSolveGate'>> = ({ data, catalog, subjectId, onSelectSubject, onPreview, questionCodes, onShowQuestions }) => {
  const [exam, setExam] = useState<Exam | 'all'>('all');
  const analysed = catalog.subjects.filter((s) => data.subjects[s.id]);
  const chosen = analysed.find((s) => s.id === subjectId) ?? analysed[0];
  if (!chosen) return <section className="panel"><p>No papers have been analysed yet.</p></section>;

  const subject = data.subjects[chosen.id];
  const { total, topics } = countTopics(subject, exam);
  const units = countUnits(subject);
  const openPaper = (index: number) => {
    const doc = catalog.documents.find((d) => d.relative_path === subject.papers[index].path);
    if (doc) onPreview(doc);
  };
  const paperName = (index: number) => paperLabel(subject.papers[index]);
  const groups = total >= ENOUGH_PAPERS ? groupByShare(topics) : [{ title: 'Topics asked', note: 'Too few papers to say which topics are core. Read this as a list of examples.', topics }];

  return (
    <div className="view hue" style={hueStyle(subjectHue(chosen.id))}>
      <SemesterPicker subjects={analysed} value={subject.semester} onChange={(n) => onSelectSubject(analysed.find((s) => s.semester === n)!.id)} />
      <div className="an-controls">
        <label>
          <span className="sr-only">Subject</span>
          <select value={chosen.id} onChange={(e) => onSelectSubject(e.target.value)}>
            {analysed.filter((s) => s.semester === subject.semester).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <div className="view-tabs" role="group" aria-label="Which papers">
          {(['all', 'mid', 'end'] as const).map((e) => (
            <button key={e} type="button" aria-current={exam === e ? 'true' : undefined} onClick={() => setExam(e)}>{e === 'all' ? 'All papers' : EXAMS[e]}</button>
          ))}
        </div>
      </div>

      <p className="panel-note">
        Counted in {total} different {exam === 'all' ? '' : `${EXAMS[exam].toLowerCase()} `}{total === 1 ? 'paper' : 'papers'} of {subject.name} ({subject.code}).
        {' '}A program read the scans, so a badly printed question can be missing. Open a topic to see the papers it was found in.
      </p>

      {groups.map((g) => (
        <section key={g.title} className="panel">
          <h2>{g.title}</h2>
          <p className="panel-note">{g.note}</p>
          <ul className="an-topics">
            {g.topics.map((t) => <SemesterTopic key={t.topic} topic={t} total={total} paperName={paperName} onOpen={openPaper} onShowQuestions={questionCodes.includes(chosen.code) ? () => onShowQuestions(chosen.id, t.topic) : undefined} />)}
          </ul>
        </section>
      ))}

      <section className="panel">
        <h2>Units in each exam</h2>
        <p className="panel-note">Papers with at least one question from the unit.</p>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Unit</th>
                <th scope="col" className="num">Mid-sem ({units.mid})</th>
                <th scope="col" className="num">End-sem ({units.end})</th>
              </tr>
            </thead>
            <tbody>
              {units.units.map((u) => (
                <tr key={u.unit}>
                  <th scope="row">Unit {u.unit}</th>
                  <td className="num">{u.mid} of {units.mid}</td>
                  <td className="num">{u.end} of {units.end}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

const SemesterTopic: React.FC<{ topic: TopicCount; total: number; paperName: (i: number) => string; onOpen: (i: number) => void; onShowQuestions?: () => void }> = ({ topic: t, total, paperName, onOpen, onShowQuestions }) => (
  <TopicDetails title={t.topic} note={`Unit ${t.unit}${Object.keys(t.kinds).length > 0 ? `. ${Object.keys(t.kinds).slice(0, 2).join(', ')}` : ''}`} count={t.asked.length} total={total}>
    {Object.keys(t.kinds).length > 0 && (
      <p>How it is asked: {Object.entries(t.kinds).map(([kind, n]) => `${kind.toLowerCase()} (${n} ${n === 1 ? 'paper' : 'papers'})`).join(', ')}.</p>
    )}
    {onShowQuestions && <button type="button" className="btn-quiet" onClick={onShowQuestions}>See the questions one by one</button>}
    <div className="an-papers">
      {t.asked.map((i) => <button key={i} type="button" className="btn-link" onClick={() => onOpen(i)}>{paperName(i)}</button>)}
    </div>
  </TopicDetails>
);

/** One topic with a bar for how many papers asked it. Opens to show the details. */
export const TopicDetails: React.FC<{ title: string; note: string; count: number; total: number; hue?: number; children: React.ReactNode }> = ({ title, note, count, total, hue, children }) => (
  <li className={hue === undefined ? undefined : 'hue'} style={hue === undefined ? undefined : hueStyle(hue)}>
    <details>
      <summary>
        <span className="an-name"><strong>{title}</strong><span>{note}</span></span>
        <span className="an-bar" aria-hidden="true"><span style={{ width: `${(count / total) * 100}%` }} /></span>
        <span className="an-count">{count} of {total}<span className="sr-only"> papers</span></span>
      </summary>
      <div className="an-more">{children}</div>
    </details>
  </li>
);
