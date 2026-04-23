# Version Control

Version control is how programs keep track of themselves over time. It records every change as a snapshot, lets you move between those snapshots, and lets different people work on the same code without stepping on each other. This page is about the ideas; the dominant tool is Git.

## Why version control exists

Without version control, the answer to "what did this code look like last Tuesday?" is "nobody knows." That is fine for a weekend script and dangerous for anything else.

With version control, you get:

- **A timeline.** Every version of every file is recoverable.
- **Attribution.** Every change has an author, a time, and a message.
- **Branches.** You can work on a risky idea without touching the version everyone else is using.
- **Merging.** Two people can change the same file and combine their work.
- **A safety net.** You can always get back to the last state that worked.

## The core vocabulary

- **Repository (repo).** The whole project, plus its full history.
- **Working tree.** The files as they exist on disk right now.
- **Staging area (index).** A buffer where you pick which changes go into the next commit.
- **Commit.** A snapshot of the staged changes, plus a message explaining them. Commits are the unit of history.
- **Branch.** A moving pointer to a sequence of commits. `main` is the branch everyone tracks; feature branches are temporary.
- **Remote.** A copy of the repo somewhere else — usually on GitHub, GitLab, or a private server.
- **Push / pull / fetch.** Sending commits to a remote, receiving them, and checking for them without applying them.
- **Merge / rebase.** Two ways of combining work from different branches.
- **Tag.** A permanent label on a specific commit, usually used for releases.

## The daily loop

For most developers, most days, it is:

1. `git status` — see what has changed.
2. `git diff` — read the changes, not just list them.
3. `git add <file>` — stage the changes you mean to commit.
4. `git commit -m "why this change"` — record them with a message that answers "why", not "what".
5. `git push` — share them.

Before you start new work, `git pull` to incorporate anything others have pushed.

## Writing a useful commit message

A commit message is a note to your future self and your teammates. A useful one:

- Has a short subject line (< 70 chars) describing the change in the imperative ("Add log parser regex helper", not "Added" or "Adds").
- Is followed by a blank line and then a paragraph explaining *why* the change is needed. The "what" is already in the diff.
- Mentions the trade-offs, the reason for picking this approach over others, or a link to a ticket.

A bad commit message is `fix`, `update`, or `wip`. A bad habit is making one commit per week and cramming the whole week into it.

## Branches, in plain terms

A branch is a free undo button. When you start something risky — a refactor, an experiment, a fix that might get worse before it gets better — start a branch. If it works, merge it. If it does not, throw it away.

Keep branches short-lived. A branch that sits for weeks is hard to merge because the rest of the code moved on. Most teams merge feature branches back within a few days.

## Merge vs rebase

Both combine two branches, but they tell different stories:

- **Merge** keeps every commit and adds a merge commit that ties them together. History shows exactly what happened.
- **Rebase** rewrites your commits so they appear *after* the latest commits on the target branch. History is linear but no longer matches the real timeline.

Neither is wrong. Teams pick one and stick to it. When in doubt, merge.

## Three habits that save hours

1. **Commit small.** If your commit message needs the word "and", split it into two commits.
2. **Pull before you start.** Starting work on an old copy of the codebase is how you spend an afternoon resolving conflicts.
3. **Don't force-push shared branches.** `git push --force` on `main` is almost always a mistake and can delete work from other people.

## Recovering from mistakes

Version control makes most mistakes recoverable:

- `git restore <file>` — throw away uncommitted changes to a file.
- `git reset HEAD~1 --soft` — undo the last commit but keep the changes staged.
- `git revert <sha>` — create a new commit that undoes an earlier one without rewriting history.
- `git reflog` — the real safety net. Every recent change to any branch pointer is listed here. If you think you lost a commit, look in the reflog first.

## See Also

- [Debugging](./debugging.md) — `git bisect` is how you find the commit that introduced a bug.
- [Command Line](./command-line.md) — Git is a terminal tool; comfort with the shell compounds here.
- [Packages](../concepts/packages.md) — dependency files like `package.json` and `requirements.txt` live under version control alongside your code.
