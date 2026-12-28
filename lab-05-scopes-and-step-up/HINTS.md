# Hints for lab 5

<details><summary>Hint 1: where the check belongs</summary>

`requireBearerAuth` in `src/auth.ts` requires the same scopes for every request, so a change there breaks rule 3. The check belongs to the tool. Find `server.registerTool('book_bike', ...)` in `src/server.ts`, and look at the options that `registerTool` accepts in the object that holds the tool's title and schemas [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/mcp-D9M_zza4.d.mts).
</details>

<details><summary>Hint 2: the names</summary>

The option is `scopeChallenge`, and the SDK's function `requireScopes` creates the option's value. Import `requireScopes` from `@modelcontextprotocol/server`. `src/auth.ts` exports the scopes as `READ` and `WRITE`.
</details>

<details><summary>Hint 3: the value</summary>

Pass both scopes to `requireScopes`. If you pass only `WRITE`, the 403 names only `bookings:write`, and the test that expects both names fails.
</details>

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, tool and scope declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/mcp-D9M_zza4.d.mts)
