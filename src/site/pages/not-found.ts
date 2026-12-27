import { html } from '../html.ts';
import { layout, SITE_NAME } from './layout.ts';

/** Served for any missing address, so its links can't be relative. */
export function notFoundPage(): string {
  return layout({
    title: `Page not found | ${SITE_NAME}`,
    description: 'This page does not exist.',
    root: '/',
    body: html`
<main class="wrap">
  <h1>Page not found</h1>
  <p>We may not track that project yet. <a href="/">See all projects</a></p>
</main>`,
  });
}
