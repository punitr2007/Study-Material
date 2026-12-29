import React, { useState } from 'react';
import type { GateCatalog, GateQuestion } from '../types/gate';
import { hueStyle, subjectHue } from '../lib/hues';
import { GATE_PAPERS } from '../lib/gatePapers.mjs';
import { useJson } from '../hooks/useJson';
import { useQuizSession } from '../hooks/useQuizSession';
import { GatePrepare, HandbookRow, isGuide } from './GatePrepare';
import { GateOfficialQuiz } from './GateOfficialQuiz';
import { GateQuiz } from './GateQuiz';
import { IsroPapers } from './IsroPapers';
import { LoadState } from './LoadState';

type GateTab = 'practice' | 'prepare' | 'papers' | 'booklets' | 'handbooks' | 'isro';

/** The question bank with worked solutions is made by hand. Newer papers have only their official answers. */
const LAST_IN_BANK = 2026;

const TABS: { id: GateTab; label: string }[] = [
  { id: 'practice', label: 'Practice' },
  { id: 'prepare', label: 'Prepare' },
  { id: 'papers', label: 'Year papers' },
  { id: 'booklets', label: 'Topic booklets' },
  { id: 'handbooks', label: 'Formula sheets' },
  { id: 'isro', label: 'ISRO papers' },
];

interface GateEceViewProps {
  /** Subject and topic to open for practice, when another page sent the student here. */
  start?: { subject: string; topic: string };
  onPreviewPdf: (url: string, title: string) => void;
}

export const GateEceView: React.FC<GateEceViewProps> = ({ start, onPreviewPdf }) => {
  const { data: catalog, error, retry } = useJson<GateCatalog>('/gate_ece_catalog.json');
  const session = useQuizSession<GateQuestion>('gate');
  const [tab, setTab] = useState<GateTab>('practice');
  const [subject, setSubject] = useState(start?.subject ?? 'ALL');
  const [topic, setTopic] = useState(start?.topic ?? 'ALL');
  const [search, setSearch] = useState('');
  const [paperYear, setPaperYear] = useState<number | null>(null);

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

      {tab === 'prepare' && <GatePrepare catalog={catalog} onOpen={onPreviewPdf} onSolve={solve} />}

      {tab === 'papers' && paperYear && <GateOfficialQuiz year={paperYear} onBack={() => setPaperYear(null)} />}

      {tab === 'papers' && !paperYear && (
        <section className="panel">
          <h2>Official papers by year</h2>
          <p className="panel-note">Question papers and answer keys as published by the IITs and IISc. Print is the same paper in two columns on far fewer pages, with the official answers where a key exists. Full paper opens every question with the official answers, General Aptitude included. Solve opens that year's questions with worked solutions, without General Aptitude.</p>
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
                  {p.printUrl && (
                    <button type="button" className="btn-link" aria-label={`Print version of ${p.year}`} onClick={() => onPreviewPdf(p.printUrl!, `GATE EC ${p.year}: print version`)}>Print</button>
                  )}
                  {p.solvable && (
                    <button type="button" className="btn-quiet" aria-label={`Full paper of ${p.year}, question by question`} onClick={() => { setPaperYear(p.year); window.scrollTo(0, 0); }}>Full paper</button>
                  )}
                  {p.year <= LAST_IN_BANK && <button type="button" className="btn-quiet" onClick={() => solve('ALL', 'ALL', `EC ${p.year}`)}>Solve</button>}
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
                    <span>{t.questionCount} questions, last asked in {t.lastAsked}{!t.inSyllabus && '. Not in the 2027 syllabus'}</span>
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

      {tab === 'isro' && <IsroPapers onOpen={onPreviewPdf} />}

      {tab === 'handbooks' && (
        <section className="panel">
          <h2>Formula sheets</h2>
          <ul className="rows">
            {(catalog.handbooks ?? []).filter((h) => !isGuide(h)).map((h) => <HandbookRow key={h.id} handbook={h} onOpen={onPreviewPdf} />)}
          </ul>
        </section>
      )}
    </div>
  );
};
