import { readFile } from 'node:fs/promises';
import { text } from 'node:stream/consumers';
import { loadCatalog } from './catalog/load.ts';
import { compareSnapshots } from './changes/compare.ts';
import { checkManifest } from './check.ts';
import { renderChanges } from './report/changes.ts';
import { renderText } from './report/text.ts';
import { collectSignals } from './signals/collect.ts';
import { createSignalFetcher } from './signals/project.ts';
import { SnapshotStore } from './snapshots/store.ts';

const USAGE = `Usage:
  check <file>   Check a Compose file or Kubernetes manifest ("-" reads stdin)
  collect        Save today's GitHub data for every project (needs GITHUB_TOKEN)
  changes        List what changed between the last two snapshots, as Markdown`;

const catalogPath = new URL('../data/catalog.json', import.meta.url);
const snapshots = new SnapshotStore(new URL('../data/snapshots/', import.meta.url));

/** Exits 1 when something is dead, so CI can fail on it. */
async function check(path: string): Promise<number> {
  const manifest = path === '-' ? await text(process.stdin) : await readFile(path, 'utf8');
  const snapshot = await snapshots.latest();
  if (!snapshot) throw new Error('No data yet. Run `collect` first.');

  const result = checkManifest(manifest, await loadCatalog(catalogPath), snapshot, new Date());
  console.log(renderText(result, snapshot.collectedAt));
  return result.projects.some(({ verdict }) => verdict.level === 'dead') ? 1 : 0;
}

async function collect(): Promise<number> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Set GITHUB_TOKEN to collect data.');

  const now = new Date();
  const { projects } = await loadCatalog(catalogPath);
  const { signals, failures } = await collectSignals(projects, createSignalFetcher(token, now));
  for (const { projectId, reason } of failures) console.error(`${projectId}: ${reason}`);

  const collected = Object.keys(signals).length;
  if (collected === 0) throw new Error('Nothing could be collected, so no snapshot was saved.');
  const file = await snapshots.save({ collectedAt: now.toISOString(), signals });
  console.log(`Saved ${collected} of ${projects.length} projects to data/snapshots/${file}`);
  return failures.length > 0 ? 1 : 0;
}

/** Prints nothing when there is nothing to review. */
async function changes(): Promise<number> {
  const [after, before] = await snapshots.newest(2);
  if (!after || !before) return 0;
  const found = compareSnapshots(await loadCatalog(catalogPath), before, after);
  if (found.length > 0) console.log(renderChanges(found));
  return 0;
}

async function main([command, argument]: string[]): Promise<number> {
  if (command === 'check' && argument) return check(argument);
  if (command === 'collect') return collect();
  if (command === 'changes') return changes();
  console.error(USAGE);
  return 2;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 2;
}
