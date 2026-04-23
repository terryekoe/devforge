# Pull Requests

A pull request is a proposal to merge one branch of code into another. It is the standard way teams review and discuss changes before they reach the main branch.

## What a pull request contains

- a title that summarizes the change in one line;
- a description that explains what changed and why;
- the diff: the exact code additions and removals;
- links to issues, tickets, or design notes if relevant;
- evidence that the change was tested.

## Writing a useful description

A good description answers:

- what user-visible problem does this solve;
- what did you change to solve it;
- what did you deliberately not change;
- how did you test it;
- what should reviewers look at first.

Short descriptions are fine. Missing descriptions cost the reviewer time they could have spent reading code.

## Keeping pull requests small

Small pull requests are reviewed faster, merged more often, and revert more cleanly when something breaks. If a change touches many unrelated areas, split it:

- one pull request for refactors;
- one pull request for new behavior;
- one pull request for configuration changes.

Each of these can ship on its own schedule.

## After review

- address comments or explain why you will not;
- keep the branch up to date with the main branch;
- re-request review when the change is ready again;
- merge cleanly, then delete the branch.

## See also

- Concepts: `tests`, `error-handling`, `comments`
- Career: [Code Review](./code-review.md), [Reading Code](./reading-code.md)
- Systems: [Version Control](../systems/version-control.md), [Command Line](../systems/command-line.md)
