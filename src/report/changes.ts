import type { Change } from '../changes/compare.ts';

const MAX_MESSAGE_LENGTH = 300;

/** Markdown for a GitHub issue. */
export function renderChanges(changes: readonly Change[]): string {
  const lines = changes.map(({ project, message, source }) => `- [ ] **${project.name}**: ${plain(message)} ([source](${source}))`);
  return [
    'These changed since the last check. Read the source, then update `data/catalog.json` if it matters.',
    '',
    ...lines,
  ].join('\n');
}

/** README text is someone else's: stop it from mentioning people, linking or formatting. */
function plain(text: string): string {
  const short = text.length > MAX_MESSAGE_LENGTH ? `${text.slice(0, MAX_MESSAGE_LENGTH)}…` : text;
  return short
    .replace(/https?:\/\//g, '')
    .replace(/[\\`*_{}[\]()<>#!|~]/g, '\\$&')
    .replace(/@/g, '@\u200b');
}
