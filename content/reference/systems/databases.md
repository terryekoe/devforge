# Databases

A database is a program that stores and retrieves structured data over time. Programs use databases when they need data to persist past a single run, to be shared across users, or to be queried in ways a single file would not support.

## Two broad shapes

- Relational databases store data in tables with rows and columns. Queries use SQL. Examples: PostgreSQL, SQLite, MySQL.
- Document and key-value stores store records as flexible objects or as simple key lookups. Examples: SQLite with JSON columns, Redis, DynamoDB.

Most real systems use one primary database plus a few specialized stores for caching, search, or queues.

## What a database gives you

- durability: data survives restarts and crashes;
- concurrency: many callers can read and write safely at once;
- queries: ways to ask specific questions faster than scanning files;
- constraints: rules that protect data from invalid states.

## What a database does not give you

A database is not automatic correctness. You still design:

- the schema: what tables, columns, and relationships exist;
- the indexes: which queries must be fast;
- the access patterns: who reads and writes which data;
- the migration plan: how the schema changes over time without breaking older code.

## Offline practice

Before connecting to a real database, practice the ideas locally:

- model a small dataset in a JSON file;
- write functions that read, update, and save it;
- think about what would break if two copies of the program ran at once.

Those same questions reappear at every database scale.

## See also

- Concepts: [Databases](../concepts/databases.md), `files`, `error-handling`, `async-await`, `data-types`
- Systems: [Command Line](./command-line.md), [Version Control](./version-control.md), `how-the-internet-works`
- Glossary: `api`, `dependency`
