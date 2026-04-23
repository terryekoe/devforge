# Null and Undefined

A null value represents the deliberate absence of a value.

```python
user = None
if user is None:
    print("no user")
```

```javascript
let user = null;
if (user === null || user === undefined) {
  console.log("no user");
}
```

`None` in Python, and `null` or `undefined` in JavaScript, all say the same thing: there is no value here right now.

## Why the distinction matters

Null values are valid. The bug is treating them like a real value:

- calling a method on a null object;
- adding to a null number;
- looping over a null list.

Each of those fails at run time with a confusing message. Check for null early and decide what to do.

## Patterns for handling null

- guard clauses: `if (value === null) return default;`
- `??` in JavaScript to provide a fallback only when the value is null or undefined;
- Optional chaining `value?.name` in JavaScript and `getattr(value, "name", None)` in Python to access a property safely;
- explicit types like `Optional[User]` in Python typing or `User | null` in TypeScript so the possibility is visible.

## See also

- Concepts: `variables`, `conditionals`, `logical-operators`, `error-handling`
