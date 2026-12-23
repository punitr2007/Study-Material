import React, { useEffect, useRef } from 'react';
import type { Subject } from '../types/catalog';
import { listSemesters, semesterLabel, type Semester } from '../lib/semesters';

interface SemesterPickerProps {
  subjects: Subject[];
  value: Semester;
  onChange: (semester: Semester) => void;
  withAll?: boolean;
}

export const SemesterPicker: React.FC<SemesterPickerProps> = ({ subjects, value, onChange, withAll = false }) => {
  const options: Semester[] = [...(withAll ? (['ALL'] as const) : []), ...listSemesters(subjects)];
  const strip = useRef<HTMLDivElement>(null);

  // On a phone the strip scrolls sideways: keep the chosen semester in view.
  useEffect(() => {
    const chosen = strip.current?.querySelector<HTMLElement>('[aria-current]');
    if (strip.current && chosen) strip.current.scrollLeft = chosen.offsetLeft - strip.current.offsetLeft - 40;
  }, [value]);

  return (
    <div ref={strip} className="view-tabs" role="group" aria-label="Semester">
      {options.map((s) => (
        <button key={s} type="button" aria-current={value === s ? 'true' : undefined} onClick={() => onChange(s)}>
          {semesterLabel(s)}
        </button>
      ))}
    </div>
  );
};
