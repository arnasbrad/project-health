import type { ProjectReport } from '../../check.ts';
import type { Chart } from '../../catalog/catalog.ts';
import type { ProjectSignals } from '../../signals/types.ts';
import { html, type Html } from '../html.ts';
import { alternativeList, findingList, LEVEL_LABEL } from '../project-view.ts';
import { reportMistakeUrl } from '../repository.ts';
import { trace } from '../trace.ts';
import { formatDate, layout, SITE_NAME } from './layout.ts';

export function projectPage({ project, signals, verdict, alternatives }: ProjectReport, collectedAt: string): string {
  const reason = verdict.findings[0]?.message;
  return layout({
    title: `Is ${project.name} still maintained? | ${SITE_NAME}`,
    description: `${project.name}: ${LEVEL_LABEL[verdict.level].toLowerCase()}.${reason ? ` ${reason}.` : ''}`,
    root: '../',
    body: html`
<header class="monitor ${verdict.level}">
  <div class="wrap">
    <nav><a href="../index.html">${SITE_NAME}</a></nav>
    <h1>Is ${project.name} still maintained?</h1>
    <p class="answer">${LEVEL_LABEL[verdict.level]}</p>
  </div>
  ${
    signals &&
    html`<figure>${trace(signals.monthlyCommits)}
    <figcaption class="wrap">The last two years of ${project.repo}, one beat for each month with commits</figcaption></figure>`
  }
</header>
<main class="wrap columns">
  <div>
    <h2>${verdict.findings.length > 0 ? 'What we found' : 'No warning signs found'}</h2>
    ${
      verdict.findings.length > 0
        ? findingList(verdict.findings)
        : html`<p>It’s still being worked on, and we know of no shutdown notice or restrictive licence.</p>`
    }
    ${alternatives.length > 0 && html`<h2>${verdict.level === 'healthy' ? 'Alternatives' : 'What to move to'}</h2>${alternativeList(alternatives)}`}
    ${signals && project.charts && html`<h2>Helm charts</h2>${chartList(project.charts, signals)}`}
  </div>
  <aside>
    ${signals && html`<h2>Activity</h2>${activity(signals)}`}
    <h2>Images we recognise</h2>
    <ul class="images">${project.images.map((image) => html`<li><code>${image}</code></li>`)}</ul>
    <p class="quiet">From <a href="https://github.com/${project.repo}">${project.repo}</a> on GitHub, checked ${formatDate(collectedAt)}</p>
    <p class="report-mistake">Something wrong here? <a href="${reportMistakeUrl(project.name)}">Report a mistake</a></p>
  </aside>
</main>`,
  });
}

function activity(signals: ProjectSignals): Html {
  const facts: [string, string][] = [
    ['Last commit', formatDate(signals.lastCommitAt)],
    ['Commits in the past year', signals.commitsLastYear.toLocaleString('en')],
    ['Latest GitHub release', signals.lastReleaseAt ? formatDate(signals.lastReleaseAt) : 'None published'],
    ['Licence on GitHub', signals.license ?? 'Not identified'],
    ['Stars', signals.stars.toLocaleString('en')],
  ];
  return html`<dl>${facts.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>`;
}

function chartList(charts: readonly Chart[], signals: ProjectSignals): Html {
  return html`<ul>${charts.map(({ name, repository, successor }) => {
    const deprecated = signals.charts[name]?.deprecated;
    return html`<li><code>${name}</code> from ${repository}: ${deprecated ? 'deprecated' : 'active'}${
      deprecated && successor && html`. Newer versions are at ${successor}`
    }</li>`;
  })}</ul>`;
}
