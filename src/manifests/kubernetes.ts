import { isRecord, type ChartUse, type ImageUse, type ManifestReader } from './types.ts';

const CONTAINER_LISTS = new Set(['containers', 'initContainers', 'ephemeralContainers']);

/**
 * Reads plain Kubernetes manifests, including the output of `helm template` and
 * `kustomize build`. Container lists are searched for at any depth, so Pods,
 * Deployments, CronJobs and Lists need no special cases.
 */
export const kubernetesReader: ManifestReader = {
  matches: (document) => typeof document.apiVersion === 'string' && typeof document.kind === 'string',
  read: readResource,
};

function readResource(resource: Record<string, unknown>): ImageUse[] {
  if (Array.isArray(resource.items)) {
    return resource.items.filter(isRecord).flatMap(readResource);
  }
  const metadata = isRecord(resource.metadata) ? resource.metadata : {};
  const usedBy = `${resource.kind}/${metadata.name ?? 'unnamed'}`;
  const chart = readChartLabel(metadata);
  return findImages(resource).map((image) => ({ usedBy, image, ...(chart && { chart }) }));
}

/** Helm's conventional label holds name and version together, e.g. "ingress-nginx-4.15.1". */
function readChartLabel(metadata: Record<string, unknown>): ChartUse | undefined {
  const label = isRecord(metadata.labels) ? metadata.labels['helm.sh/chart'] : undefined;
  const [, name, version] = /^(.+?)-v?(\d+\.\d+\.\d+.*)$/.exec(String(label)) ?? [];
  return name && version ? { name, version } : undefined;
}

function findImages(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(findImages);
  if (!isRecord(node)) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    CONTAINER_LISTS.has(key) && Array.isArray(value)
      ? value.flatMap((container) =>
          isRecord(container) && typeof container.image === 'string' ? [container.image] : [],
        )
      : findImages(value),
  );
}
