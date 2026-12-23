import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// storage.ts imports firebase.ts, which reads import.meta.env, so it is loaded through Vite.
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const { createDefaultProgress, mergeProgress, attemptKey } = await server.ssrLoadModule('/src/services/storage.ts');

const attempt = { week: 1, highestScore: 8, totalQuestions: 10, percentage: 80, attemptsCount: 3, lastCompletedAt: '2026-01-01', wrongQuestionIds: [] };

test('syncing the same history twice does not inflate attempts', () => {
  const p = { ...createDefaultProgress(), nptelProgress: { week_1: attempt } };
  assert.equal(mergeProgress(p, p).nptelProgress.week_1.attemptsCount, 3);
});

test('an unflagged question stays unflagged after merging with the cloud', () => {
  const cloud = { ...createDefaultProgress(), flaggedQuestionIds: ['a', 'b'] };
  const local = { ...createDefaultProgress(), flaggedQuestionIds: ['b', 'c'] };
  assert.deepEqual(mergeProgress(local, cloud, 'a').flaggedQuestionIds, ['b', 'c']);
  assert.deepEqual(mergeProgress(local, cloud).flaggedQuestionIds, ['a', 'b', 'c']);
});

test('assignment scores keep their existing key', () => {
  assert.equal(attemptKey('assignments', 3), 'week_3');
  assert.equal(attemptKey('master_bank_200', 3), 'master_bank_200:week_3');
});
