import type { CheckResult } from '../check.ts';
import type { Level } from '../verdict/assess.ts';
import { html, type Html } from './html.ts';
import { alternativeList, findingList, statusLine } from './verdict.ts';

/** What someone sees after checking their file. Runs in the browser. */
export function renderResult({ projects, unrecognised }: CheckResult): Html {
  return html`
    <h2 tabindex="-1">${summary(projects.map(({ verdict }) => verdict.level))}</h2>
    ${projects.map(
      ({ project, usedBy, verdict, alternatives }) => html`<article class="report ${verdict.level}">
        <h3><a href="projects/${project.id}.html">${project.name}</a></h3>
        ${statusLine(verdict.level)}
        <p class="used">Used by ${usedBy.join(', ')}</p>
        ${findingList(verdict.findings)}
        ${verdict.level !== 'healthy' && alternatives.length > 0 && html`<h4>Alternatives</h4>${alternativeList(alternatives)}`}
      </article>`,
    )}
    ${
      unrecognised.length > 0 &&
      html`<section class="unrecognised">
        <h3>Not covered yet</h3>
        <p>We don’t track these images, so this says nothing about their health.</p>
        <ul>${unrecognised.map((image) => html`<li><code>${image}</code></li>`)}</ul>
      </section>`
    }`;
}

function summary(levels: Level[]): string {
  if (levels.length === 0) return 'No projects we track in this file';
  const count = (level: Level) => levels.filter((candidate) => candidate === level).length;
  const parts = [
    count('dead') > 0 && `${count('dead')} no longer maintained`,
    count('caution') > 0 && `${count('caution')} to check`,
    count('healthy') > 0 && `${count('healthy')} healthy`,
    count('unknown') > 0 && `${count('unknown')} not checked yet`,
  ];
  return parts.filter(Boolean).join(', ');
}
