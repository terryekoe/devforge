# Command-Line Tools

Build small programs that ask for input, work with text and numbers, and print useful output. This is where you get comfortable running a program, reading its output, and editing it again.

## Goal

Write two or three short programs that take input from the keyboard, process it, and print a result. The point is not the programs themselves — it is to become fluent moving between the editor and the terminal, and to reach for variables, strings, and conditionals without thinking.

## Prerequisites

- You can open a terminal in your project folder.
- You can run a program in your chosen language (Python's `python file.py` or Node's `node file.js`).
- You know how to save a file and re-run it.

## Steps

1. **Greeter.** Ask the user for their name and greet them. Use a variable, a string, and `print` (Python) or `console.log` (JavaScript).
2. **Unit converter.** Ask for a number (e.g. kilometres) and print the converted value (e.g. miles). Practise reading input, converting types, and formatting the output with at most two decimal places.
3. **Safe divider.** Ask for two numbers and divide them. Handle the "divide by zero" case with a conditional rather than a crash. Use `and`/`or` / `&&`/`||` to guard against empty input too.
4. **Yes/no loop.** Wrap one of the tools above in a loop that asks "do another?" after each run and exits when the learner says no.

Aim for one file per tool. Keep the programs small — under 40 lines each.

## Success Criteria

- Each program runs from the terminal without editing the file.
- Input is echoed back in a clear sentence, not just a raw value.
- Number output is formatted (no `3.0000000000000004`).
- Bad or empty input does not crash the program.
- You can explain aloud what each line does.

## Stretch Goals

- Add a `--help` flag that prints usage and exits.
- Replace one `if`/`elif` chain with a dictionary lookup.
- Add a short comment at the top of each file describing what it does and how to run it.
