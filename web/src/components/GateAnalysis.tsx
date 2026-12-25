import React, { useState } from 'react';
import type { GateCatalog } from '../types/gate';
import { groupByMarks } from '../lib/analytics';
import { subjectHue } from '../lib/hues';
import { useJson } from '../hooks/useJson';
import { LoadState } from './LoadState';
import { TopicDetails } from './AnalyticsView';

/** The strongest cell of the heatmap. */
const MOST_MARKS = 16;

export const GateAnalysis: React.FC<{ onSolve: (subject: string, topic: string) => void }> = ({ onSolve }) => {
  const { data: catalog, error, retry } = useJson<GateCatalog>('/gate_ece_catalog.json');
  const [subject, setSubject] = useState('ALL');
  if (!catalog) return <LoadState what="the GATE analysis" error={error} onRetry={retry} />;

  const { from, to, papers } = catalog.analysis;
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const [recentFrom, recentTo] = catalog.marksYears;
  const topics = catalog.subjects
    .filter((s) => subject === 'ALL' || s.slug === subject)
    .flatMap((s) => s.topics)
    .filter((t) => t.inSyllabus && t.papersAsked > 0);
  const [core, next, rest] = groupByMarks(topics);
  const groups = [
    { title: 'Core topics', note: `These ${core.length} topics brought half of the marks since ${recentFrom}. Learn them first.`, topics: core },
    { title: 'Next', note: 'With these you cover 85% of the marks.', topics: next },
    { title: 'Small topics', note: 'Few marks each. Keep them for the end.', topics: rest },
  ].filter((g) => g.topics.length > 0);

  return (
    <>
      <section className="panel">
        <h2>Marks by subject and year</h2>
        <p className="panel-note">Out of 100. Years with several papers show their average. Marks go up and down without a clear trend, so plan with the average.</p>
        <div className="table-scroll">
          <table className="data-table an-heat">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                {years.map((y) => <th key={y} scope="col" className="num">{y}</th>)}
              </tr>
            </thead>
            <tbody>
              {catalog.subjects.map((s) => (
                <tr key={s.slug}>
                  <th scope="row">{s.name}</th>
                  {s.marksByYear.map((m, i) => (
                    <td key={years[i]}><span style={{ '--m': `${Math.min(100, Math.round((m / MOST_MARKS) * 100))}%` } as React.CSSProperties}>{m}</span></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Question types by subject</h2>
        <p className="panel-note">Questions in the {recentFrom} to {recentTo} papers. MCQ has negative marks. MSQ (several correct options) and NAT (type a number) do not.</p>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th scope="col">Subject</th><th scope="col" className="num">MCQ</th><th scope="col" className="num">MSQ</th><th scope="col" className="num">NAT</th></tr>
            </thead>
            <tbody>
              {catalog.subjects.map((s) => (
                <tr key={s.slug}>
                  <th scope="row">{s.name}</th>
                  <td className="num">{s.recentTypes.MCQ}</td><td className="num">{s.recentTypes.MSQ}</td><td className="num">{s.recentTypes.NAT}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="an-controls">
        <label>
          <span className="sr-only">Subject</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="ALL">All subjects</option>
            {catalog.subjects.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <p className="panel-note">The bar shows how many of the {papers} papers from {from} to {to} asked the topic. Topics outside the 2027 syllabus are left out.</p>

      {groups.map((g) => (
        <section key={g.title} className="panel">
          <h2>{g.title}</h2>
          <p className="panel-note">{g.note}</p>
          <ul className="an-topics">
            {g.topics.map((t) => (
              <TopicDetails key={`${t.subjectSlug}/${t.slug}`} hue={subjectHue(t.subjectSlug)} title={t.title} note={`${t.subjectName}, ${t.marksAvg.toFixed(1)} marks a paper${t.kinds.length > 0 ? `. Mostly: ${t.kinds[0][0]}` : ''}`} count={t.papersAsked} total={papers}>
                  {t.kinds.length > 0 && (
                    <>
                      <p>What the {t.recentQuestions} questions ask, found by their wording:</p>
                      <ul className="an-kinds">{t.kinds.map(([label, n]) => <li key={label}>{label}: {n}</li>)}</ul>
                    </>
                  )}
                  <button type="button" className="btn-quiet" onClick={() => onSolve(t.subjectSlug, t.slug)}>Solve {t.title}</button>
              </TopicDetails>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
};
