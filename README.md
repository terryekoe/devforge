# DevForge IDE

DevForge is an offline-first code editor project based on the product specification in `DevForge_Product_Specification.txt`.

This repository starts with the part that can be built independently from the VSCodium fork: a bundled VS Code-compatible extension named `devforge-core`. The extension provides the learning layer:

- local concept detection for Python and JavaScript;
- Python and TypeScript AST-backed detection with local scanner fallback;
- an offline concept registry covering Level 1 fundamentals, Level 2 intermediate topics, and cross-cutting concepts such as regular expressions and databases;
- local progress tracking, including project-completion state;
- a learning path sidebar with per-project detail pages (goal, prerequisites, steps, success criteria, stretch goals), including three Level 1 and four Level 2 curriculum projects;
- a reference sidebar and searchable offline reference command, including systems-level pages on debugging, version control, and the command line;
- concept explanation webviews with curriculum breadcrumbs, go-to-line snippets, and offline syntax highlighting;
- markdown reference and project content stored in the repo.

The eventual editor fork should bundle this extension and the offline language tooling described in the product specification.

## Product Edge

DevForge should compound as a system, not grow as a pile of tips. The defensible asset is one local corpus that connects detection rules, explanations, exercises, curriculum milestones, reference entries, and private progress history.

Every feature should strengthen that loop:

- detect a real construct in the current file;
- explain it at the moment it appears;
- connect it to the learning path and reference library;
- record progress locally;
- improve the shared corpus for future users.

Features that add noisy popups, disconnected lessons, online runtime dependencies, or content that cannot be traced back to the corpus work against the product.

## Repository Layout

```text
extensions/devforge-core/   VS Code extension for the concept engine
content/reference/          Offline reference markdown
content/projects/           Per-project detail pages (goal, steps, success criteria)
docs/                       Architecture and contributor notes
scripts/                    Local validation tools
build/                      Packaging notes and future installer scripts
```

## Current Development Commands

```bash
npm run validate
npm run compile
npm test
npm run validate:detectors
npm run verify
```

After installing extension development dependencies:

```bash
npm install
npm run package:extension
```

Open this repository in VS Code or VSCodium, press `F5`, and choose `Run DevForge Core Extension` to launch the extension host. Use `DevForge: Preview Concept Panel` from the command palette to inspect concept explanations without packaging the extension. Use `DevForge: Search Reference` to search concepts, glossary, systems, and career reference entries.

The workspace also includes VS Code tasks for `compile`, `validate`, `validate:detectors`, and `package:extension`.

CI runs the same verification chain on push and pull requests using GitHub Actions.

## Useful Settings

- `devforge.enableConceptPanels`: show or hide automatic concept panels.
- `devforge.detectionDebounceMs`: delay after text edits before scanning for concepts. Default is `450`; allowed range is `100` to `2000`.

## Offline Rule

Runtime code must not make network calls. Content, curriculum, and progress data are read from local files only.
