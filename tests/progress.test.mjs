import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const { ProgressStore } = await import(
  pathToFileURL(path.join(root, 'extensions/devforge-core/out/progress.js'))
);

test('ProgressStore creates an empty progress file', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  assert.deepEqual(store.snapshot(), {
    encounteredConcepts: {},
    dismissedConcepts: {},
    completedProjects: {},
    suggestedProjects: {}
  });
  assert.equal(fs.existsSync(path.join(tempDir, 'progress.json')), true);
});

test('ProgressStore persists encountered and dismissed concepts', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  store.markEncountered('functions');
  store.markDismissed('loops');

  assert.equal(store.hasEncountered('functions'), true);
  assert.equal(store.hasEncountered('loops'), false);
  assert.equal(store.hasDismissed('loops'), true);
  assert.equal(store.hasDismissed('functions'), false);

  const reloaded = ProgressStore.load(contextFor(tempDir));
  const snapshot = reloaded.snapshot();

  assert.equal(typeof snapshot.encounteredConcepts.functions, 'string');
  assert.equal(typeof snapshot.dismissedConcepts.loops, 'string');
});

test('ProgressStore does not overwrite first encountered timestamp', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  store.markEncountered('variables');
  const firstTimestamp = store.snapshot().encounteredConcepts.variables;
  store.markEncountered('variables');

  assert.equal(store.snapshot().encounteredConcepts.variables, firstTimestamp);
});

test('ProgressStore reset clears progress and persists empty state', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  store.markEncountered('classes');
  store.markDismissed('imports');
  store.reset();

  assert.deepEqual(store.snapshot(), {
    encounteredConcepts: {},
    dismissedConcepts: {},
    completedProjects: {},
    suggestedProjects: {}
  });

  const reloaded = ProgressStore.load(contextFor(tempDir));
  assert.deepEqual(reloaded.snapshot(), {
    encounteredConcepts: {},
    dismissedConcepts: {},
    completedProjects: {},
    suggestedProjects: {}
  });
  assert.equal(reloaded.hasDismissed('imports'), false);
});

test('ProgressStore fills missing state fields when loading old progress files', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  fs.writeFileSync(
    path.join(tempDir, 'progress.json'),
    JSON.stringify({ encounteredConcepts: { strings: '2026-01-01T00:00:00.000Z' } }, null, 2)
  );

  const store = ProgressStore.load(contextFor(tempDir));

  assert.deepEqual(store.snapshot(), {
    encounteredConcepts: { strings: '2026-01-01T00:00:00.000Z' },
    dismissedConcepts: {},
    completedProjects: {},
    suggestedProjects: {}
  });
});

test('ProgressStore persists project completion separately from concepts', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  store.markProjectComplete('hello-tools');
  assert.equal(store.hasCompletedProject('hello-tools'), true);
  assert.equal(store.hasCompletedProject('personal-task-list'), false);

  const reloaded = ProgressStore.load(contextFor(tempDir));
  assert.equal(typeof reloaded.snapshot().completedProjects['hello-tools'], 'string');

  reloaded.markProjectIncomplete('hello-tools');
  assert.equal(reloaded.hasCompletedProject('hello-tools'), false);
});

test('ProgressStore persists project suggestion flags across reloads', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  assert.equal(store.hasSuggestedProject('hello-tools'), false);
  store.markProjectSuggested('hello-tools');
  assert.equal(store.hasSuggestedProject('hello-tools'), true);

  const reloaded = ProgressStore.load(contextFor(tempDir));
  assert.equal(reloaded.hasSuggestedProject('hello-tools'), true);
});

test('ProgressStore clears the suggestion flag when a project is marked incomplete', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devforge-progress-'));
  const store = ProgressStore.load(contextFor(tempDir));

  store.markProjectComplete('hello-tools');
  store.markProjectSuggested('hello-tools');
  store.markProjectIncomplete('hello-tools');

  assert.equal(store.hasCompletedProject('hello-tools'), false);
  assert.equal(store.hasSuggestedProject('hello-tools'), false);
});

function contextFor(storagePath) {
  return {
    globalStorageUri: {
      fsPath: storagePath
    }
  };
}
