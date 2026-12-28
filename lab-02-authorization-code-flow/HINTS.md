# Hints for lab 2

<details><summary>Hint 1: the tools for the work</summary>

Node's `createHash` makes the hash, and `digest` can write a hash in base64url. A `URLSearchParams` object encodes parameters for a URL, and `fetch` accepts the same object as the body of a `POST`.
</details>

<details><summary>Hint 2: the authorization request</summary>

The URL carries eight parameters:

| Parameter | Value |
| --- | --- |
| `response_type` | `code` |
| `client_id` | `CLIENT_ID` |
| `redirect_uri` | `REDIRECT_URI` |
| `scope` | `signIn.scope` |
| `resource` | `signIn.resource` |
| `state` | `signIn.state` |
| `code_challenge` | The code challenge for `signIn.codeVerifier` |
| `code_challenge_method` | `S256` |

For the code challenge, pass the code verifier to `update` of `createHash('sha256')`, and `'base64url'` to `digest`.
</details>

<details><summary>Hint 3: the token request</summary>

Use the `send` argument in place of `fetch`. The body carries six parameters:

| Parameter | Value |
| --- | --- |
| `grant_type` | `authorization_code` |
| `client_id` | `CLIENT_ID` |
| `redirect_uri` | `REDIRECT_URI` |
| `resource` | `signIn.resource` |
| `code` | The authorization code |
| `code_verifier` | `signIn.codeVerifier` |

Check `res.ok` before you read `access_token`.
</details>
