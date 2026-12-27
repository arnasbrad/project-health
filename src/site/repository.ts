/** This site's own repository, where visitors send suggestions and corrections as public issues. */
export const REPOSITORY_URL = 'https://github.com/arnasbrad/project-health';

export function suggestProjectUrl(image: string): string {
  return newIssueUrl({ template: 'project.yml', title: `Track ${image}`, image });
}

export function reportMistakeUrl(project: string): string {
  return newIssueUrl({ template: 'mistake.yml', title: `Mistake: ${project}`, project });
}

/** Field names match the ids in .github/ISSUE_TEMPLATE, which is how GitHub fills them in. */
function newIssueUrl(fields: Record<string, string>): string {
  return `${REPOSITORY_URL}/issues/new?${new URLSearchParams(fields).toString()}`;
}
