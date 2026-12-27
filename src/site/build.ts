import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { loadCatalog } from '../catalog/load.ts';
import { reportProject } from '../check.ts';
import { SnapshotStore } from '../snapshots/store.ts';
import type { CheckerData } from './checker.ts';
import { notFoundPage } from './pages/not-found.ts';
import { homePage } from './pages/home.ts';
import { projectPage } from './pages/project.ts';

const font = new URL(import.meta.resolve('@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2'));
const fontLicense = new URL(import.meta.resolve('@fontsource-variable/archivo/LICENSE'));
const output = new URL('../../dist/', import.meta.url);

const catalog = await loadCatalog(new URL('../../data/catalog.json', import.meta.url));
const snapshot = await new SnapshotStore(new URL('../../data/snapshots/', import.meta.url)).latest();
if (!snapshot) throw new Error('No data yet. Run `collect` first.');

const now = new Date();
const reports = catalog.projects
  .map((project) => reportProject(project, catalog, snapshot, now))
  .sort((a, b) => a.project.name.localeCompare(b.project.name, 'en'));
const checkerData: CheckerData = { projects: [...catalog.projects], snapshot };

await rm(output, { recursive: true, force: true });
await mkdir(new URL('projects/', output), { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', output), homePage(reports, snapshot.collectedAt, checkerData)),
  ...reports.map((report) => {
    const { id } = report.project;
    return writeFile(new URL(`projects/${id}.html`, output), projectPage(report, snapshot.collectedAt));
  }),
  writeFile(new URL('404.html', output), notFoundPage()),
  copyFile(new URL('style.css', import.meta.url), new URL('style.css', output)),
  copyFile(new URL('icon.svg', import.meta.url), new URL('icon.svg', output)),
  copyFile(font, new URL('archivo.woff2', output)),
  copyFile(fontLicense, new URL('archivo-license.txt', output)),
  build({
    entryPoints: [fileURLToPath(new URL('checker.ts', import.meta.url))],
    outfile: fileURLToPath(new URL('checker.js', output)),
    bundle: true,
    minify: true,
    target: 'es2022',
  }),
]);
console.log(`Built ${reports.length + 1} pages in dist/`);
