# Solution for lab 1

In `src/auth.ts`:

```diff
@@ -44,10 +44,23 @@
 // Requires an access token for the MCP endpoint.
 export function withAuth(app: App, auth: Auth) {
-  // TODO 1: refuse a request to auth.resource.pathname that has no valid access token.
-  // TODO 2: make the 401 name the address of the protected resource metadata.
-  // TODO 3: publish that document.
+  const metadata = {
+    oauthMetadata: auth.oauthMetadata,
+    resourceServerUrl: auth.resource,
+    resourceName: 'Bike shop',
+    scopesSupported: [READ],
+  }
+  const gate = requireBearerAuth({
+    verifier: jwtVerifier(auth),
+    requiredScopes: [READ],
+    resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(auth.resource),
+  })
   return {
     async fetch(request: Request): Promise<Response> {
-      return app.fetch(request)
+      const document = oauthMetadataResponse(request, metadata)
+      if (document) return document
+      if (new URL(request.url).pathname !== auth.resource.pathname) return app.fetch(request)
+      const authInfo = await gate(request)
+      if (authInfo instanceof Response) return authInfo
+      return app.fetch(request, { authInfo })
     },
   }
```

`withAuth` handles a request in this order:

1. `oauthMetadataResponse` answers a request for the protected resource metadata document. A client has no access token yet when the client asks for the document, so this step comes first.
2. A request to any path other than `/mcp` goes to the shop, which answers 404.
3. `gate` checks a request to `/mcp`. When `gate` returns a `Response`, that response is the 401 or 403, and `withAuth` returns the response unchanged.
4. When `gate` accepts the access token, `gate` returns an `AuthInfo` object, and `withAuth` passes the object to the shop.

An access token without the scope `bookings:read` gets 403 instead of 401: the access token is valid and lacks a scope [\[1\]](https://www.rfc-editor.org/rfc/rfc6750#section-3.1).

## Sources

1. [RFC 6750, Bearer Token Usage, section 3.1: Error Codes](https://www.rfc-editor.org/rfc/rfc6750#section-3.1)
