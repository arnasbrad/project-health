import type { AlternativeReport, ProjectReport } from '../check.ts';
import type { Finding, Level } from '../verdict/assess.ts';
import { html, type Html } from './html.ts';
import { trace } from './trace.ts';

export const LEVEL_LABEL: Record<Level, string> = {
  dead: 'No longer maintained',
  caution: 'Check before relying on it',
  unknown: 'Not checked yet',
  healthy: 'Looks healthy',
};

export function findingList(findings: readonly Finding[]): Html {
  return html`<ul class="findings">${findings.map(
    ({ message, source }) => html`<li>${message} <a href="${source}">Source</a></li>`,
  )}</ul>`;
}

export function alternativeList(alternatives: readonly AlternativeReport[]): Html {
  return html`<ul class="alternatives">${alternatives.map(
    ({ name, note, url, level }) => html`<li>
      <a href="${url}">${name}</a>
      <span>${note}</span>
      ${isTroubled(level) && html`<span class="status ${level}">${LEVEL_LABEL[level!]}</span>`}
    </li>`,
  )}</ul>`;
}

/** A line in the directory: the name, its pulse, what happened and where to go. */
export function directoryRow({ project, signals, verdict, alternatives }: ProjectReport): Html {
  const next = alternatives.filter(({ level }) => !isTroubled(level));
  return html`<li class="row ${verdict.level}">
    <a class="name" href="projects/${project.id}.html">${project.name}</a>
    ${signals && trace(signals.monthlyCommits)}
    <p>${verdict.findings.find(({ effect }) => effect !== 'note')?.message}${
      next.length > 0 && html`<span class="next">${verdict.level === 'dead' ? 'Move to' : 'Consider'} ${joinLinks(next)}</span>`
    }</p>
  </li>`;
}

function joinLinks(alternatives: readonly AlternativeReport[]): Html[] {
  return alternatives.map(({ name, url }, index) => {
    const separator = index === 0 ? '' : index === alternatives.length - 1 ? ' or ' : ', ';
    return html`${separator}<a href="${url}">${name}</a>`;
  });
}

function isTroubled(level: Level | undefined): boolean {
  return level === 'dead' || level === 'caution';
}
