# Is this project dying?

https://dying.arnasbr.com

Checks the open source projects you deploy and tells you which are dead, which have
restrictive licences, and what to move to. Every finding links to its source.

## Use

Needs Node 22.18 or newer and pnpm.

```sh
pnpm install
pnpm check compose.yml                              # Docker Compose
helm template ./chart | pnpm check -                # Helm
kustomize build ./overlay | pnpm check -            # Kustomize
GITHUB_TOKEN=$(gh auth token) pnpm collect          # save today's data
pnpm changes                                        # what changed since the last snapshot
pnpm site                                           # build the website into dist/
```

Helm and Kustomize files must be rendered first, because the images they deploy depend on
values and overlays. `check` exits 1 if any project is dead, and 2 if it couldn't run.

## Verdicts

| Verdict | Meaning |
|---|---|
| Dead | The repository is archived, or its maintainers say it is discontinued |
| Caution | The licence is restrictive, the maintainers are only doing upkeep, work has moved elsewhere, the Helm chart is deprecated, or there were fewer than five commits in the past year |
| Healthy | Nothing above applies |
| Unknown | No data has been collected yet |

Commits coming mostly from one person are noted but don't change the verdict.

## How it fits together

`manifests` finds images in a file, `images` normalises their names, and `catalog` maps them
to projects. `signals` collects GitHub data, `snapshots` keeps it per day, and `verdict`
judges it. `check.ts` joins these up. `report` prints the result in the terminal, and `site`
builds static pages that run the same check in the browser, so pasted files are never uploaded.

For images outside the catalogue, the website offers a `lookup`: it guesses the GitHub repository
from the image name and asks GitHub, from the visitor's browser, whether it is archived or quiet.
These are unreviewed guesses, so they get no verdict. GitHub allows 60 such requests an hour per
network, and each image takes two.

A GitHub workflow collects data every day and commits it. When a licence, README notice, chart
or verdict changes, it opens an issue to review. Those are leads only: a verdict changes on its
own when a repository is archived or goes quiet, and otherwise when someone edits the catalogue.

- **New file format:** add a `ManifestReader` in `src/manifests`.
- **New project:** [suggest it](https://github.com/arnasbrad/project-health/issues/new?template=project.yml), or add an entry to `data/catalog.json`. Notices need a source, ideally the
  project's own site or repository.
