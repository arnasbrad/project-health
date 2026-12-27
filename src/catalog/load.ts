import { readFile } from 'node:fs/promises';
import { Catalog, type Project } from './catalog.ts';

export async function loadCatalog(path: URL): Promise<Catalog> {
  return new Catalog(JSON.parse(await readFile(path, 'utf8')) as Project[]);
}
