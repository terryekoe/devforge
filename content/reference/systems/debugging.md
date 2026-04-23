# Debugging as a Practice

Debugging is not a talent — it is a habit. The developers who look magical at it are usually not faster thinkers; they are slower guessers. They make fewer changes per minute, and every change answers a specific question. This page is about the habit, not the tools.

## The loop

Every debugging session is the same loop:

1. **Observe** what actually happened. Exact output, exact error, exact input.
2. **Form a hypothesis** about why. Narrow, falsifiable. "The path is wrong" is better than "something's broken".
3. **Test** the hypothesis with the smallest possible change or observation — a print, a breakpoint, a new input, a log line.
4. **Read** the new evidence carefully. Don't skim.
5. **Repeat** with a tighter hypothesis.

The loop is boring. That is a feature. The moments you "just try stuff" are the moments you stop learning anything from the next run.

## Make the bug reproducible before you fix it

If a bug only happens sometimes, fixing it is a guess. Before you change a single line:

- Find the exact input, configuration, or sequence of clicks that triggers it.
- Write it down as a command or a test case.
- Confirm the bug reproduces every time.

Now you have a success condition for the fix. Without it, "I can't reproduce it anymore" and "I fixed it" look the same.

## Tools, in order of usefulness

1. **Your eyes.** Read the error message. Then read it again, out loud. Most error messages tell you what went wrong and where. The mistake is to assume you know the cause and stop reading halfway.
2. **Print statements.** `print`, `console.log`, `dump`, `p`. Print the value that you think you know. You will be wrong about it often enough to be surprised.
3. **A debugger.** Set a breakpoint at the line before the failure. Step over, step into, step out. Inspect variables. A debugger turns your program into something you can walk through, which is very different from something you can argue about.
4. **A test.** Write a failing test that reproduces the bug. Now the fix has a gate. You will not accidentally undo the fix later, because the test will fail again.
5. **Version control.** `git log` and `git bisect`. Most bugs were introduced by a specific commit. Finding that commit is often faster than finding the bug.
6. **Logs.** For bugs that happen in production or across systems, logs are the only tool. Keep them structured (one record per event, with consistent fields) so you can search them.

## Common traps

- **"It worked yesterday."** It didn't. Something changed — your code, your data, your environment, or your dependencies. Find what.
- **Changing two things at once.** If the bug goes away, you don't know which change fixed it. Change one thing, run, observe, repeat.
- **Trusting the comment over the code.** Comments lie; code runs. If they disagree, assume the code is right until proven otherwise.
- **Debugging in your head.** If you have been staring at code for ten minutes without running it, you are not debugging. Run it.
- **Fixing the symptom.** The bug has a root cause. Silencing the symptom ("swallow the error", "add a null check at the callsite") without finding the root cause almost always pushes the same bug to a new place.

## When you are stuck

After 30 minutes without progress, change mode:

- **Explain the bug out loud** — to a rubber duck, a teammate, or a blank doc. Say exactly what you expected and exactly what you saw. The gap between those two sentences is where the bug lives.
- **Write down what you know and what you don't.** Two columns. Look at the second column.
- **Step away.** Ten minutes of walking solves more bugs per week than most editors. This is not a joke.
- **Simplify.** Delete code until the bug either vanishes or gets louder. Both outcomes give you information.

## What a good bug fix includes

- A clear description of the bug, in one sentence.
- A reproduction that failed before and passes now.
- A fix that addresses the cause, not only the symptom.
- A short note about why the fix is correct — not "what it does" but "why it is right".

## See Also

- [Debugging (concept)](../concepts/debugging.md) — the print/breakpoint/log vocabulary.
- [Tests](../concepts/tests.md) — how to turn a reproduction into a gate.
- [Version Control](./version-control.md) — finding the commit that introduced the bug.
- [Error Handling](../concepts/error-handling.md) — the difference between recovering from an error and hiding one.
