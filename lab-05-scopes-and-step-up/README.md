# Lab 5: Scopes and step-up

The shop now accepts only access tokens that Keycloak issued for the shop. In this lab a client whose access token allows only reading makes a booking. You make one tool require a second scope, and tell the client which scope to ask for.

## The idea

A client asks for scopes at sign-in, and the authorization server decides which scopes the access token gets [\[1\]](https://www.rfc-editor.org/rfc/rfc6749#section-3.3). Keycloak writes those scopes in the access token's `scope` claim. The shop has two scopes:

| Scope | Allows |
| --- | --- |
| `bookings:read` | Listing available bikes and bookings |
| `bookings:write` | Booking a bike |

An MCP client should ask only for the scopes the client needs [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#scope-selection-strategy). A client that shows the bookings asks for `bookings:read`. When the user decides to book, the client also needs `bookings:write`.

The server tells the client when to ask for more scopes. When the access token is valid, but its scopes are insufficient for the request, the server answers with HTTP status 403 [\[3\]](https://www.rfc-editor.org/rfc/rfc6750#section-3.1) and a `WWW-Authenticate` header that contains `error="insufficient_scope"` and the scopes the operation needs [\[4\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#runtime-insufficient-scope-errors). The client then asks the authorization server for an access token with the added scopes and sends the request again. The MCP specification calls this sequence the **step-up authorization flow** [\[5\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#step-up-authorization-flow).

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Bike shop
    participant K as Keycloak
    C->>S: book_bike, scope bookings:read
    S-->>C: 403 insufficient_scope, scope = both scopes
    C->>K: Authorization request, both scopes
    K-->>C: New access token
    C->>S: book_bike, both scopes
    S-->>C: The booking form
```

The 403 should name every scope the operation needs in one response, so that the client sends one authorization request [\[4\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#runtime-insufficient-scope-errors).

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script sends `book_bike` with an access token whose only scope is `bookings:read`, and the shop makes the booking. Before a booking, the shop asks for the customer's height in a form, and the script fills in the form. Lab 6 explains the form. To remove the booking, run:

```bash
npm run seed
```

## Find the cause

Find where the shop checks scopes, and find what the shop checks before `book_bike` runs. `src/auth.ts` and `src/server.ts` hold the answer.

## Your task

Change the shop so that these rules hold:

1. `book_bike` requires both `bookings:read` and `bookings:write`.
2. An access token without both scopes gets a 403 that names both, and the shop writes no booking.
3. Every other tool still works with `bookings:read` alone.

## Check your work

Run the attack again.

- `BROKEN` means that the access token with only `bookings:read` still made a booking. Run `npm run seed` before the next attack.
- `NOT YET` means that the shop makes no booking for the access token with only `bookings:read` and breaks another rule: the answer is not a 403, the 403 does not name both scopes, or the shop refuses an access token with both scopes. The last line says which. Compare the scope names with the table above.
- `FIXED` means that the shop answers 403 to the access token with only `bookings:read`, that the 403 names both scopes, and that an access token with both scopes opens the booking form.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 2 of the 5 tests fail. One of the passing tests checks that `check_availability` still works with `bookings:read` alone. That test fails if you require `bookings:write` for every request.

## Sources

1. [RFC 6749, OAuth 2.0, section 3.3: Access Token Scope](https://www.rfc-editor.org/rfc/rfc6749#section-3.3)
2. [MCP specification 2026-07-28, Authorization: Scope Selection Strategy](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#scope-selection-strategy)
3. [RFC 6750, Bearer Token Usage, section 3.1: Error Codes](https://www.rfc-editor.org/rfc/rfc6750#section-3.1)
4. [MCP specification 2026-07-28, Authorization: Runtime Insufficient Scope Errors](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#runtime-insufficient-scope-errors)
5. [MCP specification 2026-07-28, Authorization: Step-Up Authorization Flow](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#step-up-authorization-flow)
