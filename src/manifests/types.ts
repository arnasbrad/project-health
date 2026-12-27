/** An image mentioned in a deployment file, before we know what project it is. */
export interface ImageUse {
  /** Where it was found, e.g. "storage" or "Deployment/web". */
  usedBy: string;
  image: string;
  /** The Helm chart that produced it, when the manifest says so. */
  chart?: ChartUse;
}

export interface ChartUse {
  name: string;
  version: string;
}

/** Turns one parsed YAML document into the images it deploys. */
export interface ManifestReader {
  matches(document: Record<string, unknown>): boolean;
  read(document: Record<string, unknown>): ImageUse[];
}

export class ManifestError extends Error {}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
