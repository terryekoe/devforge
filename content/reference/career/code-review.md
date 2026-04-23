# Code Review

A code review is a structured conversation about a proposed change. Reviewers look for correctness, clarity, maintainability, security, and missing tests.

Good reviews focus on the code and the user impact, not the author.

## What reviewers check

- does the change do what it claims;
- would a new teammate understand it six months later;
- are edge cases and failure paths handled;
- are tests present where behavior is non-trivial;
- does the change fit the existing shape of the codebase.

## How to give a useful review

- read the description before the diff;
- start with the biggest question, not the smallest nit;
- explain why you would change something, not only what to change;
- separate blocking issues from optional suggestions;
- approve when the change is good enough, not when it is perfect.

## How to receive a review

- treat every comment as a question about the code, not about you;
- answer each comment, even if the answer is "I disagree, here is why";
- keep changes focused: new issues become new commits or new pull requests;
- thank reviewers when they catch something real.

## Why reviews matter beyond the bug count

Reviews spread knowledge across the team. Every reviewed change teaches at least one other person about that part of the system. Over time, that is often more valuable than any single bug caught.

## See also

- Concepts: `tests`, `comments`, `functions`, `error-handling`
- Career: [Pull Requests](./pull-requests.md), [Reading Code](./reading-code.md)
- Systems: [Version Control](../systems/version-control.md), [Debugging as a Practice](../systems/debugging.md)
