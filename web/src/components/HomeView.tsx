import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { CatalogData } from '../types/catalog';
import { useAuth } from '../context/AuthContext';
import { loadPractice } from '../hooks/useQuizSession';
import { DESTINATIONS, viewHue, type ActiveNavView } from '../destinations';
import { hueStyle, subjectHue } from '../lib/hues';
import { listSemesters, semesterLabel, semesterOf, type Semester } from '../lib/semesters';
import { SemesterPicker } from './SemesterPicker';
import { DestinationRows } from './HubView';

const GATE_TOTAL = 2028;
const NPTEL_TOTAL = 500;

interface HomeViewProps {
  catalog: CatalogData;
  semester: number;
  onSelectSemester: (semester: Semester) => void;
  onSearch: (query: string) => void;
  onOpenSubject: (subjectId: string) => void;
  onOpenAuthModal: () => void;
}

const checkedCount = (bank: string) => Object.values(loadPractice(bank).checked).filter(Boolean).length;

export const HomeView: React.FC<HomeViewProps> = ({ catalog, semester, onSelectSemester, onSearch, onOpenSubject, onOpenAuthModal }) => {
  const { user, progress } = useAuth();
  const [query, setQuery] = useState('');
  const [practice] = useState((): { view: ActiveNavView; label: string; done: number; total: number }[] => [
    { view: 'gate-ece', label: 'GATE past questions', done: checkedCount('gate'), total: GATE_TOTAL },
    { view: 'quizzes', label: 'NPTEL soft skills', done: checkedCount('nptel'), total: NPTEL_TOTAL },
  ]);
  const subjects = catalog.subjects.filter((s) => semesterOf(s) === semester);
  const semesterCount = listSemesters(catalog.subjects).filter((s) => s > 0).length;
  const flagged = progress.flaggedQuestionIds.length;

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>NSUT ECE study hub</h1>
          <p>{catalog.total_documents} files across {semesterCount} {semesterCount === 1 ? 'semester' : 'semesters'}, and 2,528 practice questions.</p>
        </div>
      </header>

      <form
        className="home-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(query.trim());
        }}
      >
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search files"
          placeholder="Search files by topic, subject code or year"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="btn-action">Search</button>
      </form>

      <div className="home-practice">
        {practice.map((p) => (
          <a key={p.view} className="practice-card hue" style={hueStyle(viewHue(p.view))} href={`#/${p.view}`}>
            <h2>{p.label}</h2>
            <p>{p.done.toLocaleString('en-IN')} of {p.total.toLocaleString('en-IN')} questions checked</p>
            <progress className="qz-progress" value={p.done} max={p.total} aria-label={`${p.label} checked`} />
            <span className="btn-action">{p.done > 0 ? 'Continue' : 'Start practising'}</span>
          </a>
        ))}
      </div>
      <p className="panel-note">
        {flagged > 0 && `${flagged} flagged for review. `}
        {user ? 'Exam scores and flags sync to your account.' : 'Progress is saved on this device.'}{' '}
        {!user && <button type="button" className="btn-link" onClick={onOpenAuthModal}>Sign in to sync scores and flags</button>}
      </p>

      <section>
        <div className="section-head">
          <h2 className="section-title">{semester === 0 ? 'Whole programme' : `${semesterLabel(semester)} subjects`}</h2>
          <SemesterPicker subjects={catalog.subjects} value={semester} onChange={onSelectSemester} />
        </div>
        <div className="subject-grid">
          {subjects.map((s) => (
            <button key={s.id} type="button" className="subject-tile hue" style={hueStyle(subjectHue(s.id))} onClick={() => onOpenSubject(s.id)}>
              <strong>{s.name}</strong>
              <span>{s.code}</span>
              <span>{s.kind === 'elective' && 'Elective, '}{s.document_count} {s.document_count === 1 ? 'file' : 'files'}</span>
            </button>
          ))}
          <a className="subject-tile is-upload" href="#/upload">
            <strong>Have papers or notes for this semester?</strong>
            <span>Upload them</span>
          </a>
        </div>
      </section>

      <section className="panel">
        <h2>More</h2>
        <DestinationRows items={DESTINATIONS.filter((d) => !['materials', 'gate-ece', 'quizzes'].includes(d.view))} />
      </section>
    </div>
  );
};
