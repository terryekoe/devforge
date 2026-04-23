import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const extensionRoot = path.join(root, 'extensions/devforge-core');
const registry = JSON.parse(fs.readFileSync(path.join(extensionRoot, 'registry/concept-registry.json'), 'utf8'));
const byId = new Map(registry.map((concept) => [concept.id, concept]));
const { detectConceptInDocument, detectConceptsInDocument, locateConceptInDocument } = await import(
  pathToFileURL(path.join(extensionRoot, 'out/detectors.js'))
);
const { detectJavaScriptConceptIds } = await import(
  pathToFileURL(path.join(extensionRoot, 'out/jsAst.js'))
);

test('scanner detectors ignore comments and strings for structural concepts', () => {
  assert.equal(
    detectConceptInDocument(
      byId.get('functions'),
      documentFor('python', '# def fake_function():\nmessage = "def fake():"')
    ),
    false
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('conditionals'),
      documentFor('javascript', '// if (ready) {\nconst message = "if (ready) {";')
    ),
    false
  );
});

test('scanner detectors match real JavaScript and Python constructs', () => {
  assert.equal(
    detectConceptInDocument(
      byId.get('functions'),
      documentFor('python', 'def format_name(first, last):\n    return f"{first} {last}"')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('conditionals'),
      documentFor('javascript', 'if (ready) {\n  start();\n}')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('arrays-and-lists'),
      documentFor('javascript', 'tasks.push("run tests");')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('parameters'),
      documentFor('javascript', 'function greet(name) {\n  return `Hello ${name}`;\n}')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('comparison-operators'),
      documentFor('javascript', 'const canVote = age >= 18;')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('print-output'),
      documentFor('javascript', 'console.log(total);')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('environment-variables'),
      documentFor('javascript', 'const port = process.env.PORT || "3000";')
    ),
    true
  );
});

test('Python AST detector catches multiline constructs', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor('python', 'def format_name(\n    first,\n    last\n):\n    return f"{first} {last}"'),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('functions'), true);
});

test('Python AST detector catches async/await and list literals', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'python',
      'async def load_user():\n    tasks = [\n        "read",\n        "return",\n    ]\n    data = await read_user()\n    return data'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('functions'), true);
  assert.equal(matchedIds.has('async-await'), true);
  assert.equal(matchedIds.has('arrays-and-lists'), true);
});

test('Python AST detector catches added Level 1 concepts', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'python',
      'def can_vote(age):\n    minimum = 18\n    is_adult = age >= minimum\n    return is_adult'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('parameters'), true);
  assert.equal(matchedIds.has('return-values'), true);
  assert.equal(matchedIds.has('comparison-operators'), true);
  assert.equal(matchedIds.has('booleans'), true);
  assert.equal(matchedIds.has('expressions'), true);
});

test('Python AST detector catches execution and interaction concepts', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'python',
      'import os\nimport sys\nfrom pathlib import Path\n# read a name\nname = input("Name: ")\nprint(name)\nPath("notes.txt").read_text()\nif __name__ == "__main__":\n    print(os.environ.get("MODE"))\n    print(sys.argv)'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('comments'), true);
  assert.equal(matchedIds.has('print-output'), true);
  assert.equal(matchedIds.has('input'), true);
  assert.equal(matchedIds.has('files'), true);
  assert.equal(matchedIds.has('terminal'), true);
  assert.equal(matchedIds.has('environment-variables'), true);
});

test('JavaScript AST detector catches structural concepts from one buffer', () => {
  const concepts = detectJavaScriptConceptIds(
    `import { readFile } from "node:fs/promises";\n\nasync function loadReport(path) {\n  const raw = await readFile(path, "utf8");\n  const lines = raw.split("\\n");\n  const skipped = [];\n  for (const line of lines) {\n    if (line.length >= 1) {\n      console.log(line);\n    } else {\n      skipped.push(line);\n    }\n  }\n  return lines;\n}\n`,
    'javascript'
  );

  for (const id of [
    'imports',
    'modules',
    'functions',
    'parameters',
    'async-await',
    'variables',
    'scope',
    'strings',
    'loops',
    'conditionals',
    'comparison-operators',
    'booleans',
    'return-values',
    'print-output',
    'debugging',
    'arrays-and-lists'
  ]) {
    assert.equal(concepts.has(id), true, `expected ${id}`);
  }
});

test('JavaScript AST detector ignores constructs hidden in comments and strings', () => {
  const concepts = detectJavaScriptConceptIds(
    'const label = "function greet() { return 1; }";\n// class Example {}\n',
    'javascript'
  );

  assert.equal(concepts.has('functions'), false);
  assert.equal(concepts.has('classes'), false);
  assert.equal(concepts.has('return-values'), false);
  assert.equal(concepts.has('variables'), true);
  assert.equal(concepts.has('strings'), true);
  assert.equal(concepts.has('comments'), true);
});

test('TypeScript AST detector recognises type annotations and classes', () => {
  const concepts = detectJavaScriptConceptIds(
    'class Greeter {\n  message: string;\n  constructor(name: string) {\n    this.message = `Hello ${name}`;\n  }\n  greet(): string {\n    return this.message;\n  }\n}\n',
    'typescript'
  );

  assert.equal(concepts.has('classes'), true);
  assert.equal(concepts.has('functions'), true);
  assert.equal(concepts.has('parameters'), true);
  assert.equal(concepts.has('data-types'), true);
  assert.equal(concepts.has('strings'), true);
  assert.equal(concepts.has('return-values'), true);
});

test('JavaScript AST detector picks up environment, process, and test signals', () => {
  const concepts = detectJavaScriptConceptIds(
    'const port = process.env.PORT ?? "3000";\nconst [, , mode] = process.argv;\ntest("loads port", () => {\n  if (port !== undefined) {\n    return;\n  }\n});\n',
    'javascript'
  );

  assert.equal(concepts.has('environment-variables'), true);
  assert.equal(concepts.has('input'), true);
  assert.equal(concepts.has('terminal'), true);
  assert.equal(concepts.has('tests'), true);
  assert.equal(concepts.has('comparison-operators'), true);
});

test('JavaScript AST detector is used by the shared detector entry point', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'javascript',
      'async function loadUser() {\n  const tasks = ["read", "return"];\n  const data = await fetchUser();\n  return data;\n}\n'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('functions'), true);
  assert.equal(matchedIds.has('async-await'), true);
  assert.equal(matchedIds.has('arrays-and-lists'), true);
  assert.equal(matchedIds.has('return-values'), true);
});

test('JavaScript AST detector catches string-formatting, logical operators, and null values', () => {
  const concepts = detectJavaScriptConceptIds(
    'const name = null;\nconst greeting = `Hello, ${name ?? "friend"}!`;\nconst canSend = !!name && greeting.length > 0;\n',
    'javascript'
  );

  assert.equal(concepts.has('string-formatting'), true);
  assert.equal(concepts.has('logical-operators'), true);
  assert.equal(concepts.has('null-values'), true);
});

test('JavaScript AST detector catches regex literals and new RegExp()', () => {
  const concepts = detectJavaScriptConceptIds(
    'const iso = /^\\d{4}-\\d{2}-\\d{2}$/;\nconst fromInput = new RegExp("^" + input + "$");\nfunction isIso(value) {\n  return iso.test(value);\n}\n',
    'javascript'
  );

  assert.equal(concepts.has('regular-expressions'), true);
});

test('JavaScript AST detector does not flag division as a regex', () => {
  const concepts = detectJavaScriptConceptIds(
    'const half = total / 2;\nconst quarter = total / 4;\nconst ratio = numerator / denominator;\n',
    'javascript'
  );

  assert.equal(concepts.has('regular-expressions'), false);
});

test('Python AST detector catches regular expressions via import and re.compile', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'python',
      'import re\n\nPATTERN = re.compile(r"^(?P<year>\\d{4})-(?P<month>\\d{2})-(?P<day>\\d{2})$")\n\ndef parse(value):\n    match = PATTERN.match(value)\n    return match.groupdict() if match else None'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('regular-expressions'), true);
});

test('scanner detector catches regex fallback paths when AST is unavailable', () => {
  assert.equal(
    detectConceptInDocument(
      byId.get('regular-expressions'),
      documentFor('javascript', 'const pattern = new RegExp("^[0-9]+$");')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('regular-expressions'),
      documentFor('plaintext', 'import re\npattern = re.compile("^abc$")')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('regular-expressions'),
      documentFor('plaintext', 'just a normal line with no regex in it')
    ),
    false
  );
});

test('JavaScript AST detector catches database imports and require calls', () => {
  const concepts = detectJavaScriptConceptIds(
    'import Database from "better-sqlite3";\nconst pg = require("pg");\nconst db = new Database("notes.db");\n',
    'javascript'
  );

  assert.equal(concepts.has('databases'), true);
});

test('TypeScript AST detector picks up pg, prisma, and drizzle-orm imports', () => {
  const concepts = detectJavaScriptConceptIds(
    'import { Pool } from "pg";\nimport { PrismaClient } from "@prisma/client";\nimport { sql } from "drizzle-orm/sqlite-core";\n',
    'typescript'
  );

  assert.equal(concepts.has('databases'), true);
});

test('JavaScript AST detector does not flag unrelated imports as databases', () => {
  const concepts = detectJavaScriptConceptIds(
    'import path from "node:path";\nconst fs = require("node:fs");\nconst lodash = require("lodash");\n',
    'javascript'
  );

  assert.equal(concepts.has('databases'), false);
});

test('Python AST detector catches databases via sqlite3 and sqlalchemy imports', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor(
      'python',
      'import sqlite3\nfrom sqlalchemy.orm import Session\n\nconn = sqlite3.connect("notes.db")\nconn.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY)")'
    ),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));

  assert.equal(matchedIds.has('databases'), true);
});

test('scanner detector catches database fallback paths for databases concept', () => {
  assert.equal(
    detectConceptInDocument(
      byId.get('databases'),
      documentFor('javascript', 'const Database = require("better-sqlite3");\nconst db = new Database("notes.db");')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('databases'),
      documentFor('python', '# could use sqlite3 later\ndata = []')
    ),
    false
  );

  assert.equal(
    detectConceptInDocument(
      byId.get('databases'),
      documentFor('python', 'import sqlite3\nconn = sqlite3.connect(":memory:")')
    ),
    true
  );

  assert.equal(
    detectConceptInDocument(byId.get('databases'), documentFor('python', 'def p(c):\n    c.execute("SELECT 1")\n')),
    true
  );

  assert.equal(
    detectConceptInDocument(byId.get('databases'), documentFor('python', 'c.execute("not sql keywords here")\n')),
    false
  );
});

test('JavaScript AST detector catches prepare with SQL and sql tagged templates', () => {
  const prepareOnly = detectJavaScriptConceptIds('const stmt = db.prepare("DELETE FROM notes WHERE id = ?");\n', 'javascript');
  assert.equal(prepareOnly.has('databases'), true);

  const tagged = detectJavaScriptConceptIds('const q = sql`UPDATE notes SET body = ?`;\n', 'javascript');
  assert.equal(tagged.has('databases'), true);
});

test('Python AST detector catches databases from execute alone', async () => {
  const extensionUri = { fsPath: extensionRoot };
  const matches = await detectConceptsInDocument(
    registry,
    documentFor('python', 'def wipe(c):\n    c.executemany("INSERT INTO t VALUES (?)", rows)\n'),
    extensionUri
  );
  const matchedIds = new Set(matches.map((concept) => concept.id));
  assert.equal(matchedIds.has('databases'), true);
});

test('locateConceptInDocument returns the first triggering line for a concept', () => {
  const location = locateConceptInDocument(
    byId.get('functions'),
    documentFor('python', 'name = "Ada"\n\ndef greet(person):\n    return f"Hello {person}"')
  );

  assert.ok(location, 'expected a location');
  assert.equal(location.line, 2);
  assert.equal(location.snippet, 'def greet(person):');
});

test('locateConceptInDocument returns undefined when no match exists', () => {
  const location = locateConceptInDocument(
    byId.get('functions'),
    documentFor('python', 'name = "Ada"\nprint(name)\n')
  );

  assert.equal(location, undefined);
});

test('unsupported language does not match language-specific concepts', () => {
  assert.equal(
    detectConceptInDocument(
      byId.get('functions'),
      documentFor('plaintext', 'def format_name(first, last):\n    return first + last')
    ),
    false
  );
});

function documentFor(languageId, text) {
  return {
    languageId,
    getText() {
      return text;
    }
  };
}
