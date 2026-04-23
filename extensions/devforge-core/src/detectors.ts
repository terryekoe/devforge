import { execFile } from 'node:child_process';
import * as path from 'node:path';
import type * as vscode from 'vscode';
import { detectJavaScriptConceptIds } from './jsAst';
import { ConceptEntry } from './types';

type Detector = (text: string, languageId: string) => boolean;

const javascriptLanguageIds = new Set(['javascript', 'typescript']);

const languageAwareDetectors: Partial<Record<string, Detector>> = {
  variables: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^[A-Za-z_]\w*\s*=(?!=)/.test(line) && !line.startsWith('return '));
    }

    return codeLines(code).some((line) => /^(const|let|var)\s+[A-Za-z_$][\w$]*\s*=/.test(line));
  },
  comments: (text, languageId) => {
    if (languageId === 'python') {
      return text.split(/\r?\n/).some((line) => /^\s*#/.test(line));
    }

    return text.split(/\r?\n/).some((line) => /^\s*\/\//.test(line)) || /\/\*/.test(text);
  },
  strings: (text, languageId) => hasStringLiteral(text, languageId),
  conditionals: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^if\s+.+:\s*$/.test(line) || /^elif\s+.+:\s*$/.test(line));
    }

    return codeLines(code).some((line) => /^if\s*\(.+\)\s*\{?\s*$/.test(line));
  },
  loops: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^(for|while)\s+.+:\s*$/.test(line));
    }

    return codeLines(code).some((line) => /^(for|while)\s*\(.+\)\s*\{?\s*$/.test(line) || /^for\s*\(\s*(const|let|var)\s+.+\s+of\s+.+\)/.test(line));
  },
  functions: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^def\s+[A-Za-z_]\w*\s*\([^)]*\)\s*:/.test(line));
    }

    return codeLines(code).some((line) =>
      /^function\s+[A-Za-z_$][\w$]*\s*\([^)]*\)/.test(line) ||
      /^(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(async\s+)?\([^)]*\)\s*=>/.test(line) ||
      /^(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/.test(line)
    );
  },
  parameters: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^def\s+[A-Za-z_]\w*\s*\([^)]*[A-Za-z_]\w*[^)]*\)\s*:/.test(line));
    }

    return codeLines(code).some((line) =>
      /^function\s+[A-Za-z_$][\w$]*\s*\([^)]*[A-Za-z_$][\w$]*[^)]*\)/.test(line) ||
      /^(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*(async\s+)?\([^)]*[A-Za-z_$][\w$]*[^)]*\)\s*=>/.test(line)
    );
  },
  'return-values': (text, languageId) => {
    const code = codeOnly(text, languageId);
    return codeLines(code).some((line) => /^return\s+.+/.test(line));
  },
  booleans: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(True|False|true|false)\b/.test(code) || codeLines(code).some((line) => /(===|!==|==|!=|>=|<=|>|<)/.test(line));
  },
  'comparison-operators': (text, languageId) => {
    const code = codeOnly(text, languageId);
    return codeLines(code).some((line) => /(===|!==|==|!=|>=|<=|>|<)/.test(line));
  },
  'data-types': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return /\b(type|list|dict|str|int|float|bool)\s*\(/.test(code);
    }

    return /\b(typeof|Number|String|Boolean|Array)\b/.test(code);
  },
  expressions: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return codeLines(code).some((line) => /=\s*[^=\n]*(\+|-|\*|\/|%)[^=\n]*/.test(line));
  },
  scope: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return code.split(/\r?\n/).some((line) => /^\s{2,}[A-Za-z_]\w*\s*=/.test(line) || /^\s{2,}return\s+/.test(line));
    }

    return codeLines(code).some((line) => /^(let|const|var)\s+[A-Za-z_$][\w$]*\s*=/.test(line));
  },
  'arrays-and-lists': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /=\s*\[[^\]]*\]/.test(line) || /\.append\s*\(/.test(line));
    }

    return codeLines(code).some((line) => /=\s*\[[^\]]*\]/.test(line) || /\.push\s*\(/.test(line));
  },
  'objects-and-dictionaries': (text, languageId) => {
    const code = codeOnly(text, languageId);
    return codeLines(code).some((line) => /=\s*\{[^}]*[A-Za-z_$][\w$]*\s*:/.test(line) || /^\{[^}]*[A-Za-z_$][\w$]*\s*:/.test(line));
  },
  imports: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^import\s+[A-Za-z_][\w.]*|^from\s+[A-Za-z_][\w.]*\s+import\s+/.test(line));
    }

    return codeLines(code).some((line) => /^import\s+.+\s+from\s+|^import\s+['"]|^const\s+.+\s*=\s*require\s*\(/.test(line));
  },
  modules: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^import\s+[A-Za-z_][\w.]*|^from\s+[A-Za-z_][\w.]*\s+import\s+/.test(line));
    }

    return codeLines(code).some((line) => /^import\s+|^export\s+|^module\.exports\s*=|require\s*\(/.test(line));
  },
  'print-output': (text, languageId) => {
    const code = codeOnly(text, languageId);
    return codeLines(code).some((line) => /\b(print|console\.log)\s*\(/.test(line));
  },
  input: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(input|prompt|readline|process\.argv|sys\.argv)\b/.test(code);
  },
  files: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(open|read_text|write_text|readFile|writeFile|createReadStream)\b/.test(code);
  },
  debugging: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(debugger|breakpoint|pdb|console\.log|print)\b/.test(code);
  },
  terminal: (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(process\.argv|sys\.argv|__name__|if\s+__name__\s*==|#!\/usr\/bin\/env)\b/.test(code);
  },
  packages: (text) => /\b(package\.json|pip|npm|requirements\.txt|pyproject\.toml|node_modules)\b/.test(text),
  'environment-variables': (text, languageId) => {
    const code = codeOnly(text, languageId);
    return /\b(os\.environ|process\.env|getenv)\b/.test(code);
  },
  classes: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^class\s+[A-Za-z_]\w*(\([^)]*\))?\s*:/.test(line));
    }

    return codeLines(code).some((line) => /^class\s+[A-Za-z_$][\w$]*/.test(line));
  },
  'async-await': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^async\s+def\s+|^await\s+|\sawait\s+/.test(line));
    }

    return codeLines(code).some((line) => /^async\s+function\s+|\bawait\s+|=>\s*\{?\s*await\s+/.test(line));
  },
  'error-handling': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^try\s*:|^except\s+|^finally\s*:/.test(line));
    }

    return codeLines(code).some((line) => /^try\s*\{|^catch\s*\(|^finally\s*\{/.test(line));
  },
  tests: (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return codeLines(code).some((line) => /^def\s+test_[A-Za-z_]\w*\s*\(/.test(line));
    }

    return codeLines(code).some((line) => /^(test|it)\s*\(/.test(line));
  },
  'string-formatting': (text, languageId) => {
    if (languageId === 'python') {
      const stripped = stripPythonComments(text);
      return /f(['"])[^'"]*\{|\.format\s*\(|%\s*[sdif]/.test(stripped);
    }

    if (javascriptLanguageIds.has(languageId)) {
      const stripped = stripJavaScriptComments(text);
      return /`[^`]*\$\{|\.format\s*\(/.test(stripped);
    }

    return /`[^`]*\$\{|f['"][^'"]*\{|\.format\s*\(/.test(text);
  },
  'logical-operators': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return /\b(and|or|not)\b/.test(code);
    }

    if (javascriptLanguageIds.has(languageId)) {
      return /&&|\|\||\?\?|(^|[^\w!])!\s*[A-Za-z_$(]/.test(code);
    }

    return /&&|\|\||\band\b|\bor\b|\bnot\b/.test(code);
  },
  'null-values': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return /\bNone\b/.test(code);
    }

    if (javascriptLanguageIds.has(languageId)) {
      return /\b(null|undefined)\b/.test(code);
    }

    return /\b(None|null|undefined)\b/.test(code);
  },
  'regular-expressions': (text, languageId) => {
    const code = codeOnly(text, languageId);
    if (languageId === 'python') {
      return /\bre\.(?:compile|match|search|findall|sub|split|fullmatch)\s*\(/.test(code)
        || /^\s*import\s+re\b/m.test(code)
        || /^\s*from\s+re\s+import\b/m.test(code);
    }

    if (javascriptLanguageIds.has(languageId)) {
      return /\bnew\s+RegExp\s*\(/.test(code)
        || /\.(?:match|replace|search|split|matchAll|test|exec)\s*\(\s*\//.test(code)
        || /(^|[=,(\[{;\s])\/[^\/\n\s][^\/\n]*\/[gimsuy]*/.test(code);
    }

    return /\bre\.(?:compile|match|search|findall|sub|split|fullmatch)\s*\(|\bnew\s+RegExp\s*\(/.test(code);
  },
  databases: (text, languageId) => {
    const sqlCallPython =
      /\.(?:execute|executemany)\s*\(\s*r?["'][^"'\n]*\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE)\b[^"'\n]*["']/i;
    const sqlCallJs =
      /\.(?:prepare|query|run|exec|execute|executemany)\s*\(\s*["'][^"'\n]*\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE)\b[^"'\n]*["']/i;
    const sqlTagged = /\bsql\s*`[^`]*\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE)\b[^`]*`/i;

    if (languageId === 'python') {
      const stripped = stripPythonComments(text);
      const imports =
        /^\s*import\s+(?:sqlite3|psycopg|psycopg2|pymongo|sqlalchemy|asyncpg|aiosqlite|redis)(?:\s|,|$)/m.test(stripped)
        || /^\s*from\s+(?:sqlite3|psycopg|psycopg2|pymongo|sqlalchemy|sqlalchemy\.[\w.]+|asyncpg|aiosqlite|redis|mysql\.connector)\s+import\s+/m.test(
          stripped
        );
      return imports || sqlCallPython.test(stripped);
    }

    if (javascriptLanguageIds.has(languageId)) {
      const stripped = stripJavaScriptComments(text);
      const mod = /(?:from|require\s*\(|import\s*\()\s*['"](?:sqlite3|better-sqlite3|pg|pg-promise|mysql|mysql2|mongoose|mongodb|typeorm|sequelize|knex|redis|ioredis|drizzle-orm|@prisma\/client)(?:\/[^'"\n]+)?['"]/.test(
        stripped
      );
      return mod || sqlCallJs.test(stripped) || sqlTagged.test(stripped);
    }

    return (
      /\b(?:sqlite3|better-sqlite3|psycopg2|psycopg|pymongo|sqlalchemy|asyncpg|aiosqlite|mongoose|mongodb|mysql2|typeorm|sequelize|knex|ioredis|drizzle-orm)\b|@prisma\/client/.test(
        text
      ) || sqlCallPython.test(text) || sqlCallJs.test(text) || sqlTagged.test(text)
    );
  }
};

interface PythonAstResult {
  ok: boolean;
  concepts: string[];
}

export async function detectConceptsInDocument(
  concepts: ConceptEntry[],
  document: vscode.TextDocument,
  extensionUri: vscode.Uri
): Promise<ConceptEntry[]> {
  const languageId = document.languageId;

  if (languageId === 'python') {
    const astConceptIds = await detectPythonConceptIds(document.getText(), extensionUri);
    if (astConceptIds) {
      return concepts.filter((concept) => astConceptIds.has(concept.id));
    }
  }

  if (javascriptLanguageIds.has(languageId)) {
    const astConceptIds = detectJavaScriptConceptIds(document.getText(), languageId);
    if (astConceptIds) {
      return concepts.filter((concept) => astConceptIds.has(concept.id));
    }
  }

  return concepts.filter((concept) => detectConceptInDocument(concept, document));
}

export function detectConceptInDocument(concept: ConceptEntry, document: vscode.TextDocument): boolean {
  const text = document.getText();
  const detector = languageAwareDetectors[concept.id];

  if (detector && detector(text, document.languageId)) {
    return true;
  }

  if (detector) {
    return false;
  }

  const flags = concept.detection.flags ?? 'm';
  return new RegExp(concept.detection.pattern, flags).test(text);
}

export interface ConceptLocation {
  /** Zero-indexed line in the document where the trigger was found. */
  line: number;
  /** Trimmed source line ready for display. */
  snippet: string;
}

/**
 * Best-effort locator for the first line in the document that triggered the concept.
 * Uses the registry regex in global mode against the raw text (matching the behaviour
 * the learner can reason about) and skips leading newlines so the reported line is
 * where the real content starts.
 */
export function locateConceptInDocument(
  concept: ConceptEntry,
  document: vscode.TextDocument
): ConceptLocation | undefined {
  const text = document.getText();
  const baseFlags = concept.detection.flags ?? 'm';
  const flags = baseFlags.includes('g') ? baseFlags : `${baseFlags}g`;

  let pattern: RegExp;
  try {
    pattern = new RegExp(concept.detection.pattern, flags);
  } catch {
    return undefined;
  }

  const match = pattern.exec(text);
  if (!match) {
    return undefined;
  }

  const leading = match[0].match(/^(?:\r?\n)+/);
  const contentIndex = match.index + (leading ? leading[0].length : 0);
  const lineIndex = countNewlines(text.slice(0, contentIndex));
  const lines = text.split(/\r?\n/);
  const raw = lines[lineIndex] ?? '';

  return { line: lineIndex, snippet: raw.trim() };
}

function countNewlines(text: string): number {
  const matches = text.match(/\n/g);
  return matches ? matches.length : 0;
}

async function detectPythonConceptIds(text: string, extensionUri: vscode.Uri): Promise<Set<string> | undefined> {
  const scriptPath = path.join(extensionUri.fsPath, 'resources', 'python', 'detect_concepts.py');
  for (const executable of ['python3', 'python']) {
    const result = await runPythonAstHelper(executable, scriptPath, text);
    if (result?.ok) {
      return new Set(result.concepts);
    }
  }

  return undefined;
}

function runPythonAstHelper(executable: string, scriptPath: string, text: string): Promise<PythonAstResult | undefined> {
  return new Promise((resolve) => {
    const child = execFile(
      executable,
      [scriptPath],
      {
        timeout: 5000,
        maxBuffer: 1024 * 128
      },
      (error, stdout) => {
        if (error) {
          resolve(undefined);
          return;
        }

        try {
          const parsed = JSON.parse(stdout) as PythonAstResult;
          resolve(parsed.ok ? parsed : undefined);
        } catch {
          resolve(undefined);
        }
      }
    );

    child.stdin?.end(text);
  });
}

function codeLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function codeOnly(text: string, languageId: string): string {
  if (languageId === 'python') {
    return stripPythonCommentsAndStrings(text);
  }

  if (javascriptLanguageIds.has(languageId)) {
    return stripJavaScriptCommentsAndStrings(text);
  }

  return text;
}

function hasStringLiteral(text: string, languageId: string): boolean {
  if (languageId === 'python') {
    return /(^|[^A-Za-z_])(?:[rubfRUBF]{0,3})(['"])(?:\\.|(?!\2).)+\2/.test(stripPythonComments(text));
  }

  if (javascriptLanguageIds.has(languageId)) {
    return /(['"`])(?:\\.|(?!\1).)+\1/.test(stripJavaScriptComments(text));
  }

  return /(['"])(?:\\.|(?!\1).)+\1/.test(text);
}

function stripPythonComments(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      let quote: string | undefined;
      let escaped = false;
      for (let index = 0; index < line.length; index += 1) {
        const char = line[index];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === '\\') {
          escaped = true;
          continue;
        }
        if (quote) {
          if (char === quote) {
            quote = undefined;
          }
          continue;
        }
        if (char === '"' || char === "'") {
          quote = char;
          continue;
        }
        if (char === '#') {
          return line.slice(0, index);
        }
      }
      return line;
    })
    .join('\n');
}

function stripPythonCommentsAndStrings(text: string): string {
  return stripPythonComments(text).replace(/(?:[rubfRUBF]{0,3})(['"])(?:\\.|(?!\1).)*\1/g, '""');
}

function stripJavaScriptComments(text: string): string {
  return scanJavaScript(text, { stripStrings: false });
}

function stripJavaScriptCommentsAndStrings(text: string): string {
  return scanJavaScript(text, { stripStrings: true });
}

function scanJavaScript(text: string, options: { stripStrings: boolean }): string {
  let output = '';
  let mode: 'code' | 'lineComment' | 'blockComment' | 'string' = 'code';
  let quote = '';
  let escaped = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (mode === 'lineComment') {
      if (char === '\n') {
        mode = 'code';
        output += char;
      }
      continue;
    }

    if (mode === 'blockComment') {
      if (char === '*' && next === '/') {
        mode = 'code';
        index += 1;
      } else if (char === '\n') {
        output += char;
      }
      continue;
    }

    if (mode === 'string') {
      output += options.stripStrings && char !== '\n' ? ' ' : char;
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) {
        mode = 'code';
      }
      continue;
    }

    if (char === '/' && next === '/') {
      mode = 'lineComment';
      index += 1;
      continue;
    }

    if (char === '/' && next === '*') {
      mode = 'blockComment';
      index += 1;
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      mode = 'string';
      quote = char;
      output += options.stripStrings ? ' ' : char;
      continue;
    }

    output += char;
  }

  return output;
}
