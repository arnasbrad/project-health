import type { Project } from '../catalog/catalog.ts';
import { fetchRepository } from './github.ts';
import { HelmRepositories } from './helm.ts';
import type { ProjectSignals } from './types.ts';

/** Combines every signal source into one lookup per project. */
export function createSignalFetcher(token: string, now: Date): (project: Project) => Promise<ProjectSignals> {
  const helm = new HelmRepositories();
  return async ({ repo, charts = [] }) => {
    const [repository, chartSignals] = await Promise.all([fetchRepository(repo, token, now), helm.fetchCharts(charts)]);
    return { ...repository, charts: chartSignals };
  };
}
