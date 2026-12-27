import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { reportMistakeUrl, suggestProjectUrl } from '../src/site/repository.ts';

test('issue links only fill in fields their form has', async () => {
  for (const url of [suggestProjectUrl('ghcr.io/a/b'), reportMistakeUrl('A & B')]) {
    const { template, title, ...fields } = Object.fromEntries(new URL(url).searchParams);
    const form = parse(await readFile(new URL(`../.github/ISSUE_TEMPLATE/${template}`, import.meta.url), 'utf8'));
    const ids = form.body.map(({ id }: { id: string }) => id);
    assert.ok(title);
    assert.ok(Object.keys(fields).length > 0);
    for (const field of Object.keys(fields)) assert.ok(ids.includes(field), `${template} has no "${field}"`);
  }
  assert.equal(new URL(reportMistakeUrl('A & B')).searchParams.get('project'), 'A & B');
});
