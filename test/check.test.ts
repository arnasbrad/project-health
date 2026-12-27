import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Catalog, type Project } from '../src/catalog/catalog.ts';
import { checkManifest } from '../src/check.ts';
import type { ProjectSignals } from '../src/signals/types.ts';

const NOW = new Date('2026-12-27T00:00:00Z');
const healthy: ProjectSignals = {
  archivedAt: null,
  lastCommitAt: '2026-12-20T00:00:00Z',
  lastReleaseAt: null,
  commitsLastYear: 100,
  monthlyCommits: [],
  recentCommits: { sampled: 0, byTopAuthor: 0 },
  license: null,
  stars: 0,
  licenseFingerprint: null,
  shutdownNotice: null,
  charts: {},
};
const project = (id: string, extra: Partial<Project> = {}): Project => ({
  id,
  name: id,
  repo: `x/${id}`,
  images: [`docker.io/x/${id}`],
  ...extra,
});
const catalog = new Catalog([
  project('good'),
  project('fading'),
  project('gone', { alternatives: [{ name: 'fading', url: 'https://example.com', note: 'n', projectId: 'fading' }] }),
]);
const snapshot = {
  collectedAt: '2026-12-27T00:00:00Z',
  signals: {
    good: healthy,
    fading: { ...healthy, commitsLastYear: 1 },
    gone: { ...healthy, archivedAt: '2026-01-01T00:00:00Z' },
  },
};
const check = (...images: string[]) =>
  checkManifest(
    `services:\n${images.map((image, index) => `  s${index}: { image: "${image}" }\n`).join('')}`,
    catalog,
    snapshot,
    NOW,
  );

test('lists the worst projects first and groups repeated ones', () => {
  const { projects, unrecognised } = check('x/good:1', 'x/gone', 'x/good:2', 'x/other');
  assert.deepEqual(projects.map((report) => [report.project.id, report.usedBy]), [['gone', ['s1']], ['good', ['s0', 's2']]]);
  assert.deepEqual(unrecognised, ['x/other']);
});

test('judges alternatives too, so we never recommend a dying project unknowingly', () => {
  assert.equal(check('x/gone').projects[0]?.alternatives[0]?.level, 'caution');
});
