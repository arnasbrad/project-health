import type { Catalog, Project } from './catalog/catalog.ts';
import { imageRepository } from './images/reference.ts';
import { readManifest } from './manifests/index.ts';
import type { Snapshot } from './snapshots/store.ts';
import { assess, type Verdict } from './verdict/assess.ts';

export interface ProjectReport {
  project: Project;
  usedBy: string[];
  verdict: Verdict;
}

export interface CheckResult {
  projects: ProjectReport[];
  /** Images we have no catalogue entry for, or whose name we couldn't resolve. */
  unrecognised: string[];
}

export function checkManifest(text: string, catalog: Catalog, snapshot: Snapshot, now: Date): CheckResult {
  const usedByProject = new Map<Project, Set<string>>();
  const unrecognised = new Set<string>();

  for (const { usedBy, image } of readManifest(text)) {
    const repository = imageRepository(image);
    const project = repository === null ? undefined : catalog.findByImage(repository);
    if (!project) {
      unrecognised.add(image);
      continue;
    }
    usedByProject.set(project, (usedByProject.get(project) ?? new Set()).add(usedBy));
  }

  const projects = [...usedByProject].map(([project, usedBy]) => ({
    project,
    usedBy: [...usedBy],
    verdict: assess(project, snapshot.signals[project.id], now),
  }));
  return { projects, unrecognised: [...unrecognised] };
}
