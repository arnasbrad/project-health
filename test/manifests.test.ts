import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { readManifest } from '../src/manifests/index.ts';

const fixture = (name: string) => readFile(new URL(`fixtures/${name}`, import.meta.url), 'utf8');

test('reads Compose services and skips locally built ones', async () => {
  const uses = readManifest(await fixture('compose.yml'));
  assert.deepEqual(uses.map(({ usedBy }) => usedBy), ['storage', 'tables', 'database', 'cache', 'internal']);
});

test('reads containers at any depth in Kubernetes manifests', async () => {
  assert.deepEqual(readManifest(await fixture('kubernetes.yml')), [
    { usedBy: 'Deployment/ingress', image: 'busybox:1.36' },
    { usedBy: 'Deployment/ingress', image: 'registry.k8s.io/ingress-nginx/controller:v1.12.0@sha256:0123456789abcdef' },
    { usedBy: 'CronJob/backup', image: 'postgres:16' },
  ]);
});

test('reads the Helm chart a resource came from', () => {
  const pod = (label: string) =>
    `apiVersion: v1\nkind: Pod\nmetadata:\n  name: x\n  labels:\n    helm.sh/chart: ${label}\nspec:\n  containers:\n    - image: a\n`;
  assert.deepEqual(readManifest(pod('kube-state-metrics-5.1.0'))[0]?.chart, { name: 'kube-state-metrics', version: '5.1.0' });
  assert.equal(readManifest(pod('nonsense'))[0]?.chart, undefined);
});

test('explains how to render Helm and Kustomize sources', () => {
  assert.throws(() => readManifest('kind: Service\nmetadata:\n  name: {{ .Release.Name }}-web\n'), /helm template/);
  assert.throws(() => readManifest('{{- if .Values.on }}\nkind: Service\n{{- end }}\n'), /helm template/);
  assert.throws(() => readManifest('apiVersion: v2\nname: demo\nversion: 1.0.0\n'), /helm template/);
  assert.throws(() => readManifest('resources:\n  - web.yaml\n'), /kustomize build/);
});

test('rejects files it does not understand', () => {
  assert.throws(() => readManifest(''), /empty/);
  assert.throws(() => readManifest('hello: world\n'), /neither/);
  assert.throws(() => readManifest('a: [1\n'), /Invalid YAML/);
});
