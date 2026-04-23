# Contributing to DevForge

DevForge contributions can target code, concepts, curriculum, reference writing, translations, or build tooling.

## Concept Entries

Concepts live in `extensions/devforge-core/registry/concept-registry.json`.

Read `docs/CONTENT_MODEL.md` before adding or changing concepts. It defines the registry schema, reference expectations, curriculum placement rules, and examples of strong and weak entries.

Each concept needs:

- a stable `id`;
- a clear `name`;
- one of the supported levels;
- supported language IDs;
- a local detection rule;
- a concise summary;
- a complete explanation;
- short exercises;
- related concept IDs;
- a reference markdown path.

Concept entries are product surface area, not just content. A concept should explain a moment a learner will actually hit while writing code. Avoid keyword tips that trigger often but teach little.

The validation script enforces the corpus contract:

- every related concept ID must exist;
- every concept must appear in the learning path;
- every reference file must exist;
- each reference file must start with the concept title;
- runtime extension source must avoid common network APIs.
- detector samples must pass when detection behavior changes.

Run validation before opening a pull request:

```bash
npm run validate
npm run compile
npm test
npm run validate:detectors
npm run verify
```

`npm run verify` is the same verification chain used by CI: content validation, unit tests, detector validation, and extension packaging.

To inspect how an entry renders in the editor, launch the extension host and run `DevForge: Preview Concept Panel` from the command palette. The preview uses the live panel renderer and does not update local learning progress.

The repository includes `.vscode/launch.json`; press `F5` and choose `Run DevForge Core Extension` to start an extension host. The launch config runs the compile task first.

Use `DevForge: Search Reference` or the Reference sidebar to verify that new reference content appears in the offline library.

Detector behavior has sample coverage in `scripts/validate-detectors.mjs`. Add samples there when a concept detector gets smarter or a false positive is fixed.

Python detector changes may also require edits to `extensions/devforge-core/resources/python/detect_concepts.py`. Keep that helper standard-library only so it remains offline and packageable.

When testing detection timing manually, use `devforge.detectionDebounceMs` to tune edit-triggered scans. Keep the default conservative unless there is evidence from real editing sessions that it should change.

Automated tests live in `tests/` and run with Node's built-in test runner. Add tests there for detector regressions and progress storage behavior that should not depend on the full VS Code extension host.

When changing reminder behavior, preserve the current attention model: full panel for first encounters, short reminder for repeats, explicit actions for reference/known/dismissed states, and no repeated reminders after dismissal.

## Writing Tone

DevForge explains real terminology directly. Do not talk down to beginners. Define unfamiliar terms when they appear and connect them to code the learner can run.

## Product Fit Checklist

Before adding a feature or content set, ask:

- Does it strengthen the detection, explanation, path, reference, and progress loop?
- Does it work with no network at runtime?
- Does it appear inside the learner's editor workflow instead of sending them elsewhere?
- Does it respect private progress without streaks, scores, or nags?
- Would a contributor improve the shared corpus by editing normal repository files?
