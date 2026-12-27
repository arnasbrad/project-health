import { html, type Html } from '../html.ts';

export const SITE_NAME = 'Is this project dying?';

interface Page {
  title: string;
  description: string;
  /** Relative path back to the site root, so the site works under any address. */
  root: string;
  body: Html;
}

export function layout({ title, description, root, body }: Page): string {
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
${body}
</body>
</html>
`.markup;
}

export function formatDate(timestamp: string): string {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(timestamp));
}
