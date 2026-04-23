# String Formatting

String formatting builds text by combining fixed parts with values computed at run time.

```python
first = "Ada"
last = "Lovelace"
greeting = f"Hello, {first} {last}"
```

```javascript
const first = "Ada";
const last = "Lovelace";
const greeting = `Hello, ${first} ${last}`;
```

Template literals in JavaScript and f-strings in Python let you write the shape of the sentence once and let the language insert the values.

## Why it matters

Most real output is formatted. Chaining strings together with `+` becomes hard to read as soon as more than two values are involved. Formatted strings keep the template close to its data.

## Things to watch out for

- Formatted strings run the expressions inside them. Do not put untrusted input in an f-string used as a shell command or SQL query.
- `.format()` in Python and older concat code in JavaScript still work, but template literals and f-strings are usually easier to read.

## See also

- Concepts: `strings`, `variables`, `expressions`
- Glossary: `abstraction`
