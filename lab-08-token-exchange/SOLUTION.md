# Solution for lab 8

In `src/deposits.ts`:

```diff
@@ -1,4 +1,4 @@
-// The shop's client for the deposits service, a separate API with its own audience. It accepts only an access
-// token that was issued for the deposits service.
+// The shop's client for the deposits service, a separate API with its own audience. The shop never sends the
+// user's access token there. It exchanges that access token at Keycloak (RFC 8693) for one issued for the deposits service.
 import { ISSUER } from './auth.ts'
 
@@ -9,10 +9,22 @@
 
 export async function exchangeToken(userToken: string, send: typeof fetch = fetch): Promise<string> {
-  throw new Error('TODO 1')
+  const res = await send(`${ISSUER}/protocol/openid-connect/token`, {
+    method: 'POST',
+    body: new URLSearchParams({
+      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
+      client_id: SHOP_CLIENT_ID,
+      client_secret: process.env.SHOP_CLIENT_SECRET ?? '',
+      subject_token: userToken,
+      subject_token_type: 'urn:ietf:params:oauth:token-type:access_token',
+      audience: DEPOSITS_URL,
+      scope: 'deposits:read',
+    }),
+  })
+  if (!res.ok) throw new Error(`Keycloak refused the exchange: ${res.status} ${await res.text()}`)
+  return ((await res.json()) as { access_token: string }).access_token
 }
 
 export async function depositsOf(userToken: string, send: typeof fetch = fetch): Promise<Deposit[]> {
-  // TODO 2
-  const token = userToken
+  const token = await exchangeToken(userToken, send)
   const res = await send(DEPOSITS_URL, { headers: { authorization: `Bearer ${token}` } })
   if (!res.ok) throw new Error(`The deposits service refused the request: ${res.status}`)
```

Keycloak returns an access token whose `aud` is the deposits service, whose `scope` is `deposits:read`, and whose `sub` is the same user. The deposits service finds the user's deposits from `sub`.

Keycloak refuses an exchange unless the `aud` claim of the user's access token names the client that requests the exchange [\[1\]](https://www.keycloak.org/securing-apps/token-exchange). In Keycloak's settings the shop's client ID is the shop's URL, so the audience check from lab 4 and this rule use the same value.

If the exchange fails, `my_deposits` fails. The shop sends the user's access token only to Keycloak.

## Sources

1. [Keycloak documentation: Configuring and using token exchange](https://www.keycloak.org/securing-apps/token-exchange)
