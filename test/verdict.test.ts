import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Notice, Project } from '../src/catalog/catalog.ts';
import type { ProjectSignals } from '../src/signals/types.ts';
import { assess } from '../src/verdict/assess.ts';

const NOW = new Date('2026-12-27T00:00:00Z');
const project: Project = { id: 'demo', name: 'Demo', repo: 'demo/demo', images: [] };
const active: ProjectSignals = {
  archivedAt: null,
  lastCommitAt: '2026-12-20T00:00:00Z',
  lastReleaseAt: null,
  commitsLastYear: 400,
  monthlyCommits: [],
  recentCommits: { sampled: 90, byTopAuthor: 30 },
  license: 'MIT',
  stars: 10,
  licenseFingerprint: null,
  shutdownNotice: null,
  charts: {},
};
const withNotice = (kind: Notice['kind']): Project => ({
  ...project,
  notices: [{ kind, summary: 'x', source: 'https://example.com' }],
});

test('active projects are healthy', () => {
  assert.deepEqual(assess(project, active, NOW), { level: 'healthy', findings: [] });
});

test('archived projects are dead', () => {
  assert.equal(assess(project, { ...active, archivedAt: '2026-04-25T00:00:00Z' }, NOW).level, 'dead');
});

test('a quiet project is a caution, never dead', () => {
  assert.equal(assess(project, { ...active, lastCommitAt: '2025-01-01T00:00:00Z' }, NOW).level, 'caution');
});

test('a project with almost no commits is a caution', () => {
  const verdict = assess(project, { ...active, commitsLastYear: 1 }, NOW);
  assert.equal(verdict.level, 'caution');
  assert.match(verdict.findings[0]?.message ?? '', /Only 1 commit in/);
});

test('an archived repository is not the end when work moved elsewhere', () => {
  const signals = { ...active, archivedAt: '2026-03-23T00:00:00Z' };
  assert.equal(assess(withNotice('moved'), signals, NOW).level, 'caution');
});

test('only versions from the deprecated chart are flagged', () => {
  const charted: Project = {
    ...project,
    charts: [{ name: 'demo', repository: 'https://old.example', successor: 'https://new.example' }],
  };
  const signals = { ...active, charts: { demo: { latestVersion: '10.5.15', deprecated: true } } };
  const levelFor = (name: string, version: string) => assess(charted, signals, NOW, [{ name, version }]).level;
  assert.equal(levelFor('demo', '10.5.15'), 'caution');
  assert.equal(levelFor('demo', '9.12.0'), 'caution');
  assert.equal(levelFor('demo', '15.7.0'), 'healthy');
  assert.equal(levelFor('other', '1.0.0'), 'healthy');
});

test('a dominant author is noted without lowering the verdict', () => {
  const verdict = assess(project, { ...active, recentCommits: { sampled: 100, byTopAuthor: 86 } }, NOW);
  assert.equal(verdict.level, 'healthy');
  assert.equal(verdict.findings[0]?.effect, 'note');
});

test('a small commit sample says nothing about authorship', () => {
  assert.deepEqual(assess(project, { ...active, recentCommits: { sampled: 5, byTopAuthor: 5 } }, NOW).findings, []);
});

test('curated notices set the verdict', () => {
  assert.equal(assess(withNotice('discontinued'), active, NOW).level, 'dead');
  assert.equal(assess(withNotice('limited-maintenance'), active, NOW).level, 'caution');
  assert.equal(assess(withNotice('restrictive-license'), active, NOW).level, 'caution');
  assert.equal(assess(withNotice('license-note'), active, NOW).level, 'healthy');
});

test('missing data is unknown, not healthy', () => {
  assert.equal(assess(project, undefined, NOW).level, 'unknown');
  assert.equal(assess(withNotice('discontinued'), undefined, NOW).level, 'dead');
});
