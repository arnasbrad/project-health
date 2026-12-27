import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { lookUpRepository, type Lookup } from '../src/lookup/github.ts';
import { guessRepository } from '../src/lookup/guess.ts';
import { lookupSection, unrecognisedSection } from '../src/site/unrecognised.ts';

const NOW = new Date('2026-12-27T00:00:00Z');

test('guesses a repository from Docker Hub and GitHub image names', () => {
  assert.equal(guessRepository('ghcr.io/owner/app:1.2'), 'owner/app');
  assert.equal(guessRepository('ghcr.io/owner/app/worker@sha256:abc'), 'owner/app');
  assert.equal(guessRepository('owner/app'), 'owner/app');
});

test('never guesses for other registries, official images or odd names', () => {
  for (const image of ['registry.acme.internal/team/app', 'localhost:5000/team/app', 'postgres:17', 'x/$NAME', 'ghcr.io/../user', 'ghcr.io/a/b?c']) {
    assert.equal(guessRepository(image), null, image);
  }
});

function mockGitHub(t: TestContext, ...responses: Response[]): string[] {
  const urls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    urls.push(url);
    return responses.shift() ?? Promise.reject(new TypeError('offline'));
  });
  return urls;
}

test('follows a renamed repository', async (t) => {
  const urls = mockGitHub(
    t,
    Response.json({ full_name: 'new/name', archived: true }),
    Response.json([{ commit: { committer: { date: '2024-01-02T00:00:00Z' } } }]),
  );
  const lookup = await lookUpRepository('old/name');
  assert.deepEqual(lookup, { status: 'found', repo: 'new/name', archived: true, lastCommitAt: '2024-01-02T00:00:00Z' });
  assert.match(urls[1]!, /new\/name\/commits/);
});

test('tells a missing repository from a limit or an outage', async (t) => {
  mockGitHub(t, new Response('', { status: 404 }), new Response('', { status: 403 }), new Response('', { status: 500 }));
  const statuses = [];
  for (let i = 0; i < 4; i++) statuses.push((await lookUpRepository('a/b')).status);
  assert.deepEqual(statuses, ['not-found', 'rate-limited', 'failed', 'failed']);
});

test('offers a lookup only when it could find something', () => {
  assert.match(unrecognisedSection(['a/b', 'postgres']).markup, /look-up/);
  assert.doesNotMatch(unrecognisedSection(['registry.acme.internal/a/b']).markup, /look-up/);
});

test('suggests public image names without their tag, and never names from other registries', () => {
  assert.match(unrecognisedSection(['ghcr.io/a/b:1.2']).markup, /issues\/new\?template=project\.yml&#38;title=Track\+ghcr\.io%2Fa%2Fb&#38;image=ghcr\.io%2Fa%2Fb"/);
  assert.doesNotMatch(unrecognisedSection(['registry.acme.internal/a/b']).markup, /issues\/new/);
});

test('reports facts without ever calling an unreviewed project healthy', () => {
  const found = (repo: string, archived: boolean, lastCommitAt: string): [string, Lookup] => [repo, { status: 'found', repo, archived, lastCommitAt }];
  const lookups = new Map([
    found('a/archived', true, '2026-12-01T00:00:00Z'),
    found('a/quiet', false, '2024-12-01T00:00:00Z'),
    found('a/active', false, '2026-12-01T00:00:00Z'),
  ]);
  const render = (image: string) => lookupSection([image], lookups, NOW).markup;
  assert.match(render('a/archived'), /status dead/);
  assert.match(render('a/quiet'), /status caution/);
  assert.match(render('a/active'), /last commit 2026-12-01/);
  assert.doesNotMatch(render('a/active'), /status|healthy/);
  assert.match(render('registry.acme.internal/a/active'), /Not looked up/);
});
