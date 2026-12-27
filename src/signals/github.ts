import type { GitHubClient } from './github-client.ts';
import { DOCUMENT_FIELDS, toDocumentSignals, type DocumentsResponse } from './documents.ts';
import type { DocumentSignals, RepositorySignals } from './types.ts';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const QUERY = `query($owner: String!, $name: String!, $since: GitTimestamp!) {
  repository(owner: $owner, name: $name) {
    archivedAt
    stargazerCount
    licenseInfo { spdxId }
    ${DOCUMENT_FIELDS}
    releases(first: 1, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { publishedAt } }
    defaultBranchRef { target { ... on Commit {
      committedDate
      history(since: $since, first: 100) {
        totalCount
        nodes { author { email name user { login } } }
      }
    } } }
  }
}`;

interface CommitAuthor {
  email: string | null;
  name: string | null;
  user: { login: string } | null;
}

export interface RepositoryResponse {
  archivedAt: string | null;
  stargazerCount: number;
  licenseInfo: { spdxId: string | null } | null;
  releases: { nodes: { publishedAt: string | null }[] };
  defaultBranchRef: {
    target: { committedDate: string; history: { totalCount: number; nodes: { author: CommitAuthor | null }[] } };
  } | null;
}

export async function fetchRepository(client: GitHubClient, repo: string, now: Date): Promise<RepositorySignals & DocumentSignals> {
  const [owner, name] = repo.split('/');
  const since = new Date(now.getTime() - YEAR_MS).toISOString();
  const { repository } = await client.graphql<{ repository: (RepositoryResponse & DocumentsResponse) | null }>(QUERY, { owner, name, since });
  if (!repository) throw new Error('Repository not found');
  return { ...toRepositorySignals(repository), ...toDocumentSignals(repository) };
}

export function toRepositorySignals(repository: RepositoryResponse): RepositorySignals {
  const head = repository.defaultBranchRef?.target;
  if (!head) throw new Error('Repository has no commits');

  const commitsByAuthor = new Map<string, number>();
  for (const { author } of head.history.nodes) {
    if (!author || isBot(author)) continue;
    const key = author.user?.login ?? author.email ?? author.name ?? 'unknown';
    commitsByAuthor.set(key, (commitsByAuthor.get(key) ?? 0) + 1);
  }
  const counts = [...commitsByAuthor.values()];
  const license = repository.licenseInfo?.spdxId ?? null;

  return {
    archivedAt: repository.archivedAt,
    lastCommitAt: head.committedDate,
    lastReleaseAt: repository.releases.nodes[0]?.publishedAt ?? null,
    commitsLastYear: head.history.totalCount,
    recentCommits: { sampled: counts.reduce((sum, count) => sum + count, 0), byTopAuthor: Math.max(0, ...counts) },
    // GitHub reports NOASSERTION when it can't identify the licence.
    license: license === 'NOASSERTION' ? null : license,
    stars: repository.stargazerCount,
  };
}

function isBot({ user, name, email }: CommitAuthor): boolean {
  return [user?.login, name, email].some(
    (value) => value != null && /\[bot\]|(^|[-_ ])bot($|[-_ @])|^(renovate|dependabot|weblate)\b/i.test(value),
  );
}
