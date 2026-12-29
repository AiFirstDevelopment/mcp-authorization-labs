# Hints for lab 4

<details><summary>Hint 1: two places</summary>

`jwtVerifier` reads the claims, and `requireBearerAuth` in `withAuth` decides whether to refuse. Look at the type `AuthInfo` and at the options of `requireBearerAuth` in your editor. Each has one member that names a resource [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts).
</details>

<details><summary>Hint 2: the two members</summary>

`jwtVerifier` reports the service in `AuthInfo.resource`, a `URL` object. `requireBearerAuth` compares that value with the option `expectedResource`, and refuses an access token whose `resource` is different or missing. Without the option, `requireBearerAuth` compares nothing.
</details>

<details><summary>Hint 3: the values</summary>

`payload.aud` can be a string, a list or `undefined`. Turn all three into a list with `([] as string[]).concat(payload.aud ?? [])`. `resource` is `auth.resource` when the list includes `auth.resource.href`, and `undefined` when the list does not. `expectedResource` is `auth.resource`.
</details>

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, type declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts)
