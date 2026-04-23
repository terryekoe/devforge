# Regular Expressions

A regular expression — or "regex" — is a compact way to describe a text pattern. Instead of asking "does this string equal that one", regex asks "does this string look like this shape".

## Why Regex Exists

Most real programs have to deal with text that almost fits a structure but not quite: log lines with slightly different timestamps, user input with optional whitespace, file names with varied extensions, exported data with quoted or unquoted fields. Regex lets you describe those shapes without writing one-off parsers.

Typical uses:

- **Validate** input — does this look like an email, a phone number, a postcode?
- **Extract** parts — given a log line, pull out the timestamp, level, and message.
- **Replace** substrings — normalize whitespace, strip HTML tags, rewrite URLs.
- **Split** text on a flexible boundary — commas that may be followed by spaces, newlines in either `\n` or `\r\n` form.

## The Core Pieces

Every flavor of regex shares the same basic building blocks:

- **Literals.** `cat` matches the letters `cat`.
- **Character classes.** `[abc]` matches one of `a`, `b`, or `c`. `\d` matches any digit. `\s` matches whitespace. `.` matches any single character except a newline.
- **Quantifiers.** `*` (zero or more), `+` (one or more), `?` (zero or one), `{3,5}` (between three and five).
- **Anchors.** `^` matches the start of the string; `$` matches the end.
- **Groups.** `(...)` captures what matched. `(?:...)` groups without capturing. `(?P<name>...)` in Python and `(?<name>...)` in JavaScript give groups a name.
- **Alternation.** `cat|dog` matches `cat` or `dog`.

## Writing Regex Without Losing Your Mind

A regex starts as a clever idea and turns into a bug factory if you write it once and never look at it again. Three habits help:

1. **Name the intent.** Store patterns in variables (`EMAIL_RE = re.compile(...)`) or const bindings (`const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;`). The name tells the next reader what the regex is for.
2. **Use anchors.** An unanchored `\d+` matches a digit anywhere. Prefer `^\d+$` when you mean "the whole string is digits".
3. **Test against real samples.** Keep a handful of example inputs next to the regex — both ones that should match and ones that should not. Run them whenever you change the pattern.

If a pattern gets hard to read, use verbose mode when the language supports it: Python's `re.VERBOSE` flag lets you break a regex over multiple lines with comments.

## In Python

```python
import re

ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

def is_iso_date(value: str) -> bool:
    return bool(ISO_DATE.match(value))

def extract_timestamp(line: str) -> str | None:
    match = re.search(r"(?P<ts>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})", line)
    return match.group("ts") if match else None
```

`re.compile` is preferred for patterns you use more than once. The `r"..."` prefix (a raw string) keeps backslashes from being interpreted by Python before the regex engine sees them.

## In JavaScript

```javascript
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value) {
  return ISO_DATE.test(value);
}

function extractTimestamp(line) {
  const match = line.match(/(?<ts>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/);
  return match?.groups?.ts;
}
```

Flags go after the closing slash: `/foo/gi` is case-insensitive and global. `new RegExp(pattern, flags)` is useful when the pattern itself comes from a variable.

## Pitfalls

- **Greedy by default.** `.*` matches as much as it can. Use `.*?` to match as little as possible, especially when extracting content between delimiters.
- **Escapes are easy to miss.** `.` matches any character, not a literal dot. Write `\.` when you mean the character.
- **Email regex is a trap.** Real email validation is hard. Most programs should accept anything with an `@` and defer the real check to a confirmation email.
- **Catastrophic backtracking.** Nested quantifiers like `(a+)+` on a long input can take exponential time. If a regex is slow on input that is only a few hundred characters, rewrite it.

## See Also

- [Strings](../concepts/strings.md) — regex operates on strings, so understanding escapes and encodings matters.
- [String Formatting](../concepts/string-formatting.md) — when you are generating text, formatting; when you are reading text, regex.
- [Files](../concepts/files.md) — regex shines on line-by-line file processing.
- [Debugging](../systems/debugging.md) — when a pattern does not match what you expect, dump intermediate matches and iterate.
