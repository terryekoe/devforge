# Reading Code

Most professional programming time is spent reading code, not writing it. New hires read the codebase, reviewers read pull requests, on-call engineers read stack traces, and everyone reads the code they wrote last month.

Reading code well is a skill you can practice on purpose.

## A method for reading unfamiliar code

1. Find the entry point: where does a user or another program start a request or a run.
2. Follow one real path through the code, ignoring branches you do not care about yet.
3. Name what each function does in your own words, not the original names.
4. Find the data: which structures move through the code, and how do they change.
5. Look for the boundaries: files, modules, packages, and network calls.

After one pass, you should be able to explain the shape of the code to someone else.

## Using the editor for reading

A good editor makes reading faster:

- jump to definition to follow a name to its source;
- find all references to see every caller;
- search across the project to see where a concept appears;
- use a debugger to watch real values move through real code.

These are not advanced features. They are daily reading tools.

## Reading your own code

Before sending a pull request, read the diff as if someone else wrote it. Ask:

- would I understand this if I had not just written it;
- is each function small enough to explain in one sentence;
- does the name match what the code actually does.

## See also

- Concepts: `functions`, `comments`, `scope`, `debugging`
- Career: [Code Review](./code-review.md), [Pull Requests](./pull-requests.md)
- Systems: [Debugging as a Practice](../systems/debugging.md), [Version Control](../systems/version-control.md)
