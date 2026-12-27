import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findShutdownNotice, fingerprintLicense } from '../src/signals/documents.ts';

test('finds shutdown announcements near the top of a README', () => {
  for (const line of [
    '> **THIS REPOSITORY IS NO LONGER MAINTAINED.**',
    '> Grafana Agent has reached End-of-Life (EOL) on November 1, 2025.',
    '> **⚠️ Overseerr is being superseded by [Seerr](https://example.com)**',
    '# Ingress NGINX Retirement',
    '> **File Browser is archived on 2026-09-01**.',
  ]) {
    assert.equal(findShutdownNotice(`# Title\n\n${line}\n`), line);
  }
});

test('ignores ordinary READMEs and mentions further down', () => {
  assert.equal(findShutdownNotice('# Tool\nA maintained tool for archived files.\n'), null);
  assert.equal(findShutdownNotice(`${'text\n'.repeat(30)}v1 is deprecated\n`), null);
});

test('licence fingerprints ignore yearly and per-release edits', () => {
  const license = (year: number, version: string, terms = 'You may use it.') =>
    `Copyright (c) ${year} Demo\nLicensed Work: Demo ${version}\n${terms}\n`;
  assert.equal(fingerprintLicense(license(2026, '1.0')), fingerprintLicense(license(2027, '1.1')));
  assert.notEqual(fingerprintLicense(license(2026, '1.0')), fingerprintLicense(license(2026, '1.0', 'You may not.')));
});
