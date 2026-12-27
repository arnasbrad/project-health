import type { ProjectReport } from '../../check.ts';
import type { Level } from '../../verdict/assess.ts';
import { html, jsonScript, type Html } from '../html.ts';
import { directoryRow, LEVEL_LABEL } from '../project-view.ts';
import { trace } from '../trace.ts';
import { formatDate, layout, SITE_NAME } from './layout.ts';

export function homePage(reports: readonly ProjectReport[], collectedAt: string, checkerData: unknown): string {
  const example = pickExample(reports);
  return layout({
    title: SITE_NAME,
    description: 'Paste a Compose file or Kubernetes manifest to find abandoned and relicensed projects, and what to move to.',
    root: '',
    body: html`
<header class="monitor">
  <div class="wrap">
    <h1>${SITE_NAME}</h1>
    <p class="lead">Check the open source projects you deploy. See which have been abandoned or relicensed, and what to move to.</p>
  </div>
  ${
    example?.signals &&
    html`<figure>${trace(example.signals.monthlyCommits)}
    <figcaption class="wrap">The last two years of <a href="projects/${example.project.id}.html">${example.project.name}</a>, one beat for each month with commits</figcaption></figure>`
  }
</header>
<main class="wrap">
  <form id="checker">
    <label for="manifest">Paste a Compose file or Kubernetes manifest</label>
    <textarea id="manifest" rows="9" spellcheck="false" autocomplete="off" autocapitalize="off" required></textarea>
    <div class="actions">
      <button type="submit">Check file</button>
      <button type="button" class="secondary" id="example">Try an example</button>
      <p class="quiet">Your file is checked in this browser and never uploaded. For Helm or Kustomize, paste the output of <code>helm template</code> or <code>kustomize build</code>.</p>
    </div>
  </form>
  <section id="result" aria-live="polite" hidden></section>
  <section class="directory">
    <div class="directory-head">
      <div>
        <h2>${reports.length} projects tracked</h2>
        <p class="quiet">Last checked ${formatDate(collectedAt)}. Each pulse is two years of commits to the project’s GitHub repository, which it may share with others.</p>
      </div>
      <div>
        <label for="filter">Find a project</label>
        <input id="filter" type="search" autocomplete="off" spellcheck="false">
      </div>
    </div>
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
  const needsAttention = level === 'dead' || level === 'caution';
  return (
    group.length > 0 &&
    html`<details class="group"${level === 'dead' && html` open`}>
      <summary><h3>${LEVEL_LABEL[level]}</h3> <span class="quiet">${group.length}</span></summary>
      ${
        needsAttention
          ? html`<ul class="rows">${group.toSorted(byStars).map(directoryRow)}</ul>`
          : html`<ul class="names">${group.map(
              ({ project }) => html`<li><a href="projects/${project.id}.html">${project.name}</a></li>`,
            )}</ul>`
      }
    </details>`
  );
}

/** The best-known project whose pulse visibly stops. */
function pickExample(reports: readonly ProjectReport[]): ProjectReport | undefined {
  return reports.toSorted(byStars).find(({ verdict, signals }) => {
    const months = signals?.monthlyCommits ?? [];
    return verdict.level === 'dead' && months.slice(0, 6).every((commits) => commits > 0) && months.at(-1) === 0;
  });
}

const byStars = (a: ProjectReport, b: ProjectReport) => (b.signals?.stars ?? 0) - (a.signals?.stars ?? 0);
