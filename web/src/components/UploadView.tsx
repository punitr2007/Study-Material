import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { CatalogData } from '../types/catalog';
import { useAuth } from '../context/AuthContext';
import { semesterOf } from '../lib/semesters';
import {
  DOCUMENT_KINDS, FILE_EXTENSIONS, MAX_FILE_BYTES, isCourseCode, newSubjectFolder, repositoryPath, slug,
} from '../lib/submission.mjs';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const UPLOADS_POSSIBLE = Boolean(import.meta.env.VITE_FIREBASE_API_KEY);

interface UploadViewProps {
  catalog: CatalogData;
  initialSemester: number;
  onOpenAuthModal: () => void;
}

export const UploadView: React.FC<UploadViewProps> = ({ catalog, initialSemester, onOpenAuthModal }) => {
  const { user } = useAuth();
  const [semester, setSemester] = useState(initialSemester);
  const [subjectId, setSubjectId] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [kindId, setKindId] = useState('');
  const [year, setYear] = useState('');
  const [unit, setUnit] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [byLink, setByLink] = useState(false);
  const [state, setState] = useState<{ step: 'edit' | 'sending' } | { step: 'done'; url: string }>({ step: 'edit' });
  const [error, setError] = useState<string | null>(null);

  const subjects = catalog.subjects.filter((s) => semesterOf(s) === semester && s.kind !== 'guide');
  const subject = subjects.find((s) => s.id === subjectId);
  const isNew = subjectId === 'new';
  const kind = DOCUMENT_KINDS.find((k) => k.id === kindId);
  const code = isNew ? newCode.trim().toUpperCase() : subject?.code ?? '';
  const folder = isNew ? (isCourseCode(code) && slug(newName) ? newSubjectFolder(semester, code, newName) : '') : subject?.id ?? '';
  const extension = byLink ? 'pdf' : file?.name.split('.').pop()?.toLowerCase() ?? 'pdf';
  const path = repositoryPath({ kind: kindId, code, folder, year, unit, title, extension });

  const chooseFile = (next: File | null) => {
    setError(null);
    if (next && next.size > MAX_FILE_BYTES) {
      setFile(null);
      setByLink(true);
      setError('That file is over 4 MB. Put it on Google Drive and paste the link instead.');
      return;
    }
    setFile(next);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setState({ step: 'sending' });
    try {
      const { getIdToken } = await import('../services/firebase');
      form.set('idToken', (await getIdToken()) ?? '');
      const res = await fetch('/api/submit', { method: 'POST', body: form });
      const reply = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(reply.error ?? `The server returned ${res.status}.`);
      setState({ step: 'done', url: reply.url });
    } catch (err) {
      setError((err as Error).message);
      setState({ step: 'edit' });
    }
  };

  const reset = () => {
    setFile(null);
    setTitle('');
    setUnit('');
    setState({ step: 'edit' });
  };

  return (
    <div className="view">
      <header className="view-head">
        <div>
          <h1>Upload a document</h1>
          <p>Add a paper or notes for any semester. It appears on the site after a review.</p>
        </div>
      </header>

      {state.step === 'done' ? (
        <section className="load-state" role="status">
          <CheckCircle2 size={32} className="row-icon" />
          <h2>Sent for review</h2>
          <p>Your document will be added to the site once it is approved.</p>
          <p>
            <a className="btn-link" href={state.url} target="_blank" rel="noopener noreferrer">Follow the review on GitHub</a>
          </p>
          <button type="button" className="btn-action" onClick={reset}>Upload another</button>
        </section>
      ) : !UPLOADS_POSSIBLE ? (
        <section className="load-state">
          <h2>Uploads are not open yet</h2>
          <p>They need Google sign-in, which has not been set up on this site.</p>
        </section>
      ) : !user ? (
        <section className="load-state">
          <h2>Sign in to upload</h2>
          <p>Signing in keeps out spam. Your name and email are not published.</p>
          <button type="button" className="btn-action" onClick={onOpenAuthModal}>Sign in with Google</button>
        </section>
      ) : (
        <form className="panel upload-form" onSubmit={submit}>
          <label>
            Semester
            <select
              name="semester"
              value={semester}
              onChange={(e) => {
                setSemester(Number(e.target.value));
                setSubjectId('');
              }}
            >
              {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </label>
          <label>
            Subject
            <select name="subject" required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="" disabled>Choose a subject</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              <option value="new">My subject is not listed</option>
            </select>
          </label>
          {isNew && (
            <>
              <label>
                Course code
                <input name="newCode" required pattern="[A-Za-z]{2,6}[0-9]{1,4}" title="Letters, then digits, for example EAEPC401" placeholder="EAEPC401" value={newCode} onChange={(e) => setNewCode(e.target.value)} />
              </label>
              <label>
                Subject name
                <input name="newName" required maxLength={60} value={newName} onChange={(e) => setNewName(e.target.value)} />
              </label>
            </>
          )}
          <label>
            Kind of document
            <select name="kind" required value={kindId} onChange={(e) => setKindId(e.target.value)}>
              <option value="" disabled>Choose a kind</option>
              {DOCUMENT_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          </label>
          {kind?.exam && (
            <label>
              Exam year
              <input name="year" required inputMode="numeric" pattern="20[0-9]{2}" title="A year such as 2026" placeholder="2026" value={year} onChange={(e) => setYear(e.target.value)} />
            </label>
          )}
          {kind?.unit && (
            <label>
              Unit (optional)
              <select name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="">Whole course or not sure</option>
                {[1, 2, 3, 4, 5, 6].map((u) => <option key={u} value={u}>Unit {u}</option>)}
              </select>
            </label>
          )}
          <label>
            {kind?.exam ? 'Title (optional)' : 'Title'}
            <input name="title" required={!kind?.exam} maxLength={80} placeholder={kind?.exam ? 'For example, Set B' : 'For example, Fourier series solved examples'} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Name to credit (optional, public)
            <input name="credit" maxLength={40} />
          </label>

          <div className="upload-wide">
            {byLink ? (
              <label>
                Google Drive link
                <input name="link" type="url" required pattern="https://(drive|docs)\.google\.com/.*" title="A drive.google.com or docs.google.com link" placeholder="https://drive.google.com/..." />
              </label>
            ) : (
              <label>
                File (PDF, DOCX or PPTX, up to 4 MB)
                <input name="file" type="file" required accept={FILE_EXTENSIONS.map((x) => `.${x}`).join(',')} onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            <button type="button" className="btn-link" onClick={() => { setByLink(!byLink); setFile(null); setError(null); }}>
              {byLink ? 'Upload a file instead' : 'File too large? Share a Google Drive link'}
            </button>
          </div>

          {path && <p className="upload-wide upload-path">Will be filed as <code>{path}</code></p>}

          <label className="upload-wide upload-consent">
            <input name="consent" type="checkbox" value="yes" required />
            I may share this file, it is not a copyrighted book, and it contains no one's personal details. I understand it becomes public as soon as I send it.
          </label>

          {error && <p className="upload-wide upload-error" role="alert">{error}</p>}
          <div className="upload-wide">
            <button type="submit" className="btn-action" disabled={state.step === 'sending'}>
              {state.step === 'sending' ? 'Sending' : 'Send for review'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
