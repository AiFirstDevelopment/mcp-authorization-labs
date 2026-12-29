# Lab 4: Token audience

The shop now accepts only access tokens that Keycloak signed. Keycloak signs access tokens for other services too. In this lab another service sends the shop an access token that Keycloak issued for that other service, and the shop accepts the access token.

## The idea

Ride Reviews is a second MCP server, where customers review bikes. Ride Reviews uses the same Keycloak as the shop. When a user signs in at Keycloak to use Ride Reviews, the user's client sends the access token to Ride Reviews in the `Authorization` header. Ride Reviews then holds an access token that Keycloak signed for that user.

Keycloak's access tokens are **bearer tokens**: any program that holds a bearer token can use the token [\[1\]](https://www.rfc-editor.org/rfc/rfc6750#section-1.2). Ride Reviews can send the user's access token to the shop.

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script sends the request that Ride Reviews would send, so no second server runs. The script gets an access token from Keycloak with `resource` set to the URL of Ride Reviews, then a second access token for the shop. The script prints the claims of both. The shop answers 200 to both, with the customers' names.

## Find the cause

Compare the claims of the two access tokens in the output. The signature, the issuer and the scope pass the shop's checks in both. Find the claim that differs because the two access tokens are for different services, then look for that claim in `src/auth.ts`.

## The audience

A check of one claim stops that request. The **audience**, `aud`, names the services an access token is intended for [\[2\]](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.3). Three names in this course refer to one value, the shop's URL:

| Name | Where | Value |
| --- | --- | --- |
| `resource` parameter | The client's request to Keycloak, in lab 2 | `http://localhost:8000/mcp` |
| `aud` claim | The access token Keycloak issues | `http://localhost:8000/mcp` |
| `auth.resource` | The shop's own configuration | `http://localhost:8000/mcp` |

```mermaid
flowchart LR
    K[Keycloak] -- "aud: Ride Reviews" --> R[Ride Reviews]
    K -- "aud: bike shop" --> C[The user's client]
    R -- "aud: Ride Reviews" --> S{Shop: is aud my URL?}
    C -- "aud: bike shop" --> S
    S -- no --> N[401]
    S -- yes --> Y[Answer the request]
```

An MCP server must check that an access token was issued for that server, and must refuse any other access token [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage).

## Your task

Change `src/auth.ts` so that the shop accepts an access token only when the `aud` claim contains the shop's own URL.

- `aud` can be one string or a list of strings [\[2\]](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.3).
- Compare the whole URL. `http://localhost:8000/mcp-reviews` is a different service.
- Refuse an access token with no `aud` claim [\[4\]](https://www.rfc-editor.org/rfc/rfc8725#section-3.9).
- Take the shop's URL from `auth.resource`, because the URL changes when you deploy the shop.

Any other access token gets a 401.

## Check your work

Run the attack again.

- `BROKEN` means that the shop still accepts the access token from Ride Reviews.
- `NOT YET` means that the shop also refuses access tokens issued for the shop, or that the shop gives Ride Reviews no names and answers with a status other than 401. The last line says which. When the shop refuses its own access tokens, compare the value your code reads with the `aud` claim in the output.
- `FIXED` means that the shop refuses the access token from Ride Reviews and accepts an access token for the shop.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 6 of the 8 tests fail.

## Sources

1. [RFC 6750, Bearer Token Usage, section 1.2: Terminology](https://www.rfc-editor.org/rfc/rfc6750#section-1.2)
2. [RFC 7519, JSON Web Token, section 4.1.3: "aud" (Audience) Claim](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.3)
3. [MCP specification 2026-07-28, Authorization: Access Token Usage](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage)
4. [RFC 8725, JWT Best Current Practices, section 3.9: Use and Validate Audience](https://www.rfc-editor.org/rfc/rfc8725#section-3.9)
