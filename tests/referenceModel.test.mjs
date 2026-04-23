import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const extensionRoot = path.join(root, 'extensions/devforge-core');
const registry = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'registry/concept-registry.json'), 'utf8'));
const {
  buildReferenceSections,
  buildSearchableReferenceItems,
  loadReferenceDocuments
} = await import(pathToFileURL(path.join(extensionRoot, 'out/referenceModel.js')));

test('reference model builds concept and document sections', () => {
  const documents = loadReferenceDocuments(extensionRoot);
  const sections = buildReferenceSections(registry, documents);

  assert.deepEqual(sections.map((section) => section.label), ['Concepts', 'Glossary', 'Systems', 'Career']);
  assert.equal(sections.find((section) => section.id === 'concepts').children.length, registry.length);
  assert.equal(sections.find((section) => section.id === 'glossary').children.some((node) => node.label === 'Abstraction'), true);
});

test('reference model searchable items include concepts and non-concept reference documents', () => {
  const documents = loadReferenceDocuments(extensionRoot);
  const items = buildSearchableReferenceItems(registry, documents);

  assert.equal(items.some((item) => item.id === 'functions' && item.label === 'Functions'), true);
  assert.equal(items.some((item) => item.label === 'How the Internet Works'), true);
  assert.equal(items.some((item) => item.resourcePath === 'content/reference/career/code-review.md'), true);
});
