# How the Internet Works

The internet is a network of networks. Programs send data in small pieces, route those pieces across many machines, and reassemble them at the destination.

For DevForge v1, internet concepts are taught using local examples first so the editor remains useful without a connection. The ideas below are the same whether the bytes move between two processes on your machine or between two continents.

## Addresses and names

Every machine on the internet has an IP address. Names like `example.com` are translated into IP addresses by the Domain Name System (DNS). DNS is essentially a distributed lookup table.

## Requests and responses

Most program-to-program communication on the internet uses the request and response pattern. One side sends a request describing what it wants. The other side sends back a response with data or an error.

HTTP is the most common request and response protocol. Each HTTP request has a method (such as `GET` or `POST`), a path, headers, and an optional body. Each HTTP response has a status code, headers, and an optional body.

## Connections and protocols

Under the HTTP surface, machines use lower-level protocols:

- TCP reassembles data in order and retries lost pieces;
- UDP sends pieces quickly without retries;
- TLS encrypts data between the two endpoints.

You usually work at the HTTP layer but should know the lower layers exist, especially when something breaks.

## What stays the same when offline

Many of the same ideas apply inside one machine: a function call is like a request and response; a process boundary is like a network boundary; an error message is like a status code.

Learning these shapes locally prepares you to work across a network later.

## See also

- Concepts: `async-await`, `error-handling`, `files`, `environment-variables`
- Systems: `databases`
- Glossary: `api`, `dependency`
