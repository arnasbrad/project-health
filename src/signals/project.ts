import type { Project } from '../catalog/catalog.ts';
import { fetchDocuments } from './documents.ts';
import { GitHubClient } from './github-client.ts';
import { fetchRepository } from './github.ts';
import { HelmRepositories } from './helm.ts';
import type { ProjectSignals } from './types.ts';

/** Combines every signal source into one lookup per project. */
export function createSignalFetcher(token: string, now: Date): (project: Project) => Promise<ProjectSignals> {
  const github = new GitHubClient(token);
  const helm = new HelmRepositories();
  return async ({ repo, charts = [] }) => {
    const [repository, documents, chartSignals] = await Promise.all([
      fetchRepository(github, repo, now),
      fetchDocuments(github, repo),
      helm.fetchCharts(charts),
    ]);
    return { ...repository, ...documents, charts: chartSignals };
  };
}
