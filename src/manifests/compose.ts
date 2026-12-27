import { isRecord, type ManifestReader } from './types.ts';

export const composeReader: ManifestReader = {
  matches: (document) => isRecord(document.services) && !('apiVersion' in document),

  read(document) {
    return Object.entries(document.services as Record<string, unknown>).flatMap(([name, service]) => {
      // With `build`, `image` only names the user's own build output.
      if (!isRecord(service) || 'build' in service || typeof service.image !== 'string') return [];
      return [{ usedBy: name, image: service.image }];
    });
  },
};
