import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html, jsonScript } from '../src/site/html.ts';
import { renderResult } from '../src/site/result.ts';

test('escapes inserted values but keeps nested markup', () => {
  const nested = html`<b>${'<i>'}</b>`;
  assert.equal(html`<p title="${'"x"'}">${nested}${[1, false, null]}</p>`.markup, '<p title="&#34;x&#34;"><b>&#60;i&#62;</b>1</p>');
});

test('embedded data cannot close its own script tag', () => {
  assert.doesNotMatch(jsonScript('x', { a: '</script><img>' }).markup.slice(0, -'</script>'.length), /<\/script>/);
});

test('names from a pasted file cannot inject markup', () => {
  const attack = '<img src=x onerror=alert(1)>';
  const project = { id: 'demo', name: 'Demo', repo: 'x/y', images: [] };
  const verdict = { level: 'healthy' as const, findings: [] };
  const { markup } = renderResult({
    projects: [{ project, verdict, alternatives: [], usedBy: [attack] }],
    unrecognised: [attack],
  });
  assert.doesNotMatch(markup, /<img/);
});
