import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectSignals } from '../src/signals/collect.ts';
import { toRepositorySignals, type RepositoryResponse } from '../src/signals/github.ts';

const author = (login: string) => ({ author: { email: null, name: login, user: { login } } });
const repository = (...logins: string[]): RepositoryResponse => ({
  archivedAt: null,
  stargazerCount: 1,
  licenseInfo: { spdxId: 'NOASSERTION' },
  releases: { nodes: [] },
  defaultBranchRef: {
    target: { committedDate: '2026-12-01T00:00:00Z', history: { totalCount: logins.length, nodes: logins.map(author) } },
  },
});

test('counts commits by top human author, ignoring bots', () => {
  const signals = toRepositorySignals(repository('ann', 'ann', 'bob', 'renovate[bot]', 'renovate[bot]', 'nextcloud-bot', 'abbott'));
  assert.deepEqual(signals.recentCommits, { sampled: 4, byTopAuthor: 2 });
});

test('treats an unidentified licence as missing', () => {
  assert.equal(toRepositorySignals(repository('ann')).license, null);
});

test('keeps going when one project fails', async () => {
  const projects = ['a', 'b', 'c'].map((id) => ({ id, name: id, repo: `x/${id}`, images: [] }));
  const { signals, failures } = await collectSignals(projects, async ({ id }) => {
    if (id === 'b') throw new Error('boom');
    return { ...toRepositorySignals(repository('ann')), licenseFingerprint: null, shutdownNotice: null, charts: {} };
  });
  assert.deepEqual(Object.keys(signals).sort(), ['a', 'c']);
  assert.deepEqual(failures, [{ projectId: 'b', reason: 'boom' }]);
});
