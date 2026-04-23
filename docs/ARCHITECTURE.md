# DevForge Architecture

DevForge has two layers:

1. The editor fork, based on VSCodium.
2. The learning layer, implemented as the bundled `devforge-core` extension.

This starter repository implements the learning layer first because it can be developed and tested without building the full editor fork.

## System Shape

DevForge is designed around one local corpus and one local progress model. The concept registry is the source of truth for IDs, detection rules, explanations, exercises, related concepts, and reference paths. The curriculum and reference library should point back to those same IDs instead of inventing parallel structures.

This matters because every improvement to the corpus should compound across the product: better detection improves panel timing, clearer explanations improve reference quality, stronger relationships improve navigation, and curriculum placement gives progress meaning.

## Runtime Flow

1. The extension activates after startup.
2. It loads `registry/concept-registry.json` and `curriculum/learning-path.json` from the extension folder.
3. It loads private local progress from VS Code global extension storage.
4. It listens to document open, edit, and active editor change events.
5. It detects known concepts using language-aware local detectors, with registry regex as a fallback for concepts without a dedicated detector.
6. It opens a non-modal webview beside the editor for a new concept.
7. It marks the concept as encountered when the panel is closed.
8. It refreshes the learning path sidebar and status bar.

Edit-triggered scans are debounced so AST detection does not run on every keystroke. Opening a document or switching active editors scans immediately; text edits wait briefly for the learner to pause. The delay is controlled by `devforge.detectionDebounceMs`, defaulting to `450` and clamped between `100` and `2000`. `ScanScheduler` owns per-document timers and scan sequence numbers so older async detector results cannot open stale panels after newer edits.

First encounters open the full concept panel. The panel can open the reference entry, mark the concept as known, or mark it as known and suppress future reminders. Closing the full panel without choosing an action still marks the concept as encountered. Later encounters can open a shorter reminder panel once; the reminder can open the reference or suppress future reminders. Closing that reminder also marks it as dismissed so DevForge does not keep reminding the learner about the same concept.

Concept panels include the learner's own context: a breadcrumb showing where the concept sits in the learning path (`Level → Project → Milestone`), and a "Seen in your code" block with the file name, line number, and the triggering snippet. Snippet lookup uses `locateConceptInDocument`, which runs the registry regex in global mode and reports the first line of real content. If a concept has no location (for example, an AST-only match that the regex fallback does not cover), the block is omitted rather than shown empty. The snippet is tokenized offline by `snippetHighlighter.ts` and rendered with simple keyword/string/number/comment spans tied to VS Code theme tokens; no internet-hosted highlighter is used. A "Go to line" button on the snippet posts back to the extension, which opens the original document and selects the triggering line.

When the learner marks a concept encountered, DevForge checks whether every concept in the enclosing project has now been seen. If so, and the project is not already finished, a one-time information message offers to mark the project complete. The suggestion flag is stored in `progress.json` alongside encountered concepts and completed projects, so the prompt does not re-appear across sessions; marking a project incomplete clears the flag so the prompt can fire again the next time the learner finishes it. A per-session set layered on top prevents duplicate prompts within the same window.

The Reference sidebar is built from the same concept registry and markdown reference files. `ReferenceProvider` adapts the data for VS Code tree views, while `referenceModel.ts` owns the pure indexing logic for concepts, glossary, systems, and career documents. `DevForge: Search Reference` uses that same index for command palette search.

The Learning Path sidebar uses `learningPathModel.ts` to compute progress counts from local progress state. Levels, projects, and milestones show encountered/total counts, while concept rows keep their individual checkmarks.

Project rows also show whether the learner marked the **project finished** (`completedProjects` in `progress.json`), separate from how many concepts were encountered. Concept coverage appears as `Concepts X/Y · In progress` or `· Finished`. Right-click a project in the Learning Path to mark it complete or incomplete.

### Project Detail Pages

Each curriculum project has a dedicated markdown file at `content/projects/<project-id>.md` with a fixed section schema: `## Goal`, `## Prerequisites`, `## Steps`, `## Success Criteria`, `## Stretch Goals`. `projectDetailModel.ts` parses these files into sections at load time; the parser is pure (no filesystem side effects beyond the initial read) so tests and the validator share the same code path. `REQUIRED_PROJECT_SECTIONS` and `missingRequiredSections` let the content validator enforce that every project referenced in `learning-path.json` has a complete detail page on disk, and that no stray detail files exist for projects that no longer ship.

Clicking a project in the Learning Path sidebar opens `devforge.openProjectDetail`, which renders the parsed sections alongside a status badge (`Finished` or `In progress · X/Y concepts`), a breakdown of concepts grouped by milestone with encountered markers, and a Mark Complete / Reopen Project button that writes back to `ProgressStore`. Concept rows in the panel are buttons that open the standard reference panel through the same `devforge.openReferenceForConcept` command used by the sidebar. The command is also registered in the palette and as an inline tree-item action, and accepts either a project node or a raw project id string from other callers. When a project has no detail file, the panel still opens with a callout explaining which file to create — the validator will have already flagged this before the extension is packaged.

### Growing the Corpus

Adding a concept is a loop that exercises every part of the system at once: registry entry, detector (Python AST in `resources/python/detect_concepts.py`, JS/TS AST in `jsAst.ts`, language-aware fallback in `detectors.ts`), reference page in `content/reference/concepts/<id>.md`, curriculum placement in a milestone in `learning-path.json`, a sample in `scripts/validate-detectors.mjs`, and a detector test in `tests/detectors.test.mjs`. Two concepts in the Level 2 tier are the canonical end-to-end examples:

- `regular-expressions` — detected by the Python AST for `import re` and `re.*` call sites, by the JS/TS AST for `RegularExpressionLiteral` and `new RegExp(...)` nodes, and by a scanner fallback for unknown-language files. Its home is the `log-parser` project.
- `databases` — detected by the Python AST via a shared module-name matcher (`sqlite3`, `psycopg2`, `sqlalchemy`, `pymongo`, `asyncpg`, `aiosqlite`, `redis`, plus their dotted submodules); by `execute` / `executemany` call sites whose first argument is a string literal containing SQL-shaped keywords (`SELECT`, `INSERT`, `CREATE TABLE`, and a few others); by the JS/TS AST via `ImportDeclaration.moduleSpecifier`, `require("...")` calls, and dynamic `import("...")` calls against a central `databaseModuleNames` set (`better-sqlite3`, `pg`, `mongoose`, `mongodb`, `mysql2`, `typeorm`, `sequelize`, `knex`, `redis`, `ioredis`, `drizzle-orm`, `@prisma/client`, with prefix matching for submodules); by method calls `execute`, `executemany`, `query`, `prepare`, `run`, and `exec` when the first argument is a string or no-substitution template that matches the same keyword heuristic; by `TaggedTemplateExpression` nodes whose tag identifier is `sql` (common in query-builder libraries); and by a string-aware scanner fallback that keeps comments stripped but string contents intact so import specifiers and one-line SQL literals survive. Its home is the `notes-db` project.

Once a concept is in place, a new project can adopt it as the sole new concept of a milestone so the learner meets the concept in context rather than in isolation.

Systems-level references (in `content/reference/systems/`) complement the concept pages with longer-form documents that do not correspond 1:1 with a trigger in code. `debugging.md`, `version-control.md`, `command-line.md`, and `databases.md` cover how day-to-day development actually happens; these pages are indexed by `referenceModel.ts` so `DevForge: Search Reference` surfaces them alongside concepts. Concept pages cross-link to the relevant systems pages from a `## See also` section, and the systems pages link back to the matching concept pages so the graph is navigable in both directions.

## Offline Boundary

Runtime code must not call external services. The concept registry, curriculum, reference content, and progress store are all local files.

The validation script checks the extension source for common network APIs. That check is intentionally conservative; a runtime dependency on the network should be treated as an architecture violation unless the product specification changes.

## Product Quality Boundary

The concept engine should prefer quiet precision over broad interruption. A new detection rule is not only a regex, line scanner, or AST matcher; it is a product decision about when a learner's attention is worth interrupting.

The current detector module uses AST-backed paths for both supported languages plus language-specific local scanners as a fallback.

Python detection first tries the bundled `resources/python/detect_concepts.py` helper, which uses Python's built-in `ast` module. If Python is unavailable, the helper times out, or the learner's file is temporarily invalid while typing, DevForge falls back to local scanners.

JavaScript and TypeScript detection uses the TypeScript compiler API in process (`ts.createSourceFile`) from `jsAst.ts`. The walker looks at real AST nodes (`FunctionDeclaration`, `Constructor`, `IfStatement`, `BinaryExpression`, `AwaitExpression`, etc.) and a few property-access and call-expression patterns. A small supplementary scan catches comments via `ts.createScanner` and text-only signals such as `package.json` or a shebang line, neither of which sits in the AST. If the compiler fails to load for any reason, DevForge falls back to the local line scanners.

Detector contract for any future language path: fewer false positives, no runtime network calls, deterministic local behavior, and graceful fallback while code is incomplete.

Before adding a concept, verify that it has:

- a real trigger in learner-written code;
- an explanation that fits the trigger;
- a reference entry with the same title;
- valid related concept links;
- a curriculum milestone.

## Future Fork Integration

The VSCodium fork should:

- bundle `devforge-core`;
- set beginner-friendly defaults;
- replace branding and welcome screens;
- bundle offline language tooling;
- disable telemetry and crash reporting;
- provide an offline extension source.
