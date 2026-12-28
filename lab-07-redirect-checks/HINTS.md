# Hints for lab 7

<details><summary>Hint 1: where the values are</summary>

`readRedirect` receives all three sources: `params` holds the redirect's values, `signIn` holds what the client sent, and `server` holds the authorization server's metadata. `params.get` returns `null` for a missing parameter.
</details>

<details><summary>Hint 2: the table as code</summary>

One comparison of `state` with `signIn.state` refuses a missing value and a wrong value alike. For `iss`, take the two cases in turn. When the value is `null`, refuse if `server.authorization_response_iss_parameter_supported` is true. When the value is a string, refuse if the string differs from `server.issuer`.
</details>

<details><summary>Hint 3: the comparison</summary>

Compare with `!==`. `startsWith` accepts an issuer that only begins with the right one, and one test sends such an issuer.
</details>
