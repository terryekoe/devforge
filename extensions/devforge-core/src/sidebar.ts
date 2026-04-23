import * as vscode from 'vscode';
import { ConceptRegistry } from './concepts';
import { buildLearningPathNodes, LearningNode } from './learningPathModel';
import { ProgressStore } from './progress';
import { CurriculumLevel } from './types';

export class LearningPathProvider implements vscode.TreeDataProvider<LearningNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<LearningNode | undefined | void>();
  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

  constructor(
    private readonly levels: CurriculumLevel[],
    private readonly registry: ConceptRegistry,
    private readonly progress: ProgressStore
  ) {}

  refresh(): void {
    this.onDidChangeTreeDataEmitter.fire();
  }

  getTreeItem(element: LearningNode): vscode.TreeItem {
    const children = 'children' in element ? element.children : undefined;
    const collapsibleState = children?.length
      ? vscode.TreeItemCollapsibleState.Collapsed
      : vscode.TreeItemCollapsibleState.None;

    const item = new vscode.TreeItem(element.label, collapsibleState);
    item.description = element.description;
    item.contextValue = element.kind;

    if (element.kind === 'project') {
      item.tooltip = element.curriculumDescription;
      item.iconPath = element.completed
        ? new vscode.ThemeIcon('pass-filled')
        : new vscode.ThemeIcon('folder');
      item.contextValue = element.completed ? 'projectComplete' : 'project';
      item.command = {
        command: 'devforge.openProjectDetail',
        title: 'Open Project Details',
        arguments: [element.id]
      };
    }

    if (element.kind === 'concept') {
      item.iconPath = this.progress.hasEncountered(element.id)
        ? new vscode.ThemeIcon('check')
        : new vscode.ThemeIcon('circle-large-outline');
      item.command = {
        command: 'devforge.openReferenceForConcept',
        title: 'Open Reference',
        arguments: [element.id]
      };
    }

    return item;
  }

  getChildren(element?: LearningNode): LearningNode[] {
    if (element) {
      return 'children' in element ? element.children : [];
    }

    return buildLearningPathNodes(this.levels, this.registry, this.progress.snapshot());
  }
}
