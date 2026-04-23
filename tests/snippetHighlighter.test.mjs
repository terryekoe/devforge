import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const { highlightSnippet, tokenizeSnippet } = await import(
  pathToFileURL(path.join(root, 'extensions/devforge-core/out/snippetHighlighter.js'))
);

test('tokenizeSnippet returns a single code token for unknown languages', () => {
  assert.deepEqual(tokenizeSnippet('const x = 1', 'rust'), [
    { kind: 'code', text: 'const x = 1' }
  ]);
});

test('tokenizeSnippet identifies Python keywords, strings, numbers, and comments', () => {
  const tokens = tokenizeSnippet('def greet(name):  # hi', 'python');
  const kinds = tokens.map((token) => token.kind);
  assert.ok(kinds.includes('keyword'), 'expected def to be a keyword');
  assert.ok(kinds.includes('comment'), 'expected # hi to be a comment');

  const stringTokens = tokenizeSnippet("print('hello')", 'python');
  assert.ok(stringTokens.some((token) => token.kind === 'string' && token.text === "'hello'"));

  const numberTokens = tokenizeSnippet('count = 42', 'python');
  assert.ok(numberTokens.some((token) => token.kind === 'number' && token.text === '42'));
});

test('tokenizeSnippet handles JavaScript template literals and comments', () => {
  const tokens = tokenizeSnippet('const user = `hi ${name}`; // trailing', 'javascript');
  assert.ok(tokens.some((token) => token.kind === 'keyword' && token.text === 'const'));
  assert.ok(tokens.some((token) => token.kind === 'string' && token.text.startsWith('`')));
  assert.ok(tokens.some((token) => token.kind === 'comment' && token.text === '// trailing'));
});

test('highlightSnippet escapes HTML while wrapping tokens in spans', () => {
  const html = highlightSnippet('const html = "<div>";', 'typescript');
  assert.ok(html.includes('<span class="tok-keyword">const</span>'));
  assert.ok(html.includes('&lt;div&gt;'), 'expected < and > to be escaped');
  assert.ok(!html.includes('<div>'), 'raw HTML should not leak through');
});

test('highlightSnippet returns escaped text for unknown languages without spans', () => {
  const html = highlightSnippet('<unknown & risky>', 'rust');
  assert.equal(html, '&lt;unknown &amp; risky&gt;');
});
