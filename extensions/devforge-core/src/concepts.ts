import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { detectConceptsInDocument } from './detectors';
import { ConceptEntry, CurriculumLevel } from './types';

const supportedLanguageIds = new Set(['python', 'javascript', 'typescript']);

export class ConceptRegistry {
  private readonly concepts: ConceptEntry[];
  private readonly extensionUri: vscode.Uri;

  private constructor(concepts: ConceptEntry[], extensionUri: vscode.Uri) {
    this.concepts = concepts;
    this.extensionUri = extensionUri;
  }

  static load(extensionUri: vscode.Uri): ConceptRegistry {
    const filePath = path.join(extensionUri.fsPath, 'registry', 'concept-registry.json');
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ConceptEntry[];
    return new ConceptRegistry(parsed, extensionUri);
  }

  all(): ConceptEntry[] {
    return [...this.concepts];
  }

  byId(id: string): ConceptEntry | undefined {
    return this.concepts.find((concept) => concept.id === id);
  }

  async detect(document: vscode.TextDocument): Promise<ConceptEntry[]> {
    if (!supportedLanguageIds.has(document.languageId)) {
      return [];
    }

    const supportedConcepts = this.concepts.filter((concept) => concept.languages.includes(document.languageId));
    return detectConceptsInDocument(supportedConcepts, document, this.extensionUri);
  }
}

export function loadCurriculum(extensionUri: vscode.Uri): CurriculumLevel[] {
  const filePath = path.join(extensionUri.fsPath, 'curriculum', 'learning-path.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as CurriculumLevel[];
}
