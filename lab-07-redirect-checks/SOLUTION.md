# Solution for lab 7

In `client/oauth.ts`:

```diff
@@ -41,7 +41,12 @@
 }
 
-// Reads the redirect and returns the authorization code.
+// Reads the redirect and returns the authorization code, after two checks: `state` proves that the redirect
+// answers this sign-in, and `iss` (RFC 9207) names the authorization server that sent it.
 export function readRedirect(params: URLSearchParams, server: ServerMetadata, signIn: SignIn): string {
-  // TODO
+  if (params.get('state') !== signIn.state) throw new Error('the redirect does not belong to this sign-in: state is different')
+  const iss = params.get('iss')
+  if (iss === null ? server.authorization_response_iss_parameter_supported : iss !== server.issuer) {
+    throw new Error('the redirect came from another authorization server: iss is missing or different')
+  }
   const code = params.get('code')
   if (!code) throw new Error(`the redirect has no code: ${params.get('error') ?? 'no error given'}`)
```

Both checks run before `readRedirect` reads `code` or `error`. The caller receives an authorization code only from a redirect that passed.

The client compares `iss` without changing either string. The MCP specification forbids changes such as removing a trailing slash or converting the host to lowercase before the comparison [\[1\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#authorization-response-validation).

## Sources

1. [MCP specification 2026-07-28, Authorization: Authorization Response Validation](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#authorization-response-validation)
