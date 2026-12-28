# Hints for lab 3

<details><summary>Hint 1: the cause</summary>

Look up `decodeJwt` in the `jose` library's documentation [\[1\]](https://unpkg.com/jose@6.3.1/dist/types/util/decode_jwt.d.ts). The function turns the claims back into JSON, and checks neither the signature nor the claims.
</details>

<details><summary>Hint 2: the function</summary>

`jwtVerify` from `jose` checks all three statements [\[2\]](https://unpkg.com/jose@6.3.1/dist/types/jwt/verify.d.ts). The function takes the access token, the keys and an options object [\[3\]](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts), and returns a promise.
</details>

<details><summary>Hint 3: the options and the result</summary>

Pass the issuer as `{ issuer: auth.issuer }`. `jwtVerify` checks `exp` without an option. The claims are in the `payload` of the object that `jwtVerify` returns.
</details>

## Sources

1. [jose 6.3.1, decodeJwt](https://unpkg.com/jose@6.3.1/dist/types/util/decode_jwt.d.ts)
2. [jose 6.3.1, jwtVerify](https://unpkg.com/jose@6.3.1/dist/types/jwt/verify.d.ts)
3. [jose 6.3.1, JWTClaimVerificationOptions](https://unpkg.com/jose@6.3.1/dist/types/types.d.ts)
