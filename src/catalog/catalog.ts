/** A fact GitHub data can't show, always backed by a source. */
export interface Notice {
  /** "moved" means work continues elsewhere, so an archived repository isn't the end. */
  kind: 'discontinued' | 'limited-maintenance' | 'moved' | 'restrictive-license' | 'license-note';
  summary: string;
  source: string;
}

export interface Alternative {
  name: string;
  url: string;
  note: string;
  /** Set when the alternative is in the catalogue too, so we can judge it as well. */
  projectId?: string;
}

export interface Chart {
  name: string;
  /** Helm repository URL, without "index.yaml". */
  repository: string;
  /** Where newer versions are published, if this chart was replaced. */
  successor?: string;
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
  charts?: Chart[];
}

export class Catalog {
  readonly projects: readonly Project[];
  readonly #byId: Map<string, Project>;
  readonly #byImage: Map<string, Project>;

  constructor(projects: readonly Project[]) {
    this.projects = projects;
    this.#byId = new Map(projects.map((project) => [project.id, project]));
    this.#byImage = new Map(projects.flatMap((project) => project.images.map((image) => [image, project])));
  }

  findById(id: string): Project | undefined {
    return this.#byId.get(id);
  }

  findByImage(imageRepository: string): Project | undefined {
    return this.#byImage.get(imageRepository);
  }
}
