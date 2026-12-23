import React, { useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import type { LectureSummariesDatabase } from '../types/lectures';
import { KaTeXRenderer } from './KaTeXRenderer';

const GUIDE_FILE = 'Complete-Soft-Skills-Exam-Revision-Guide-All-Lectures.md';

interface NptelLectureSummariesViewProps {
  lectureDb: LectureSummariesDatabase;
  initialLectureNumber: number;
  initialWeek: number;
}

export const NptelLectureSummariesView: React.FC<NptelLectureSummariesViewProps> = ({ lectureDb, initialLectureNumber, initialWeek }) => {
  const [week, setWeek] = useState(initialWeek);
  const [lectureNumber, setLectureNumber] = useState(initialLectureNumber);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const readerRef = useRef<HTMLElement>(null);

  const listed = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? lectureDb.lectures.filter((l) => [l.title, l.content, ...l.subheadings].some((field) => field.toLowerCase().includes(query)))
      : lectureDb.lectures.filter((l) => week === 0 || l.week === week);
  }, [lectureDb, week, search]);

  const position = Math.max(0, lectureDb.lectures.findIndex((l) => l.lectureNumber === lectureNumber));
  const lecture = lectureDb.lectures[position];
  const previous = lectureDb.lectures[position - 1];
  const next = lectureDb.lectures[position + 1];

  const open = (n: number) => {
    setLectureNumber(n);
    if ((readerRef.current?.getBoundingClientRect().top ?? 0) < 0 || window.innerWidth < 900) readerRef.current?.scrollIntoView();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(lecture.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="qz-filters">
        <select
          aria-label="Week"
          value={week}
          onChange={(e) => {
            setWeek(Number(e.target.value));
            setSearch('');
          }}
        >
          <option value={0}>All weeks</option>
          {lectureDb.weeks.map((w) => <option key={w.week} value={w.week}>Week {w.week}: {w.title}</option>)}
        </select>
        <input
          type="search"
          aria-label="Search lecture notes"
          placeholder="Search all notes, e.g. Zeigarnik or Mehrabian"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <a className="btn-quiet" href={`/${GUIDE_FILE}`} download={GUIDE_FILE}>Download all notes</a>
      </div>

      <div className="reader-layout">
        <nav className="reader-list" aria-label="Lectures">
          {listed.length === 0 && <p className="qz-palette-empty">No lecture mentions that.</p>}
          {listed.map((l) => (
            <button key={l.lectureNumber} type="button" aria-current={l.lectureNumber === lecture.lectureNumber ? 'true' : undefined} onClick={() => open(l.lectureNumber)}>
              <span>{l.lectureNumber}</span>
              {l.title}
            </button>
          ))}
        </nav>

        <article className="qz-card reader" ref={readerRef}>
          <header className="reader-head">
            <div>
              <p>Week {lecture.week}, lecture {lecture.lectureNumber} of {lectureDb.lectures.length}</p>
              <h2>{lecture.title}</h2>
            </div>
            <button type="button" className="btn-icon" onClick={copy} aria-label={copied ? 'Copied' : 'Copy notes as Markdown'} title="Copy notes as Markdown">
              {copied ? <Check size={17} /> : <Copy size={17} />}
            </button>
          </header>
          <KaTeXRenderer content={lecture.content} />
          <footer className="qz-actions">
            <button type="button" className="btn-quiet" disabled={!previous} onClick={() => previous && open(previous.lectureNumber)}>
              <ChevronLeft size={18} />
              Previous
            </button>
            <button type="button" className="btn-action" disabled={!next} onClick={() => next && open(next.lectureNumber)}>
              Next lecture
              <ChevronRight size={18} />
            </button>
          </footer>
        </article>
      </div>
    </>
  );
};
