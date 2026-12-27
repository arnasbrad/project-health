import type { CheckResult } from '../check.ts';
import type { Level } from '../verdict/assess.ts';

const LABELS: Record<Level, string> = {
  dead: '🔴 DEAD',
  caution: '🟡 CAUTION',
  unknown: '⚪ UNKNOWN',
  healthy: '🟢 HEALTHY',
};

export function renderText({ projects, unrecognised }: CheckResult, collectedAt: string): string {
  const sections = projects.map(renderProject);
  if (unrecognised.length > 0) {
    sections.push(['Not in the catalogue yet:', ...unrecognised.map((image) => `  ${image}`)].join('\n'));
  }
  if (sections.length === 0) sections.push('No images found.');
  return [...sections, `Data collected ${collectedAt.slice(0, 10)}`].join('\n\n');
}

function renderProject({ project, usedBy, verdict, alternatives }: CheckResult['projects'][number]): string {
  const lines = [`${LABELS[verdict.level]}  ${project.name}  (${usedBy.join(', ')})`];
  for (const { message, source } of verdict.findings) lines.push(`  - ${message}`, `    ${source}`);
  if (verdict.level === 'dead' || verdict.level === 'caution') {
    for (const { name, note, url, level } of alternatives) {
      const warning = level === 'dead' || level === 'caution' ? ` [${LABELS[level]}]` : '';
      lines.push(`  → ${name}${warning}: ${note}`, `    ${url}`);
    }
  }
  return lines.join('\n');
}
