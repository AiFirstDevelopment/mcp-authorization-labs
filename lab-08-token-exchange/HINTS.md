# Hints for lab 8

<details><summary>Hint 1: the request</summary>

The request has the same format as the token request in lab 2: a `POST` whose body is a `URLSearchParams` object. The user's access token is the `subject_token`. RFC 8693 gives each type of token a name, and the exchange must say which type the `subject_token` is.
</details>

<details><summary>Hint 2: the parameters</summary>

| Parameter | Value |
| --- | --- |
| `grant_type` | `urn:ietf:params:oauth:grant-type:token-exchange` |
| `client_id` | `SHOP_CLIENT_ID` |
| `client_secret` | `process.env.SHOP_CLIENT_SECRET` |
| `subject_token` | The user's access token |
| `subject_token_type` | `urn:ietf:params:oauth:token-type:access_token` |
| `audience` | `DEPOSITS_URL` |
| `scope` | `deposits:read` |
</details>

<details><summary>Hint 3: when Keycloak refuses</summary>

Check `res.ok` and throw before you read `access_token`. In `depositsOf`, await `exchangeToken(userToken, send)` before the request to the deposits service, and let the error stop the function. If `depositsOf` continues with the user's access token, the test named "stops when Keycloak refuses the exchange" fails.
</details>
