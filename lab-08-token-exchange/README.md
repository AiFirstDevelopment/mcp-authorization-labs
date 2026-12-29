# Lab 8: Token exchange

The shop gets a new tool, `my_deposits`, which lists the deposits a user has paid. The deposits belong to a second service. At the start the shop sends the deposits service the user's own access token. You make the shop send an access token that Keycloak issued for the deposits service.

## The idea

The user's access token names the shop in `aud`. The deposits service checks `aud` as the shop does, so the deposits service refuses the user's access token.

Making the deposits service accept the shop's access tokens would remove the protection from lab 4. An MCP server must not send the access token it received from a client on to another service [\[1\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#access-token-privilege-restriction). The usual name for that mistake is **token passthrough** [\[2\]](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices#token-passthrough).

The shop needs an access token that names the deposits service in `aud` and still names the user in `sub`. OAuth 2.0 **Token Exchange** gives the shop one: a server sends the authorization server the access token the server received, and gets back a different access token for calling another service for the same user [\[3\]](https://www.rfc-editor.org/rfc/rfc8693#section-1.1).

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Bike shop
    participant K as Keycloak
    participant D as Deposits service
    C->>S: my_deposits, aud = shop
    S->>K: Exchange this access token
    K-->>S: aud = deposits service, same user
    S->>D: GET /deposits, aud = deposits service
    D-->>S: The user's deposits
    S-->>C: The user's deposits
```

In the exchange the shop is an OAuth client of Keycloak. A **client secret** is the password that Keycloak holds for a client [\[4\]](https://www.rfc-editor.org/rfc/rfc6749#section-2.3.1).

The shop sends the exchange to Keycloak's token endpoint, as the client did with the token request in lab 2. RFC 8693 lists the parameters [\[5\]](https://www.rfc-editor.org/rfc/rfc8693#section-2.1), and Keycloak's documentation shows a complete request [\[6\]](https://www.keycloak.org/securing-apps/token-exchange).

In this Keycloak, the scope `deposits:read` adds the deposits service to `aud`, and the `audience` parameter limits `aud` to the services you name [\[6\]](https://www.keycloak.org/securing-apps/token-exchange).

The client secret proves to Keycloak that the shop is asking. Without a client secret, anyone who stole a user's access token could exchange the access token for access tokens to other services [\[5\]](https://www.rfc-editor.org/rfc/rfc8693#section-2.1).

## See the problem

This lab runs three programs. In the first terminal, start the shop:

```bash
npm start
```

In a second terminal, start the deposits service:

```bash
npm run deposits
```

In a third terminal, run the attack:

```bash
npm run attack
```

The script asks the shop for the deposits of the rider and of Sam. Read the second terminal: the deposits service prints 401 for each request, with the reason. The user's access token reached a service that the user never gave access to.

## Your task

Change `src/deposits.ts` so that these rules hold:

1. `exchangeToken` returns an access token that Keycloak issued for the deposits service, with the scope `deposits:read`, for the same user. The token endpoint is `${ISSUER}/protocol/openid-connect/token`.
2. When Keycloak refuses, `exchangeToken` throws an error that includes the status and the body of Keycloak's answer, and the shop sends the deposits service nothing.
3. The deposits service never receives the user's access token.

The shop's client ID at Keycloak is `SHOP_CLIENT_ID`, and the deposits service's name is `DEPOSITS_URL`. `npm start` loads the shop's client secret from the `.env` file in the repository's top folder into `process.env.SHOP_CLIENT_SECRET`. Send the client ID and the client secret as parameters in the request body.

Use the functions' `send` argument in place of `fetch`. The tests pass their own `send` to read each request.

## Check your work

Run the attack again.

- `BROKEN` with 401 in the second terminal means that the deposits service received an access token for another service.
- `BROKEN` with 200 in the second terminal means that the shop still sends the user's access token to the deposits service. If you changed `services/deposits.ts`, undo that change and restart the deposits service.
- `BROKEN` with nothing new in the second terminal means that Keycloak refused the exchange. The attack prints the error you threw. Compare your request with the example in Keycloak's documentation.
- `NOT YET` means that the shop gets an access token for the deposits service and does not return the right deposits. Check rule 1, and check that `depositsOf` returns the list that the deposits service sends.
- `FIXED` means that the rider sees 1 deposit and Sam sees 2.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 4 of the 6 tests fail.

## Sources

1. [MCP specification 2026-07-28, Security Considerations: Access Token Privilege Restriction](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#access-token-privilege-restriction)
2. [MCP Security Best Practices: Token Passthrough](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices#token-passthrough)
3. [RFC 8693, Token Exchange, section 1.1: Delegation vs. Impersonation Semantics](https://www.rfc-editor.org/rfc/rfc8693#section-1.1)
4. [RFC 6749, OAuth 2.0, section 2.3.1: Client Password](https://www.rfc-editor.org/rfc/rfc6749#section-2.3.1)
5. [RFC 8693, Token Exchange, section 2.1: Request](https://www.rfc-editor.org/rfc/rfc8693#section-2.1)
6. [Keycloak documentation: Configuring and using token exchange](https://www.keycloak.org/securing-apps/token-exchange)
