# Lab 3: Token signature

The shop refuses a request with no `Authorization` header. In this lab you write an access token yourself, and the shop accepts your forgery. Then you make the shop check who signed the access token.

## The idea

Keycloak's access tokens are **JSON Web Tokens**. A JSON Web Token, or JWT, carries a set of **claims**: named values in a JSON object [\[1\]](https://www.rfc-editor.org/rfc/rfc7519#section-1). This lab uses three claims [\[2\]](https://www.rfc-editor.org/rfc/rfc7519#section-4.1):

| Claim | Meaning |
| --- | --- |
| `iss` | The issuer: the authorization server that issued the JWT |
| `sub` | The subject: the user's ID |
| `exp` | The time when the JWT expires |

A signed JWT has three parts, separated by periods: a header, the claims and a signature. The first two parts are JSON in base64url [\[3\]](https://www.rfc-editor.org/rfc/rfc7515#section-3.1). Anyone can read and write base64url.

A forger cannot produce the signature. Keycloak signs each access token with a **private key**, which never leaves Keycloak. Keycloak publishes the paired **public key**. A program that has the public key can check a signature and cannot create one. An authorization server's metadata gives the URL of the public keys as `jwks_uri` [\[4\]](https://www.rfc-editor.org/rfc/rfc8414#section-2). The document at that URL is a **JWK Set**, a JSON document that holds a list of keys [\[5\]](https://www.rfc-editor.org/rfc/rfc7517#section-1).

```mermaid
flowchart LR
    K[Keycloak] -- signs with the private key --> T[Access token]
    K -- publishes --> P[Public key]
    T --> V{Shop: does a public key verify the signature?}
    P --> V
    V -- yes --> A[Answer the request]
    V -- no --> R[401]
```

An MCP server must validate an access token, and must answer 401 when the access token is invalid or expired [\[6\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage).

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script creates a new key, writes the claims of an access token, and signs the claims with the new key. The user in the forged access token is `nobody`. The shop answers 200 with the customers' names.

## Find the cause

Open `src/auth.ts` and follow the access token through `jwtVerifier`. Find out why the shop believes the attacker's claims.

## Your task

Change `jwtVerifier` so that the shop accepts an access token only when all three statements are true:

1. One of Keycloak's public keys, which `auth.keys` finds, verifies the signature.
2. The `iss` claim is `auth.issuer`.
3. The access token has not expired.

Any other access token gets a 401. The `jose` library, which the file already uses, can make these checks.

## Check your work

Run the attack again.

- `BROKEN` means that the shop still accepts the forged access token.
- `NOT YET` means that the shop refuses Keycloak's access token too. The words after the second status give the reason.
- `FIXED` means that the shop refuses the forgery and accepts Keycloak's access token.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 4 of the 7 tests fail. The tests try access tokens the attack leaves out: one with no signature at all, one whose claims were changed after signing, and one from another issuer.

## Sources

1. [RFC 7519, JSON Web Token, section 1: Introduction](https://www.rfc-editor.org/rfc/rfc7519#section-1)
2. [RFC 7519, JSON Web Token, section 4.1: Registered Claim Names](https://www.rfc-editor.org/rfc/rfc7519#section-4.1)
3. [RFC 7515, JSON Web Signature, section 3.1: JWS Compact Serialization Overview](https://www.rfc-editor.org/rfc/rfc7515#section-3.1)
4. [RFC 8414, Authorization Server Metadata, section 2](https://www.rfc-editor.org/rfc/rfc8414#section-2)
5. [RFC 7517, JSON Web Key, section 1: Introduction](https://www.rfc-editor.org/rfc/rfc7517#section-1)
6. [MCP specification 2026-07-28, Authorization: Access Token Usage](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage)
