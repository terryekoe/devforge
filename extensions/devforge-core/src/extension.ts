import * as path from 'node:path';
import * as vscode from 'vscode';
import { ConceptRegistry, loadCurriculum } from './concepts';
import { locateConceptInDocument } from './detectors';
import { ProgressStore } from './progress';
import { ReferenceProvider } from './referenceProvider';
import { ScanScheduler } from './scanScheduler';
import {
  buildLearningPathNodes,
  findCurriculumPosition,
  LearningNode,
  LearningProjectNode
} from './learningPathModel';
import { loadProjectDetail } from './projectDetailModel';
import { LearningPathProvider } from './sidebar';
import { ConceptEntry, CurriculumLevel } from './types';
import {
  ConceptPanelContext,
  ProjectConceptEntry,
  showConceptPanel,
  showConceptPreviewPanel,
  showConceptReminderPanel,
  showProjectDetailPanel,
  showReferenceDocumentPanel,
  showReferencePanel
} from './webview';

const pendingPanels = new Set<string>();
const remindedConcepts = new Set<string>();
const suggestedCompleteProjects = new Set<string>();
const defaultEditDebounceMs = 450;
const minEditDebounceMs = 100;
const maxEditDebounceMs = 2000;
let scanScheduler: ScanScheduler<vscode.TextDocument> | undefined;

export function activate(context: vscode.ExtensionContext): void {
  const registry = ConceptRegistry.load(context.extensionUri);
  const curriculum = loadCurriculum(context.extensionUri);
  const progress = ProgressStore.load(context);
  const sidebar = new LearningPathProvider(curriculum, registry, progress);
  const referenceProvider = new ReferenceProvider(context.extensionUri, registry);
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  scanScheduler = new ScanScheduler((document, sequence) =>
    scanDocument(
      context,
      registry,
      curriculum,
      progress,
      sidebar,
      status,
      document,
      () => scanScheduler?.isCurrent(sequence) ?? false
    )
  );

  status.command = 'devforge.showLearningPath';
  status.text = statusText(progress.snapshot().encounteredConcepts);
  status.tooltip = 'DevForge learning progress';
  status.show();

  context.subscriptions.push(
    status,
    vscode.window.registerTreeDataProvider('devforge.learningPath', sidebar),
    vscode.window.registerTreeDataProvider('devforge.reference', referenceProvider),
    vscode.commands.registerCommand('devforge.showLearningPath', () => {
      vscode.commands.executeCommand('workbench.view.extension.devforge');
    }),
    vscode.commands.registerCommand('devforge.openReference', () => showReferencePanel(context)),
    vscode.commands.registerCommand('devforge.searchReference', async () => {
      const item = await pickReferenceItem(referenceProvider);
      if (!item) {
        return;
      }

      const concept = registry.byId(item.id);
      if (concept) {
        showReferencePanel(context, concept);
      } else {
        showReferenceDocumentPanel(context, item.resourcePath);
      }
    }),
    vscode.commands.registerCommand('devforge.openReferenceForConcept', (conceptId: string) => {
      showReferencePanel(context, registry.byId(conceptId));
    }),
    vscode.commands.registerCommand('devforge.openReferenceDocument', (resourcePath: string) => {
      showReferenceDocumentPanel(context, resourcePath);
    }),
    vscode.commands.registerCommand('devforge.previewConceptPanel', async () => {
      const concept = await pickConcept(registry);
      if (concept) {
        showConceptPreviewPanel(context, concept);
      }
    }),
    vscode.commands.registerCommand('devforge.openProjectDetail', async (arg?: LearningNode | string) => {
      let projectId: string | undefined;
      if (typeof arg === 'string') {
        projectId = arg;
      } else if (arg && arg.kind === 'project') {
        projectId = arg.id;
      } else {
        projectId = await resolveProjectId(undefined, curriculum, registry, progress, {
          filter: () => true,
          placeHolder: 'Open a DevForge project detail page',
          emptyMessage: 'No DevForge projects are available.'
        });
      }

      if (!projectId) {
        return;
      }

      openProjectDetail(context, curriculum, registry, progress, sidebar, projectId);
    }),
    vscode.commands.registerCommand('devforge.markProjectComplete', async (node?: LearningNode) => {
      const projectId = await resolveProjectId(node, curriculum, registry, progress, {
        filter: (project) => !project.completed,
        placeHolder: 'Mark a DevForge project as complete',
        emptyMessage: 'All DevForge projects are already marked complete.'
      });

      if (!projectId) {
        return;
      }

      progress.markProjectComplete(projectId);
      sidebar.refresh();
    }),
    vscode.commands.registerCommand('devforge.markProjectIncomplete', async (node?: LearningNode) => {
      const projectId = await resolveProjectId(node, curriculum, registry, progress, {
        filter: (project) => project.completed,
        placeHolder: 'Mark a DevForge project as incomplete',
        emptyMessage: 'No DevForge projects are currently marked complete.'
      });

      if (!projectId) {
        return;
      }

      progress.markProjectIncomplete(projectId);
      sidebar.refresh();
    }),
    vscode.commands.registerCommand('devforge.resetProgress', async () => {
      const answer = await vscode.window.showWarningMessage(
        'Reset DevForge local progress (concepts, reminders, and project completion)?',
        { modal: true },
        'Reset'
      );
      if (answer === 'Reset') {
        progress.reset();
        status.text = statusText(progress.snapshot().encounteredConcepts);
        sidebar.refresh();
      }
    }),
    vscode.workspace.onDidOpenTextDocument((document) => scanScheduler?.schedule(document, 0)),
    vscode.workspace.onDidChangeTextDocument((event) => scanScheduler?.schedule(event.document, getEditDebounceMs())),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) {
        scanScheduler?.schedule(editor.document, 0);
      }
    })
  );

  if (vscode.window.activeTextEditor) {
    scanScheduler.schedule(vscode.window.activeTextEditor.document, 0);
  }
}

export function deactivate(): void {
  scanScheduler?.dispose();
  scanScheduler = undefined;
  pendingPanels.clear();
  remindedConcepts.clear();
  suggestedCompleteProjects.clear();
}

async function pickConcept(registry: ConceptRegistry) {
  const picked = await vscode.window.showQuickPick(
    registry.all().map((concept) => ({
      label: concept.name,
      description: concept.id,
      detail: concept.summary,
      concept
    })),
    {
      matchOnDescription: true,
      matchOnDetail: true,
      placeHolder: 'Preview a DevForge concept panel'
    }
  );

  return picked?.concept;
}

interface ProjectPickerOptions {
  filter: (project: LearningProjectNode) => boolean;
  placeHolder: string;
  emptyMessage: string;
}

async function resolveProjectId(
  node: LearningNode | undefined,
  curriculum: CurriculumLevel[],
  registry: ConceptRegistry,
  progress: ProgressStore,
  options: ProjectPickerOptions
): Promise<string | undefined> {
  if (node && node.kind === 'project') {
    return node.id;
  }

  const snapshot = progress.snapshot();
  const levels = buildLearningPathNodes(curriculum, registry, snapshot);
  const projects: Array<{ level: string; project: LearningProjectNode }> = [];
  for (const level of levels) {
    for (const project of level.children) {
      if (options.filter(project)) {
        projects.push({ level: level.label, project });
      }
    }
  }

  if (projects.length === 0) {
    vscode.window.showInformationMessage(options.emptyMessage);
    return undefined;
  }

  const picked = await vscode.window.showQuickPick(
    projects.map(({ level, project }) => ({
      label: project.label,
      description: level,
      detail: project.description,
      projectId: project.id
    })),
    {
      matchOnDescription: true,
      matchOnDetail: true,
      placeHolder: options.placeHolder
    }
  );

  return picked?.projectId;
}

function openProjectDetail(
  context: vscode.ExtensionContext,
  curriculum: CurriculumLevel[],
  registry: ConceptRegistry,
  progress: ProgressStore,
  sidebar: LearningPathProvider,
  projectId: string
): void {
  const snapshot = progress.snapshot();
  const levels = buildLearningPathNodes(curriculum, registry, snapshot);

  let levelLabel: string | undefined;
  let projectNode: LearningProjectNode | undefined;
  for (const level of levels) {
    const match = level.children.find((candidate) => candidate.id === projectId);
    if (match) {
      levelLabel = level.label;
      projectNode = match;
      break;
    }
  }

  if (!projectNode || !levelLabel) {
    vscode.window.showWarningMessage(`Unknown DevForge project: ${projectId}`);
    return;
  }

  const curriculumProject = curriculum
    .flatMap((level) => level.projects)
    .find((candidate) => candidate.id === projectId);
  if (!curriculumProject) {
    return;
  }

  const conceptEntries: ProjectConceptEntry[] = [];
  for (const milestone of curriculumProject.milestones) {
    for (const conceptId of milestone.concepts) {
      const concept = registry.byId(conceptId);
      if (!concept) {
        continue;
      }
      conceptEntries.push({
        id: conceptId,
        name: concept.name,
        milestoneTitle: milestone.title,
        encountered: progress.hasEncountered(conceptId)
      });
    }
  }

  const detail = loadProjectDetail(context.extensionUri.fsPath, projectId);

  showProjectDetailPanel(
    context,
    projectId,
    projectNode.label,
    {
      levelTitle: levelLabel,
      summary: projectNode.curriculumDescription,
      completed: projectNode.completed,
      encountered: projectNode.progress.encountered,
      total: projectNode.progress.total,
      concepts: conceptEntries,
      detail
    },
    {
      onMarkComplete: () => {
        progress.markProjectComplete(projectId);
        sidebar.refresh();
      },
      onMarkIncomplete: () => {
        progress.markProjectIncomplete(projectId);
        sidebar.refresh();
      },
      onOpenConcept: (conceptId: string) => {
        showReferencePanel(context, registry.byId(conceptId));
      }
    }
  );
}

async function pickReferenceItem(referenceProvider: ReferenceProvider) {
  const picked = await vscode.window.showQuickPick(
    referenceProvider.searchableItems().map((item) => ({
      label: item.label,
      description: item.description,
      detail: item.resourcePath,
      item
    })),
    {
      matchOnDescription: true,
      matchOnDetail: true,
      placeHolder: 'Search the offline DevForge reference'
    }
  );

  return picked?.item;
}

function getEditDebounceMs(): number {
  const configured = vscode.workspace.getConfiguration('devforge').get('detectionDebounceMs', defaultEditDebounceMs);
  if (!Number.isFinite(configured)) {
    return defaultEditDebounceMs;
  }

  return Math.min(maxEditDebounceMs, Math.max(minEditDebounceMs, configured));
}

async function scanDocument(
  context: vscode.ExtensionContext,
  registry: ConceptRegistry,
  curriculum: CurriculumLevel[],
  progress: ProgressStore,
  sidebar: LearningPathProvider,
  status: vscode.StatusBarItem,
  document: vscode.TextDocument,
  isCurrentScan: () => boolean
): Promise<void> {
  if (document.uri.scheme !== 'file' || !vscode.workspace.getConfiguration('devforge').get('enableConceptPanels', true)) {
    return;
  }

  const concepts = await registry.detect(document);
  if (!isCurrentScan()) {
    return;
  }

  for (const concept of concepts) {
    if (pendingPanels.has(concept.id)) {
      continue;
    }

    const panelContext = buildConceptPanelContext(concept, curriculum, document);
    const revealTrigger = panelContext.trigger
      ? () => revealDocumentLine(document.uri, panelContext.trigger!.line)
      : undefined;

    if (progress.hasEncountered(concept.id)) {
      if (progress.hasDismissed(concept.id) || remindedConcepts.has(concept.id)) {
        continue;
      }

      pendingPanels.add(concept.id);
      remindedConcepts.add(concept.id);
      showConceptReminderPanel(
        context,
        concept,
        {
          onDismiss: () => {
            progress.markDismissed(concept.id);
            pendingPanels.delete(concept.id);
          },
          onOpenReference: () => showReferencePanel(context, concept),
          onDoNotRemind: () => {
            progress.markDismissed(concept.id);
            pendingPanels.delete(concept.id);
          },
          onRevealTrigger: revealTrigger
        },
        panelContext
      );
      break;
    }

    pendingPanels.add(concept.id);
    showConceptPanel(
      context,
      concept,
      {
        onDismiss: () => {
          markEncountered(curriculum, registry, progress, sidebar, status, concept.id);
          pendingPanels.delete(concept.id);
        },
        onOpenReference: () => showReferencePanel(context, concept),
        onMarkKnown: () => {
          markEncountered(curriculum, registry, progress, sidebar, status, concept.id);
          pendingPanels.delete(concept.id);
        },
        onDoNotRemind: () => {
          markEncountered(curriculum, registry, progress, sidebar, status, concept.id);
          progress.markDismissed(concept.id);
          pendingPanels.delete(concept.id);
        },
        onRevealTrigger: revealTrigger
      },
      panelContext
    );
    break;
  }
}

async function revealDocumentLine(uri: vscode.Uri, line: number): Promise<void> {
  try {
    const document = await vscode.workspace.openTextDocument(uri);
    const editor = await vscode.window.showTextDocument(document, {
      viewColumn: vscode.ViewColumn.One,
      preserveFocus: false,
      preview: false
    });
    const lineLength = document.lineAt(Math.min(line, document.lineCount - 1)).text.length;
    const range = new vscode.Range(line, 0, line, lineLength);
    editor.selection = new vscode.Selection(range.start, range.end);
    editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  } catch {
    // Document may have been closed or deleted; fail quietly and keep the panel open.
  }
}

function buildConceptPanelContext(
  concept: ConceptEntry,
  curriculum: CurriculumLevel[],
  document: vscode.TextDocument
): ConceptPanelContext {
  const position = findCurriculumPosition(curriculum, concept.id);
  const location = locateConceptInDocument(concept, document);

  if (!location) {
    return { position };
  }

  return {
    position,
    trigger: {
      line: location.line,
      snippet: location.snippet,
      languageId: document.languageId,
      documentLabel: path.basename(document.fileName || 'untitled')
    }
  };
}

function markEncountered(
  curriculum: CurriculumLevel[],
  registry: ConceptRegistry,
  progress: ProgressStore,
  sidebar: LearningPathProvider,
  status: vscode.StatusBarItem,
  conceptId: string
): void {
  progress.markEncountered(conceptId);
  status.text = statusText(progress.snapshot().encounteredConcepts);
  sidebar.refresh();
  maybeSuggestProjectCompletion(curriculum, registry, progress, sidebar, conceptId);
}

function maybeSuggestProjectCompletion(
  curriculum: CurriculumLevel[],
  registry: ConceptRegistry,
  progress: ProgressStore,
  sidebar: LearningPathProvider,
  conceptId: string
): void {
  const position = findCurriculumPosition(curriculum, conceptId);
  if (!position) {
    return;
  }

  if (suggestedCompleteProjects.has(position.project.id)) {
    return;
  }

  if (progress.hasSuggestedProject(position.project.id)) {
    return;
  }

  const snapshot = progress.snapshot();
  if (snapshot.completedProjects?.[position.project.id]) {
    return;
  }

  const levels = buildLearningPathNodes(curriculum, registry, snapshot);
  const project = levels
    .find((level) => level.id === position.level.id)
    ?.children.find((candidate) => candidate.id === position.project.id);

  if (!project || project.progress.total === 0) {
    return;
  }

  if (project.progress.encountered < project.progress.total) {
    return;
  }

  suggestedCompleteProjects.add(project.id);
  progress.markProjectSuggested(project.id);
  vscode.window
    .showInformationMessage(
      `You have encountered every concept in "${project.label}". Mark the project complete?`,
      'Mark Complete',
      'Later'
    )
    .then((choice) => {
      if (choice === 'Mark Complete') {
        progress.markProjectComplete(project.id);
        sidebar.refresh();
      }
    });
}

function statusText(encounteredConcepts: Record<string, string>): string {
  const count = Object.keys(encounteredConcepts).length;
  return `$(mortar-board) DevForge: ${count} concept${count === 1 ? '' : 's'}`;
}
