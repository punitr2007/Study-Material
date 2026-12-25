import React from 'react';
import type { GateCatalog, GateHandbook } from '../types/gate';
import { hueStyle, subjectHue } from '../lib/hues';

const TOP_TOPICS = 12;

type Open = (url: string, title: string) => void;

/** Guides and syllabi belong to the Prepare tab, everything else to Formula sheets. */
export const isGuide = (h: GateHandbook) => h.category === 'Guides' || h.category === 'Syllabus';

export const HandbookRow: React.FC<{ handbook: GateHandbook; onOpen: Open }> = ({ handbook: h, onOpen }) => (
  <li>
    <div>
      <strong>{h.title}</strong>
      <span>{h.description}</span>
    </div>
    <div className="row-actions">
      <a className="btn-link qz-wide" href={h.url} download={h.filename} aria-label={`Download ${h.title}`}>Download</a>
      <button type="button" className="btn-quiet" aria-label={`Open ${h.title}`} onClick={() => onOpen(h.url, h.title)}>Open</button>
    </div>
  </li>
);

interface GatePrepareProps {
  catalog: GateCatalog;
  onOpen: Open;
  onSolve: (subject: string, topic?: string) => void;
}

export const GatePrepare: React.FC<GatePrepareProps> = ({ catalog, onOpen, onSolve }) => {
  const [from, to] = catalog.marksYears;
  const byMarks = (a: { marksAvg: number }, b: { marksAvg: number }) => b.marksAvg - a.marksAvg;
  const topics = catalog.subjects.flatMap((s) => s.topics).filter((t) => t.inSyllabus).sort(byMarks).slice(0, TOP_TOPICS);

  return (
    <>
      <section className="panel">
        <h2>GATE 2027 is on 13 February 2027</h2>
        <p className="panel-note">
          Two EC sessions that day, 9:30 am and 2:30 pm. The date is still marked tentative, so check the{' '}
          <a href="https://gate2027.iitm.ac.in/examination_schedule" target="_blank" rel="noopener noreferrer">official schedule</a>. Practise the exam screen with the{' '}
          <a href="https://gate2027.iitm.ac.in/mock_test_links" target="_blank" rel="noopener noreferrer">official mock test</a>.
        </p>
      </section>

      <section className="panel">
        <h2>Guides and syllabus</h2>
        <ul className="rows">
          {(catalog.handbooks ?? []).filter(isGuide).map((h) => <HandbookRow key={h.id} handbook={h} onOpen={onOpen} />)}
        </ul>
      </section>

      <section className="panel">
        <h2>Marks by subject</h2>
        <p className="panel-note">Average marks out of 100 in the {from} to {to} papers, with the lowest and highest year. General Aptitude adds 15 marks and is not in this bank.</p>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Subject</th>
                <td className="marks-cell" />
                <th scope="col" className="num">Average</th>
                <th scope="col" className="num">Range</th>
                <th scope="col"><span className="sr-only">Practice</span></th>
              </tr>
            </thead>
            <tbody>
              {[...catalog.subjects].sort(byMarks).map((s) => (
                <tr key={s.slug} className="hue" style={hueStyle(subjectHue(s.slug))}>
                  <th scope="row">{s.name}</th>
                  <td className="marks-cell"><span className="marks-bar" style={{ width: `${s.marksAvg * 12}px` }} /></td>
                  <td className="num">{s.marksAvg.toFixed(1)}</td>
                  <td className="num">{s.marksMin} to {s.marksMax}</td>
                  <td className="num"><button type="button" className="btn-link" aria-label={`Solve ${s.name}`} onClick={() => onSolve(s.slug)}>Solve</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Topics that bring the most marks</h2>
        <p className="panel-note"><a href="#/analytics">Analytics</a> has every topic, year by year. These {topics.length} topics made up {Math.round(topics.reduce((sum, t) => sum + t.marksAvg, 0))} of the 85 technical marks in an average paper from {from} to {to}.</p>
        <ul className="rows">
          {topics.map((t) => (
            <li key={`${t.subjectSlug}/${t.slug}`}>
              <div>
                <strong>{t.title}</strong>
                <span>{t.subjectName}, {t.marksAvg.toFixed(1)} marks a paper{t.kinds.length > 0 && `. Mostly: ${t.kinds.slice(0, 2).map(([label]) => label).join('; ')}`}</span>
              </div>
              <div className="row-actions">
                <button type="button" className="btn-quiet" aria-label={`Solve ${t.title}`} onClick={() => onSolve(t.subjectSlug, t.slug)}>Solve</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
};
