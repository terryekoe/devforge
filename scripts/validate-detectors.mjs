import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const outDir = path.join(root, 'extensions/devforge-core/out');
const detectorModule = path.join(outDir, 'detectors.js');
const registryPath = path.join(root, 'extensions/devforge-core/registry/concept-registry.json');

if (!fs.existsSync(detectorModule)) {
  console.error('Detector output not found. Run npm run compile first.');
  process.exit(1);
}

const { detectConceptInDocument, detectConceptsInDocument } = await import(pathToFileURL(detectorModule));
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const byId = new Map(registry.map((concept) => [concept.id, concept]));
const errors = [];
const extensionUri = { fsPath: path.join(root, 'extensions/devforge-core') };

const samples = [
  {
    name: 'Python comments do not trigger functions',
    concept: 'functions',
    languageId: 'python',
    text: '# def fake_function():\nmessage = "def fake():"',
    expected: false
  },
  {
    name: 'Python function definition triggers functions',
    concept: 'functions',
    languageId: 'python',
    text: 'def format_name(first, last):\n    return f"{first} {last}"',
    expected: true
  },
  {
    name: 'JavaScript comments do not trigger conditionals',
    concept: 'conditionals',
    languageId: 'javascript',
    text: '// if (ready) {\nconst message = "if (ready) {";',
    expected: false
  },
  {
    name: 'JavaScript conditional triggers conditionals',
    concept: 'conditionals',
    languageId: 'javascript',
    text: 'if (ready) {\n  start();\n}',
    expected: true
  },
  {
    name: 'Python import triggers imports',
    concept: 'imports',
    languageId: 'python',
    text: 'from pathlib import Path',
    expected: true
  },
  {
    name: 'JavaScript array mutation triggers arrays',
    concept: 'arrays-and-lists',
    languageId: 'javascript',
    text: 'tasks.push("run tests");',
    expected: true
  },
  {
    name: 'JavaScript function parameters trigger parameters',
    concept: 'parameters',
    languageId: 'javascript',
    text: 'function greet(name) {\n  return `Hello ${name}`;\n}',
    expected: true
  },
  {
    name: 'JavaScript return statement triggers return values',
    concept: 'return-values',
    languageId: 'javascript',
    text: 'function add(a, b) {\n  return a + b;\n}',
    expected: true
  },
  {
    name: 'JavaScript comparisons trigger comparison operators',
    concept: 'comparison-operators',
    languageId: 'javascript',
    text: 'const canVote = age >= 18;',
    expected: true
  },
  {
    name: 'JavaScript console output triggers print output',
    concept: 'print-output',
    languageId: 'javascript',
    text: 'console.log(total);',
    expected: true
  },
  {
    name: 'JavaScript environment variables trigger environment variables',
    concept: 'environment-variables',
    languageId: 'javascript',
    text: 'const port = process.env.PORT || "3000";',
    expected: true
  },
  {
    name: 'JavaScript file access triggers files',
    concept: 'files',
    languageId: 'javascript',
    text: 'fs.readFile("notes.txt", "utf8", callback);',
    expected: true
  },
  {
    name: 'JavaScript template literal triggers string formatting',
    concept: 'string-formatting',
    languageId: 'javascript',
    text: 'const greeting = `Hello, ${name}!`;',
    expected: true
  },
  {
    name: 'Python f-string triggers string formatting',
    concept: 'string-formatting',
    languageId: 'python',
    text: 'greeting = f"Hello, {name}"',
    expected: true
  },
  {
    name: 'JavaScript logical combination triggers logical operators',
    concept: 'logical-operators',
    languageId: 'javascript',
    text: 'const canEdit = isOwner && !isLocked;',
    expected: true
  },
  {
    name: 'Python "and" triggers logical operators',
    concept: 'logical-operators',
    languageId: 'python',
    text: 'if is_signed_in and has_permission:\n    show()',
    expected: true
  },
  {
    name: 'JavaScript null check triggers null values',
    concept: 'null-values',
    languageId: 'javascript',
    text: 'if (user === null || user === undefined) return;',
    expected: true
  },
  {
    name: 'Python None triggers null values',
    concept: 'null-values',
    languageId: 'python',
    text: 'user = None',
    expected: true
  },
  {
    name: 'Python re.compile call triggers regular expressions',
    concept: 'regular-expressions',
    languageId: 'python',
    text: 'import re\nPATTERN = re.compile(r"^\\d+$")',
    expected: true
  },
  {
    name: 'JavaScript regex literal triggers regular expressions',
    concept: 'regular-expressions',
    languageId: 'javascript',
    text: 'const ISO_DATE = /^\\d{4}-\\d{2}-\\d{2}$/;',
    expected: true
  },
  {
    name: 'JavaScript new RegExp triggers regular expressions',
    concept: 'regular-expressions',
    languageId: 'javascript',
    text: 'const pattern = new RegExp("^" + input + "$");',
    expected: true
  },
  {
    name: 'Plain text without regex does not trigger regular expressions',
    concept: 'regular-expressions',
    languageId: 'javascript',
    text: 'const a = 3 / 2;\nconst b = 4 / 2;',
    expected: false
  },
  {
    name: 'Python sqlite3 import triggers databases',
    concept: 'databases',
    languageId: 'python',
    text: 'import sqlite3\nconn = sqlite3.connect("notes.db")',
    expected: true
  },
  {
    name: 'Python SQLAlchemy from-import triggers databases',
    concept: 'databases',
    languageId: 'python',
    text: 'from sqlalchemy.orm import Session',
    expected: true
  },
  {
    name: 'JavaScript better-sqlite3 require triggers databases',
    concept: 'databases',
    languageId: 'javascript',
    text: 'const Database = require("better-sqlite3");\nconst db = new Database("notes.db");',
    expected: true
  },
  {
    name: 'TypeScript pg import triggers databases',
    concept: 'databases',
    languageId: 'typescript',
    text: 'import { Pool } from "pg";\nconst pool = new Pool();',
    expected: true
  },
  {
    name: 'Plain text mentioning sqlite in a comment does not trigger databases',
    concept: 'databases',
    languageId: 'python',
    text: '# someday we might use sqlite3 for this\ndata = []',
    expected: false
  },
  {
    name: 'Python execute with SQL triggers databases without db import line',
    concept: 'databases',
    languageId: 'python',
    text: 'def probe(conn):\n    conn.execute("SELECT 1")\n',
    expected: true
  },
  {
    name: 'JavaScript prepare with SQL triggers databases',
    concept: 'databases',
    languageId: 'javascript',
    text: 'const stmt = db.prepare("SELECT id FROM notes WHERE title = ?");\n',
    expected: true
  },
  {
    name: 'TypeScript sql tagged template triggers databases',
    concept: 'databases',
    languageId: 'typescript',
    text: 'const q = sql`SELECT id FROM notes`;\n',
    expected: true
  },
  {
    name: 'Python execute with non-SQL string does not trigger databases',
    concept: 'databases',
    languageId: 'python',
    text: 'conn.execute("just a label")\n',
    expected: false
  }
];

const astSamples = [
  {
    name: 'Python AST detects multiline function definitions',
    expectedConcepts: ['functions'],
    text: 'def format_name(\n    first,\n    last\n):\n    return f"{first} {last}"'
  },
  {
    name: 'Python AST detects multiline list literals',
    expectedConcepts: ['arrays-and-lists'],
    text: 'tasks = [\n    "write code",\n    "run tests",\n]'
  },
  {
    name: 'Python AST detects async functions and await',
    expectedConcepts: ['functions', 'async-await'],
    text: 'async def load_user():\n    data = await read_user()\n    return data'
  },
  {
    name: 'Python AST detects parameters, returns, comparisons, and expressions',
    expectedConcepts: ['parameters', 'return-values', 'comparison-operators', 'expressions'],
    text: 'def can_vote(age):\n    minimum = 18\n    return age >= minimum'
  },
  {
    name: 'Python AST detects comments, output, input, files, terminal, and env vars',
    expectedConcepts: ['comments', 'print-output', 'input', 'files', 'terminal', 'environment-variables'],
    text: 'import os\nimport sys\nfrom pathlib import Path\n# read a name\nname = input("Name: ")\nprint(name)\nPath("notes.txt").read_text()\nif __name__ == "__main__":\n    print(os.environ.get("MODE"))\n    print(sys.argv)'
  },
  {
    name: 'Python AST detects f-strings, logical operators, and None',
    expectedConcepts: ['string-formatting', 'logical-operators', 'null-values'],
    text: 'name = None\nif name is not None and name:\n    greeting = f"Hello, {name}"\nelse:\n    greeting = "Hello"'
  },
  {
    name: 'Python AST detects regular expressions via import and re.compile',
    expectedConcepts: ['regular-expressions'],
    text: 'import re\nPATTERN = re.compile(r"^(?P<year>\\d{4})-(?P<month>\\d{2})-(?P<day>\\d{2})$")\nmatch = PATTERN.match("2026-04-22")'
  },
  {
    name: 'Python AST detects regular expressions via from re import',
    expectedConcepts: ['regular-expressions'],
    text: 'from re import findall\nnumbers = findall(r"\\d+", "a1 b22 c333")'
  },
  {
    name: 'Python AST detects databases via sqlite3 and sqlalchemy imports',
    expectedConcepts: ['databases'],
    text: 'import sqlite3\nfrom sqlalchemy.orm import Session\n\nconn = sqlite3.connect("notes.db")'
  },
  {
    name: 'Python AST detects databases via execute with SQL string',
    expectedConcepts: ['databases'],
    text: 'def save(conn):\n    conn.execute("INSERT INTO notes (body) VALUES (\'hi\')")\n'
  }
];

for (const sample of samples) {
  const concept = byId.get(sample.concept);
  if (!concept) {
    errors.push(`${sample.name}: missing concept ${sample.concept}`);
    continue;
  }

  const actual = detectConceptInDocument(concept, documentFor(sample.languageId, sample.text));
  if (actual !== sample.expected) {
    errors.push(`${sample.name}: expected ${sample.expected}, got ${actual}`);
  }
}

for (const sample of astSamples) {
  const matches = await detectConceptsInDocument(registry, documentFor('python', sample.text), extensionUri);
  const matchedIds = new Set(matches.map((concept) => concept.id));
  for (const conceptId of sample.expectedConcepts) {
    if (!matchedIds.has(conceptId)) {
      errors.push(`${sample.name}: expected AST match for ${conceptId}`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join(os.EOL));
  process.exit(1);
}

console.log(`Validated ${samples.length} scanner samples and ${astSamples.length} Python AST samples.`);

function documentFor(languageId, text) {
  return {
    languageId,
    getText() {
      return text;
    }
  };
}
