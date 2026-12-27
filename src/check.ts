import type { Alternative, Catalog, Project } from './catalog/catalog.ts';
import { imageRepository } from './images/reference.ts';
import { readManifest } from './manifests/index.ts';
import type { ChartUse } from './manifests/types.ts';
import type { ProjectSignals } from './signals/types.ts';
import type { Snapshot } from './snapshots/store.ts';
import { assess, type Level, type Verdict } from './verdict/assess.ts';

export interface AlternativeReport extends Alternative {
  /** Missing when the alternative isn't in the catalogue. */
  level?: Level;
}

export interface ProjectReport {
  project: Project;
  /** Missing until data has been collected for a new project. */
  signals?: ProjectSignals;
  verdict: Verdict;
  alternatives: AlternativeReport[];
}

export interface CheckResult {
  projects: (ProjectReport & { usedBy: string[] })[];
  /** Images we have no catalogue entry for, or whose name we couldn't resolve. */
  unrecognised: string[];
}

interface Usage {
  usedBy: Set<string>;
  charts: Map<string, ChartUse>;
}

/** Everything we know about one project, optionally in light of how it was deployed. */
export function reportProject(
  project: Project,
  catalog: Catalog,
  snapshot: Snapshot,
  now: Date,
  chartsUsed: readonly ChartUse[] = [],
): ProjectReport {
  const alternatives = (project.alternatives ?? []).map((alternative) => {
    const known = alternative.projectId ? catalog.findById(alternative.projectId) : undefined;
    return known ? { ...alternative, level: assess(known, snapshot.signals[known.id], now).level } : alternative;
  });
  const signals = snapshot.signals[project.id];
  return { project, ...(signals && { signals }), verdict: assess(project, signals, now, chartsUsed), alternatives };
}

export function checkManifest(text: string, catalog: Catalog, snapshot: Snapshot, now: Date): CheckResult {
  const usages = new Map<Project, Usage>();
  const unrecognised = new Set<string>();

  for (const { usedBy, image, chart } of readManifest(text)) {
    const repository = imageRepository(image);
    const project = repository === null ? undefined : catalog.findByImage(repository);
    if (!project) {
      unrecognised.add(image);
      continue;
    }
    const usage = usages.get(project) ?? { usedBy: new Set(), charts: new Map() };
    usage.usedBy.add(usedBy);
    if (chart) usage.charts.set(`${chart.name}-${chart.version}`, chart);
    usages.set(project, usage);
  }

  const projects = [...usages].map(([project, { usedBy, charts }]) => ({
    ...reportProject(project, catalog, snapshot, now, [...charts.values()]),
    usedBy: [...usedBy],
  }));
  return { projects: projects.sort((a, b) => bySeverity(a.verdict.level, b.verdict.level)), unrecognised: [...unrecognised] };
}

const WORST_FIRST: Level[] = ['dead', 'caution', 'unknown', 'healthy'];

export function bySeverity(a: Level, b: Level): number {
  return WORST_FIRST.indexOf(a) - WORST_FIRST.indexOf(b);
}
