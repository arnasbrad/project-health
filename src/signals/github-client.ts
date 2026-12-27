const ENDPOINT = 'https://api.github.com/graphql';
const TIMEOUT_MS = 30_000;
const ATTEMPTS = 3;
const RETRY_DELAY_MS = 2_000;

export class GitHubClient {
  readonly #token: string;

  constructor(token: string) {
    this.#token = token;
  }

  async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await this.#post(JSON.stringify({ query, variables }));
    const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (body.errors?.[0]) throw new Error(body.errors[0].message);
    if (!body.data) throw new Error('GitHub returned no data');
    return body.data;
  }

  /** Retries server errors, which GitHub returns now and then for large repositories. */
  async #post(body: string): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.#token}`, 'user-agent': 'project-health' },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return response;
      if (response.status < 500 || attempt === ATTEMPTS) throw new Error(`GitHub returned HTTP ${response.status}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * RETRY_DELAY_MS));
    }
  }
}
