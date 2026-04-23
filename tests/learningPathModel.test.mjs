import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const extensionRoot = path.join(root, 'extensions/devforge-core');
const curriculum = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'curriculum/learning-path.json'), 'utf8'));
const registry = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'registry/concept-registry.json'), 'utf8'));
const conceptLookup = {
  byId(id) {
    return registry.find((concept) => concept.id === id);
  }
};
const { buildLearningPathNodes, findCurriculumPosition, formatProgress } = await import(
  pathToFileURL(path.join(extensionRoot, 'out/learningPathModel.js'))
);

test('learning path model rolls progress up from concepts to milestones, projects, and levels', () => {
  const levels = buildLearningPathNodes(curriculum, conceptLookup, {
    encounteredConcepts: {
      variables: '2026-01-01T00:00:00.000Z',
      strings: '2026-01-01T00:00:00.000Z',
      functions: '2026-01-01T00:00:00.000Z'
    },
    dismissedConcepts: {},
    completedProjects: {}
  });

  const levelOne = levels.find((level) => level.id === 'level-1');
  const valuesMilestone = levelOne.children
    .find((project) => project.id === 'hello-tools')
    .children.find((milestone) => milestone.id === 'values-and-text');
  const personalTaskList = levelOne.children.find((project) => project.id === 'personal-task-list');

  assert.deepEqual(valuesMilestone.progress, { encountered: 2, total: 8 });
  assert.equal(valuesMilestone.description, '2/8');
  assert.deepEqual(personalTaskList.progress, { encountered: 1, total: 10 });
  assert.equal(levelOne.progress.encountered, 3);
  assert.equal(levelOne.progress.total, 28);
});

test('learning path model labels encountered concepts', () => {
  const levels = buildLearningPathNodes(curriculum, conceptLookup, {
    encounteredConcepts: {
      variables: '2026-01-01T00:00:00.000Z'
    },
    dismissedConcepts: {},
    completedProjects: {}
  });
  const variableNode = levels[0].children[0].children[0].children.find((concept) => concept.id === 'variables');
  const stringNode = levels[0].children[0].children[0].children.find((concept) => concept.id === 'strings');

  assert.equal(variableNode.description, 'encountered');
  assert.equal(stringNode.description, undefined);
});

test('formatProgress handles empty totals', () => {
  assert.equal(formatProgress({ encountered: 0, total: 0 }), '0/0');
  assert.equal(formatProgress({ encountered: 3, total: 8 }), '3/8');
});

test('findCurriculumPosition returns the first enclosing level, project, and milestone', () => {
  const position = findCurriculumPosition(curriculum, 'variables');
  assert.ok(position, 'expected a position for variables');
  assert.equal(position.level.id, 'level-1');
  assert.equal(position.project.id, 'hello-tools');
  assert.equal(position.milestone.id, 'values-and-text');
  assert.equal(typeof position.project.description, 'string');
});

test('findCurriculumPosition returns undefined for unknown concepts', () => {
  assert.equal(findCurriculumPosition(curriculum, 'not-a-real-concept'), undefined);
});

test('learning path model distinguishes concept progress from project finished', () => {
  const inProgress = buildLearningPathNodes(curriculum, conceptLookup, {
    encounteredConcepts: { variables: '2026-01-01T00:00:00.000Z' },
    dismissedConcepts: {},
    completedProjects: {}
  });
  const helloTools = inProgress[0].children.find((project) => project.id === 'hello-tools');
  assert.equal(helloTools.completed, false);
  assert.ok(helloTools.description.includes('In progress'));
  assert.ok(helloTools.description.includes('Concepts'));

  const finished = buildLearningPathNodes(curriculum, conceptLookup, {
    encounteredConcepts: { variables: '2026-01-01T00:00:00.000Z' },
    dismissedConcepts: {},
    completedProjects: { 'hello-tools': '2026-01-02T00:00:00.000Z' }
  });
  const helloDone = finished[0].children.find((project) => project.id === 'hello-tools');
  assert.equal(helloDone.completed, true);
  assert.ok(helloDone.description.includes('Finished'));
  assert.equal(helloDone.curriculumDescription, 'Build small programs that ask for input and print useful output.');
});
