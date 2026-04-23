# Error Handling

Error handling describes what should happen when an operation fails.

```python
try:
    data = path.read_text()
except FileNotFoundError:
    data = ""
```

Good error handling is specific. It should name the failed operation and recover only when recovery is meaningful.

## See also

- Concepts: `conditionals`, `tests`, `debugging`, `files`, `databases`
- Systems: [Debugging as a Practice](../systems/debugging.md), [Version Control](../systems/version-control.md)
