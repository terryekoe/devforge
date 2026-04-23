# Abstraction

Abstraction means hiding detail behind a simpler name or interface.

A variable is an abstraction over a value. A function is an abstraction over a sequence of steps. A class is an abstraction over related data and behavior. A module is an abstraction over a file of reusable code. An API is an abstraction over another program.

Each layer lets the caller think about what the code does without needing to know how.

## Why it matters

Abstractions let programs grow without every part of the codebase understanding every other part. You can change the inside of a function without changing every place that calls it, as long as the name and the result stay consistent.

## Good abstractions

- have names that describe intent, not implementation;
- hide only what should be hidden, and leave the rest visible;
- can be understood without reading the code inside them.

## Weak abstractions

- rename the same operation without changing what it does;
- leak internal detail through confusing parameters;
- bundle unrelated responsibilities under one name.

## See also

- Concepts: `functions`, `classes`, `modules`, `imports`
- Glossary: `api`, `dependency`
