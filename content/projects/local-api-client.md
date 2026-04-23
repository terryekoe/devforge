# Local API Client

Call a local service, handle delayed responses, and verify your code with tests. This project pushes you past "works on my laptop once" into code that is predictable under real conditions: waiting, failing, and being proved correct.

## Goal

Write a small client that talks to a local HTTP service (one you run yourself on `localhost`), handles slow and failing responses gracefully, and has a test suite that runs without the service being up. The service is whatever you pick — a tiny Flask/Express "echo" app, a local JSON server, even a mock you write by hand — as long as it lives on your machine.

## Prerequisites

- You are comfortable writing functions, classes, and modules.
- You have the File Organizer project behind you (or similar comfort with errors and the filesystem).
- You know how to install a package from your language's package manager.

## Steps

1. **Stand up a service.** Run a local HTTP service that responds to at least two endpoints: `GET /items` (returns a list) and `POST /items` (adds one). It can be five lines of Flask or Express. Confirm you can hit it with `curl` or the browser.
2. **Synchronous client first.** Write a `Client` class with `get_items()` and `add_item(title)` methods that do blocking HTTP requests. Parse the JSON response into plain data.
3. **Make it async.** Rewrite the methods with `async`/`await` so the caller can issue several requests without blocking. Keep the synchronous version around for a minute so you can compare them side by side, then delete it.
4. **Handle slow and failing responses.** Add a timeout to each request. When the service is unreachable, raise a clear custom error (`ServiceUnavailableError`) rather than leaking the HTTP library's exception. When it returns a non-2xx status, include the status and body in the error.
5. **Write tests.** Write tests for `get_items()` and `add_item()` using a mock HTTP layer (Python `responses`/`httpx.MockTransport`, Node `nock`/`undici` mocks). The tests must pass with the real service turned off.
6. **Debug a failure on purpose.** Introduce a bug (wrong URL, swapped fields), run the tests, set a breakpoint in the failing test, and walk through the failure in the debugger. Write down what the debugger told you.
7. **Ship a small CLI.** Add a tiny command-line wrapper that calls the client (`client list`, `client add "buy milk"`). This is what turns a library into a tool you actually use.

## Success Criteria

- The full test suite passes with the local service stopped.
- Every public method has at least one success test and one failure test.
- Timeouts and unreachable-service cases surface as your own error types, not raw library exceptions.
- Running the CLI with no arguments prints help; running it with valid arguments calls the live service.
- You can explain the difference between the sync and async versions in one sentence.

## Stretch Goals

- Add retry with backoff for `5xx` responses.
- Add a fake "flaky" mode to the service that returns an error every third request, and prove the retry logic handles it.
- Log each request and response to a file so you can replay a session.
- Extract the mock transport setup into a test helper so new tests are two lines, not twenty.
