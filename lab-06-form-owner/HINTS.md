# Hints for lab 6

<details><summary>Hint 1: the cause</summary>

The SDK calls `bind` when the shop creates a `requestState` and again when the string returns, and refuses the string when the two results differ [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts). `bind` returns the MCP method, which is `tools/call` for both users.
</details>

<details><summary>Hint 2: the user</summary>

The value of `sub` is unique for each user of one issuer [\[2\]](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.2), and stays the same in a newer access token. `jwtVerifier` in `src/auth.ts` puts the claim in `AuthInfo.extra`. The `ctx` argument of `bind` holds the request's `AuthInfo`.
</details>

<details><summary>Hint 3: two values in one string</summary>

`bind` returns one string, and the string must hold two values. Put a separator between the values, a character that appears in neither, so that two different pairs never give the same string.
</details>

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, type declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts)
2. [RFC 7519, JSON Web Token, section 4.1.2: "sub" (Subject) Claim](https://www.rfc-editor.org/rfc/rfc7519#section-4.1.2)
