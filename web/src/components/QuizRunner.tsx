import React, { useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Flag, LayoutGrid, X } from 'lucide-react';
import { hueStyle } from '../lib/hues';
import { grade, isAnswered, type Gradable } from '../lib/grading';
import { formatTime, type useQuizSession } from '../hooks/useQuizSession';
import { KaTeXRenderer } from './KaTeXRenderer';
import { Modal } from './Modal';
import { QuestionPalette, type PaletteStatus } from './QuestionPalette';

export const optionLetter = (index: number) => String.fromCharCode(65 + index);

export interface RunnerQuestion extends Gradable {
  id: string;
  type: string;
  options: string[];
}

interface QuizRunnerProps<Q extends RunnerQuestion> {
  session: ReturnType<typeof useQuizSession<Q>>;
  questions: Q[];
  flagged: string[];
  onToggleFlag: (id: string) => void;
  /** Reveal the answer as soon as a single-choice option is picked. */
  autoCheck: boolean;
  /** Colour of the question's subject or week, shown on the card header only. */
  hueOf: (q: Q) => number;
  renderMeta: (q: Q) => React.ReactNode;
  renderPrompt: (q: Q) => React.ReactNode;
  renderSolution: (q: Q) => React.ReactNode;
  /** The headline of the exam result, e.g. "42.33 / 100 marks". */
  examHeadline: (questions: Q[]) => string;
  onSubmitExam?: (questions: Q[]) => void;
}

/**
 * Shows one question at a time with its palette, for practice, a running exam and exam review.
 * Give it a new `key` when the question list changes: it then opens at the first unchecked question.
 */
export function QuizRunner<Q extends RunnerQuestion>({
  session,
  questions: practiceQuestions,
  flagged,
  onToggleFlag,
  autoCheck,
  hueOf,
  renderMeta,
  renderPrompt,
  renderSolution,
  examHeadline,
  onSubmitExam,
}: QuizRunnerProps<Q>) {
  const { exam, running, submitted, answers } = session;
  const questions = exam?.questions ?? practiceQuestions;
  const [index, setIndex] = useState(() =>
    exam ? 0 : Math.max(0, questions.findIndex((q) => !session.checked[q.id]))
  );
  const [peekId, setPeekId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const question = questions[Math.min(index, questions.length - 1)];
  const answer = answers[question.id];
  const revealed = session.isRevealed(question.id);
  const verdict = grade(question, answer);
  const isFlagged = flagged.includes(question.id);
  const flaggedSet = new Set(flagged);
  const answeredCount = questions.filter((q) => isAnswered(answers[q.id])).length;

  const go = (next: number) => {
    setIndex(next);
    if ((cardRef.current?.getBoundingClientRect().top ?? 0) < 0) cardRef.current?.scrollIntoView();
  };

  const statusOf = (id: string): PaletteStatus => {
    if (!isAnswered(answers[id])) return 'unanswered';
    if (!session.isRevealed(id)) return 'answered';
    return grade(questions.find((q) => q.id === id)!, answers[id]) === 'correct' ? 'correct' : 'wrong';
  };

  const submit = () => {
    const left = questions.length - answeredCount;
    const warning = left > 0 ? `${left} of ${questions.length} questions are not answered. ` : '';
    if (!window.confirm(`${warning}Submit the exam?`)) return;
    session.submitExam();
    onSubmitExam?.(questions);
  };

  const palette = (
    <QuestionPalette
      ids={questions.map((q) => q.id)}
      currentIndex={index}
      statusOf={statusOf}
      flagged={flaggedSet}
      showWrong={!running}
      onJump={(i) => {
        setPaletteOpen(false);
        go(i);
      }}
    />
  );

  return (
    <>
      {running && (
        <div className="qz-exam-bar">
          <strong className="qz-timer" role="timer">{formatTime(session.elapsedSeconds)}</strong>
          <span>{answeredCount} of {questions.length} answered</span>
          <button type="button" className="btn-quiet" onClick={() => window.confirm('Leave the exam? Its answers are not saved.') && session.leaveExam()}>
            Leave
          </button>
          <button type="button" className="btn-action" onClick={submit}>Submit exam</button>
        </div>
      )}

      {submitted && (
        <section className="qz-result" aria-label="Exam result">
          <div>
            <h2>{examHeadline(questions)}</h2>
            <p>
              {questions.filter((q) => grade(q, answers[q.id]) === 'correct').length} correct,{' '}
              {questions.filter((q) => ['wrong', 'partial'].includes(grade(q, answers[q.id]))).length} wrong,{' '}
              {questions.length - answeredCount} skipped in {formatTime(session.elapsedSeconds)}. Review each answer below.
            </p>
          </div>
          <button type="button" className="btn-quiet" onClick={() => session.startExam(questions)}>Retake</button>
          <button type="button" className="btn-action" onClick={session.leaveExam}>Back to practice</button>
        </section>
      )}

      <div className="qz-layout">
        <article className="qz-card" ref={cardRef}>
          <header className="qz-card-head hue" style={hueStyle(hueOf(question))}>
            <span className="qz-count">
              Question <strong>{index + 1}</strong> of {questions.length}
            </span>
            <span className="qz-meta">{renderMeta(question)}</span>
            <button
              type="button"
              className={`btn-quiet qz-flag${isFlagged ? ' is-on' : ''}`}
              aria-pressed={isFlagged}
              onClick={() => onToggleFlag(question.id)}
            >
              <Flag size={16} fill={isFlagged ? 'currentColor' : 'none'} />
              <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
            </button>
          </header>

          <div className="qz-prompt">{renderPrompt(question)}</div>

          {question.type === 'NAT' ? (
            <form
              className="qz-nat"
              onSubmit={(e) => {
                e.preventDefault();
                if (!exam && isAnswered(answer)) session.check(question.id);
              }}
            >
              <label htmlFor="qz-nat-input">Your answer (a number, for example 1.25 or -2)</label>
              <input
                id="qz-nat-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                value={typeof answer === 'string' ? answer : ''}
                readOnly={submitted}
                onChange={(e) => session.setAnswer(question.id, e.target.value)}
              />
            </form>
          ) : (
            <OptionList
              question={question}
              selected={Array.isArray(answer) ? answer : []}
              revealed={revealed}
              locked={submitted}
              onChange={(next) => session.setAnswer(question.id, next, autoCheck && question.type !== 'MSQ')}
            />
          )}

          {revealed && (
            <p className={`qz-verdict is-${verdict}`} role="status">
              {verdict === 'correct' ? <Check size={18} /> : <X size={18} />}
              <span>
                <strong>
                  {{ correct: 'Correct.', partial: 'Incomplete.', wrong: 'Wrong.', unanswered: 'Skipped.' }[verdict]}
                </strong>{' '}
                {verdict !== 'correct' && <CorrectAnswer question={question} />}
              </span>
            </p>
          )}

          {(revealed || (!exam && peekId === question.id)) && <section className="qz-solution">{renderSolution(question)}</section>}

          {!exam && !revealed && (
            <button
              type="button"
              className="btn-link"
              aria-expanded={peekId === question.id}
              onClick={() => setPeekId(peekId === question.id ? null : question.id)}
            >
              {peekId === question.id ? 'Hide solution' : 'Show solution without answering'}
            </button>
          )}

          <footer className="qz-actions">
            <button type="button" className="btn-quiet" disabled={index === 0} onClick={() => go(index - 1)}>
              <ChevronLeft size={18} />
              <span className="qz-wide">Previous</span>
              <span className="qz-narrow">Prev</span>
            </button>
            <button type="button" className="btn-quiet qz-open-palette" onClick={() => setPaletteOpen(true)}>
              <LayoutGrid size={16} />
              <span>{index + 1}/{questions.length}</span>
            </button>
            {!exam && !revealed && (
              <button type="button" className="btn-action" disabled={!isAnswered(answer)} onClick={() => session.check(question.id)}>
                <span className="qz-wide">Check answer</span>
                <span className="qz-narrow">Check</span>
              </button>
            )}
            {!exam && revealed && (
              <button type="button" className="btn-quiet" onClick={() => session.clearPractice([question.id])}>
                Try again
              </button>
            )}
            <button
              type="button"
              className={exam || revealed ? 'btn-action' : 'btn-quiet'}
              disabled={index >= questions.length - 1}
              onClick={() => go(index + 1)}
            >
              <span>Next</span>
              <ChevronRight size={18} />
            </button>
          </footer>
        </article>

        <aside className="qz-side" aria-label="Question palette">
          <p className="qz-progress-label">
            <strong>{answeredCount}</strong> of {questions.length} answered
          </p>
          <progress className="qz-progress" value={answeredCount} max={questions.length} aria-label="Questions answered" />
          {palette}
        </aside>
      </div>

      {paletteOpen && (
        <Modal label="Question palette" className="qz-sheet" onClose={() => setPaletteOpen(false)}>
          <header className="qz-sheet-head">
            <h2>{answeredCount} of {questions.length} answered</h2>
            <button type="button" className="btn-icon" aria-label="Close palette" onClick={() => setPaletteOpen(false)}>
              <X size={20} />
            </button>
          </header>
          {palette}
        </Modal>
      )}
    </>
  );
}

function CorrectAnswer({ question }: { question: RunnerQuestion }) {
  if (question.marksToAll) return <>Every answer gets the marks.</>;
  if (question.type === 'NAT') {
    return question.ansMin === question.ansMax
      ? <>The answer is {question.ansMin}.</>
      : <>Accepted range: {question.ansMin} to {question.ansMax}.</>;
  }
  const letters = question.correctAnswers.map(optionLetter);
  if (question.type === 'MSQ') return <>Correct options: {letters.join(', ')}.</>;
  return <>The correct option is {letters.join(' or ')}.</>;
}

interface OptionListProps {
  question: RunnerQuestion;
  selected: number[];
  revealed: boolean;
  locked: boolean;
  onChange: (selected: number[]) => void;
}

function OptionList({ question, selected, revealed, locked, onChange }: OptionListProps) {
  const multiple = question.type === 'MSQ';
  return (
    <fieldset className="qz-options" disabled={locked}>
      <legend>{multiple ? 'Select every option that applies' : 'Select one option'}</legend>
      {question.options.map((option, i) => {
        const isSelected = selected.includes(i);
        const isCorrect = question.correctAnswers.includes(i);
        const state = !revealed ? '' : isCorrect ? ' is-correct' : isSelected ? ' is-wrong' : '';
        return (
          <label key={`${question.id}-${i}`} className={`qz-option${isSelected ? ' is-selected' : ''}${state}`}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={question.id}
              checked={isSelected}
              onChange={() =>
                onChange(!multiple ? [i] : isSelected ? selected.filter((s) => s !== i) : [...selected, i].sort((a, b) => a - b))
              }
            />
            <span className={`qz-letter${multiple ? ' is-multi' : ''}`} aria-hidden="true">{optionLetter(i)}</span>
            <KaTeXRenderer content={option} className="qz-option-text" />
            {revealed && (isCorrect || isSelected) && (
              <span className="qz-option-note">{isCorrect ? (isSelected ? 'Correct' : 'Correct answer') : 'Your answer'}</span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
