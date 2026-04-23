# Dependency

A dependency is any piece of code your program needs but did not write itself: a language standard library, an installed package, another file in the project, or a running service.

## Direct and transitive dependencies

A direct dependency is one your project declares. A transitive dependency is a dependency of a dependency. Most real projects have far more transitive dependencies than direct ones.

## Why dependencies matter

Each dependency adds value, but also:

- a version to keep track of;
- a source to trust;
- a possible security surface;
- a chance of breakage when it changes.

Treat every new dependency as a small commitment, not a free action.

## Working with dependencies

- Know whether an import is part of the language, your project, or an external package.
- Read the `README` or reference for a dependency before using it.
- Pin versions in lockfiles so builds are reproducible.
- Remove dependencies you no longer use.

## See also

- Concepts: `imports`, `modules`, `packages`, `environment-variables`
- Glossary: `api`, `abstraction`
