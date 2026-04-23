# Databases

A database is a program whose job is to store and retrieve structured data reliably. A file can do some of this; a database earns its keep when you need the data to survive crashes, serve several callers at once, and answer specific questions quickly.

## When to Reach For One

You probably do not need a database for a one-off script. You probably do need one when any of these is true:

- The data must outlive the process and be trusted on the next run.
- More than one caller reads or writes the data at the same time.
- You ask the same question often enough that scanning a file feels slow.
- You need invariants: unique IDs, foreign keys, or constraints the code must never violate.

Start small. SQLite is a real database that lives in a single file; you can ship it with your project and graduate later.

## Two Broad Shapes

- **Relational** (SQL) — rows and columns, joins, constraints. Examples: SQLite, PostgreSQL, MySQL. Best default for most applications.
- **Document or key-value** — flexible objects or simple lookups. Examples: MongoDB, Redis, DynamoDB. Best when the shape of the data is genuinely fluid or when you need extreme read speed on tiny lookups.

Most real systems use one primary database (usually relational) and maybe one specialized store for caching or queues.

## Vocabulary You Will Hit Immediately

- **Schema** — the shape of the data: tables, columns, types, constraints.
- **Query** — the question you are asking (`SELECT`, `find()`, `GET`).
- **Index** — a pre-sorted structure that makes one class of query fast at the cost of slower writes and more disk.
- **Transaction** — a group of changes that commit together or not at all.
- **Migration** — a versioned script that evolves the schema without losing data.
- **Connection / pool** — the open channel between your program and the database; pools reuse them so you do not pay setup cost on every query.

## In Python

```python
import sqlite3

def open_notes_db(path):
    conn = sqlite3.connect(path)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    return conn
```

For larger projects, an ORM such as SQLAlchemy lets you describe the schema in Python and generate the SQL. Treat the ORM as a convenience layer, not a reason to stop understanding the queries it issues.

## In JavaScript / TypeScript

```javascript
import Database from "better-sqlite3";

const db = new Database("notes.db");
db.prepare(
  `CREATE TABLE IF NOT EXISTS notes (
     id INTEGER PRIMARY KEY,
     title TEXT NOT NULL,
     body TEXT NOT NULL,
     created_at TEXT NOT NULL
   )`
).run();
```

For server projects, `pg` (PostgreSQL) and Prisma are common choices. For small local tools, `better-sqlite3` is hard to beat.

## How DevForge notices this concept

The extension treats recognizable database client imports (`sqlite3`, `better-sqlite3`, `pg`, ORMs, and similar) as signals. It also looks for SQL-shaped string literals passed to common methods such as `execute`, `prepare`, `query`, or `run`, and for tagged templates with a `sql` tag (as in some query builders). That keeps detection aligned with code that is actually talking to a database, not every string that happens to contain the letters “select”.

## Pitfalls

- **Storing state in memory.** An in-memory list "feels" simpler than a database, and then you restart the server and the data is gone. If the data matters past one run, put it somewhere that persists.
- **Trusting user input in SQL strings.** Always use parameterized queries. `"SELECT * FROM users WHERE name = '" + name + "'"` is how injection attacks happen; `"SELECT * FROM users WHERE name = ?"` with `name` as a separate parameter is how they do not.
- **Letting the schema drift.** A table column added "just for this one feature" and never documented becomes next year's migration mystery. Write migrations as code; commit them.
- **N+1 queries.** Looping over a list and running one query per item is the single most common performance bug with ORMs. If a query runs inside a loop, ask whether a single query with a join or an `IN (...)` clause would do the job.

## See Also

- Systems: [Databases (systems view)](../systems/databases.md) — what a database gives you and what it does not.
- Concepts: `files` — the mental bridge between a single text file and a database-backed store.
- Concepts: `error-handling` — failed writes, connection drops, and timeouts deserve explicit handling.
- Concepts: `async-await` — most real database drivers are async; blocking calls will bite you under load.
