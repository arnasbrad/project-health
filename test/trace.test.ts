import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trace, tracePath } from '../src/site/trace.ts';

const lowestPoint = (path: string) => Math.min(...[...path.matchAll(/L\S+ (\S+?)(?=[LH]|$)/g)].map(([, y]) => Number(y)));

test('months without commits are flat', () => {
  assert.equal(tracePath([0, 0]), 'M0 38H24H48');
});

test('busier months beat higher, and a single commit still shows', () => {
  const [quiet, busy] = [tracePath([1, 500]).split('H24')[0]!, tracePath([500, 500]).split('H24')[0]!];
  assert.ok(lowestPoint(busy) < lowestPoint(quiet));
  assert.ok(lowestPoint(quiet) < 32);
});

test('describes the trace in words', () => {
  assert.match(trace([0, 0]).markup, /No commits in two years/);
  assert.match(trace([3, 2, 0, 0]).markup, /5 commits in two years, none in the last 2 months/);
  assert.match(trace([3, 2, 1, 0]).markup, /none in the last month/);
  assert.doesNotMatch(trace([0, 4]).markup, /none/);
});
