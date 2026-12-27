import { createHash } from 'node:crypto';
import type { DocumentSignals } from './types.ts';

const LICENSE_FILES = [
  ...['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license', 'license.txt', 'License.txt', 'LICENCE', 'LICENSE-Community.txt'],
  ...['COPYING', 'COPYING.md', 'COPYING.txt', 'COPYRIGHT', 'COPYRIGHT.txt', 'LICENSE-APACHE', 'LICENSE-MIT', 'LICENSE-AGPL-3.0'],
];
const README_FILES = ['README.md', 'readme.md', 'README.rst', 'README', 'README.markdown', 'README.asciidoc', '.github/README.md'];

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

type Blob = { text: string | null } | null;
export type DocumentsResponse = Record<`license${number}` | `readme${number}`, Blob>;

/**
 * Asks for every usual file name at once. One query per project keeps the daily
 * job within the request limit GitHub sets for workflows.
 */
export const DOCUMENT_FIELDS = [
  ...LICENSE_FILES.map((file, index) => blobField(`license${index}`, file)),
  ...README_FILES.map((file, index) => blobField(`readme${index}`, file)),
].join('\n    ');

function blobField(alias: string, file: string): string {
  return `${alias}: object(expression: "HEAD:${file}") { ... on Blob { text } }`;
}

export function toDocumentSignals(response: DocumentsResponse): DocumentSignals {
  const license = firstText(LICENSE_FILES.map((_, index) => response[`license${index}`]));
  const readme = firstText(README_FILES.map((_, index) => response[`readme${index}`]));
  return {
    licenseFingerprint: license === null ? null : fingerprintLicense(license),
    shutdownNotice: readme === null ? null : findShutdownNotice(readme),
  };
}

function firstText(blobs: (Blob | undefined)[]): string | null {
  return blobs.find((blob) => blob?.text)?.text ?? null;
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
