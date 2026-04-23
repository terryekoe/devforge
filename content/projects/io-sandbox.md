# I/O and Formatting Lab

You have already met strings, input, and the terminal in earlier projects. This lab folds them together on purpose: one small program that reads how it was invoked, asks the user for missing pieces, formats output clearly, and respects an optional environment default. The goal is fluency, not novelty.

## Goal

Build a single command-line program that greets the user by name, reports how it was run (script name and any extra arguments), and prints one formatted summary line that combines a value from the environment with something the user typed. Everything should read cleanly in the terminal: no mystery blank lines, no raw object dumps, no silent failures when input is empty.

## Prerequisites

- You have started Command-Line Tools and Personal Task List (or you can write functions, use `input` / `prompt`, and read `sys.argv` / `process.argv`).
- You know what an environment variable is and how to read one in your language.

## Steps

1. **Pick one language and stick to it.** Python or Node — not both in one repo for this lab.
2. **Read argv.** Print the program name (argv zero) and any additional arguments as a labeled line, e.g. `Args: foo, bar`. If there are no extra args, print `Args: (none)`.
3. **Read the user's name.** Prompt with a clear question. If they press Enter without typing, ask again once; if still empty, use a fallback name from an environment variable (`DEVFORGE_NAME` or `USER` / `USERNAME` on Unix / Windows). Say out loud which source you used.
4. **Format one summary line** with an f-string, template literal, or equivalent that includes: the name, the current date or time (your choice), and the first extra argument if present, otherwise the word `none`. Example shape: `Hello, Ada — run at 2026-04-23T14:00:00 — first arg: none`.
5. **Optional flag via env.** If `DEVFORGE_VERBOSE=1` (or truthy), print a second line that dumps the same data as key-value pairs for debugging. If unset or empty, skip that line entirely.
6. **Keep stderr clean.** Normal output goes to stdout; only real errors or your verbose debug block should consider stderr if your design needs it.

## Success Criteria

- Running the program with zero extra arguments and typing a name produces a single formatted summary line (plus optional verbose block when the env var is set).
- Running with `DEVFORGE_NAME=Pat` and pressing Enter twice at the name prompt uses `Pat` and states that the name came from the environment.
- Args are always visible in the output so you can tell `python app.py` from `python app.py one two`.
- No crashes on empty input; behavior is defined and explained in the output.
- You can point to the exact lines where argv, env, and formatting meet.

## Stretch Goals

- Accept `--name Pat` as well as the prompt, with a clear precedence order (document it in a comment).
- Support reading from a small JSON or `.env` file when present instead of prompting.
- Add a `--dry-run` flag that prints what would happen without calling `input` / `prompt`.
- Write one automated test that mocks argv and environment so the test does not need a real terminal.
