# Log Parser

Real logs are a mess: half-structured, half-prose, with just enough convention to be useful and just enough chaos to be annoying. A log parser is the smallest useful tool that turns that mess into rows you can count, filter, and graph. This project teaches regular expressions by using them for something they are actually good at.

## Goal

Build a command-line program that reads a plain-text log file, extracts the useful fields from each line with regular expressions, and writes a clean structured output (JSON or CSV). The program should skip unrecognized lines with a clear warning instead of crashing, and it should summarize the run at the end.

## Prerequisites

- You have the Personal Task List and File Organizer projects (or equivalent comfort reading files, looping, and raising errors).
- You can run a script from the terminal and pass it arguments.
- You are willing to stare at a log file for a minute before you start typing.

## Steps

1. **Pick a real log.** Grab something you actually produce: a web server access log, a build log, `git log --pretty`, or a few days of your shell history. Copy 100–300 lines into `sample.log`. Look at it. Notice where the structure holds and where it does not.
2. **Write the regex on paper first.** In a comment at the top of the file, describe each field you want to extract and what separates it from the next (spaces, brackets, a fixed width). Only then write the pattern.
3. **Parse one line at a time.** Write a `parse_line(line)` function that takes a single line and returns a dict/object of fields (or `None` when the line does not match). Use named capture groups — the field names in the output should come from the regex, not from a list of indices.
4. **Anchor and test.** Anchor your pattern with `^` and `$` so it matches the whole line, not a fragment. Add at least three example lines as unit tests: one normal, one edge case (empty field, unusual timestamp), one that should be rejected.
5. **Stream the file.** Open the log file and iterate line by line. Do not load the whole file into memory — logs get big. Count matched and unmatched lines as you go.
6. **Handle failure clearly.** When a line does not match, log a warning to `stderr` with the line number and the first 80 characters of the line. Do not silently drop it. Do not crash.
7. **Emit structured output.** Write one JSON object per matched line to `stdout` (JSON Lines format), or a CSV file if the fields are fixed. Make the output shape a deliberate choice — which tools downstream would be happy with it?
8. **Summarize.** At the end of the run, print to `stderr` how many lines were read, how many matched, how many were skipped, and how long it took. A tool you cannot feel is a tool you will not trust.

## Success Criteria

- The program accepts an input path as an argument and streams the file without loading it all into memory.
- `parse_line` is a pure function with tests that cover a success case, a skip case, and at least one tricky real-world shape.
- Unrecognized lines are reported, not swallowed; the exit code is non-zero only when the input file itself cannot be read.
- The structured output is valid JSON Lines or valid CSV — you can pipe it into `jq` or open it in a spreadsheet without manual cleanup.
- You can describe, in one sentence per group, what each named capture group in your regex is for.

## Stretch Goals

- Accept a `--pattern NAME` flag that switches between several named regexes (e.g. `nginx`, `git`, `custom`), each defined as a compiled regex with a comment.
- Compute basic statistics during the stream: most common log level, requests per minute, top 5 error messages.
- Add a `--since 2026-04-01` filter that compares the extracted timestamp against a threshold.
- Replace the hand-written regex with `re.VERBOSE` (Python) or a commented `RegExp` built from a template literal (JavaScript) so a new reader can actually understand it six months from now.
- Turn the parser into a library function and write a second CLI on top of it that watches a live log file (`tail -f` style) and prints each parsed record as it arrives.
