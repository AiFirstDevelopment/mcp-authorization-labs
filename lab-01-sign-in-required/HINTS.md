# Hints for lab 1

<details><summary>Hint 1: three functions</summary>

`src/auth.ts` imports three functions that the starting code never calls. `requireBearerAuth` checks a request's access token. `getOAuthProtectedResourceMetadataUrl` takes the shop's URL and returns the URL of the protected resource metadata document. `oauthMetadataResponse` answers a request for the document. Your editor shows the options of each function when you hold the pointer over the name.
</details>

<details><summary>Hint 2: the order of the checks</summary>

A client asks for that document before the client has an access token, so answer that request first. `oauthMetadataResponse` returns `undefined` when the request asks for something else. Then check the access token. `requireBearerAuth` returns a function: create that function one time, above the `return` statement of `withAuth`, and await the function with each request to the MCP path.
</details>

<details><summary>Hint 3: the options and the results</summary>

- `requireBearerAuth` needs `verifier`, which is `jwtVerifier(auth)`; `requiredScopes`, a list that holds `READ`; and `resourceMetadataUrl`.
- The function that `requireBearerAuth` returns gives you a `Response` to send back, or an `AuthInfo` object that describes the access token. Pass the `AuthInfo` object to the shop with `app.fetch(request, { authInfo })`.
- `oauthMetadataResponse` takes the request and the options `oauthMetadata`, `resourceServerUrl`, `resourceName` and `scopesSupported`.
</details>
