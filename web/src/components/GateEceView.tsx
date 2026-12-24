import React, { useState } from 'react';
import type { GateCatalog, GateQuestion } from '../types/gate';
import { hueStyle, subjectHue } from '../lib/hues';
import { GATE_PAPERS } from '../lib/gatePapers.mjs';
import { useJson } from '../hooks/useJson';
import { useQuizSession } from '../hooks/useQuizSession';
import { GateQuiz } from './GateQuiz';
import { LoadState } from './LoadState';

type GateTab = 'practice' | 'papers' | 'booklets' | 'handbooks' | 'syllabus';

const TABS: { id: GateTab; label: string }[] = [
  { id: 'practice', label: 'Practice' },
  { id: 'papers', label: 'Year papers' },
  { id: 'booklets', label: 'Topic booklets' },
  { id: 'handbooks', label: 'Formula sheets' },
  { id: 'syllabus', label: 'Weightage' },
];

/** Typical marks per subject in the 2015-2026 papers. */
const WEIGHTAGE: { slug: string; tier: number; marks: string }[] = [
  { slug: '01_engineering_mathematics', tier: 1, marks: '13' },
  { slug: '08_communication_systems', tier: 1, marks: '10 to 12' },
  { slug: '02_network_theory', tier: 1, marks: '9 to 11' },
  { slug: '04_electronic_devices', tier: 1, marks: '9 to 11' },
  { slug: '05_analog_circuits', tier: 2, marks: '8 to 10' },
  { slug: '06_digital_circuits', tier: 2, marks: '8 to 10' },
  { slug: '07_control_systems', tier: 2, marks: '8 to 10' },
  { slug: '03_signals_and_systems', tier: 2, marks: '7 to 9' },
  { slug: '09_electromagnetics', tier: 2, marks: '7 to 9' },
  { slug: '10_microprocessors', tier: 3, marks: '1 to 3' },
];

interface GateEceViewProps {
  onPreviewPdf: (url: string, title: string) => void;
}

export const GateEceView: React.FC<GateEceViewProps> = ({ onPreviewPdf }) => {
  const { data: catalog, error, retry } = useJson<GateCatalog>('/gate_ece_catalog.json');
  const session = useQuizSession<GateQuestion>('gate');
  const [tab, setTab] = useState<GateTab>('practice');
  const [subject, setSubject] = useState('ALL');
  const [topic, setTopic] = useState('ALL');
  const [search, setSearch] = useState('');

  if (!catalog) return <LoadState what="the GATE catalog" error={error} onRetry={retry} />;

  const select = (nextSubject: string, nextTopic = 'ALL') => {
    setSubject(nextSubject);
    setTopic(nextTopic);
  };
  const solve = (nextSubject: string, nextTopic?: string, nextSearch = '') => {
    select(nextSubject, nextTopic);
    setSearch(nextSearch);
    setTab('practice');
    window.scrollTo(0, 0);
  };

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>GATE ECE</h1>
          <p>{catalog.totalQuestions.toLocaleString('en-IN')} previous-year questions across {catalog.totalTopics} topics, with solutions.</p>
        </div>
        <nav className="view-tabs" aria-label="GATE sections">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'practice' && <GateQuiz catalog={catalog} session={session} subject={subject} topic={topic} search={search} onSelect={select} onSearch={setSearch} />}

      {tab === 'papers' && (
        <section className="panel">
          <h2>Official papers by year</h2>
          <p className="panel-note">Question papers and answer keys as published by the IITs and IISc. Solve opens that year's questions with worked solutions, without General Aptitude.</p>
          <ul className="rows">
            {GATE_PAPERS.map((p) => (
              <li key={p.year}>
                <div>
                  <strong>GATE EC {p.year}</strong>
                  <span>{p.keyNote}</span>
                </div>
                <div className="row-actions">
                  <button type="button" className="btn-link" onClick={() => onPreviewPdf(p.paperUrl, `GATE EC ${p.year}: question paper`)}>
                    Paper<span className="qz-wide">&nbsp;PDF</span>
                  </button>
                  {p.keyUrl && (
                    <button type="button" className="btn-link" onClick={() => onPreviewPdf(p.keyUrl!, `GATE EC ${p.year}: answer key`)}>
                      Key<span className="qz-wide">&nbsp;PDF</span>
                    </button>
                  )}
                  <button type="button" className="btn-quiet" onClick={() => solve('ALL', 'ALL', `EC ${p.year}`)}>Solve</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'booklets' &&
        catalog.subjects.map((s) => (
          <section key={s.slug} className="panel is-subject hue" style={hueStyle(subjectHue(s.slug))}>
            <h2>{s.name}</h2>
            <ul className="rows">
              {s.topics.map((t) => (
                <li key={t.slug}>
                  <div>
                    <strong>{t.title}</strong>
                    <span>{t.questionCount} questions</span>
                  </div>
                  <div className="row-actions">
                    {t.pdfQuesUrl && (
                      <button type="button" className="btn-link" onClick={() => onPreviewPdf(t.pdfQuesUrl!, `${t.title}: questions`)}>
                        Questions<span className="qz-wide">&nbsp;PDF</span>
                      </button>
                    )}
                    {t.pdfAnsUrl && (
                      <button type="button" className="btn-link" onClick={() => onPreviewPdf(t.pdfAnsUrl!, `${t.title}: solutions`)}>
                        Solutions<span className="qz-wide">&nbsp;PDF</span>
                      </button>
                    )}
                    <button type="button" className="btn-quiet" onClick={() => solve(s.slug, t.slug)}>Solve</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

      {tab === 'handbooks' && (
        <section className="panel">
          <h2>Formula sheets</h2>
          <ul className="rows">
            {(catalog.handbooks ?? []).map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.title}</strong>
                  <span>{h.description}</span>
                </div>
                <div className="row-actions">
                  <a className="btn-link" href={h.url} download={h.filename}>Download</a>
                  <button type="button" className="btn-quiet" onClick={() => onPreviewPdf(h.url, h.title)}>Open</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'syllabus' && (
        <section className="panel">
          <h2>Marks by subject</h2>
          <p className="panel-note">Typical marks out of 100 in the 2015 to 2026 papers. General Aptitude adds 15 marks and is not in this bank.</p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Subject</th>
                  <th scope="col">Priority</th>
                  <td className="marks-cell" />
                  <th scope="col" className="num">Marks</th>
                  <th scope="col" className="num">Questions</th>
                  <th scope="col"><span className="sr-only">Practice</span></th>
                </tr>
              </thead>
              <tbody>
                {WEIGHTAGE.map((row) => {
                  const s = catalog.subjects.find((c) => c.slug === row.slug);
                  return s && (
                    <tr key={row.slug} className="hue" style={hueStyle(subjectHue(row.slug))}>
                      <th scope="row">{s.name}</th>
                      <td>{['High', 'Medium', 'Low'][row.tier - 1]}</td>
                      <td className="marks-cell"><span className="marks-bar" style={{ width: `${parseInt(row.marks, 10) * 8}px` }} /></td>
                      <td className="num">{row.marks}</td>
                      <td className="num">{s.questionCount}</td>
                      <td className="num"><button type="button" className="btn-link" onClick={() => solve(s.slug)}>Solve</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
