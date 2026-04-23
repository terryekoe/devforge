# API

API stands for Application Programming Interface. An API is the set of names, inputs, and outputs a program offers to other programs or to other parts of itself.

Every function signature is a tiny API. Every library you import exposes an API. A web service exposes an API over a network.

## What an API describes

- which operations are available;
- what inputs each operation accepts;
- what output or effect each operation produces;
- what errors the caller should expect.

## Using an API well

When you use an API, work against what it promises, not what it happens to do right now. Read the documentation and types before guessing. If the API does not document an edge case, treat that behavior as not guaranteed.

## Designing an API

When you write a function or module that other code depends on, you are designing an API. Useful APIs are:

- small enough to remember;
- consistent in naming and parameter order;
- honest about failure cases;
- stable across versions, or clear about what changed.

## See also

- Concepts: `functions`, `parameters`, `return-values`, `modules`, `imports`, `error-handling`
- Glossary: `abstraction`, `dependency`
