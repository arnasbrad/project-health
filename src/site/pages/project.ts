import type { ProjectReport } from '../../check.ts';
import type { ProjectSignals } from '../../signals/types.ts';
import { html, type Html } from '../html.ts';
import { alternativeList, findingList, LEVEL_LABEL, statusLine } from '../verdict.ts';
import { formatDate, layout, SITE_NAME } from './layout.ts';

export function projectPage(report: ProjectReport, signals: ProjectSignals | undefined, collectedAt: string): string {
  const { project, verdict, alternatives } = report;
  const reason = verdict.findings[0]?.message;
  return layout({
    title: `Is ${project.name} still maintained? | ${SITE_NAME}`,
    description: `${project.name}: ${LEVEL_LABEL[verdict.level].toLowerCase()}.${reason ? ` ${reason}.` : ''}`,
    root: '../',
    body: html`
<main>
  <nav><a href="../index.html">${SITE_NAME}</a></nav>
  <article>
    <h1>Is ${project.name} still maintained?</h1>
    ${statusLine(verdict.level)}
    ${findingList(verdict.findings)}
    ${alternatives.length > 0 && html`<h2>Alternatives</h2>${alternativeList(alternatives)}`}
    ${signals && html`<h2>Activity</h2>${activity(signals)}`}
    ${signals && project.charts && html`<h2>Helm charts</h2>${chartList(project.charts, signals)}`}
    <h2>Images we recognise</h2>
    <ul>${project.images.map((image) => html`<li><code>${image}</code></li>`)}</ul>
    <p class="hint">From <a href="https://github.com/${project.repo}">${project.repo}</a> on GitHub, checked ${formatDate(collectedAt)}.</p>
  </article>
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

function chartList(charts: NonNullable<ProjectReport['project']['charts']>, signals: ProjectSignals): Html {
  return html`<ul>${charts.map(({ name, repository, successor }) => {
    const deprecated = signals.charts[name]?.deprecated;
    return html`<li><code>${name}</code> from ${repository}: ${deprecated ? 'deprecated' : 'active'}${
      deprecated && successor && html`. Newer versions are at ${successor}`
    }</li>`;
  })}</ul>`;
}
