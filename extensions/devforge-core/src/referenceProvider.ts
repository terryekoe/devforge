import * as vscode from 'vscode';
import { ConceptRegistry } from './concepts';
import {
  buildReferenceSections,
  buildSearchableReferenceItems,
  loadReferenceDocuments,
  ReferenceDocument
} from './referenceModel';

type ReferenceNodeKind = 'section' | 'concept' | 'document';

interface ReferenceNode {
  kind: ReferenceNodeKind;
  id: string;
  label: string;
  description?: string;
  resourcePath?: string;
  children?: ReferenceNode[];
}

export class ReferenceProvider implements vscode.TreeDataProvider<ReferenceNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<ReferenceNode | undefined | void>();
  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;
  private readonly documents: ReferenceDocument[];

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly registry: ConceptRegistry
  ) {
    this.documents = loadReferenceDocuments(extensionUri.fsPath);
  }

  refresh(): void {
    this.onDidChangeTreeDataEmitter.fire();
  }

  searchableItems(): ReferenceDocument[] {
    return buildSearchableReferenceItems(this.registry.all(), this.documents);
  }

  getTreeItem(element: ReferenceNode): vscode.TreeItem {
    const collapsibleState = element.children?.length
      ? vscode.TreeItemCollapsibleState.Collapsed
      : vscode.TreeItemCollapsibleState.None;

    const item = new vscode.TreeItem(element.label, collapsibleState);
    item.description = element.description;
    item.contextValue = element.kind;

    if (element.kind === 'concept') {
      item.iconPath = new vscode.ThemeIcon('symbol-method');
      item.command = {
        command: 'devforge.openReferenceForConcept',
        title: 'Open Reference',
        arguments: [element.id]
      };
    }

    if (element.kind === 'document' && element.resourcePath) {
      item.iconPath = new vscode.ThemeIcon('book');
      item.command = {
        command: 'devforge.openReferenceDocument',
        title: 'Open Reference Document',
        arguments: [element.resourcePath]
      };
    }

    return item;
  }

  getChildren(element?: ReferenceNode): ReferenceNode[] {
    if (element) {
      return element.children ?? [];
    }

    return buildReferenceSections(this.registry.all(), this.documents).map((section) => ({
      kind: 'section',
      id: section.id,
      label: section.label,
      children: section.children.map((child) => ({
        kind: section.id === 'concepts' ? 'concept' : 'document',
        id: child.id,
        label: child.label,
        description: child.description,
        resourcePath: child.resourcePath
      }))
    }));
  }
}
