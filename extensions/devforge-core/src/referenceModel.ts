import * as fs from 'node:fs';
import * as path from 'node:path';
import { ConceptEntry } from './types';

export interface ReferenceDocument {
  id: string;
  label: string;
  description: string;
  resourcePath: string;
}

export interface ReferenceSection {
  id: string;
  label: string;
  children: ReferenceDocument[];
}

export function loadReferenceDocuments(extensionRoot: string): ReferenceDocument[] {
  const root = path.resolve(extensionRoot, '..', '..', 'content', 'reference');
  if (!fs.existsSync(root)) {
    return [];
  }

  return listMarkdownFiles(root).map((filePath) => {
    const resourcePath = path.relative(path.resolve(extensionRoot, '..', '..'), filePath);
    const markdown = fs.readFileSync(filePath, 'utf8');
    const title = markdown.match(/^#\s+(.+)$/m)?.[1] ?? titleFromFilename(filePath);
    const description = path.basename(path.dirname(filePath));
    return {
      id: resourcePath,
      label: title,
      description,
      resourcePath
    };
  }).filter((document) => !document.resourcePath.startsWith('content/reference/concepts/'));
}

export function buildReferenceSections(concepts: ConceptEntry[], documents: ReferenceDocument[]): ReferenceSection[] {
  return [
    {
      id: 'concepts',
      label: 'Concepts',
      children: concepts.map((concept) => ({
        id: concept.id,
        label: concept.name,
        description: concept.level,
        resourcePath: concept.reference
      }))
    },
    {
      id: 'glossary',
      label: 'Glossary',
      children: documentsFor(documents, 'content/reference/glossary')
    },
    {
      id: 'systems',
      label: 'Systems',
      children: documentsFor(documents, 'content/reference/systems')
    },
    {
      id: 'career',
      label: 'Career',
      children: documentsFor(documents, 'content/reference/career')
    }
  ];
}

export function buildSearchableReferenceItems(concepts: ConceptEntry[], documents: ReferenceDocument[]): ReferenceDocument[] {
  const conceptItems = concepts.map((concept) => ({
    id: concept.id,
    label: concept.name,
    description: concept.summary,
    resourcePath: concept.reference
  }));

  return [...conceptItems, ...documents];
}

function documentsFor(documents: ReferenceDocument[], prefix: string): ReferenceDocument[] {
  return documents.filter((document) => document.resourcePath.startsWith(prefix));
}

function listMarkdownFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listMarkdownFiles(filePath);
    }

    return entry.isFile() && entry.name.endsWith('.md') ? [filePath] : [];
  });
}

function titleFromFilename(filePath: string): string {
  return path.basename(filePath, '.md')
    .split('-')
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}
