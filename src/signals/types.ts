/** What we observed about a project's repository at one point in time. */
export interface ProjectSignals {
  archivedAt: string | null;
  lastCommitAt: string;
  lastReleaseAt: string | null;
  commitsLastYear: number;
  /** Authorship of the most recent human commits from the last year. */
  recentCommits: { sampled: number; byTopAuthor: number };
  license: string | null;
  stars: number;
}
