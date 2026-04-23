# Environment Variables

Environment variables are named values provided to a program by the system running it.

```javascript
const port = process.env.PORT || "3000";
```

Environment variables are useful for configuration that changes between machines, such as ports, modes, paths, and secrets.
