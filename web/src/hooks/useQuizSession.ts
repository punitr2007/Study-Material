import { useEffect, useState } from 'react';
import type { Answer } from '../lib/grading';
import { PRACTICE_KEY_PREFIX } from '../services/storage';

interface Practice {
  answers: Record<string, Answer>;
  checked: Record<string, boolean>;
}

interface Exam<Q> {
  questions: Q[];
  answers: Record<string, Answer>;
  startedAt: number;
  submittedAt: number | null;
}

export function loadPractice(bank: string): Practice {
  try {
    const saved = JSON.parse(localStorage.getItem(PRACTICE_KEY_PREFIX + bank) ?? '{}');
    return { answers: saved.answers ?? {}, checked: saved.checked ?? {} };
  } catch {
    return { answers: {}, checked: {} };
  }
}

/**
 * Practice answers persist in localStorage and survive filter changes and reloads.
 * An exam is a frozen copy of the question list with its own answers, so neither mode leaks into the other.
 */
export function useQuizSession<Q extends { id: string }>(bank: string) {
  const [practice, setPractice] = useState(() => loadPractice(bank));
  const [exam, setExam] = useState<Exam<Q> | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(PRACTICE_KEY_PREFIX + bank, JSON.stringify(practice));
    } catch (err) {
      console.warn('[Quiz] Practice progress was not saved:', err);
    }
  }, [practice, bank]);

  const running = exam !== null && exam.submittedAt === null;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const setAnswer = (id: string, answer: Answer, reveal = false) => {
    if (exam) {
      if (running) setExam({ ...exam, answers: { ...exam.answers, [id]: answer } });
      return;
    }
    setPractice((p) => ({
      answers: { ...p.answers, [id]: answer },
      checked: { ...p.checked, [id]: reveal },
    }));
  };

  return {
    exam,
    running,
    submitted: exam !== null && !running,
    answers: exam ? exam.answers : practice.answers,
    checked: practice.checked,
    isRevealed: (id: string) => (exam ? !running : Boolean(practice.checked[id])),
    elapsedSeconds: exam ? Math.max(0, Math.floor(((exam.submittedAt ?? now) - exam.startedAt) / 1000)) : 0,
    setAnswer,
    check: (id: string) => setPractice((p) => ({ ...p, checked: { ...p.checked, [id]: true } })),
    clearPractice: (ids: string[]) =>
      setPractice((p) => {
        const gone = new Set(ids);
        const without = <T,>(record: Record<string, T>) =>
          Object.fromEntries(Object.entries(record).filter(([id]) => !gone.has(id)));
        return { answers: without(p.answers), checked: without(p.checked) };
      }),
    startExam: (questions: Q[]) => {
      const startedAt = Date.now();
      setNow(startedAt);
      setExam({ questions, answers: {}, startedAt, submittedAt: null });
    },
    submitExam: () => setExam((e) => e && { ...e, submittedAt: Date.now() }),
    leaveExam: () => setExam(null),
  };
}

export const formatTime = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(seconds % 60)}` : `${m}:${pad(seconds % 60)}`;
};
