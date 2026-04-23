# Files

Files let programs read and write data that persists after the program exits.

```python
from pathlib import Path

text = Path("notes.txt").read_text()
```

File code should handle missing files, permission errors, and contents that do not match what the program expects.

## See also

- Concepts: `error-handling`, `input`, `environment-variables`, `databases`
- Systems: [Databases](../systems/databases.md), [Command Line](../systems/command-line.md)
