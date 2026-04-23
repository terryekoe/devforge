import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const {
  parseProjectDetail,
  loadProjectDetails,
  loadProjectDetail,
  missingRequiredSections,
  REQUIRED_PROJECT_SECTIONS
} = await import(
  pathToFileURL(path.join(root, 'extensions/devforge-core/out/projectDetailModel.js'))
);

const extensionRoot = path.join(root, 'extensions/devforge-core');

test('parseProjectDetail splits a markdown file into title, intro, and sections', () => {
  const markdown = `# Example Project\n\nIntro paragraph that sits between the title and the first heading.\n\n## Goal\n\nDo the thing.\n\n## Steps\n\n1. First step.\n2. Second step.\n\n## Stretch Goals\n\n- Try something harder.\n`;
  const detail = parseProjectDetail('example-project', markdown, 'content/projects/example-project.md');

  assert.equal(detail.projectId, 'example-project');
  assert.equal(detail.title, 'Example Project');
  assert.ok(detail.intro.includes('Intro paragraph'));
  const ids = detail.sections.map((section) => section.id);
  assert.deepEqual(ids, ['goal', 'steps', 'stretch-goals']);
  assert.equal(detail.sections.find((section) => section.id === 'steps').body.includes('First step'), true);
});

test('parseProjectDetail tolerates files without a leading title', () => {
  const markdown = `## Goal\n\nJust a goal.\n`;
  const detail = parseProjectDetail('fallback', markdown, 'content/projects/fallback.md');

  assert.equal(detail.title, 'Fallback');
  assert.equal(detail.sections.length, 1);
  assert.equal(detail.sections[0].id, 'goal');
});

test('missingRequiredSections reports absent and empty sections', () => {
  const detail = parseProjectDetail(
    'partial',
    '# Partial\n\n## Goal\n\nHave a goal.\n\n## Steps\n\n',
    'content/projects/partial.md'
  );
  const missing = missingRequiredSections(detail);
  assert.ok(missing.includes('prerequisites'));
  assert.ok(missing.includes('success-criteria'));
  assert.ok(missing.includes('stretch-goals'));
  assert.ok(missing.includes('steps'), 'empty sections should be reported as missing');
  assert.ok(!missing.includes('goal'));
});

test('REQUIRED_PROJECT_SECTIONS includes the five expected sections in order', () => {
  assert.deepEqual(
    REQUIRED_PROJECT_SECTIONS.map((section) => section.id),
    ['goal', 'prerequisites', 'steps', 'success-criteria', 'stretch-goals']
  );
});

test('loadProjectDetails reads every shipped project detail file', () => {
  const details = loadProjectDetails(extensionRoot);
  const ids = details.map((detail) => detail.projectId).sort();
  const expected = fs
    .readdirSync(path.join(root, 'content/projects'))
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.slice(0, -3))
    .sort();

  assert.deepEqual(ids, expected);
  for (const detail of details) {
    assert.deepEqual(missingRequiredSections(detail), [], `${detail.projectId} is missing required sections`);
  }
});

test('loadProjectDetail returns undefined for unknown ids', () => {
  assert.equal(loadProjectDetail(extensionRoot, 'does-not-exist'), undefined);
});
