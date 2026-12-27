const API = 'https://api.github.com/repos';
const TIMEOUT_MS = 15_000;

export type Lookup =
  /** `repo` can differ from the one asked for, because GitHub follows renames. */
  | { status: 'found'; repo: string; archived: boolean; lastCommitAt: string }
  | { status: 'not-found' | 'rate-limited' | 'failed' };

/** Looks up a public repository without a token, so it can run in a visitor's browser. */
export async function lookUpRepository(repo: string): Promise<Lookup> {
  try {
    const details = await get(`${API}/${repo}`);
    if (!details.ok) return { status: failure(details) };
    const { full_name, archived } = (await details.json()) as { full_name: string; archived: boolean };

    // The repository's own "pushed_at" also counts bots pushing to side branches.
    const commits = await get(`${API}/${full_name}/commits?per_page=1`);
    if (!commits.ok) return { status: failure(commits) };
    const [latest] = (await commits.json()) as { commit: { committer: { date: string } } }[];
    if (!latest) return { status: 'failed' };
    return { status: 'found', repo: full_name, archived, lastCommitAt: latest.commit.committer.date };
  } catch {
    return { status: 'failed' };
  }
}

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

function failure({ status }: Response): 'not-found' | 'rate-limited' | 'failed' {
  if (status === 404) return 'not-found';
  return status === 403 || status === 429 ? 'rate-limited' : 'failed';
}
