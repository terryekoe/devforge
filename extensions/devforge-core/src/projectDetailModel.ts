import * as fs from 'node:fs';
import * as path from 'node:path';

export interface ProjectDetailSection {
  /** Normalized identifier for the section (lowercase, hyphenated). */
  id: string;
  /** Original heading text as written in the markdown. */
  title: string;
  /** Body content under the heading, trimmed of leading/trailing blank lines. */
  body: string;
}

export interface ProjectDetail {
  projectId: string;
  /** Title read from the leading `# Heading`, falling back to the file name. */
  title: string;
  /** Optional paragraph(s) between the title and the first `##` section. */
  intro: string;
  sections: ProjectDetailSection[];
  /** Repo-relative path to the source markdown file. */
  resourcePath: string;
}

/**
 * Sections that every project detail page must provide. Order here controls
 * the display order in the webview and the validator.
 */
export const REQUIRED_PROJECT_SECTIONS: ReadonlyArray<{ id: string; title: string }> = [
  { id: 'goal', title: 'Goal' },
  { id: 'prerequisites', title: 'Prerequisites' },
  { id: 'steps', title: 'Steps' },
  { id: 'success-criteria', title: 'Success Criteria' },
  { id: 'stretch-goals', title: 'Stretch Goals' }
];

/**
 * Resolve the absolute path to the folder that holds project detail markdown
 * files, relative to the extension's installation root.
 */
export function projectDetailRoot(extensionRoot: string): string {
  return path.resolve(extensionRoot, '..', '..', 'content', 'projects');
}

/**
 * Load and parse every project detail file present on disk. Files that cannot
 * be parsed (or whose filename does not match a project id) are skipped; the
 * validator is responsible for enforcing completeness.
 */
export function loadProjectDetails(extensionRoot: string): ProjectDetail[] {
  const root = projectDetailRoot(extensionRoot);
  if (!fs.existsSync(root)) {
    return [];
  }

  const repoRoot = path.resolve(extensionRoot, '..', '..');
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => {
      const filePath = path.join(root, entry.name);
      const projectId = path.basename(entry.name, '.md');
      const markdown = fs.readFileSync(filePath, 'utf8');
      return parseProjectDetail(projectId, markdown, path.relative(repoRoot, filePath));
    });
}

export function loadProjectDetail(extensionRoot: string, projectId: string): ProjectDetail | undefined {
  const root = projectDetailRoot(extensionRoot);
  const filePath = path.join(root, `${projectId}.md`);
  if (!fs.existsSync(filePath)) {
    return undefined;
  }
  const repoRoot = path.resolve(extensionRoot, '..', '..');
  const markdown = fs.readFileSync(filePath, 'utf8');
  return parseProjectDetail(projectId, markdown, path.relative(repoRoot, filePath));
}

/**
 * Pure markdown parser for project detail files. Exposed so tests and the
 * content validator can use it without touching the filesystem.
 */
export function parseProjectDetail(projectId: string, markdown: string, resourcePath: string): ProjectDetail {
  const lines = markdown.split(/\r?\n/);
  let titleLine: string | undefined;
  const introLines: string[] = [];
  const sections: ProjectDetailSection[] = [];
  let current: { id: string; title: string; body: string[] } | undefined;

  for (const line of lines) {
    const heading1 = /^#\s+(.+?)\s*$/.exec(line);
    const heading2 = /^##\s+(.+?)\s*$/.exec(line);

    if (heading1 && titleLine === undefined && !current) {
      titleLine = heading1[1].trim();
      continue;
    }

    if (heading2) {
      if (current) {
        sections.push(finalizeSection(current));
      }
      const title = heading2[1].trim();
      current = { id: sectionId(title), title, body: [] };
      continue;
    }

    if (current) {
      current.body.push(line);
    } else if (titleLine !== undefined) {
      introLines.push(line);
    }
  }

  if (current) {
    sections.push(finalizeSection(current));
  }

  return {
    projectId,
    title: titleLine ?? fallbackTitle(projectId),
    intro: trimSurroundingBlankLines(introLines).join('\n'),
    sections,
    resourcePath
  };
}

/**
 * Check a parsed detail against the required section list. Returns the ids of
 * sections that are missing or empty. Used by the content validator and by the
 * webview to decide whether a section should be rendered.
 */
export function missingRequiredSections(detail: ProjectDetail): string[] {
  const present = new Map(detail.sections.map((section) => [section.id, section]));
  return REQUIRED_PROJECT_SECTIONS
    .filter(({ id }) => {
      const section = present.get(id);
      return !section || section.body.trim().length === 0;
    })
    .map(({ id }) => id);
}

function finalizeSection(section: { id: string; title: string; body: string[] }): ProjectDetailSection {
  return {
    id: section.id,
    title: section.title,
    body: trimSurroundingBlankLines(section.body).join('\n')
  };
}

function trimSurroundingBlankLines(lines: string[]): string[] {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start].trim() === '') {
    start += 1;
  }
  while (end > start && lines[end - 1].trim() === '') {
    end -= 1;
  }
  return lines.slice(start, end);
}

function sectionId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fallbackTitle(projectId: string): string {
  return projectId
    .split('-')
    .map((part) => (part ? `${part.charAt(0).toUpperCase()}${part.slice(1)}` : part))
    .join(' ');
}
