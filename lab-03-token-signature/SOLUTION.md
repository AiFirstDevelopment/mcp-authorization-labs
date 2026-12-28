# Solution for lab 3

In `src/auth.ts`:

```diff
@@ -5,5 +5,5 @@
   type AuthInfo, type OAuthMetadata, type OAuthTokenVerifier,
 } from '@modelcontextprotocol/server'
-import { createRemoteJWKSet, decodeJwt, type JWTVerifyGetKey } from 'jose'
+import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
 
 export const ISSUER = process.env.ISSUER ?? 'http://localhost:8080/realms/bikeshop'
@@ -12,11 +12,10 @@
 export type Auth = { resource: URL; issuer: string; keys: JWTVerifyGetKey; oauthMetadata: OAuthMetadata }
 
-// Reads one access token and reports its client, scopes, expiry and user.
+// Checks one access token's signature, issuer and expiry, then reports its client, scopes, expiry and user.
 export function jwtVerifier(auth: Auth): OAuthTokenVerifier {
   return {
     async verifyAccessToken(token: string): Promise<AuthInfo> {
       try {
-        // TODO
-        const payload = decodeJwt(token)
+        const { payload } = await jwtVerify(token, auth.keys, { issuer: auth.issuer })
         return {
           token,
```

`jwtVerify` checks the signature with a key from `auth.keys`, compares `iss` with `auth.issuer`, and refuses an expired access token [\[1\]](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts) [\[2\]](https://unpkg.com/jose@6.3.1/dist/webapi/lib/jwt_claims_set.js). When a check fails, `jwtVerify` throws an error, and the `catch` block throws an `OAuthError` with the code `InvalidToken`. `requireBearerAuth` then answers 401.

`auth.keys` comes from `createRemoteJWKSet`, which downloads Keycloak's public keys from the `jwks_uri` URL [\[3\]](https://unpkg.com/jose@6.3.1/dist/types/jwks/remote.d.ts).

The JWT standard also allows a JWT with no signature, whose header says `"alg": "none"` [\[4\]](https://www.rfc-editor.org/rfc/rfc7519#section-6). One test sends such a JWT, and `jwtVerify` refuses the JWT because `none` is not an algorithm that `jose` accepts for a set of public keys.

## Sources

1. [jose 6.3.1, JWTClaimVerificationOptions](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts)
2. [jose 6.3.1, the claim checks](https://unpkg.com/jose@6.3.1/dist/webapi/lib/jwt_claims_set.js)
3. [jose 6.3.1, createRemoteJWKSet](https://unpkg.com/jose@6.3.1/dist/types/jwks/remote.d.ts)
4. [RFC 7519, JSON Web Token, section 6: Unsecured JWTs](https://www.rfc-editor.org/rfc/rfc7519#section-6)
