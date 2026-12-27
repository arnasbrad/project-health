import { parseAllDocuments } from 'yaml';
import { composeReader } from './compose.ts';
import { kubernetesReader } from './kubernetes.ts';
import { isRecord, ManifestError, type ImageUse, type ManifestReader } from './types.ts';

const READERS: ManifestReader[] = [composeReader, kubernetesReader];

/** Finds every image deployed by a Compose file or a stream of Kubernetes manifests. */
export function readManifest(text: string): ImageUse[] {
  const documents = parseYaml(text);
  if (documents.length === 0) throw new ManifestError('The file is empty.');

  return documents.flatMap((document) => {
    rejectUnrendered(document);
    const reader = READERS.find((candidate) => candidate.matches(document));
    if (!reader) throw new ManifestError('This is neither a Compose file nor a Kubernetes manifest.');
    return reader.read(document);
  });
}

function parseYaml(text: string): Record<string, unknown>[] {
  return [...parseAllDocuments(text, { merge: true })].flatMap((document) => {
    const error = document.errors[0];
    if (error) throw new ManifestError(explainSyntaxError(text, error.message));
    const value: unknown = document.toJS();
    if (value === null) return [];
    if (!isRecord(value)) throw new ManifestError('Expected a YAML mapping.');
    return [value];
  });
}

/** Rendered manifests can contain "{{" in their data, so it only matters once parsing has failed. */
function explainSyntaxError(text: string, message: string): string {
  return text.includes('{{')
    ? 'This looks like an unrendered Helm template. Pipe in the output of `helm template <chart>`.'
    : `Invalid YAML: ${message}`;
}

function rejectUnrendered(document: Record<string, unknown>): void {
  if (document.kind === 'Kustomization' || (!('kind' in document) && Array.isArray(document.resources))) {
    throw new ManifestError('This is a Kustomize config. Pipe in the output of `kustomize build <dir>`.');
  }
  if ('apiVersion' in document && 'version' in document && !('kind' in document)) {
    throw new ManifestError('This is a Helm Chart.yaml. Pipe in the output of `helm template <chart>`.');
  }
}
