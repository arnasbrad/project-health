import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageRepository } from '../src/images/reference.ts';

const cases: [string, string | null][] = [
  ['postgres', 'docker.io/library/postgres'],
  ['postgres:16', 'docker.io/library/postgres'],
  ['minio/minio@sha256:abc', 'docker.io/minio/minio'],
  ['index.docker.io/library/redis:7', 'docker.io/library/redis'],
  ['ghcr.io/immich-app/immich-server:v2', 'ghcr.io/immich-app/immich-server'],
  ['registry.example.com:5000/team/app', 'registry.example.com:5000/team/app'],
  ['localhost/app:dev', 'localhost/app'],
  ['redis:${TAG:-7}', 'docker.io/library/redis'],
  ['redis:${TAG}', 'docker.io/library/redis'],
  ['${IMAGE}', null],
  ['${IMAGE:-minio/minio}:latest', 'docker.io/minio/minio'],
];

for (const [reference, expected] of cases) {
  test(`${reference} -> ${expected}`, () => assert.equal(imageRepository(reference), expected));
}
