import { Catalog, type Project } from '../catalog/catalog.ts';
import { checkManifest } from '../check.ts';
import { ManifestError } from '../manifests/types.ts';
import type { Snapshot } from '../snapshots/store.ts';
import { html, type Html } from './html.ts';
import { renderResult } from './result.ts';

export interface CheckerData {
  projects: Project[];
  snapshot: Snapshot;
}

const EXAMPLE = `services:
  storage:
    image: minio/minio:latest
  tables:
    image: nocodb/nocodb:latest
  database:
    image: postgres:17
  mail:
    image: mailhog/mailhog
`;

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const manifest = element<HTMLTextAreaElement>('manifest');
const result = element('result');
const { projects, snapshot } = JSON.parse(element('checker-data').textContent!) as CheckerData;
const catalog = new Catalog(projects);

element<HTMLFormElement>('checker').addEventListener('submit', (event) => {
  event.preventDefault();
  show(check(manifest.value));
});

element('example').addEventListener('click', () => {
  manifest.value = EXAMPLE;
  show(check(EXAMPLE));
});

element('filter').addEventListener('input', (event) => {
  filterDirectory((event.target as HTMLInputElement).value);
});

function filterDirectory(query: string): void {
  const wanted = query.trim().toLowerCase();
  const groups = [...document.querySelectorAll<HTMLDetailsElement>('.group')];
  for (const [index, group] of groups.entries()) {
    const entries = [...group.querySelectorAll('li')];
    for (const entry of entries) entry.hidden = !entry.querySelector('a')!.textContent!.toLowerCase().includes(wanted);
    group.hidden = entries.every((entry) => entry.hidden);
    group.open = wanted !== '' || index === 0;
  }
  element('no-match').hidden = groups.some((group) => !group.hidden);
}

function check(text: string): Html {
  try {
    return renderResult(checkManifest(text, catalog, snapshot, new Date()));
  } catch (error) {
    if (!(error instanceof ManifestError)) throw error;
    return html`<h2 tabindex="-1">We couldn’t read that file</h2><p>${error.message}</p>`;
  }
}

function show(content: Html): void {
  result.innerHTML = content.markup;
  result.hidden = false;
  result.querySelector('h2')?.focus();
}
