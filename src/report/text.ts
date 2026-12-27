import type { CheckResult, ProjectReport } from '../check.ts';
import type { Level } from '../verdict/assess.ts';

const LABELS: Record<Level, string> = {
  dead: '🔴 DEAD',
  caution: '🟡 CAUTION',
  unknown: '⚪ UNKNOWN',
  healthy: '🟢 HEALTHY',
};
const WORST_FIRST = Object.keys(LABELS) as Level[];

export function renderText({ projects, unrecognised }: CheckResult, collectedAt: string): string {
  const sections = [...projects]
    .sort((a, b) => WORST_FIRST.indexOf(a.verdict.level) - WORST_FIRST.indexOf(b.verdict.level))
    .map(renderProject);
  if (unrecognised.length > 0) {
    sections.push(['Not in the catalogue yet:', ...unrecognised.map((image) => `  ${image}`)].join('\n'));
  }
  if (sections.length === 0) sections.push('No images found.');
  return [...sections, `Data collected ${collectedAt.slice(0, 10)}`].join('\n\n');
}

function renderProject({ project, usedBy, verdict }: ProjectReport): string {
  const lines = [`${LABELS[verdict.level]}  ${project.name}  (${usedBy.join(', ')})`];
  for (const { message, source } of verdict.findings) lines.push(`  - ${message}`, `    ${source}`);
  if (verdict.level === 'dead' || verdict.level === 'caution') {
    for (const { name, note, url } of project.alternatives ?? []) lines.push(`  → ${name}: ${note}`, `    ${url}`);
  }
  return lines.join('\n');
}
