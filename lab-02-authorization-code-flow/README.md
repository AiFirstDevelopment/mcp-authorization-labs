# Lab 2: The authorization code flow

The shop now tells a client where to find the authorization server. In this lab you write the client's side: open Keycloak's sign-in page in the browser, receive the redirect, and get an access token for the shop.

## The idea

In the **authorization code flow**, the user types a password only on the authorization server's page. The client receives a short-lived string called an **authorization code**, and exchanges the code for an access token in a separate request [\[1\]](https://www.rfc-editor.org/rfc/rfc6749#section-1.3.1) [\[2\]](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2).

### PKCE

Another program that obtains the authorization code could exchange the code for an access token [\[3\]](https://www.rfc-editor.org/rfc/rfc7636#section-1). Proof Key for Code Exchange, **PKCE**, prevents that exchange:

1. The client creates a random string, the **code verifier** [\[4\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.1), and sends the string to no one before step 3.
2. The client sends a SHA-256 hash of the code verifier in the URL that the browser opens. The hash is written in **base64url**, an encoding of bytes as letters, digits, `-` and `_`. The result is the **code challenge** [\[5\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.2).
3. The client sends the code verifier with the authorization code. The authorization server hashes the code verifier and refuses the request unless the hash matches the code challenge [\[6\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.6).

A program that has only the authorization code cannot send the code verifier, so the authorization server refuses that program's request. An MCP client must use PKCE [\[7\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#authorization-code-protection).

### The resource parameter

Keycloak issues access tokens for many services. The client names the service with the `resource` parameter, whose value is the MCP server's URL. An MCP client must send `resource` twice: in the authorization request and in the token request [\[8\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#resource-parameter-implementation).

### The whole flow

```mermaid
sequenceDiagram
    participant C as Client
    participant B as Browser
    participant K as Keycloak
    C->>B: 1. Open the authorization URL
    B->>K: 2. The user signs in and approves the access
    K-->>B: 3. Redirect with an authorization code
    B->>C: 4. The redirect arrives on 127.0.0.1
    C->>K: 5. Send the code and the code verifier
    K-->>C: 6. Access token
```

The **redirect URI** is the address where the authorization server sends the browser after sign-in [\[9\]](https://www.rfc-editor.org/rfc/rfc6749#section-3.1.2). A program on the user's own machine can listen on `127.0.0.1` to receive the redirect [\[10\]](https://www.rfc-editor.org/rfc/rfc8252#section-7.3). This client listens on `http://127.0.0.1:8976/callback`.

The **authorization endpoint** is the Keycloak URL that the browser opens, and the **token endpoint** is the Keycloak URL where the client exchanges the authorization code [\[11\]](https://www.rfc-editor.org/rfc/rfc6749#section-3). The browser's request to the first is the **authorization request**. The client's request to the second is the **token request**.

## Your task

Open `client/oauth.ts`. `discover` is finished. The function reads the protected resource metadata that the 401 names, then downloads Keycloak's authorization server metadata, which lists both endpoints. The function throws an error when the metadata's `issuer` differs from the issuer that the protected resource metadata names [\[12\]](https://www.rfc-editor.org/rfc/rfc8414#section-3.3). Write these three functions:

1. `challengeOf` returns the code challenge for a code verifier, made with SHA-256 [\[5\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.2).
2. `authorizationUrl` returns the URL that the browser opens: the authorization endpoint with the parameters of the authorization request. RFC 6749 lists the parameters of the flow [\[13\]](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.1), and RFC 7636 lists the two that PKCE adds [\[14\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.3). Send `scope`, `state` and `resource` too. The code verifier never appears in this URL.
3. `exchangeCode` sends the token request and returns the access token from the JSON answer. RFC 6749 describes the request and its parameters [\[15\]](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3), and RFC 7636 adds one [\[16\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.5). Send `resource` again. When Keycloak refuses, throw an error whose message includes the status.

This client has no password of its own at Keycloak, so the token request carries the client ID as a parameter.

Keycloak's settings already list this client under the client ID in `CLIENT_ID`, with the redirect URI in `REDIRECT_URI`.

`signIn.state` is a random value that the client sends in this lab and uses in lab 7.

The values you need are in the two constants at the top of the file and in the `signIn` argument. Begin with the tests, which need neither Keycloak nor a browser:

```bash
npm test
```

At the start, 4 of the 5 tests fail.

## Sign in

When the tests and `npm run typecheck` pass, start the shop:

```bash
npm start
```

In a second terminal, sign in:

```bash
npm run signin
```

Your browser opens Keycloak's sign-in page. The user name is `rider`, and the password is on the `KEYCLOAK_TEST_PASSWORD` line of `.env` in the repository's top folder. After the password, Keycloak asks whether you give the MCP client access to see the shop's bikes, bookings and handbook. Choose **Yes**. Keycloak remembers the answer, so it asks once for each scope. To print the address instead of opening the browser, run:

```bash
BROWSER=none npm run signin
```

The script prints five numbered headings as the sign-in runs. Find these values in the output:

- Under heading 2, `code_challenge` is in the URL, and the code verifier is absent.
- Under heading 3, the redirect carries an authorization code, and no access token. Lab 7 uses `state` and `iss`; the client ignores `session_state`, a value of Keycloak's own.
- Under heading 4, the `aud` value in the access token is the shop's URL, which the client asked for with `resource`. Lab 4 uses `aud`.

The last step sends the access token to the shop in the `Authorization` header, and the shop answers 200 with 4 bookings.

If you sign in a second time, Keycloak may skip the password page, because the browser still holds Keycloak's cookie from the first sign-in.

## Sources

1. [RFC 6749, OAuth 2.0, section 1.3.1: Authorization Code](https://www.rfc-editor.org/rfc/rfc6749#section-1.3.1)
2. [RFC 6749, OAuth 2.0, section 4.1.2: Authorization Response](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2)
3. [RFC 7636, PKCE, section 1: Introduction](https://www.rfc-editor.org/rfc/rfc7636#section-1)
4. [RFC 7636, PKCE, section 4.1: Client Creates a Code Verifier](https://www.rfc-editor.org/rfc/rfc7636#section-4.1)
5. [RFC 7636, PKCE, section 4.2: Client Creates the Code Challenge](https://www.rfc-editor.org/rfc/rfc7636#section-4.2)
6. [RFC 7636, PKCE, section 4.6: Server Verifies code_verifier before Returning the Tokens](https://www.rfc-editor.org/rfc/rfc7636#section-4.6)
7. [MCP specification 2026-07-28, Security Considerations: Authorization Code Protection](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#authorization-code-protection)
8. [MCP specification 2026-07-28, Authorization: Resource Parameter Implementation](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#resource-parameter-implementation)
9. [RFC 6749, OAuth 2.0, section 3.1.2: Redirection Endpoint](https://www.rfc-editor.org/rfc/rfc6749#section-3.1.2)
10. [RFC 8252, OAuth 2.0 for Native Apps, section 7.3: Loopback Interface Redirection](https://www.rfc-editor.org/rfc/rfc8252#section-7.3)
11. [RFC 6749, OAuth 2.0, section 3: Protocol Endpoints](https://www.rfc-editor.org/rfc/rfc6749#section-3)
12. [RFC 8414, Authorization Server Metadata, section 3.3: Authorization Server Metadata Validation](https://www.rfc-editor.org/rfc/rfc8414#section-3.3)
13. [RFC 6749, OAuth 2.0, section 4.1.1: Authorization Request](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.1)
14. [RFC 7636, PKCE, section 4.3: Client Sends the Code Challenge with the Authorization Request](https://www.rfc-editor.org/rfc/rfc7636#section-4.3)
15. [RFC 6749, OAuth 2.0, section 4.1.3: Access Token Request](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3)
16. [RFC 7636, PKCE, section 4.5: Client Sends the Authorization Code and the Code Verifier to the Token Endpoint](https://www.rfc-editor.org/rfc/rfc7636#section-4.5)
