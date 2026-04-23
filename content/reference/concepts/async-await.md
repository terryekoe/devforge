# Async and Await

Async code describes work that completes later. `await` marks the point where the current function needs the result before continuing.

```javascript
async function loadUser() {
  const response = await fetch("/user.json");
  return response.json();
}
```

In DevForge, network-dependent examples should be adapted to local services or local files so learning remains offline.

## See also

- Concepts: `functions`, `error-handling`, `files`, `databases`
- Systems: [How the Internet Works](../systems/how-the-internet-works.md), [Databases (systems)](../systems/databases.md), [Debugging as a Practice](../systems/debugging.md)
