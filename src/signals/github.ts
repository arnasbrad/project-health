import type { RepositorySignals } from './types.ts';

const ENDPOINT = 'https://api.github.com/graphql';
const TIMEOUT_MS = 20_000;
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const QUERY = `query($owner: String!, $name: String!, $since: GitTimestamp!) {
  repository(owner: $owner, name: $name) {
    archivedAt
    stargazerCount
    licenseInfo { spdxId }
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

export async function fetchRepository(repo: string, token: string, now: Date): Promise<RepositorySignals> {
  const [owner, name] = repo.split('/');
  const since = new Date(now.getTime() - YEAR_MS).toISOString();
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'project-health' },
    body: JSON.stringify({ query: QUERY, variables: { owner, name, since } }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);

  const body = (await response.json()) as {
    data?: { repository: RepositoryResponse | null };
    errors?: { message: string }[];
  };
  if (body.errors?.[0]) throw new Error(body.errors[0].message);
  if (!body.data?.repository) throw new Error('Repository not found');
  return toRepositorySignals(body.data.repository);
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
