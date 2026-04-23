# Content Model

DevForge content is built around one shared concept corpus. The concept registry, curriculum, reference library, concept panel, progress sidebar, and validation script all depend on the same concept IDs.

A concept entry is not only a lesson. It is the contract between detection, explanation, learning path placement, reference material, and private progress.

## Registry Location

Concepts live in:

```text
extensions/devforge-core/registry/concept-registry.json
```

Reference entries live in:

```text
content/reference/concepts/
```

Non-concept reference entries live in:

```text
content/reference/glossary/
content/reference/systems/
content/reference/career/
```

Curriculum placement lives in:

```text
extensions/devforge-core/curriculum/learning-path.json
```

## Concept Schema

Each registry entry has this shape:

```json
{
  "id": "functions",
  "name": "Functions",
  "level": "beginner",
  "languages": ["python", "javascript", "typescript"],
  "detection": {
    "kind": "regex",
    "pattern": "(^|\\n)\\s*def\\s+[A-Za-z_]\\w*\\s*\\(|(^|\\n)\\s*function\\s+[A-Za-z_$][\\w$]*\\s*\\(|=>",
    "flags": "m"
  },
  "summary": "A function packages a task behind a name.",
  "explanation": "A function lets you give a repeated or meaningful operation a name. That name becomes part of the vocabulary of your program.\n\nFunctions usually take inputs, do one focused job, and return or produce a result.",
  "exercises": [
    "Move repeated code into a small function.",
    "Add a parameter so the function can handle a second input."
  ],
  "related": ["variables", "imports"],
  "reference": "content/reference/concepts/functions.md"
}
```

## Field Rules

`id`

A stable lowercase identifier used across registry, curriculum, reference, and progress data. Use kebab case: `arrays-and-lists`, not `ArraysAndLists`.

Do not rename an ID casually. Renaming breaks existing local progress logs.

`name`

The human-readable title. The matching reference file must start with the same heading:

```markdown
# Functions
```

`level`

One of:

- `beginner`
- `intermediate`
- `advanced`
- `engineering`

The level describes when the concept belongs in the learning path, not how smart the learner is.

`languages`

VS Code language IDs where the detection rule applies. Current starter support is:

- `python`
- `javascript`
- `typescript`

Use only languages where the detection rule and explanation are accurate.

`detection`

The local rule used to decide when help appears. The current implementation supports `regex` rules.

Detection quality matters because timing is the product. A broad detector that fires constantly is worse than a narrow detector that catches a real learning moment.

Core concepts may also have language-aware detectors in `extensions/devforge-core/src/detectors.ts`. Python concepts first use the bundled AST helper at `extensions/devforge-core/resources/python/detect_concepts.py`, then fall back to scanners when the file is incomplete or Python is unavailable. JavaScript and TypeScript use the TypeScript compiler API via `src/jsAst.ts` and fall back to scanners if the compiler fails to load.

Registry regex should remain useful as fallback metadata for concepts that do not yet have a dedicated detector.

`summary`

One sentence that can stand alone in a sidebar, panel, or search result.

Good:

```text
A function packages a task behind a name.
```

Weak:

```text
Functions are important in programming.
```

`explanation`

The main concept-panel explanation. It should explain what the construct does, why it exists, and how to think about it in the code the learner just wrote.

Keep the tone direct and peer-level. Define terms without avoiding them.

`exercises`

Zero to three small actions the learner can try immediately in the current file. Exercises should be concrete and local.

Good:

```text
Move repeated code into a small function.
```

Weak:

```text
Research functional programming.
```

`related`

Existing concept IDs that help the learner navigate the corpus. Every related ID must already exist in the registry.

Prefer close conceptual neighbors over a long list.

`reference`

Path to the offline markdown reference entry. The file must exist and must start with `# {name}`.

## High-Quality Entry Checklist

A strong concept entry:

- detects a construct a learner actually writes;
- fires at a useful moment, not on every common keyword;
- explains why the concept exists, not only what syntax means;
- uses real terminology without talking down;
- includes exercises that can be done immediately;
- links only to existing related concepts;
- appears in at least one curriculum milestone;
- has a matching reference file;
- works with no network at runtime.

## Good Example

```json
{
  "id": "conditionals",
  "name": "Conditionals",
  "level": "beginner",
  "languages": ["python", "javascript", "typescript"],
  "detection": {
    "kind": "regex",
    "pattern": "(^|\\n)\\s*if\\s+.*:|(^|\\n)\\s*if\\s*\\(.+\\)\\s*\\{?",
    "flags": "m"
  },
  "summary": "A conditional lets a program choose between paths.",
  "explanation": "A conditional checks whether something is true and runs code based on the result. This is how programs respond to different inputs, states, and errors.\n\nThe important skill is to name the condition clearly in your mind: what exactly must be true for this branch to run?",
  "exercises": [
    "Add an else branch that handles the opposite case.",
    "Change the condition and observe which branch runs."
  ],
  "related": ["variables", "loops"],
  "reference": "content/reference/concepts/conditionals.md"
}
```

Why this works:

- the trigger maps to a recognizable code construct;
- the summary is short and useful;
- the explanation connects syntax to program behavior;
- the exercises are immediate;
- the related links exist;
- the concept belongs naturally in Level 1.

## Weak Example

```json
{
  "id": "clean-code",
  "name": "Clean Code",
  "level": "beginner",
  "languages": ["python", "javascript"],
  "detection": {
    "kind": "regex",
    "pattern": ".+",
    "flags": "m"
  },
  "summary": "Clean code is good code.",
  "explanation": "You should write clean code because it is easier to read.",
  "exercises": [
    "Make your code clean."
  ],
  "related": ["software-craft"],
  "reference": "content/reference/concepts/clean-code.md"
}
```

Why this fails:

- the detector fires on almost every file;
- the concept is too broad for a precise moment of intervention;
- the explanation does not teach a concrete mental model;
- the exercise is vague;
- the related concept does not exist;
- it is not tied to a specific curriculum milestone.

## Reference Entry Expectations

A concept reference file should be more durable than the panel explanation. The panel handles the immediate moment; the reference should support review and deeper understanding.

A reference entry should include:

- a first heading matching the concept name;
- a short definition;
- a runnable example;
- a note about common mistakes or tradeoffs where useful;
- links or names of related concepts when the reference viewer supports them.

Example:

```markdown
# Functions

A function packages a task behind a name.

```python
def format_name(first, last):
    return f"{first} {last}"
```

Good functions are focused. They accept the information they need, perform one clear job, and return a useful result.
```

Non-concept reference documents should also start with a single `#` title. That title is used by the Reference sidebar and search command.

## Curriculum Placement

Every concept must appear in at least one curriculum milestone. A concept without placement cannot contribute to progress, milestones, or the learning path.

Curriculum milestones should group concepts that naturally appear together in a project. For example, `variables` and `strings` fit in an early command-line tool because the learner will create text values and print them.

## Validation

Run:

```bash
npm run validate
npm run compile
npm test
npm run validate:detectors
```

The validator checks that:

- required fields exist;
- concept IDs are unique;
- detection regexes compile;
- reference files exist;
- reference headings match concept names;
- related concepts exist;
- every concept appears in the learning path;
- extension runtime source avoids common network APIs.

Validation passing does not prove a concept is good. It proves the concept is connected to the system. Human review still needs to judge timing, clarity, and usefulness.

`npm run validate:detectors` checks representative detector behavior, including Python AST cases that line-based scanners do not reliably catch. Add a sample there whenever a detector bug is fixed.

## Previewing Panels

Concept authors can preview panel rendering before packaging:

1. Open the repository in VS Code or VSCodium.
2. Press `F5` to launch the extension host.
3. Run `DevForge: Preview Concept Panel` from the command palette.
4. Pick a concept from the list.

The preview uses the same webview renderer as the live concept panel and does not mark the concept as encountered.
