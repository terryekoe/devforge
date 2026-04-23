# Command Line

The command line — the terminal, the shell, the prompt — is where programs run. Most developer tools are command-line tools; most servers have no GUI at all. You do not need to memorize a hundred commands. You need a small core and a habit of reading help text.

## Why it matters

An editor is for writing code. A terminal is for running it, inspecting it, packaging it, deploying it, and debugging it. Skills that are painfully slow in a GUI — piping results, automating a repeat, chaining steps, working on a remote machine — are fast on the command line.

Shell skill compounds. Every tool you learn joins every other tool you already know, because pipes turn outputs into inputs.

## The two things running at once

When you type a command, two things are involved:

- **The shell** (bash, zsh, fish, PowerShell) — the program that reads your command, expands it, and runs it. It provides variables, history, loops, and tab completion.
- **The command** — the program that actually does the work (`ls`, `git`, `node`, `python`).

When something behaves strangely, ask: is this the shell doing something, or the command doing something? `echo $FOO` is the shell expanding `$FOO`. `ls *.md` is the shell expanding `*.md` before `ls` ever runs.

## The core commands

You can go far with these:

- `pwd` — where am I.
- `ls` (`ls -la`) — what's here.
- `cd <dir>` — change directory. `cd -` goes back. `cd` alone goes home.
- `cat <file>`, `less <file>` — read a file. `less` is better for long files (q to quit).
- `cp`, `mv`, `rm` — copy, move, remove. `rm` does not go to a trash can.
- `mkdir -p`, `rmdir` — make and remove directories.
- `echo`, `printf` — write text to stdout.
- `grep` (better: `rg`) — search for a pattern in files.
- `find` — locate files by name or other criteria.
- `head`, `tail` — the first or last N lines of a file. `tail -f` follows a file as it grows.
- `wc -l` — count lines.
- `sort`, `uniq -c` — sort lines and count duplicates.
- `curl`, `wget` — fetch URLs.
- `chmod`, `chown` — change permissions and ownership.

## Pipes, redirection, and substitution

This is the shell's superpower:

- `|` sends the output of one command as the input of the next: `cat log | grep ERROR | wc -l` counts error lines.
- `>` writes output to a file (overwriting). `>>` appends.
- `<` reads input from a file.
- `2>` redirects standard error. `2>&1` combines stderr and stdout into one stream.
- `$(...)` runs a command and substitutes its output. `` `...` `` does the same but is older and harder to nest.

If you learn one idea on this page, make it this one: every command is a small program that reads stdin, writes stdout, and writes stderr. Pipes let you assemble them into larger programs without writing any code.

## Arguments, options, and flags

Most commands take:

- **Positional arguments** — the thing to act on: `rm notes.txt`.
- **Short flags** — single letters with a dash: `ls -l`. Multiple can combine: `ls -la`.
- **Long flags** — words with two dashes: `grep --ignore-case`.
- **Options with values** — either `--file path/to/file` or `--file=path/to/file`.

When you don't know what a flag does, `command --help` or `man command` almost always answers.

## Environment and `$PATH`

- **Environment variables** are named values the shell passes to every program it runs. `PATH` lists directories where the shell looks for commands. `HOME` is your home directory. `EDITOR` is the program used to edit messages.
- Set one for a single command: `FOO=bar ./script.sh`.
- Set one for the rest of the session: `export FOO=bar`.
- Persist one across sessions: add `export FOO=bar` to `~/.zshrc`, `~/.bashrc`, or the equivalent config file.

"Command not found" usually means the program is not on `$PATH`, not that the program is missing.

## History, tab, and your future self

- **Up-arrow** and `Ctrl-R` search previous commands. Use them instead of retyping.
- **Tab** completes file names, commands, and (with plugins) flag names. It also tells you when you have a typo, because it will not complete.
- Aliases (`alias gs='git status'`) save keystrokes on commands you run 50 times a day.
- Scripts (`.sh` files) save workflows you run 50 times a year. Make them executable with `chmod +x script.sh`.

## Remote shells

SSH lets you run a shell on another machine as if you were sitting at it:

- `ssh user@host` — open a shell.
- `ssh user@host 'uptime'` — run one command and return.
- `scp file user@host:~/` — copy a file.
- `rsync -a local/ user@host:remote/` — copy a directory, only transferring what changed.

Most production debugging happens at the far end of an SSH connection. Comfort with the terminal is what makes that feel ordinary.

## Pitfalls

- **`rm -rf`** is permanent. Double-check the path. Never run it with a variable you have not inspected.
- **Quoting** matters. `rm my file.txt` tries to remove two files. `rm "my file.txt"` removes one. When in doubt, quote.
- **Spaces in paths** are not the terminal's friend. Use tab completion to get the quoting right.
- **Copying commands off the internet** without reading them first is how computers get owned.

## See Also

- [Terminal (concept)](../concepts/terminal.md) — the language-level view of argv and shebangs.
- [Version Control](./version-control.md) — Git lives on the command line.
- [Environment Variables](../concepts/environment-variables.md) — the concept; this page covers the surrounding shell.
- [Debugging](./debugging.md) — `tail -f` on a log file is still one of the best debugging tools ever made.
