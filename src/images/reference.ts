const DOCKER_HUB = 'docker.io';
const DOCKER_HUB_ALIASES = new Set([DOCKER_HUB, 'index.docker.io', 'registry-1.docker.io', 'registry.hub.docker.com']);

/**
 * Reduces an image reference to its full repository name, without tag or digest:
 * "postgres:16" becomes "docker.io/library/postgres". Returns null when the name
 * depends on a variable we can't resolve.
 */
export function imageRepository(reference: string): string | null {
  const name = applyDefaults(reference.trim())
    .replace(/@.*$/, '')
    .replace(/:[^/]*$/, '');
  if (name === '' || name.includes('$')) return null;

  const segments = name.split('/');
  const first = segments[0] ?? '';
  const hasRegistry = segments.length > 1 && (/[.:]/.test(first) || first === 'localhost');
  if (hasRegistry && !DOCKER_HUB_ALIASES.has(first)) return name;

  const path = hasRegistry ? segments.slice(1) : segments;
  return [DOCKER_HUB, ...(path.length === 1 ? ['library'] : []), ...path].join('/');
}

/** Fills in Compose variables that carry a default, e.g. "${TAG:-latest}". */
function applyDefaults(reference: string): string {
  return reference.replace(/\$\{\w+:?-([^{}]*)\}/g, '$1');
}
