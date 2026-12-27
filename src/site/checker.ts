import { Catalog, type Project } from '../catalog/catalog.ts';
import { checkManifest, type CheckResult } from '../check.ts';
import { lookUpRepository } from '../lookup/github.ts';
import { guessRepository } from '../lookup/guess.ts';
import { ManifestError } from '../manifests/types.ts';
import type { Snapshot } from '../snapshots/store.ts';
import { html, type Html } from './html.ts';
import { renderResult } from './result.ts';
import { lookupSection } from './unrecognised.ts';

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
  check(manifest.value);
});

element('example').addEventListener('click', () => {
  manifest.value = EXAMPLE;
  check(EXAMPLE);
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

function check(text: string): void {
  let checked: CheckResult;
  try {
    checked = checkManifest(text, catalog, snapshot, new Date());
  } catch (error) {
    if (!(error instanceof ManifestError)) throw error;
    show(html`<h2 tabindex="-1">We couldn’t read that file</h2><p>${error.message}</p>`);
    return;
  }
  show(renderResult(checked));
  document.getElementById('look-up')?.addEventListener('click', (event) => {
    void lookUp(checked.unrecognised, event.currentTarget as HTMLButtonElement);
  });
}

async function lookUp(images: readonly string[], button: HTMLButtonElement): Promise<void> {
  const section = button.closest('section')!;
  button.disabled = true;
  button.textContent = 'Looking them up…';
  const repos = new Set(images.map(guessRepository).filter((repo) => repo !== null));
  const lookups = await Promise.all([...repos].map(async (repo) => [repo, await lookUpRepository(repo)] as const));
  section.innerHTML = lookupSection(images, new Map(lookups), new Date()).markup;
}

function show(content: Html): void {
  result.innerHTML = content.markup;
  result.hidden = false;
  result.querySelector('h2')?.focus();
}
