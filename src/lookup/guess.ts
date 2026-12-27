import { imageRepository } from '../images/reference.ts';

/** Registries whose image names usually mirror GitHub's "owner/name". */
const REGISTRIES = new Set(['docker.io', 'ghcr.io']);
const NAME = /^\w[\w.-]*$/;

/**
 * Guesses the GitHub repository behind an image from its name alone. Returns null when the
 * name gives no lead, which also keeps names on other registries out of any lookup.
 */
export function guessRepository(image: string): string | null {
  const [registry = '', owner = '', name = ''] = imageRepository(image)?.split('/') ?? [];
  if (!REGISTRIES.has(registry) || owner === 'library' || !NAME.test(owner) || !NAME.test(name)) return null;
  return `${owner}/${name}`;
}
