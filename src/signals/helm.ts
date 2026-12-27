import { parse } from 'yaml';
import type { Chart } from '../catalog/catalog.ts';
import type { ChartSignals } from './types.ts';

const TIMEOUT_MS = 40_000;

export interface HelmIndex {
  /** Versions of each chart, newest first. */
  entries: Record<string, { version: string; deprecated?: boolean }[]>;
}

/** Reads chart status from Helm repositories, downloading each index only once. */
export class HelmRepositories {
  readonly #indexes = new Map<string, Promise<HelmIndex>>();

  async fetchCharts(charts: readonly Chart[]): Promise<Record<string, ChartSignals>> {
    const entries = charts.map(async ({ name, repository }) => {
      const index = await this.#index(repository);
      return [name, toChartSignals(index, name)] as const;
    });
    return Object.fromEntries(await Promise.all(entries));
  }

  #index(repository: string): Promise<HelmIndex> {
    const index = this.#indexes.get(repository) ?? downloadIndex(repository);
    this.#indexes.set(repository, index);
    return index;
  }
}

export function toChartSignals(index: HelmIndex, name: string): ChartSignals {
  const latest = index.entries[name]?.[0];
  if (!latest) throw new Error(`Helm chart ${name} not found`);
  return { latestVersion: latest.version, deprecated: latest.deprecated ?? false };
}

async function downloadIndex(repository: string): Promise<HelmIndex> {
  const response = await fetch(`${repository}/index.yaml`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${repository} returned HTTP ${response.status}`);
  return parse(await response.text()) as HelmIndex;
}
