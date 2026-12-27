import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import type { ProjectSignals } from '../signals/types.ts';

export interface Snapshot {
  collectedAt: string;
  signals: Record<string, ProjectSignals>;
}

/** One JSON file per day, so project history builds up over time. */
export class SnapshotStore {
  readonly #directory: URL;

  constructor(directory: URL) {
    this.#directory = directory;
  }

  async save(snapshot: Snapshot): Promise<string> {
    const ids = Object.keys(snapshot.signals).sort();
    const signals = Object.fromEntries(ids.map((id) => [id, snapshot.signals[id]]));
    const file = `${snapshot.collectedAt.slice(0, 10)}.json`;
    await writeFile(new URL(file, await this.#ensureDirectory()), `${JSON.stringify({ ...snapshot, signals }, null, 2)}\n`);
    return file;
  }

  async latest(): Promise<Snapshot | null> {
    return (await this.newest(1))[0] ?? null;
  }

  /** The most recent snapshots, newest first. */
  async newest(count: number): Promise<Snapshot[]> {
    const directory = await this.#ensureDirectory();
    const files = (await readdir(directory)).filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file));
    const newest = files.sort().reverse().slice(0, count);
    return Promise.all(newest.map(async (file) => JSON.parse(await readFile(new URL(file, directory), 'utf8')) as Snapshot));
  }

  async #ensureDirectory(): Promise<URL> {
    await mkdir(this.#directory, { recursive: true });
    return this.#directory;
  }
}
