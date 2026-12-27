import type { Project } from '../catalog/catalog.ts';
import type { ProjectSignals } from './types.ts';

/** Kept low to stay clear of GitHub's secondary rate limits. */
const CONCURRENCY = 6;

export interface Collection {
  signals: Record<string, ProjectSignals>;
  failures: { projectId: string; reason: string }[];
}

/** Fetches signals for all projects; one failing project doesn't stop the rest. */
export async function collectSignals(
  projects: readonly Project[],
  fetchOne: (repo: string) => Promise<ProjectSignals>,
): Promise<Collection> {
  const collection: Collection = { signals: {}, failures: [] };
  const queue = [...projects];

  const worker = async () => {
    for (let project = queue.shift(); project; project = queue.shift()) {
      try {
        collection.signals[project.id] = await fetchOne(project.repo);
      } catch (error) {
        collection.failures.push({ projectId: project.id, reason: (error as Error).message });
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return collection;
}
