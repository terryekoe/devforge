# Persistent Notes

A task list that lives in memory is a toy. A task list that survives a restart is a tool. This project teaches you what a database is for by building the smallest honest thing that needs one: a personal notes app that remembers, queries, and edits data across runs.

## Goal

Build a small command-line notes tool whose data lives in a SQLite database on disk. It should support adding a note, listing notes (with filters), editing a note, and deleting a note, with every change safely persisted so the next run sees the same state. The schema should be explicit, the queries should be parameterized, and the program should tell you what it did.

## Prerequisites

- You are comfortable writing functions, handling errors, and reading JSON/CSV.
- You have the Personal Task List and File Organizer projects (or equivalent comfort with files and the filesystem).
- You are willing to install one package (`sqlite3` in Python's standard library, `better-sqlite3` in Node) and read its docs.

## Steps

1. **Choose your stack and open a connection.** In Python, `import sqlite3` and call `sqlite3.connect("notes.db")`. In Node, install `better-sqlite3` and call `new Database("notes.db")`. Pick one language and do not switch halfway through.
2. **Write the schema as code.** Create a `notes` table with at least `id INTEGER PRIMARY KEY`, `title TEXT NOT NULL`, `body TEXT NOT NULL`, `created_at TEXT NOT NULL`, and `updated_at TEXT NOT NULL`. Wrap the `CREATE TABLE` in an idempotent `IF NOT EXISTS` so the program can run against a fresh or existing file.
3. **Separate storage from the CLI.** Put all SQL in a `notes_store` module with functions like `add_note(conn, title, body)`, `list_notes(conn, search=None, limit=20)`, `update_note(conn, id, title, body)`, `delete_note(conn, id)`. The CLI wires user input to these functions and does no SQL of its own.
4. **Use parameterized queries only.** Every value that came from the user goes in as a parameter (`?` placeholders), never via string concatenation. This is a security habit, not a style choice.
5. **Return real objects, not cursors.** `list_notes` should return a list of dicts/objects with named fields. The CLI formats them; the store does not decide how notes are displayed.
6. **Handle the failure paths.** Trying to update or delete an ID that does not exist should return a clear "not found" result, not crash. Writes that violate `NOT NULL` should raise your own error type with a useful message.
7. **Add one index that earns its keep.** Decide which query runs most often (probably "list notes where title matches X"). Add an index that supports it. In a comment near the `CREATE INDEX`, write one sentence about which query it helps and why.
8. **Ship a small CLI.** Make it feel like a real tool: `notes add "Title" "Body"`, `notes list`, `notes list --search regex`, `notes edit 7 --title "New"`, `notes delete 7`. Print a one-line confirmation after each write so the user is never guessing whether it worked.

## Success Criteria

- Stopping and restarting the program preserves every note.
- All SQL lives in the store module; the CLI never concatenates user input into a query.
- `list_notes` supports at least one filter (search, tag, or date range) and returns structured data.
- Attempting to edit or delete a missing ID returns a clear error rather than crashing.
- One explicit index exists with a comment explaining which query it supports.
- You can explain, in one sentence, why this design would still work if two copies of the CLI ran at the same time — or honestly describe the race condition it would hit.

## Stretch Goals

- Add a `tags` table plus a `note_tags` join table, with a migration script that upgrades an existing database without losing notes.
- Wrap multi-step edits in a transaction so partial failures roll back.
- Add an `--export json` flag that streams notes to stdout as JSON Lines (reusing the Log Parser's output habits).
- Write a small test suite with an in-memory SQLite database (`":memory:"`) so tests never touch the real file.
- Replace the hand-written SQL with a light ORM (SQLAlchemy, Drizzle, Prisma) for a second version — then compare how the two feel to read six months later.
