# Personal Task List

Store, update, and display structured data. This project moves you from single values to collections and from scripts to small programs made of reusable functions.

## Goal

Build a task list program that lets the user add tasks, mark them complete, and see the current list. Tasks are kept in memory (no file yet — that comes later). The focus is structuring data with lists and dictionaries and splitting behaviour into small functions.

## Prerequisites

- You have finished the Command-Line Tools project or are comfortable with variables, strings, conditionals, and loops.
- You can run a program from the terminal and respond to prompts.

## Steps

1. **Model a task.** Decide what a task looks like: an object/dictionary with `title`, `done`, and maybe `created_at`. Write a `new_task(title)` function that returns one.
2. **Hold many tasks.** Keep tasks in a list. Write `add_task(tasks, title)` and `list_tasks(tasks)` functions. `list_tasks` should print tasks with an index so the user can refer to them by number.
3. **Mark done.** Add `complete_task(tasks, index)` that flips a task's `done` flag. Handle invalid indexes with a clear message rather than an exception.
4. **Menu loop.** In a main loop, print a menu (`a` add, `l` list, `c` complete, `q` quit), read the choice, and dispatch to the right function. Keep the loop small — delegate to helpers.
5. **Split into modules.** Move the task functions into their own file and `import` them into the main program.

## Success Criteria

- The program runs until the user chooses to quit.
- Adding, listing, and completing tasks all work end to end.
- Each action is its own function with a short name and clear parameters.
- The main file is mostly the menu loop; the logic lives in the module.
- Invalid input (blank title, bad index, unknown menu choice) is handled without crashing.

## Stretch Goals

- Persist tasks between runs by writing them to a JSON file (preview of the File Organizer project).
- Support editing a task's title.
- Add a `--seed` flag that pre-populates the list with example tasks for quick demos.
- Write a function that returns only the unfinished tasks and use it for the list view.
