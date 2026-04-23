import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const { ScanScheduler } = await import(
  pathToFileURL(path.join(root, 'extensions/devforge-core/out/scanScheduler.js'))
);

test('ScanScheduler debounces repeated scans for the same document', async () => {
  const scans = [];
  const scheduler = new ScanScheduler((document) => {
    scans.push(document.name);
  });

  scheduler.schedule(documentFor('file:///example.py', 'first'), 25);
  scheduler.schedule(documentFor('file:///example.py', 'second'), 25);

  await sleep(60);
  scheduler.dispose();

  assert.deepEqual(scans, ['second']);
});

test('ScanScheduler keeps separate timers for separate documents', async () => {
  const scans = [];
  const scheduler = new ScanScheduler((document) => {
    scans.push(document.name);
  });

  scheduler.schedule(documentFor('file:///a.py', 'a'), 20);
  scheduler.schedule(documentFor('file:///b.py', 'b'), 20);

  await sleep(55);
  scheduler.dispose();

  assert.deepEqual(scans.sort(), ['a', 'b']);
});

test('ScanScheduler runs immediate scans without waiting for debounce', async () => {
  const scans = [];
  const scheduler = new ScanScheduler((document) => {
    scans.push(document.name);
  });

  scheduler.schedule(documentFor('file:///example.py', 'now'), 0);
  await sleep(5);
  scheduler.dispose();

  assert.deepEqual(scans, ['now']);
});

test('ScanScheduler dispose clears pending scans', async () => {
  const scans = [];
  const scheduler = new ScanScheduler((document) => {
    scans.push(document.name);
  });

  scheduler.schedule(documentFor('file:///example.py', 'pending'), 30);
  scheduler.dispose();
  await sleep(60);

  assert.deepEqual(scans, []);
});

test('ScanScheduler exposes current sequence so stale async scans can be ignored', async () => {
  const accepted = [];
  let releaseFirst;
  const firstScanDone = new Promise((resolve) => {
    releaseFirst = resolve;
  });

  const scheduler = new ScanScheduler(async (document, sequence) => {
    if (document.name === 'first') {
      await firstScanDone;
    }

    if (scheduler.isCurrent(sequence)) {
      accepted.push(document.name);
    }
  });

  const first = scheduler.runCurrent(documentFor('file:///example.py', 'first'));
  await sleep(5);
  await scheduler.runCurrent(documentFor('file:///example.py', 'second'));
  releaseFirst();
  await first;
  scheduler.dispose();

  assert.deepEqual(accepted, ['second']);
});

function documentFor(uri, name) {
  return {
    name,
    uri: {
      toString() {
        return uri;
      }
    }
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
