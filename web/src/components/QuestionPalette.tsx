import React, { useState } from 'react';

export type PaletteStatus = 'unanswered' | 'answered' | 'correct' | 'wrong';
type PaletteFilter = 'all' | 'unanswered' | 'wrong' | 'flagged';

const PAGE_SIZE = 100;

interface QuestionPaletteProps {
  ids: string[];
  currentIndex: number;
  statusOf: (id: string) => PaletteStatus;
  flagged: Set<string>;
  showWrong: boolean;
  onJump: (index: number) => void;
}

export const QuestionPalette: React.FC<QuestionPaletteProps> = ({ ids, currentIndex, statusOf, flagged, showWrong, onJump }) => {
  const [filter, setFilter] = useState<PaletteFilter>('all');
  // null follows the current question
  const [page, setPage] = useState<number | null>(null);

  const entries = ids
    .map((id, index) => ({ id, index, status: statusOf(id) }))
    .filter((e) => filter === 'all' || (filter === 'flagged' ? flagged.has(e.id) : e.status === filter));
  const pageCount = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const followed = Math.max(0, Math.floor(entries.findIndex((e) => e.index === currentIndex) / PAGE_SIZE));
  const shown = Math.min(page ?? followed, pageCount - 1);

  return (
    <div className="qz-palette">
      <div className="qz-palette-controls">
        <select
          aria-label="Show questions"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value as PaletteFilter);
            setPage(null);
          }}
        >
          <option value="all">All questions</option>
          <option value="unanswered">Not answered</option>
          {showWrong && <option value="wrong">Answered wrong</option>}
          <option value="flagged">Flagged</option>
        </select>
        {pageCount > 1 && (
          <select aria-label="Question range" value={shown} onChange={(e) => setPage(Number(e.target.value))}>
            {Array.from({ length: pageCount }, (_, p) => (
              <option key={p} value={p}>
                {entries[p * PAGE_SIZE].index + 1} to {entries[Math.min((p + 1) * PAGE_SIZE, entries.length) - 1].index + 1}
              </option>
            ))}
          </select>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="qz-palette-empty">No questions here yet.</p>
      ) : (
        <div className="qz-palette-grid">
          {entries.slice(shown * PAGE_SIZE, (shown + 1) * PAGE_SIZE).map(({ id, index, status }) => (
            <button
              key={id}
              type="button"
              className={`qz-cell is-${status}${flagged.has(id) ? ' is-flagged' : ''}`}
              aria-current={index === currentIndex ? 'true' : undefined}
              aria-label={`Question ${index + 1}, ${status}${flagged.has(id) ? ', flagged' : ''}`}
              onClick={() => {
                setPage(null);
                onJump(index);
              }}
            >
              {index + 1}
            </button>
          ))}
        </div>
      )}

      <div className="qz-legend">
        {showWrong ? (
          <>
            <span><i className="qz-dot is-correct" />Correct</span>
            <span><i className="qz-dot is-wrong" />Wrong</span>
          </>
        ) : null}
        <span><i className="qz-dot is-answered" />Answered</span>
        <span><i className="qz-dot is-flagged" />Flagged</span>
      </div>
    </div>
  );
};
