# Lab 1: Sign-in required

The shop answers anyone who sends a request, and the answers include customers' names. In this lab you make the shop refuse a request that carries no access token and tell the client where to sign in.

## The idea

A client sends an access token in the `Authorization` header, after the word `Bearer` [\[1\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage).

When a request arrives with no access token, an MCP server answers with status 401 [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#error-handling). A client that receives the 401 needs the URL of the authorization server. The client finds the URL in two steps:

1. The 401 response has a `WWW-Authenticate` header, and the header's `resource_metadata` value is the URL of a JSON document [\[3\]](https://www.rfc-editor.org/rfc/rfc9728#section-5.1).
2. That document, the **protected resource metadata**, lists the server's own URL under `resource` and the authorization servers under `authorization_servers` [\[4\]](https://www.rfc-editor.org/rfc/rfc9728#section-2).

An MCP server must publish protected resource metadata, and an MCP client must use the document to find the authorization server [\[5\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#overview).

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Bike shop
    C->>S: tools/call, no access token
    S-->>C: 401, resource_metadata = URL of the document
    C->>S: GET the document
    S-->>C: authorization_servers: [Keycloak]
```

The header can also name the **scope** the client should ask for [\[6\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#scope-selection-strategy). A scope is a string that names one kind of access [\[7\]](https://www.rfc-editor.org/rfc/rfc6749#section-3.3). The shop's scope for reading is `bookings:read`.

## See the problem

In this folder, start the shop:

```bash
npm start
```

In a second terminal, in the same folder, run the attack:

```bash
npm run attack
```

The script asks for the bookings on March 6, 2027, with no access token. The shop answers 200 with four customers' names.

## Your task

Open `src/auth.ts` and read the file from the top. `jwtVerifier` reads an access token. `keycloakAuth` downloads Keycloak's **authorization server metadata**, a JSON document that lists Keycloak's URLs [\[8\]](https://www.rfc-editor.org/rfc/rfc8414#section-2). You change neither function in this lab. Change `withAuth`, which receives every HTTP request before the shop does.

The finished `withAuth` follows these rules:

1. A request to the shop's MCP path, `auth.resource.pathname`, reaches the shop only when the request carries an access token with the scope `bookings:read`. The shop receives what `jwtVerifier` reported about the access token together with the request.
2. The 401 names the metadata document's URL and the scope `bookings:read`.
3. A request for the metadata document gets the document, with or without an access token. The document gives the shop's name as `Bike shop`, and lists Keycloak and the scope `bookings:read`.

The MCP TypeScript SDK can do the work of all three rules [\[9\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts). Look at what `src/auth.ts` imports.

## Check your work

Run the attack again.

- `BROKEN` means that the shop still answers a request with no access token.
- `NOT YET` means that the shop refuses the request, and a client cannot find the authorization server. Read the line that begins `The 401 names a metadata document`. When the line ends in `no`, the shop breaks rule 2. When the line ends in a URL, the shop breaks rule 3.
- `FIXED` means that the shop refuses the request, and that a client can find the authorization server and the scope.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 4 of the 5 tests fail. The passing test sends an access token, which the shop accepts from the start.

## Sources

1. [MCP specification 2026-07-28, Authorization: Access Token Usage](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage)
2. [MCP specification 2026-07-28, Authorization: Error Handling](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#error-handling)
3. [RFC 9728, Protected Resource Metadata, section 5.1: WWW-Authenticate Response](https://www.rfc-editor.org/rfc/rfc9728#section-5.1)
4. [RFC 9728, Protected Resource Metadata, section 2](https://www.rfc-editor.org/rfc/rfc9728#section-2)
5. [MCP specification 2026-07-28, Authorization: Overview](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#overview)
6. [MCP specification 2026-07-28, Authorization: Scope Selection Strategy](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#scope-selection-strategy)
7. [RFC 6749, OAuth 2.0, section 3.3: Access Token Scope](https://www.rfc-editor.org/rfc/rfc6749#section-3.3)
8. [RFC 8414, Authorization Server Metadata, section 2](https://www.rfc-editor.org/rfc/rfc8414#section-2)
9. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, type declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts)
