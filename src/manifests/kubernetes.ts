import { isRecord, type ImageUse, type ManifestReader } from './types.ts';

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
  return findImages(resource).map((image) => ({ usedBy, image }));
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
