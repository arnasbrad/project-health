import { imageRepository } from '../images/reference.ts';
import type { Lookup } from '../lookup/github.ts';
import { guessRepository } from '../lookup/guess.ts';
import { isQuiet } from '../verdict/assess.ts';
import { html, type Html } from './html.ts';

const NEW_ISSUE = 'https://github.com/arnasbrad/project-health/issues/new';

/** Images outside the catalogue, with an offer to look up those we can guess a repository for. */
export function unrecognisedSection(images: readonly string[]): Html {
  const canLookUp = images.some((image) => guessRepository(image) !== null);
  return html`<section class="unrecognised">
    <h3>Not covered yet</h3>
    <p>We haven’t reviewed these images, so this says nothing about their health.</p>
    <ul>${images.map((image) => html`<li><code>${image}</code> ${suggestLink(image)}</li>`)}</ul>
    ${
      canLookUp &&
      html`<div class="actions">
        <button type="button" class="secondary" id="look-up">Look them up on GitHub</button>
        <p class="quiet">Sends the names of Docker Hub and GitHub images from your browser to GitHub, and nothing else from your file.</p>
      </div>`
    }
  </section>`;
}

/** What GitHub says about each image. Never calls one healthy, because nobody has reviewed it. */
export function lookupSection(images: readonly string[], lookups: ReadonlyMap<string, Lookup>, now: Date): Html {
  return html`
    <h3>Not covered yet</h3>
    <p>We matched these to GitHub by name alone, so check that each repository is the right one. We haven’t reviewed their licences or notices.</p>
    <ul class="lookups">${images.map((image) => {
      const repo = guessRepository(image);
      return html`<li><code>${image}</code> ${suggestLink(image)} ${describe(repo === null ? undefined : lookups.get(repo), now)}</li>`;
    })}</ul>`;
}

/** Opens a prefilled public issue. Not offered for other registries, whose names may be private. */
function suggestLink(image: string): Html | false {
  if (guessRepository(image) === null) return false;
  const name = imageRepository(image)!;
  const query = new URLSearchParams({ template: 'project.yml', title: `Track ${name}`, image: name });
  return html`<a class="suggest" href="${NEW_ISSUE}?${query.toString()}" aria-label="Suggest ${name}">Suggest this project</a>`;
}

function describe(lookup: Lookup | undefined, now: Date): Html {
  switch (lookup?.status) {
    case 'found': {
      const link = html`<a href="https://github.com/${lookup.repo}">${lookup.repo}</a>`;
      const lastCommit = `last commit ${lookup.lastCommitAt.slice(0, 10)}`;
      if (lookup.archived) return html`<p>${link}: <span class="status dead">archived</span>, ${lastCommit}</p>`;
      if (isQuiet(lookup.lastCommitAt, now)) return html`<p>${link}: <span class="status caution">no commits in the past year</span>, ${lastCommit}</p>`;
      return html`<p>${link}: ${lastCommit}</p>`;
    }
    case 'rate-limited':
      return html`<p class="quiet">GitHub’s hourly limit for your network was reached. Try again later.</p>`;
    case 'failed':
      return html`<p class="quiet">GitHub couldn’t be reached. Try again later.</p>`;
    case 'not-found':
      return html`<p class="quiet">No GitHub repository found from its name</p>`;
    case undefined:
      return html`<p class="quiet">Not looked up, because its name doesn’t point to a GitHub repository</p>`;
  }
}
