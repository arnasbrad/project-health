import type { ProjectReport } from '../../check.ts';
import type { Level } from '../../verdict/assess.ts';
import { html, jsonScript, type Html } from '../html.ts';
import { LEVEL_LABEL, pulse } from '../verdict.ts';
import { formatDate, layout, SITE_NAME } from './layout.ts';

export function homePage(reports: readonly ProjectReport[], collectedAt: string, checkerData: unknown): string {
  return layout({
    title: SITE_NAME,
    description: 'Paste a Compose file or Kubernetes manifest to find abandoned and relicensed projects, and what to move to.',
    root: '',
    body: html`
<main>
  <header class="intro">
    <h1>${SITE_NAME}</h1>
    <p>Find out which open source projects you deploy have been abandoned or relicensed, and what to move to.</p>
  </header>
  <form id="checker">
    <label for="manifest">Paste a Compose file or Kubernetes manifest</label>
    <textarea id="manifest" rows="12" spellcheck="false" autocomplete="off" autocapitalize="off" required></textarea>
    <p class="hint">Using Helm or Kustomize? Paste the output of <code>helm template</code> or <code>kustomize build</code>. Your file is checked in this browser and never uploaded.</p>
    <div class="actions">
      <button type="submit">Check file</button>
      <button type="button" class="quiet" id="example">Use an example</button>
    </div>
  </form>
  <section id="result" aria-live="polite" hidden></section>
  <section class="directory">
    <h2>${reports.length} projects tracked</h2>
    <p>Last checked ${formatDate(collectedAt)}</p>
    <label for="filter">Find a project</label>
    <input id="filter" type="search" autocomplete="off" spellcheck="false">
    <p id="no-match" role="status" hidden>No tracked project matches that.</p>
    ${(['dead', 'caution', 'unknown', 'healthy'] as const).map((level) => directoryGroup(level, reports))}
  </section>
</main>
${jsonScript('checker-data', checkerData)}
<script src="checker.js"></script>`,
  });
}

function directoryGroup(level: Level, reports: readonly ProjectReport[]): Html | false {
  const group = reports.filter(({ verdict }) => verdict.level === level);
  return (
    group.length > 0 &&
    html`<section class="group ${level}">
      <h3>${pulse(level)}${LEVEL_LABEL[level]} <span class="count">${group.length}</span></h3>
      <ul>${group.map(({ project }) => html`<li><a href="projects/${project.id}.html">${project.name}</a></li>`)}</ul>
    </section>`
  );
}
