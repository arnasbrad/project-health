import { readFile } from 'node:fs/promises';

/** A fact GitHub data can't show, always backed by a source. */
export interface Notice {
  kind: 'discontinued' | 'restrictive-license' | 'license-note';
  summary: string;
  source: string;
}

export interface Alternative {
  name: string;
  url: string;
  note: string;
}

export interface Project {
  id: string;
  name: string;
  /** GitHub "owner/name". */
  repo: string;
  /** Full image repositories, as produced by `imageRepository`. */
  images: string[];
  notices?: Notice[];
  alternatives?: Alternative[];
}

export class Catalog {
  readonly projects: readonly Project[];
  readonly #byImage: Map<string, Project>;

  constructor(projects: readonly Project[]) {
    this.projects = projects;
    this.#byImage = new Map(projects.flatMap((project) => project.images.map((image) => [image, project])));
  }

  findByImage(imageRepository: string): Project | undefined {
    return this.#byImage.get(imageRepository);
  }
}

export async function loadCatalog(path: URL): Promise<Catalog> {
  return new Catalog(JSON.parse(await readFile(path, 'utf8')) as Project[]);
}
