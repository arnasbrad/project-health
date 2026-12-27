import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCatalog } from '../src/catalog/load.ts';
import { imageRepository } from '../src/images/reference.ts';

const catalog = await loadCatalog(new URL('../data/catalog.json', import.meta.url));
const { projects } = catalog;

test('project ids and images are unique', () => {
  const ids = projects.map(({ id }) => id);
  const images = projects.flatMap((project) => project.images);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(images).size, images.length);
});

test('images are stored in the form lookups use', () => {
  for (const image of projects.flatMap((project) => project.images)) assert.equal(imageRepository(image), image);
});

test('every notice and alternative links to a source', () => {
  for (const { notices = [], alternatives = [] } of projects) {
    for (const url of [...notices.map(({ source }) => source), ...alternatives.map(({ url }) => url)]) {
      assert.match(url, /^https:\/\//);
    }
  }
});

test('alternatives refer to projects that exist', () => {
  for (const { projectId } of projects.flatMap(({ alternatives = [] }) => alternatives)) {
    if (projectId) assert.ok(catalog.findById(projectId), projectId);
  }
});
