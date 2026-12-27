import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Catalog } from '../src/catalog/catalog.ts';
import { compareSnapshots } from '../src/changes/compare.ts';
import { renderChanges } from '../src/report/changes.ts';
import type { ProjectSignals } from '../src/signals/types.ts';

const catalog = new Catalog([
  { id: 'demo', name: 'Demo', repo: 'x/demo', images: [], charts: [{ name: 'demo', repository: 'https://charts.example' }] },
]);
const base: ProjectSignals = {
  archivedAt: null,
  lastCommitAt: '2026-12-20T00:00:00Z',
  lastReleaseAt: null,
  commitsLastYear: 100,
  monthlyCommits: [],
  recentCommits: { sampled: 0, byTopAuthor: 0 },
  license: 'MIT',
  stars: 1,
  licenseFingerprint: 'a',
  shutdownNotice: null,
  charts: { demo: { latestVersion: '1.0.0', deprecated: false } },
};
const messages = (change: Partial<ProjectSignals>, before: Record<string, ProjectSignals> = { demo: base }) =>
  compareSnapshots(
    catalog,
    { collectedAt: '2026-12-26T00:00:00Z', signals: before },
    { collectedAt: '2026-12-27T00:00:00Z', signals: { demo: { ...base, ...change } } },
  ).map(({ message }) => message);

test('reports nothing for everyday activity', () => {
  assert.deepEqual(messages({ stars: 5, commitsLastYear: 101 }), []);
});

test('reports each kind of change', () => {
  assert.deepEqual(messages({ archivedAt: '2026-12-26T12:00:00Z' }), ['Verdict changed from healthy to dead']);
  assert.deepEqual(messages({ licenseFingerprint: 'b' }), ['Licence text changed']);
  assert.deepEqual(messages({ license: null, licenseFingerprint: 'b' }), ['Licence changed from MIT to unidentified']);
  assert.match(messages({ shutdownNotice: 'Now retired' })[0] ?? '', /Now retired/);
  assert.deepEqual(messages({ charts: { demo: { latestVersion: '1.0.1', deprecated: true } } }), ['Helm chart demo is now deprecated']);
});

test('skips projects without earlier data', () => {
  assert.deepEqual(messages({ license: null }, {}), []);
});

test('README text cannot mention people or add links in the issue', () => {
  const project = catalog.projects[0]!;
  const body = renderChanges([{ project, message: 'by @someone [x](https://evil.example)', source: 'https://ok.example' }]);
  assert.doesNotMatch(body, /@someone|\[x\]\(|https:\/\/evil/);
});
