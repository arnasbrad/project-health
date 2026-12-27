import type { CheckResult } from '../check.ts';
import type { Level } from '../verdict/assess.ts';
import { html, type Html } from './html.ts';
import { alternativeList, findingList, LEVEL_LABEL } from './project-view.ts';
import { trace } from './trace.ts';

/** What someone sees after checking their file. Runs in the browser. */
export function renderResult({ projects, unrecognised }: CheckResult): Html {
  return html`
    <h2 tabindex="-1">${summary(projects.map(({ verdict }) => verdict.level))}</h2>
    ${projects.map(
      ({ project, signals, usedBy, verdict, alternatives }) => html`<article class="report ${verdict.level}">
        <header>
          <h3><a href="projects/${project.id}.html">${project.name}</a></h3>
          <p class="status ${verdict.level}">${LEVEL_LABEL[verdict.level]}</p>
          <p class="quiet">Used by ${usedBy.join(', ')}</p>
          ${signals && trace(signals.monthlyCommits)}
        </header>
        <div>
          ${verdict.findings.length > 0 && findingList(verdict.findings)}
          ${verdict.level !== 'healthy' && alternatives.length > 0 && html`<h4>What to move to</h4>${alternativeList(alternatives)}`}
        </div>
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
