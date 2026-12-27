import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toChartSignals } from '../src/signals/helm.ts';

const index = { entries: { demo: [{ version: '2.0.0', deprecated: true }, { version: '1.0.0' }], live: [{ version: '3.1.0' }] } };

test('reads status from the newest version of a chart', () => {
  assert.deepEqual(toChartSignals(index, 'demo'), { latestVersion: '2.0.0', deprecated: true });
  assert.deepEqual(toChartSignals(index, 'live'), { latestVersion: '3.1.0', deprecated: false });
});

test('fails loudly when a chart is missing', () => {
  assert.throws(() => toChartSignals(index, 'gone'), /gone not found/);
});
