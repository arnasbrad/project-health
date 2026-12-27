const API = 'https://api.github.com';
const TIMEOUT_MS = 20_000;

export class GitHubClient {
  readonly #token: string;

  constructor(token: string) {
    this.#token = token;
  }

  async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await this.#request('graphql', { method: 'POST', body: JSON.stringify({ query, variables }) });
    if (!response) throw new Error('GitHub GraphQL endpoint not found');
    const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (body.errors?.[0]) throw new Error(body.errors[0].message);
    if (!body.data) throw new Error('GitHub returned no data');
    return body.data;
  }

  /** Reads a file endpoint such as "readme" or "license" as text; null when the repository has none. */
  async text(path: string): Promise<string | null> {
    const response = await this.#request(path, { headers: { accept: 'application/vnd.github.raw+json' } });
    return response ? response.text() : null;
  }

  async #request(path: string, init: RequestInit): Promise<Response | null> {
    const response = await fetch(`${API}/${path}`, {
      ...init,
      headers: { ...init.headers, authorization: `Bearer ${this.#token}`, 'user-agent': 'project-health' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status} for ${path}`);
    return response;
  }
}
