# Product Strategy

DevForge is hardest to copy when the learning layer compounds around a shared local corpus and a precise moment of intervention. It should not become a generic overlay of keyword tips.

## The Compounding Loop

The core loop is:

1. A learner writes real code in a real editor.
2. The concept engine detects a construct in the current file.
3. A non-blocking panel explains the concept at the moment it matters.
4. The explanation links to the same concept in the learning path and reference library.
5. The local progress store records the encounter privately.
6. Contributors improve the same registry, curriculum, and markdown artifacts.

Each improvement should make multiple surfaces better: detection, sidebar progress, reference search, milestone completion, and future explanations.

## Strategic Constraints

### One Corpus

Concepts, curriculum, and reference entries must share stable concept IDs. A concept is not complete until it has:

- a detection rule;
- an explanation;
- exercises;
- a reference entry;
- a place in the learning path;
- valid related concept links.

### One Progress Model

Progress is private local state. It should represent concepts encountered and dismissed, not engagement streaks, scores, leaderboards, or other pressure mechanics.

First encounters deserve the full explanation and explicit controls. Repeat encounters should be lighter: a short reminder, a path back to the reference, and then silence once the learner dismisses it.

### One Moment of Intervention

Help appears because the learner encountered a construct in their code. The product should optimize timing, relevance, and quietness before adding more surfaces.

### Offline Completeness

Runtime features must not depend on network calls. Offline is not only a distribution feature; it forces predictable behavior, privacy, and suitability for schools, labs, travel, and low-bandwidth environments.

### Real Editor Workflow

DevForge should teach professional habits while teaching syntax: files, terminal, Git, debugging, tests, and project structure. Browser-style sandbox lessons are not the center of the product.

## Anti-Goals

Avoid:

- thin tips on common keywords;
- noisy popups;
- disconnected lessons that do not map to concept IDs;
- copied documentation with no DevForge context;
- online runtime dependencies;
- gamified nagging;
- explanations that talk down to beginners.

## Contribution Standard

A contribution should make the shared system richer. New concepts should connect to existing concepts, appear in a curriculum milestone, include a reference entry, and improve a real moment where a learner might be confused.
