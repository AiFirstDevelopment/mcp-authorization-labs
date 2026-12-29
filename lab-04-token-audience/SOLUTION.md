# Solution for lab 4

In `src/auth.ts`:

```diff
@@ -12,5 +12,5 @@
 export type Auth = { resource: URL; issuer: string; keys: JWTVerifyGetKey; oauthMetadata: OAuthMetadata }
 
-// Checks one access token's signature, issuer and expiry, then reports its client, scopes, expiry and user.
+// Checks one access token's signature, issuer, expiry and audience, then reports its client, scopes, expiry and user.
 export function jwtVerifier(auth: Auth): OAuthTokenVerifier {
   return {
@@ -18,5 +18,5 @@
       try {
         const { payload } = await jwtVerify(token, auth.keys, { issuer: auth.issuer })
-        // TODO
+        const audience = ([] as string[]).concat(payload.aud ?? [])
         return {
           token,
@@ -24,4 +24,6 @@
           scopes: String(payload.scope ?? '').split(' ').filter(Boolean),
           expiresAt: payload.exp,
+          // The audience must be this server's URL, compared whole. The gate refuses an access token with no resource.
+          resource: audience.includes(auth.resource.href) ? auth.resource : undefined,
           extra: { sub: payload.sub },
         }
@@ -55,4 +57,5 @@
     requiredScopes: [READ],
     resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(auth.resource),
+    expectedResource: auth.resource,
   })
   return {
```

`audience.includes(...)` compares whole strings, so a URL that only begins with the shop's URL fails the comparison.

When the list lacks the shop's URL, `jwtVerifier` leaves `resource` undefined. `requireBearerAuth` refuses an access token whose `resource` is undefined, because `expectedResource` is set [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts).

`jwtVerify` also accepts an `audience` option, which makes the same comparison in one step [\[2\]](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts). The solution uses `expectedResource`. With that option set, `requireBearerAuth` refuses every access token whose `resource` is undefined. A later change that removes the audience check from `jwtVerifier` therefore makes the shop refuse every request.

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, type declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts)
2. [jose 6.3.1, JWTClaimVerificationOptions](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts)
