import type { ProjectReport } from '../check.ts';
import type { Finding, Level } from '../verdict/assess.ts';
import { html, Html } from './html.ts';

export const LEVEL_LABEL: Record<Level, string> = {
  dead: 'No longer maintained',
  caution: 'Check before relying on it',
  unknown: 'Not checked yet',
  healthy: 'Looks healthy',
};

/** The heart-monitor trace shown beside every verdict. */
const TRACES: Record<Level, string> = {
  dead: 'M0 12H64',
  caution: 'M0 12H24L28 7L32 16L35 12H64',
  unknown: 'M0 12H8M16 12H24M32 12H40M48 12H56',
  healthy: 'M0 12H8L12 2L17 22L21 12H36L40 2L45 22L49 12H64',
};

export function pulse(level: Level): Html {
  return new Html(`<svg class="pulse" viewBox="0 0 64 24" aria-hidden="true"><path d="${TRACES[level]}"/></svg>`);
}

export function statusLine(level: Level): Html {
  return html`<p class="status ${level}">${pulse(level)}${LEVEL_LABEL[level]}</p>`;
}

export function findingList(findings: readonly Finding[]): Html | false {
  return (
    findings.length > 0 &&
    html`<ul class="findings">${findings.map(
      ({ message, source }) => html`<li>${message} <a href="${source}">Source</a></li>`,
    )}</ul>`
  );
}

export function alternativeList(alternatives: ProjectReport['alternatives']): Html {
  return html`<ul class="alternatives">${alternatives.map(
    ({ name, note, url, level }) => html`<li><a href="${url}">${name}</a>: ${note}${
      (level === 'dead' || level === 'caution') && html` <span class="tag ${level}">${LEVEL_LABEL[level]}</span>`
    }</li>`,
  )}</ul>`;
}
