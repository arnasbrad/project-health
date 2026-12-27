/** What we observed about a project at one point in time. */
export interface ProjectSignals extends RepositorySignals, DocumentSignals {
  /** Keyed by chart name. */
  charts: Record<string, ChartSignals>;
}

export interface ChartSignals {
  latestVersion: string;
  deprecated: boolean;
}

export interface DocumentSignals {
  /** Changes when the licence terms do, but not for a new year or release. */
  licenseFingerprint: string | null;
  /** A README line that may announce the end of the project; needs a person to confirm. */
  shutdownNotice: string | null;
}

export interface RepositorySignals {
  archivedAt: string | null;
  lastCommitAt: string;
  lastReleaseAt: string | null;
  commitsLastYear: number;
  /** Commits in each of the last 24 months, oldest first. A month is a twelfth of a year, counted back from now. */
  monthlyCommits: number[];
  /** Authorship of the most recent human commits from the last year. */
  recentCommits: { sampled: number; byTopAuthor: number };
  license: string | null;
  stars: number;
}
