import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { CurriculumPosition } from './learningPathModel';
import { ProjectDetail, REQUIRED_PROJECT_SECTIONS } from './projectDetailModel';
import { highlightSnippet } from './snippetHighlighter';
import { ConceptEntry } from './types';

interface ConceptPanelActions {
  onDismiss: () => void;
  onOpenReference: () => void;
  onMarkKnown: () => void;
  onDoNotRemind: () => void;
  onRevealTrigger?: () => void;
}

export interface ConceptPanelContext {
  /** Where the concept sits in the learning path, if anywhere. */
  position?: CurriculumPosition;
  /** The trigger line from the learner's file that caused the panel. */
  trigger?: {
    line: number;
    snippet: string;
    languageId: string;
    documentLabel: string;
  };
}

export function showConceptPanel(
  context: vscode.ExtensionContext,
  concept: ConceptEntry,
  actions: ConceptPanelActions,
  panelContext: ConceptPanelContext = {}
): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeConcept',
    `DevForge: ${concept.name}`,
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  const nonce = createNonce();
  let handled = false;
  panel.webview.html = renderConceptHtml(concept, 'full', concept.level, nonce, panelContext);
  panel.webview.onDidReceiveMessage((message) => {
    if (message?.command === 'openReference') {
      actions.onOpenReference();
      return;
    }

    if (message?.command === 'markKnown') {
      handled = true;
      actions.onMarkKnown();
      panel.dispose();
      return;
    }

    if (message?.command === 'doNotRemind') {
      handled = true;
      actions.onDoNotRemind();
      panel.dispose();
      return;
    }

    if (message?.command === 'revealTrigger') {
      actions.onRevealTrigger?.();
    }
  }, null, context.subscriptions);
  panel.onDidDispose(() => {
    if (!handled) {
      actions.onDismiss();
    }
  }, null, context.subscriptions);
}

export function showConceptReminderPanel(
  context: vscode.ExtensionContext,
  concept: ConceptEntry,
  actions: Pick<ConceptPanelActions, 'onDismiss' | 'onOpenReference' | 'onDoNotRemind' | 'onRevealTrigger'>,
  panelContext: ConceptPanelContext = {}
): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeConceptReminder',
    `Reminder: ${concept.name}`,
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  const nonce = createNonce();
  let handled = false;
  panel.webview.html = renderReminderHtml(concept, nonce, panelContext);
  panel.webview.onDidReceiveMessage((message) => {
    if (message?.command === 'openReference') {
      actions.onOpenReference();
      return;
    }

    if (message?.command === 'doNotRemind') {
      handled = true;
      actions.onDoNotRemind();
      panel.dispose();
      return;
    }

    if (message?.command === 'revealTrigger') {
      actions.onRevealTrigger?.();
    }
  }, null, context.subscriptions);
  panel.onDidDispose(() => {
    if (!handled) {
      actions.onDismiss();
    }
  }, null, context.subscriptions);
}

export function showConceptPreviewPanel(context: vscode.ExtensionContext, concept: ConceptEntry): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeConceptPreview',
    `Preview: ${concept.name}`,
    vscode.ViewColumn.Beside,
    {
      enableScripts: false,
      retainContextWhenHidden: true
    }
  );

  panel.webview.html = renderConceptHtml(concept, 'preview', 'Preview');
}

export function showReferencePanel(context: vscode.ExtensionContext, concept?: ConceptEntry): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeReference',
    concept ? `Reference: ${concept.name}` : 'DevForge Reference',
    vscode.ViewColumn.Beside,
    { enableScripts: false }
  );

  if (concept) {
    const referencePath = path.resolve(context.extensionUri.fsPath, '..', '..', concept.reference);
    const markdown = fs.existsSync(referencePath)
      ? fs.readFileSync(referencePath, 'utf8')
      : conceptToMarkdown(concept);
    panel.webview.html = renderDocumentHtml(markdown);
    return;
  }

  panel.webview.html = renderDocumentHtml(`# DevForge Reference

Use the learning path sidebar or command palette to open concept entries.

Reference files are stored locally in \`content/reference\`.`);
}

export interface ProjectConceptEntry {
  id: string;
  name: string;
  milestoneTitle: string;
  encountered: boolean;
}

export interface ProjectDetailContext {
  levelTitle: string;
  summary: string;
  completed: boolean;
  encountered: number;
  total: number;
  concepts: ProjectConceptEntry[];
  detail: ProjectDetail | undefined;
}

export interface ProjectDetailActions {
  onMarkComplete: () => void;
  onMarkIncomplete: () => void;
  onOpenConcept: (conceptId: string) => void;
}

export function showProjectDetailPanel(
  context: vscode.ExtensionContext,
  projectId: string,
  projectTitle: string,
  projectContext: ProjectDetailContext,
  actions: ProjectDetailActions
): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeProjectDetail',
    `Project: ${projectTitle}`,
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  const nonce = createNonce();
  const renderHtml = () => {
    const currentContext: ProjectDetailContext = {
      ...projectContext,
      completed: panelState.completed,
      encountered: projectContext.encountered,
      total: projectContext.total
    };
    panel.webview.html = renderProjectDetailHtml(projectId, projectTitle, currentContext, nonce);
  };

  const panelState = { completed: projectContext.completed };
  renderHtml();

  panel.webview.onDidReceiveMessage((message) => {
    if (message?.command === 'markComplete') {
      actions.onMarkComplete();
      panelState.completed = true;
      renderHtml();
      return;
    }
    if (message?.command === 'markIncomplete') {
      actions.onMarkIncomplete();
      panelState.completed = false;
      renderHtml();
      return;
    }
    if (message?.command === 'openConcept' && typeof message.payload === 'string') {
      actions.onOpenConcept(message.payload);
    }
  }, null, context.subscriptions);
}

export function showReferenceDocumentPanel(context: vscode.ExtensionContext, resourcePath: string): void {
  const panel = vscode.window.createWebviewPanel(
    'devforgeReference',
    'DevForge Reference',
    vscode.ViewColumn.Beside,
    { enableScripts: false }
  );
  const referencePath = path.resolve(context.extensionUri.fsPath, '..', '..', resourcePath);
  const markdown = fs.existsSync(referencePath)
    ? fs.readFileSync(referencePath, 'utf8')
    : '# Reference Not Found\n\nThe selected offline reference entry could not be found.';

  panel.webview.html = renderDocumentHtml(markdown);
}

function renderConceptHtml(
  concept: ConceptEntry,
  mode: 'full' | 'preview',
  label: string = concept.level,
  nonce?: string,
  panelContext: ConceptPanelContext = {}
): string {
  const exerciseItems = concept.exercises.map((exercise) => `<li>${escapeHtml(exercise)}</li>`).join('');
  const related = concept.related.length > 0 ? concept.related.join(', ') : 'None yet';
  const actions = mode === 'full'
    ? `<div class="actions">
        <button type="button" data-command="openReference">Open Reference</button>
        <button type="button" data-command="markKnown">Mark as Known</button>
        <button type="button" data-command="doNotRemind">Do Not Remind Again</button>
      </div>`
    : '';

  return layout(`
    <p class="eyebrow">${escapeHtml(label)}</p>
    <h1>${escapeHtml(concept.name)}</h1>
    <p class="summary">${escapeHtml(concept.summary)}</p>
    ${renderBreadcrumb(panelContext.position)}
    ${renderTrigger(panelContext.trigger)}
    ${markdownToHtml(concept.explanation)}
    <h2>Try it now</h2>
    <ul>${exerciseItems}</ul>
    <h2>Related concepts</h2>
    <p>${escapeHtml(related)}</p>
    ${actions}
  `, nonce);
}

function renderReminderHtml(concept: ConceptEntry, nonce: string, panelContext: ConceptPanelContext = {}): string {
  return layout(`
    <p class="eyebrow">Reminder</p>
    <h1>${escapeHtml(concept.name)}</h1>
    <p class="summary">${escapeHtml(concept.summary)}</p>
    ${renderBreadcrumb(panelContext.position)}
    ${renderTrigger(panelContext.trigger)}
    <p>You have encountered this concept before. This is a short reminder so DevForge does not reopen the full explanation every time the same construct appears.</p>
    <div class="actions">
      <button type="button" data-command="openReference">Open Reference</button>
      <button type="button" data-command="doNotRemind">Do Not Remind Again</button>
    </div>
  `, nonce);
}

function renderBreadcrumb(position?: CurriculumPosition): string {
  if (!position) {
    return '';
  }

  const crumbs = [position.level.title, position.project.title, position.milestone.title]
    .map((part) => `<span>${escapeHtml(part)}</span>`)
    .join('<span class="breadcrumb-separator">›</span>');

  return `<p class="breadcrumb"><span class="breadcrumb-label">Part of</span>${crumbs}</p>`;
}

function renderTrigger(trigger?: ConceptPanelContext['trigger']): string {
  if (!trigger) {
    return '';
  }

  const where = `${trigger.documentLabel} · line ${trigger.line + 1}`;
  const language = trigger.languageId || 'text';
  return `<div class="trigger">
    <div class="trigger-header">
      <p class="trigger-label">Seen in your code · ${escapeHtml(where)}</p>
      <button type="button" class="trigger-reveal" data-command="revealTrigger">Go to line</button>
    </div>
    <pre class="trigger-snippet"><code data-language="${escapeHtml(language)}">${highlightSnippet(trigger.snippet, trigger.languageId)}</code></pre>
  </div>`;
}


function renderDocumentHtml(markdown: string): string {
  return layout(markdownToHtml(markdown));
}

function renderProjectDetailHtml(
  projectId: string,
  projectTitle: string,
  projectContext: ProjectDetailContext,
  nonce: string
): string {
  const statusLabel = projectContext.completed
    ? 'Finished'
    : projectContext.total === 0
      ? 'No concepts yet'
      : `In progress · ${projectContext.encountered}/${projectContext.total} concepts`;

  const actionButton = projectContext.completed
    ? '<button type="button" data-command="markIncomplete">Reopen Project</button>'
    : '<button type="button" data-command="markComplete">Mark Project Complete</button>';

  const detail = projectContext.detail;
  const intro = detail?.intro ? markdownToHtml(detail.intro) : '';

  const sectionOrder = REQUIRED_PROJECT_SECTIONS.map(({ id }) => id);
  const orderedSections = detail
    ? [...detail.sections].sort((a, b) => {
        const aIndex = sectionOrder.indexOf(a.id);
        const bIndex = sectionOrder.indexOf(b.id);
        if (aIndex === -1 && bIndex === -1) {
          return 0;
        }
        if (aIndex === -1) {
          return 1;
        }
        if (bIndex === -1) {
          return -1;
        }
        return aIndex - bIndex;
      })
    : [];

  const sectionsHtml = orderedSections
    .filter((section) => section.body.trim().length > 0)
    .map((section) => `<section class="project-section"><h2>${escapeHtml(section.title)}</h2>${markdownToHtml(section.body)}</section>`)
    .join('\n');

  const conceptsHtml = renderProjectConceptsList(projectContext.concepts);

  const detailMissingHtml = !detail
    ? `<div class="callout">
        <p><strong>No detail page yet.</strong> This project does not have a <code>content/projects/${escapeHtml(projectId)}.md</code> file. The validator will flag that; add one to fill in Goal, Prerequisites, Steps, Success Criteria, and Stretch Goals.</p>
      </div>`
    : '';

  return layout(`
    <p class="eyebrow">${escapeHtml(projectContext.levelTitle)}</p>
    <h1>${escapeHtml(projectTitle)}</h1>
    <p class="summary">${escapeHtml(projectContext.summary)}</p>
    <p class="project-status"><span class="status-badge ${projectContext.completed ? 'status-complete' : 'status-in-progress'}">${escapeHtml(statusLabel)}</span></p>
    ${detailMissingHtml}
    ${intro}
    ${sectionsHtml}
    <section class="project-section">
      <h2>Concepts in this project</h2>
      ${conceptsHtml}
    </section>
    <div class="actions">${actionButton}</div>
  `, nonce);
}

function renderProjectConceptsList(concepts: ProjectConceptEntry[]): string {
  if (concepts.length === 0) {
    return '<p>No concepts mapped yet.</p>';
  }

  const grouped = new Map<string, ProjectConceptEntry[]>();
  for (const entry of concepts) {
    const bucket = grouped.get(entry.milestoneTitle) ?? [];
    bucket.push(entry);
    grouped.set(entry.milestoneTitle, bucket);
  }

  const groups = [...grouped.entries()].map(([milestone, entries]) => {
    const items = entries
      .map((entry) => {
        const icon = entry.encountered ? '●' : '○';
        const statusLabel = entry.encountered ? 'Encountered' : 'Not yet seen';
        return `<li>
          <span class="concept-status" aria-label="${escapeHtml(statusLabel)}">${icon}</span>
          <button type="button" class="concept-link" data-command="openConcept" data-payload="${escapeHtml(entry.id)}">${escapeHtml(entry.name)}</button>
        </li>`;
      })
      .join('');
    return `<div class="concept-group">
      <h3>${escapeHtml(milestone)}</h3>
      <ul class="concept-list">${items}</ul>
    </div>`;
  });

  return groups.join('\n');
}

function conceptToMarkdown(concept: ConceptEntry): string {
  const exercises = concept.exercises.map((exercise) => `- ${exercise}`).join('\n');
  return `# ${concept.name}

${concept.summary}

${concept.explanation}

## Try it now

${exercises}`;
}

function layout(body: string, nonce?: string): string {
  const script = nonce ? `
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  for (const button of document.querySelectorAll('button[data-command]')) {
    button.addEventListener('click', () => {
      const payload = button.dataset.payload;
      const message = { command: button.dataset.command };
      if (payload !== undefined) {
        message.payload = payload;
      }
      vscode.postMessage(message);
    });
  }
</script>` : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      color: var(--vscode-editor-foreground);
      background: var(--vscode-editor-background);
      font-family: var(--vscode-font-family);
      line-height: 1.55;
      padding: 24px;
      max-width: 760px;
    }
    h1, h2, h3 { line-height: 1.2; }
    code {
      background: var(--vscode-textCodeBlock-background);
      border-radius: 4px;
      padding: 2px 4px;
    }
    pre {
      background: var(--vscode-textCodeBlock-background);
      border-radius: 6px;
      overflow: auto;
      padding: 12px;
    }
    pre code { padding: 0; }
    .eyebrow {
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0;
      text-transform: uppercase;
    }
    .summary {
      color: var(--vscode-descriptionForeground);
      font-size: 16px;
    }
    .breadcrumb {
      align-items: center;
      color: var(--vscode-descriptionForeground);
      display: flex;
      flex-wrap: wrap;
      font-size: 13px;
      gap: 6px;
      margin: 4px 0 16px;
    }
    .breadcrumb-label {
      font-weight: 700;
      letter-spacing: 0;
      text-transform: uppercase;
      font-size: 11px;
    }
    .breadcrumb-separator {
      color: var(--vscode-descriptionForeground);
      opacity: 0.6;
    }
    .trigger {
      background: var(--vscode-editorWidget-background, var(--vscode-editor-background));
      border: 1px solid var(--vscode-editorWidget-border, var(--vscode-panel-border, transparent));
      border-radius: 6px;
      margin: 8px 0 20px;
      padding: 12px;
    }
    .trigger-header {
      align-items: center;
      display: flex;
      gap: 12px;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .trigger-label {
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0;
      margin: 0;
      text-transform: uppercase;
    }
    .trigger-reveal {
      background: transparent;
      border: 1px solid var(--vscode-button-border, var(--vscode-button-background));
      border-radius: 4px;
      color: var(--vscode-button-foreground, var(--vscode-editor-foreground));
      cursor: pointer;
      font-family: var(--vscode-font-family);
      font-size: 12px;
      padding: 3px 8px;
    }
    .trigger-reveal:hover {
      background: var(--vscode-button-secondaryHoverBackground, var(--vscode-button-hoverBackground));
    }
    .trigger-snippet {
      margin: 0;
    }
    .tok-keyword {
      color: var(--vscode-symbolIcon-keywordForeground, #c586c0);
    }
    .tok-string {
      color: var(--vscode-debugTokenExpression-string, #ce9178);
    }
    .tok-number {
      color: var(--vscode-debugTokenExpression-number, #b5cea8);
    }
    .tok-comment {
      color: var(--vscode-editorHint-foreground, #6a9955);
      font-style: italic;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 24px;
    }
    button {
      background: var(--vscode-button-background);
      border: 1px solid var(--vscode-button-border, transparent);
      border-radius: 4px;
      color: var(--vscode-button-foreground);
      cursor: pointer;
      font-family: var(--vscode-font-family);
      padding: 6px 10px;
    }
    button:hover {
      background: var(--vscode-button-hoverBackground);
    }
    .project-status {
      margin: 0 0 20px;
    }
    .status-badge {
      border-radius: 999px;
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0;
      padding: 3px 10px;
      text-transform: uppercase;
    }
    .status-complete {
      background: var(--vscode-testing-iconPassed, #4caf50);
      color: var(--vscode-editor-background, #ffffff);
    }
    .status-in-progress {
      background: var(--vscode-editorInfo-background, var(--vscode-editorWidget-background));
      border: 1px solid var(--vscode-editorInfo-foreground, var(--vscode-descriptionForeground));
      color: var(--vscode-editorInfo-foreground, var(--vscode-foreground));
    }
    .project-section {
      margin-bottom: 24px;
    }
    .project-section h2 {
      border-bottom: 1px solid var(--vscode-editorWidget-border, var(--vscode-panel-border, transparent));
      margin-bottom: 10px;
      padding-bottom: 4px;
    }
    .concept-group {
      margin-bottom: 16px;
    }
    .concept-group h3 {
      color: var(--vscode-descriptionForeground);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0;
      margin: 0 0 6px;
      text-transform: uppercase;
    }
    .concept-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .concept-list li {
      align-items: center;
      display: flex;
      gap: 8px;
      padding: 2px 0;
    }
    .concept-status {
      color: var(--vscode-descriptionForeground);
      font-size: 12px;
      width: 14px;
      text-align: center;
    }
    .concept-link {
      background: transparent;
      border: none;
      color: var(--vscode-textLink-foreground);
      cursor: pointer;
      font-family: var(--vscode-font-family);
      font-size: 14px;
      padding: 0;
      text-align: left;
    }
    .concept-link:hover {
      color: var(--vscode-textLink-activeForeground, var(--vscode-textLink-foreground));
      text-decoration: underline;
    }
    .callout {
      background: var(--vscode-editorWarning-background, var(--vscode-editorWidget-background));
      border-left: 3px solid var(--vscode-editorWarning-foreground, var(--vscode-descriptionForeground));
      border-radius: 4px;
      margin: 12px 0 20px;
      padding: 10px 12px;
    }
  </style>
</head>
<body>${body}${script}</body>
</html>`;
}

function markdownToHtml(markdown: string): string {
  const escaped = escapeHtml(markdown);
  const lines = escaped.split(/\r?\n/);
  const html: string[] = [];
  let inCode = false;
  let listKind: 'ul' | 'ol' | undefined;

  const closeList = () => {
    if (listKind) {
      html.push(`</${listKind}>`);
      listKind = undefined;
    }
  };

  for (const line of lines) {
    if (line.startsWith('```')) {
      closeList();
      html.push(inCode ? '</code></pre>' : '<pre><code>');
      inCode = !inCode;
      continue;
    }

    if (inCode) {
      html.push(`${line}\n`);
      continue;
    }

    const bulletMatch = /^(?:-|\*)\s+(.*)$/.exec(line);
    const orderedMatch = /^\d+\.\s+(.*)$/.exec(line);

    if (bulletMatch) {
      if (listKind !== 'ul') {
        closeList();
        html.push('<ul>');
        listKind = 'ul';
      }
      html.push(`<li>${renderInline(bulletMatch[1])}</li>`);
      continue;
    }

    if (orderedMatch) {
      if (listKind !== 'ol') {
        closeList();
        html.push('<ol>');
        listKind = 'ol';
      }
      html.push(`<li>${renderInline(orderedMatch[1])}</li>`);
      continue;
    }

    closeList();

    if (line.startsWith('### ')) {
      html.push(`<h3>${renderInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      html.push(`<h2>${renderInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      html.push(`<h1>${renderInline(line.slice(2))}</h1>`);
    } else if (line.trim() === '') {
      html.push('');
    } else {
      html.push(`<p>${renderInline(line)}</p>`);
    }
  }

  closeList();
  return html.join('\n');
}

/**
 * Render inline markdown that has already been HTML-escaped. Supports inline
 * code (``code``), bold (**text**), and italics (*text*). The order matters:
 * inline code is extracted first so asterisks inside backticks are not
 * re-interpreted.
 */
function renderInline(escapedText: string): string {
  return escapedText
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,)!?]|$)/g, '$1<em>$2</em>');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function createNonce(): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let value = '';
  for (let index = 0; index < 32; index += 1) {
    value += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return value;
}
