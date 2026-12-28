# Solution for lab 2

In `client/oauth.ts`:

```diff
@@ -20,7 +20,5 @@
 
 // PKCE's S256 method: the SHA-256 hash of the code verifier, in base64url.
-export const challengeOf = (codeVerifier: string): string => {
-  throw new Error('TODO 1: return the code challenge')
-}
+export const challengeOf = (codeVerifier: string) => createHash('sha256').update(codeVerifier).digest('base64url')
 
 export type SignIn = { resource: string; scope: string; codeVerifier: string; state: string }
@@ -28,5 +26,14 @@
 export function authorizationUrl(server: ServerMetadata, signIn: SignIn): URL {
   const url = new URL(server.authorization_endpoint)
-  // TODO 2: add the eight query parameters of the authorization request.
+  url.search = new URLSearchParams({
+    response_type: 'code',
+    client_id: CLIENT_ID,
+    redirect_uri: REDIRECT_URI,
+    scope: signIn.scope,
+    resource: signIn.resource,
+    state: signIn.state,
+    code_challenge: challengeOf(signIn.codeVerifier),
+    code_challenge_method: 'S256',
+  }).toString()
   return url
 }
@@ -40,4 +47,16 @@
 
 export async function exchangeCode(server: ServerMetadata, code: string, signIn: SignIn, send: typeof fetch = fetch): Promise<string> {
-  throw new Error('TODO 3: exchange the authorization code for an access token')
+  const res = await send(server.token_endpoint, {
+    method: 'POST',
+    body: new URLSearchParams({
+      grant_type: 'authorization_code',
+      client_id: CLIENT_ID,
+      redirect_uri: REDIRECT_URI,
+      resource: signIn.resource,
+      code,
+      code_verifier: signIn.codeVerifier,
+    }),
+  })
+  if (!res.ok) throw new Error(`the token request failed: ${res.status} ${await res.text()}`)
+  return ((await res.json()) as { access_token: string }).access_token
 }
```

`authorizationUrl` sends the code challenge, and `exchangeCode` sends the code verifier. Keycloak hashes the code verifier from the second request and compares the hash with the code challenge from the first [\[1\]](https://www.rfc-editor.org/rfc/rfc7636#section-4.6).

The token request redirects no browser. Keycloak compares `redirect_uri` in the token request with `redirect_uri` in the authorization request, and refuses a token request whose value differs [\[2\]](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3).

`exchangeCode` throws when Keycloak refuses the code, so a failed sign-in stops with Keycloak's own explanation.

## Sources

1. [RFC 7636, PKCE, section 4.6: Server Verifies code_verifier before Returning the Tokens](https://www.rfc-editor.org/rfc/rfc7636#section-4.6)
2. [RFC 6749, OAuth 2.0, section 4.1.3: Access Token Request](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3)
