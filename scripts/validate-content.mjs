import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const registryPath = path.join(root, 'extensions/devforge-core/registry/concept-registry.json');
const curriculumPath = path.join(root, 'extensions/devforge-core/curriculum/learning-path.json');

const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const curriculum = JSON.parse(fs.readFileSync(curriculumPath, 'utf8'));
const errors = [];
const conceptIds = new Set();

for (const concept of registry) {
  for (const field of ['id', 'name', 'level', 'languages', 'detection', 'summary', 'explanation', 'exercises', 'related', 'reference']) {
    if (!(field in concept)) {
      errors.push(`Concept ${concept.id ?? '<unknown>'} is missing ${field}.`);
    }
  }

  if (conceptIds.has(concept.id)) {
    errors.push(`Duplicate concept id: ${concept.id}`);
  }
  conceptIds.add(concept.id);

  if (concept.detection?.kind !== 'regex') {
    errors.push(`Concept ${concept.id} uses unsupported detection kind.`);
  }

  try {
    new RegExp(concept.detection.pattern, concept.detection.flags ?? 'm');
  } catch (error) {
    errors.push(`Concept ${concept.id} has invalid regex: ${error.message}`);
  }

  const referencePath = path.join(root, concept.reference);
  if (!fs.existsSync(referencePath)) {
    errors.push(`Concept ${concept.id} references missing file: ${concept.reference}`);
  } else {
    const reference = fs.readFileSync(referencePath, 'utf8');
    if (!reference.startsWith(`# ${concept.name}`)) {
      errors.push(`Concept ${concept.id} reference should start with "# ${concept.name}".`);
    }
  }
}

for (const concept of registry) {
  for (const relatedId of concept.related ?? []) {
    if (!conceptIds.has(relatedId)) {
      errors.push(`Concept ${concept.id} references missing related concept: ${relatedId}`);
    }
  }
}

const curriculumConceptIds = new Set();
const projectIds = new Set();
for (const level of curriculum) {
  for (const project of level.projects ?? []) {
    projectIds.add(project.id);
    for (const milestone of project.milestones ?? []) {
      for (const conceptId of milestone.concepts ?? []) {
        curriculumConceptIds.add(conceptId);
        if (!conceptIds.has(conceptId)) {
          errors.push(`Curriculum milestone ${milestone.id} references missing concept: ${conceptId}`);
        }
      }
    }
  }
}

const requiredProjectSections = [
  { id: 'goal', title: 'Goal' },
  { id: 'prerequisites', title: 'Prerequisites' },
  { id: 'steps', title: 'Steps' },
  { id: 'success-criteria', title: 'Success Criteria' },
  { id: 'stretch-goals', title: 'Stretch Goals' }
];
const projectDetailRoot = path.join(root, 'content/projects');
let projectDetailCount = 0;
for (const projectId of projectIds) {
  const detailPath = path.join(projectDetailRoot, `${projectId}.md`);
  if (!fs.existsSync(detailPath)) {
    errors.push(`Project ${projectId} is missing a detail page at content/projects/${projectId}.md`);
    continue;
  }
  projectDetailCount += 1;
  const markdown = fs.readFileSync(detailPath, 'utf8');
  const foundSections = new Set();
  for (const match of markdown.matchAll(/^##\s+(.+?)\s*$/gm)) {
    const title = match[1].trim();
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    foundSections.add(id);
  }
  for (const required of requiredProjectSections) {
    if (!foundSections.has(required.id)) {
      errors.push(`Project detail ${projectId}.md is missing required section: ## ${required.title}`);
    }
  }
}

if (fs.existsSync(projectDetailRoot)) {
  const extras = fs
    .readdirSync(projectDetailRoot)
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.slice(0, -3));
  for (const id of extras) {
    if (!projectIds.has(id)) {
      errors.push(`Project detail file content/projects/${id}.md does not match any project in learning-path.json`);
    }
  }
}

for (const concept of registry) {
  if (!curriculumConceptIds.has(concept.id)) {
    errors.push(`Concept ${concept.id} is not placed in the learning path.`);
  }
}

for (const filePath of listFiles(path.join(root, 'extensions/devforge-core/src'), ['.ts'])) {
  const source = fs.readFileSync(filePath, 'utf8');
  for (const forbidden of ['fetch(', 'XMLHttpRequest', 'https.request', 'http.request', 'node:https', 'node:http']) {
    if (source.includes(forbidden)) {
      errors.push(`Runtime source ${path.relative(root, filePath)} contains forbidden network API: ${forbidden}`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(
  `Validated ${registry.length} concepts, ${curriculum.length} curriculum levels, ` +
    `and ${projectDetailCount}/${projectIds.size} project detail pages.`
);

function listFiles(directory, extensions) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(filePath, extensions));
    } else if (extensions.includes(path.extname(entry.name))) {
      files.push(filePath);
    }
  }

  return files;
}
