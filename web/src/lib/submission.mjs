// Shared by the upload form and api/submit.mjs, so both agree on where a file belongs.

/**
 * @typedef {{ id: string, label: string, folder: string, exam?: boolean, unit?: boolean }} DocumentKind
 * @typedef {{ kind: string, code: string, folder: string, year?: string, unit?: string, title: string, extension: string }} FileDetails
 */

/** @type {DocumentKind[]} */
export const DOCUMENT_KINDS = [
  { id: 'mid', label: 'Mid-sem question paper', folder: 'downloaded_pyqs/Mid_Semester', exam: true },
  { id: 'end', label: 'End-sem question paper', folder: 'downloaded_pyqs/End_Semester', exam: true },
  { id: 'summer', label: 'Summer or special exam paper', folder: 'downloaded_pyqs/Summer_Semester', exam: true },
  { id: 'notes', label: 'Lecture notes', folder: 'downloaded_notes', unit: true },
  { id: 'handwritten', label: 'Handwritten notes', folder: 'Handwritten_Notes', unit: true },
  { id: 'slides', label: 'Lecture slides', folder: 'Lecture_Slides', unit: true },
  { id: 'assignment', label: 'Assignment or tutorial', folder: 'Assignments' },
  { id: 'practice', label: 'Practice problems', folder: 'Practice_Material' },
  { id: 'lab', label: 'Lab manual or experiment', folder: 'Lab_Manuals_and_Experiments' },
];

export const FILE_EXTENSIONS = ['pdf', 'docx', 'pptx'];
/** Vercel rejects request bodies over 4.5 MB; the rest is room for the form fields. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

/** @param {string} text */
export const slug = (text) =>
  text.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);

/** @param {string} code */
export const isCourseCode = (code) => /^[A-Z]{2,6}[0-9]{1,4}$/.test(code);

/**
 * Folder of a subject that is not in the catalog yet.
 * @param {number} semester @param {string} code @param {string} name
 */
export const newSubjectFolder = (semester, code, name) => `Semester_0${semester}_ECAM/${code}_${slug(name)}`;

/**
 * Repository path of a contributed file, or null when a required detail is missing.
 * @param {FileDetails} details
 */
export function repositoryPath({ kind, code, folder, year, unit, title, extension }) {
  const type = DOCUMENT_KINDS.find((k) => k.id === kind);
  if (!type || !folder || !FILE_EXTENSIONS.includes(extension)) return null;
  if (type.exam && !/^20[0-9]{2}$/.test(year ?? '')) return null;
  if (unit && !/^[1-9]$/.test(unit)) return null;
  const name = slug(title);
  if (!name && !type.exam) return null;

  const inUnit = type.unit && unit;
  const examName = type.exam ? type.folder.split('/')[1] : '';
  const filename = [type.exam && year, examName, slug(code), inUnit && `Unit_${unit}`, name].filter(Boolean).join('_');
  return [folder, type.folder, inUnit && `Unit_${unit}`, `${filename}.${extension}`].filter(Boolean).join('/');
}
