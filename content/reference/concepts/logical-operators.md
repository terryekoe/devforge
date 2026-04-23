# Logical Operators

Logical operators combine or flip true-or-false values.

```python
if is_signed_in and has_permission:
    show_dashboard()
```

```javascript
const label = name || "guest";
const canEdit = isOwner && !isLocked;
```

- `and` / `&&`: true only when both sides are true.
- `or` / `||`: true when either side is true.
- `not` / `!`: flips a boolean.
- `??` (JavaScript): chooses the first side unless it is `null` or `undefined`.

## Short-circuit evaluation

Both languages evaluate the second side only when needed. That is why `user && user.name` is safe even when `user` is null: the right side never runs.

## Readable combinations

Long logical expressions hide the real question. When you find yourself writing three or more conditions on one line, pull each part into a named boolean:

```javascript
const hasAccount = user !== null;
const hasRole = hasAccount && user.role === "editor";
const isActive = hasRole && !user.isBanned;
```

Each name tells the next reader what is being checked.

## See also

- Concepts: `booleans`, `comparison-operators`, `conditionals`, `null-values`
