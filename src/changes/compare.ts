import type { Catalog, Project } from '../catalog/catalog.ts';
import type { ProjectSignals } from '../signals/types.ts';
import type { Snapshot } from '../snapshots/store.ts';
import { assess } from '../verdict/assess.ts';

export interface Change {
  project: Project;
  message: string;
  source: string;
}

/**
 * Finds what a person should look at between two snapshots. These are leads, not
 * verdicts: a reworded README or licence only counts once someone has read it.
 */
export function compareSnapshots(catalog: Catalog, before: Snapshot, after: Snapshot): Change[] {
  return catalog.projects.flatMap((project) => {
    const [old, current] = [before.signals[project.id], after.signals[project.id]];
    if (!old || !current) return [];
    return [
      ...compareVerdict(project, old, before.collectedAt, current, after.collectedAt),
      ...compareLicense(project, old, current),
      ...compareNotice(project, old, current),
      ...compareCharts(project, old, current),
    ];
  });
}

function compareVerdict(project: Project, old: ProjectSignals, oldAt: string, current: ProjectSignals, currentAt: string): Change[] {
  const from = assess(project, old, new Date(oldAt)).level;
  const to = assess(project, current, new Date(currentAt)).level;
  return from === to ? [] : [{ project, message: `Verdict changed from ${from} to ${to}`, source: repoUrl(project) }];
}

function compareLicense(project: Project, old: ProjectSignals, current: ProjectSignals): Change[] {
  if (old.license === current.license && old.licenseFingerprint === current.licenseFingerprint) return [];
  const message =
    old.license === current.license
      ? 'Licence text changed'
      : `Licence changed from ${old.license ?? 'unidentified'} to ${current.license ?? 'unidentified'}`;
  return [{ project, message, source: repoUrl(project) }];
}

function compareNotice(project: Project, old: ProjectSignals, current: ProjectSignals): Change[] {
  if (!current.shutdownNotice || old.shutdownNotice === current.shutdownNotice) return [];
  return [{ project, message: `README may announce a shutdown: "${current.shutdownNotice}"`, source: repoUrl(project) }];
}

function compareCharts(project: Project, old: ProjectSignals, current: ProjectSignals): Change[] {
  return (project.charts ?? [])
    .filter(({ name }) => old.charts[name]?.deprecated === false && current.charts[name]?.deprecated)
    .map(({ name, repository }) => ({ project, message: `Helm chart ${name} is now deprecated`, source: repository }));
}

const repoUrl = (project: Project) => `https://github.com/${project.repo}`;
