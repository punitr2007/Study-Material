import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import {
  DOCUMENT_KINDS, FILE_EXTENSIONS, MAX_FILE_BYTES, isCourseCode, newSubjectFolder, repositoryPath, slug,
} from '../web/src/lib/submission.mjs';

// Turns a contributed file into a pull request. Nothing is published until the maintainer merges it.
// Needs GITHUB_UPLOAD_TOKEN: a fine-grained token for this repository only, with read and write access to
// Contents, Pull requests and Issues. VITE_FIREBASE_API_KEY is used to check who is signed in.

const REPO = 'punitr2007/Study-Material';
const MAX_OPEN_PER_PERSON = 5;
const MAX_OPEN_TOTAL = 50;

class UserError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function github(path, method = 'GET', body) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_UPLOAD_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'study-material-uploads',
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 404 && method === 'GET') return null;
  if (!res.ok) throw new Error(`GitHub ${method} ${path.split('?')[0]} returned ${res.status}`);
  return res.status === 204 ? null : res.json();
}

/** Anonymous, stable id for rate limiting. The pull request is public, so it never shows the account. */
async function contributorId(idToken) {
  if (!idToken) throw new UserError(401, 'Sign in with Google first.');
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.VITE_FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const uid = res.ok && (await res.json()).users?.[0]?.localId;
  if (!uid) throw new UserError(401, 'Your sign-in has expired. Sign in again.');
  return createHash('sha256').update(`${uid}:${process.env.GITHUB_UPLOAD_TOKEN}`).digest('hex').slice(0, 12);
}

async function findSubject(form) {
  const id = String(form.get('subject') ?? '');
  if (id !== 'new') {
    const catalog = JSON.parse(await readFile(new URL('../web/public/catalog.json', import.meta.url), 'utf8'));
    const subject = catalog.subjects.find((s) => s.id === id && s.kind !== 'guide');
    if (!subject) throw new UserError(400, 'Choose a subject from the list.');
    return { folder: subject.id, code: subject.code, name: subject.name };
  }
  const semester = Number(form.get('semester'));
  const code = String(form.get('newCode') ?? '').trim().toUpperCase();
  const name = String(form.get('newName') ?? '').trim();
  if (!(Number.isInteger(semester) && semester >= 1 && semester <= 8)) throw new UserError(400, 'Choose a semester.');
  if (!isCourseCode(code)) throw new UserError(400, 'Enter a course code such as EAEPC401.');
  if (!slug(name)) throw new UserError(400, 'Enter the subject name.');
  return { folder: newSubjectFolder(semester, code, name), code, name: slug(name).replaceAll('_', ' ') };
}

async function readUpload(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  if (!FILE_EXTENSIONS.includes(extension)) throw new UserError(400, 'Only PDF, DOCX and PPTX files are accepted.');
  if (file.size > MAX_FILE_BYTES) throw new UserError(413, 'The file is over 4 MB. Share a Google Drive link instead.');
  const bytes = Buffer.from(await file.arrayBuffer());
  const signature = extension === 'pdf' ? '%PDF-' : 'PK\x03\x04';
  if (!bytes.subarray(0, 1024).includes(signature)) throw new UserError(400, `This does not look like a ${extension.toUpperCase()} file.`);
  return { extension, bytes };
}

function driveLink(form) {
  const link = String(form.get('link') ?? '').trim();
  let url;
  try {
    url = new URL(link);
  } catch {
    throw new UserError(400, 'Choose a file or paste a Google Drive link.');
  }
  if (url.protocol !== 'https:' || !['drive.google.com', 'docs.google.com'].includes(url.hostname)) {
    throw new UserError(400, 'Only Google Drive links are accepted.');
  }
  return url.href;
}

async function submit(form) {
  if (!process.env.GITHUB_UPLOAD_TOKEN || !process.env.VITE_FIREBASE_API_KEY) {
    throw new UserError(503, 'Uploads are not switched on for this site yet.');
  }
  const contributor = await contributorId(String(form.get('idToken') ?? ''));
  if (form.get('consent') !== 'yes') throw new UserError(400, 'Confirm that you may share this file.');

  const subject = await findSubject(form);
  const kind = DOCUMENT_KINDS.find((k) => k.id === form.get('kind'));
  if (!kind) throw new UserError(400, 'Choose what kind of document this is.');
  const file = form.get('file');
  const upload = file && typeof file === 'object' && file.size > 0 ? await readUpload(file) : null;
  const link = upload ? null : driveLink(form);
  const path = repositoryPath({
    kind: kind.id,
    code: subject.code,
    folder: subject.folder,
    year: String(form.get('year') ?? ''),
    unit: String(form.get('unit') ?? ''),
    title: String(form.get('title') ?? ''),
    extension: upload?.extension ?? 'pdf',
  });
  if (!path) throw new UserError(400, kind.exam ? 'Enter the exam year, for example 2026.' : 'Enter a short title.');

  const mine = `upload/${contributor}-`;
  const [pulls, issues] = await Promise.all([github('pulls?state=open&per_page=100'), github('issues?state=open&labels=upload&per_page=100')]);
  const open = [...pulls.map((p) => p.head.ref), ...issues.filter((i) => !i.pull_request).map((i) => /upload\/\w+-/.exec(i.body ?? '')?.[0] ?? '')]
    .filter((ref) => ref.startsWith('upload/'));
  if (open.filter((ref) => ref.startsWith(mine)).length >= MAX_OPEN_PER_PERSON) {
    throw new UserError(429, `You already have ${MAX_OPEN_PER_PERSON} uploads waiting for review.`);
  }
  if (open.length >= MAX_OPEN_TOTAL) throw new UserError(429, 'Too many uploads are waiting for review. Try again in a few days.');

  const credit = slug(String(form.get('credit') ?? '')).replaceAll('_', ' ').slice(0, 40);
  const summary = `${subject.code} ${subject.name}: ${kind.label.toLowerCase()}`;
  const details = [`Path: ${path}`, `Credit: ${credit || 'none given'}`, link && `Link: ${link}`, `Reference: ${mine}`].filter(Boolean).join('\n');
  const note = 'Sent from the upload form. The contributor confirmed that they may share it. Open the file and check it before merging.';

  if (link) {
    const issue = await github('issues', 'POST', { title: `Upload: ${summary}`, body: `${note}\n\n\`\`\`\n${details}\n\`\`\``, labels: ['upload'] });
    return { url: issue.html_url, path };
  }

  const encoded = path.split('/').map(encodeURIComponent).join('/');
  if (await github(`contents/${encoded}?ref=main`)) throw new UserError(409, 'A file with these details already exists. Change the title.');

  const main = await github('git/ref/heads/main');
  const branch = `${mine}${Date.now()}`;
  await github('git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: main.object.sha });
  try {
    await github(`contents/${encoded}`, 'PUT', { message: `docs: add ${summary}`, content: upload.bytes.toString('base64'), branch });
    const pull = await github('pulls', 'POST', { title: `Upload: ${summary}`, head: branch, base: 'main', body: `${note}\n\n\`\`\`\n${details}\n\`\`\`` });
    return { url: pull.html_url, path };
  } catch (err) {
    await github(`git/refs/heads/${branch}`, 'DELETE').catch(() => {});
    throw err;
  }
}

export async function POST(request) {
  try {
    const form = await request.formData().catch(() => {
      throw new UserError(400, 'The form could not be read.');
    });
    return Response.json(await submit(form), { status: 201 });
  } catch (err) {
    if (err instanceof UserError) return Response.json({ error: err.message }, { status: err.status });
    console.error('Upload failed:', err);
    return Response.json({ error: 'The upload could not be saved. Try again later.' }, { status: 502 });
  }
}
