import { createHash } from 'node:crypto';
import type { GitHubClient } from './github-client.ts';
import type { DocumentSignals } from './types.ts';

/** Announcements sit at the top; further down, these words usually describe something else. */
const README_LINES = 25;

const SHUTDOWN_PHRASES = [
  /no longer (being )?(actively )?(maintained|developed|supported)/i,
  /\b(is|been|now|being)\s+\W*(archived|deprecated|retired|discontinued|superseded|unmaintained|abandoned|sunset)/i,
  /\b(end[- ]of[- ]life|retirement|maintenance mode)\b/i,
  /looking for (a )?(new )?maintainers?/i,
];

/** Lines that change with every year or release without changing the terms. */
const ROUTINE_LICENSE_LINE = /copyright|\(c\)|©|^\W*(licensed work|change date|updated on)\b/i;

export async function fetchDocuments(client: GitHubClient, repo: string): Promise<DocumentSignals> {
  const [license, readme] = await Promise.all([
    client.text(`repos/${repo}/license`),
    client.text(`repos/${repo}/readme`),
  ]);
  return {
    licenseFingerprint: license === null ? null : fingerprintLicense(license),
    shutdownNotice: readme === null ? null : findShutdownNotice(readme),
  };
}

export function fingerprintLicense(text: string): string {
  const terms = text
    .split('\n')
    .filter((line) => !ROUTINE_LICENSE_LINE.test(line))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return createHash('sha256').update(terms).digest('hex').slice(0, 16);
}

export function findShutdownNotice(readme: string): string | null {
  const lines = readme.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.slice(0, README_LINES).find((line) => SHUTDOWN_PHRASES.some((phrase) => phrase.test(line))) ?? null;
}
