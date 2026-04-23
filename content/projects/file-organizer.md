# File Organizer

Build a program that reads files in a folder and sorts them into subfolders by rule. This is your first project that touches the outside world (the filesystem) and has to behave well when things go wrong.

## Goal

Write a tool that, given a source folder, moves each file into a destination subfolder based on rules you define (for example: images into `images/`, PDFs into `docs/`, everything else into `other/`). The program should be safe to re-run, should not lose files, and should tell the user what it did.

## Prerequisites

- You can write and run functions across multiple files.
- You can read and use a language's standard library docs offline (Python `os` / `pathlib`, Node `fs` / `path`).
- You are comfortable with lists, dictionaries, and simple loops.

## Steps

1. **List files.** Write a function that returns all files in a given folder (not directories, not hidden files). Do not recurse yet.
2. **Classify.** Write a function that takes a file name and returns a category string (e.g. `"images"`, `"docs"`, `"other"`). Drive it from a rule table (dictionary of extensions → category) so rules are easy to add.
3. **Move safely.** Write a function that moves a file into `destination/<category>/`. Create the target folder if it does not exist. If a file with the same name is already there, append a number to avoid overwriting.
4. **Wrap in a class.** Put the rules, source path, and destination path into an `Organizer` class. Keep the functions above as methods so the main program reads like one small script.
5. **Handle failures.** Around each move, catch the errors that can actually happen (permission denied, file vanished between listing and moving). Log them and continue — do not stop at the first bad file.
6. **Configure from env.** Read the source and destination paths from environment variables (`ORGANIZER_SRC`, `ORGANIZER_DST`) with sensible defaults. Read the rules from a small JSON file next to the program so non-programmers can edit them.
7. **Dry-run mode.** Add a flag that prints what would happen without moving anything. Use this to test new rules safely.

## Success Criteria

- Running the program twice on the same folder is safe: nothing is duplicated, nothing is lost.
- A file the program cannot move produces a clear log line and does not abort the run.
- Rules live in a file, not in code, and adding a new extension does not require editing a function.
- The program exits with a short summary: `Moved 12 files · 1 skipped · 0 errors`.
- You can point the tool at a folder you have never seen and reason about what it will do.

## Stretch Goals

- Add a `--recursive` flag that descends into subfolders.
- Support "leave in place" rules (e.g. keep `README.md` where it is).
- Write a small test that creates a temp folder, drops files into it, runs the organizer, and asserts the result. This is the on-ramp to the next project.
- Log every action to a JSON file so another program could undo the run.
