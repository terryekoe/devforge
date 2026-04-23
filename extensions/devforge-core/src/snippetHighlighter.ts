type SnippetTokenKind = 'code' | 'keyword' | 'string' | 'comment' | 'number';

export interface SnippetToken {
  kind: SnippetTokenKind;
  text: string;
}

const pythonKeywords = new Set([
  'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
  'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
  'raise', 'return', 'True', 'try', 'while', 'with', 'yield'
]);

const javaScriptKeywords = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends',
  'false', 'finally', 'for', 'from', 'function', 'get', 'if', 'implements',
  'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null', 'of',
  'private', 'protected', 'public', 'readonly', 'return', 'set', 'static',
  'super', 'switch', 'this', 'throw', 'true', 'try', 'type', 'typeof',
  'undefined', 'var', 'void', 'while', 'yield'
]);

/**
 * Split a single line of source text into coarse tokens for display. The
 * tokenizer deliberately handles only the shapes that appear in a learner's
 * trigger snippet (comments, strings, numbers, identifiers/keywords); it is
 * not a full lexer. Unknown languages fall back to a single `code` token so
 * the snippet still renders unchanged.
 */
export function tokenizeSnippet(line: string, languageId: string): SnippetToken[] {
  const isPython = languageId === 'python';
  const isJavaScript = languageId === 'javascript' || languageId === 'typescript';
  if (!isPython && !isJavaScript) {
    return [{ kind: 'code', text: line }];
  }

  const keywords = isPython ? pythonKeywords : javaScriptKeywords;
  const lineCommentStart = isPython ? '#' : '//';
  const tokens: SnippetToken[] = [];
  let buffer = '';

  const flushBuffer = () => {
    if (!buffer) {
      return;
    }
    const parts = buffer.split(/(\b[_A-Za-z$][_A-Za-z0-9$]*\b|\b\d+(?:\.\d+)?\b)/g);
    for (const part of parts) {
      if (!part) {
        continue;
      }
      if (/^\d+(?:\.\d+)?$/.test(part)) {
        tokens.push({ kind: 'number', text: part });
      } else if (keywords.has(part)) {
        tokens.push({ kind: 'keyword', text: part });
      } else {
        tokens.push({ kind: 'code', text: part });
      }
    }
    buffer = '';
  };

  let index = 0;
  while (index < line.length) {
    const char = line[index];

    if (line.startsWith(lineCommentStart, index)) {
      flushBuffer();
      tokens.push({ kind: 'comment', text: line.slice(index) });
      index = line.length;
      continue;
    }

    if (!isPython && line.startsWith('/*', index)) {
      flushBuffer();
      const close = line.indexOf('*/', index + 2);
      const end = close === -1 ? line.length : close + 2;
      tokens.push({ kind: 'comment', text: line.slice(index, end) });
      index = end;
      continue;
    }

    if (char === '"' || char === "'" || (!isPython && char === '`')) {
      flushBuffer();
      const quote = char;
      let end = index + 1;
      let escaped = false;
      while (end < line.length) {
        const inner = line[end];
        if (escaped) {
          escaped = false;
          end += 1;
          continue;
        }
        if (inner === '\\') {
          escaped = true;
          end += 1;
          continue;
        }
        if (inner === quote) {
          end += 1;
          break;
        }
        end += 1;
      }
      tokens.push({ kind: 'string', text: line.slice(index, end) });
      index = end;
      continue;
    }

    buffer += char;
    index += 1;
  }

  flushBuffer();
  return tokens;
}

/**
 * Produce an HTML-escaped rendering of a snippet with simple token-class spans
 * (`.tok-keyword`, `.tok-string`, `.tok-number`, `.tok-comment`). The output
 * is safe to inject into a `<pre>` block.
 */
export function highlightSnippet(snippet: string, languageId: string): string {
  const tokens = tokenizeSnippet(snippet, languageId);
  return tokens.map(renderSnippetToken).join('');
}

function renderSnippetToken(token: SnippetToken): string {
  if (token.kind === 'code') {
    return escapeHtml(token.text);
  }
  return `<span class="tok-${token.kind}">${escapeHtml(token.text)}</span>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
