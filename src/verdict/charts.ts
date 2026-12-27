import type { Project } from '../catalog/catalog.ts';
import type { ChartUse } from '../manifests/types.ts';
import type { ProjectSignals } from '../signals/types.ts';
import type { Finding } from './assess.ts';

/** A Helm chart can be abandoned while the software it installs is still healthy. */
export function judgeCharts(project: Project, signals: ProjectSignals, used: readonly ChartUse[]): Finding[] {
  return used.flatMap(({ name, version }) => {
    const chart = project.charts?.find((candidate) => candidate.name === name);
    const status = signals.charts[name];
    if (!chart || !status?.deprecated) return [];
    // Replacement charts often keep the name, so a newer version must come from somewhere else.
    if (compareVersions(version, status.latestVersion) > 0) return [];

    const next = chart.successor ? `; newer versions are at ${chart.successor}` : '';
    return [{ effect: 'caution', message: `Helm chart ${name} ${version} is deprecated${next}`, source: chart.repository }];
  });
}

function compareVersions(a: string, b: string): number {
  const [left, right] = [a, b].map((version) => version.split(/[-+_]/)[0]!.split('.').map(Number)) as [number[], number[]];
  const difference = left.findIndex((part, index) => part !== right[index]);
  return difference === -1 ? 0 : left[difference]! - (right[difference] ?? 0);
}
