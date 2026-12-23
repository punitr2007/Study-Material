import test, { afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { repositoryPath } from '../src/lib/submission.mjs';
// @ts-ignore plain JavaScript module
import { POST } from '../../api/submit.mjs';

const folder = '01_Signals_and_Systems_EAEPC302';

test('paths follow the existing folder structure', () => {
  const base = { code: 'EAEPC302', folder, extension: 'pdf' };
  assert.equal(repositoryPath({ ...base, kind: 'mid', year: '2026', title: '' }), `${folder}/downloaded_pyqs/Mid_Semester/2026_Mid_Semester_EAEPC302.pdf`);
  assert.equal(repositoryPath({ ...base, kind: 'notes', unit: '2', title: 'Fourier series!', year: '2026' }), `${folder}/downloaded_notes/Unit_2/EAEPC302_Unit_2_Fourier_series.pdf`);
  assert.equal(repositoryPath({ ...base, kind: 'mid', title: 'x' }), null, 'exam papers need a year');
  assert.equal(repositoryPath({ ...base, kind: 'notes', title: '../..' }), null, 'no traversal, no empty name');
  assert.equal(repositoryPath({ ...base, kind: 'notes', title: 'x', extension: 'exe' }), null);
});

let calls: { url: string; method: string; body: any }[];
let openPulls: any[];
let existing: boolean;
let failPull: boolean;

beforeEach(() => {
  calls = []; openPulls = []; existing = false; failPull = false;
  process.env.GITHUB_UPLOAD_TOKEN = 'token';
  process.env.VITE_FIREBASE_API_KEY = 'key';
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', async (url: string, init: any = {}) => {
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method, body });
    if (url.includes('accounts:lookup')) return Response.json(body.idToken === 'good' ? { users: [{ localId: 'u1' }] } : {}, { status: body.idToken === 'good' ? 200 : 400 });
    if (url.includes('/pulls?')) return Response.json(openPulls);
    if (url.includes('/issues?')) return Response.json([]);
    if (url.includes('/contents/') && method === 'GET') return existing ? Response.json({}) : new Response('', { status: 404 });
    if (url.endsWith('git/ref/heads/main')) return Response.json({ object: { sha: 'abc' } });
    if (method === 'DELETE') return new Response(null, { status: 204 });
    if (url.endsWith('/pulls') && failPull) return new Response('', { status: 500 });
    return Response.json({ html_url: 'https://github.com/x/1' }, { status: 201 });
  });
});
afterEach(() => mock.restoreAll());

const send = async (fields: Record<string, string>, file: File | null = new File(['%PDF-1.7 test'], 'paper.pdf')) => {
  const form = new FormData();
  Object.entries({ idToken: 'good', consent: 'yes', subject: folder, kind: 'mid', year: '2026', ...fields }).forEach(([k, v]) => form.set(k, v));
  if (file) form.set('file', file);
  const res = await POST(new Request('https://site.test/api/submit', { method: 'POST', body: form }));
  return { status: res.status, ...(await res.json()) };
};
const writes = () => calls.filter((c) => c.url.includes('api.github.com') && c.method !== 'GET');

test('a valid file becomes a branch, a commit on that branch and a pull request', async () => {
  const res = await send({ credit: '@everyone' });
  assert.equal(res.status, 201);
  assert.deepEqual(writes().map((c) => c.method), ['POST', 'PUT', 'POST']);
  assert.match(writes()[1].body.branch, /^upload\/[0-9a-f]{12}-\d+$/, 'never main');
  assert.equal(Buffer.from(writes()[1].body.content, 'base64').toString(), '%PDF-1.7 test');
  assert.doesNotMatch(writes()[2].body.body, /@|u1/, 'no mentions, no account id');
});

test('a new subject gets a Semester folder', async () => {
  const res = await send({ subject: 'new', semester: '2', newCode: 'eaepc201', newName: 'Network Theory' });
  assert.equal(res.path, 'Semester_02_ECAM/EAEPC201_Network_Theory/downloaded_pyqs/Mid_Semester/2026_Mid_Semester_EAEPC201.pdf');
});

test('a Drive link becomes an issue', async () => {
  assert.equal((await send({ link: 'https://drive.google.com/file/d/1' }, null)).status, 201);
  assert.match(writes()[0].url, /\/issues$/);
  assert.equal((await send({ link: 'https://evil.test/drive.google.com' }, null)).status, 400);
});

test('bad requests never write to GitHub', async () => {
  assert.equal((await send({ idToken: 'bad' })).status, 401);
  assert.equal((await send({ consent: '' })).status, 400);
  assert.equal((await send({ subject: '../../.github/workflows' })).status, 400);
  assert.equal((await send({ subject: 'new', semester: '4', newCode: '../X', newName: 'a' })).status, 400);
  assert.equal((await send({}, new File(['MZ'], 'virus.pdf'))).status, 400);
  assert.equal((await send({}, new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'big.pdf'))).status, 413);
  existing = true;
  assert.equal((await send({})).status, 409);
  delete process.env.GITHUB_UPLOAD_TOKEN;
  assert.equal((await send({})).status, 503);
  assert.equal(writes().length, 0);
});

test('open uploads are limited per person', async () => {
  await send({});
  const mine = writes()[1].body.branch.split('-')[0];
  calls = [];
  openPulls = Array.from({ length: 5 }, (_, i) => ({ head: { ref: `${mine}-${i}` } }));
  assert.equal((await send({})).status, 429);
  assert.equal(writes().length, 0);
});

test('a failed pull request removes its branch', async () => {
  failPull = true;
  assert.equal((await send({})).status, 502);
  assert.equal(writes().at(-1)!.method, 'DELETE');
});
