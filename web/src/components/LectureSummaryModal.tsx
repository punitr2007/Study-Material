import React from 'react';
import { X } from 'lucide-react';
import type { LectureSummariesDatabase } from '../types/lectures';
import { KaTeXRenderer } from './KaTeXRenderer';
import { Modal } from './Modal';

interface LectureSummaryModalProps {
  lectureDb: LectureSummariesDatabase;
  lectureNumber: number;
  onClose: () => void;
  onOpenFullSummaries: (lectureNumber: number) => void;
}

export const LectureSummaryModal: React.FC<LectureSummaryModalProps> = ({ lectureDb, lectureNumber, onClose, onOpenFullSummaries }) => {
  const lecture = lectureDb.lectures.find((l) => l.lectureNumber === lectureNumber) ?? lectureDb.lectures[0];

  return (
    <Modal label={lecture.title} onClose={onClose}>
      <div className="modal-header">
        <h2 className="modal-doc-title" title={lecture.title}>Lecture {lecture.lectureNumber}: {lecture.title}</h2>
        <div className="modal-actions">
          <button type="button" className="btn-quiet" onClick={() => onOpenFullSummaries(lecture.lectureNumber)}>All lectures</button>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close notes">
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="modal-body is-reading">
        <KaTeXRenderer content={lecture.content} />
      </div>
    </Modal>
  );
};
