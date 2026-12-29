# Lab 7: Redirect checks

The client from lab 2 uses any authorization code that arrives at the redirect URI. In this lab you send the client three forged redirects, and make the client refuse each one.

## The idea

The client's redirect URI is an address on the user's machine, and any web page can send the user's browser to that address. The client must decide whether a redirect belongs to the sign-in the client started. Two values in the redirect answer that question.

### state

An attacker can sign in with the attacker's own account, and send the user's browser to the redirect URI with the attacker's authorization code. A client that uses the code gets an access token for the attacker's account. The user believes that the account is the user's own [\[1\]](https://www.rfc-editor.org/rfc/rfc6749#section-10.12). The name of this attack is **cross-site request forgery**.

The client prevents the attack with **`state`**, a random value that the client puts in the authorization request. The authorization server returns the value in the redirect. An MCP client should refuse a redirect whose `state` is missing or different [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#open-redirection).

### iss

A client can work with several authorization servers. In a **mix-up attack**, one of the authorization servers belongs to an attacker. The attacker makes the user sign in at an honest server while the client believes that the sign-in belongs to the attacker's server. The client then sends the honest server's authorization code to the attacker [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#mix-up-attacks) [\[4\]](https://www.rfc-editor.org/rfc/rfc9207#section-1).

The client prevents the attack with the **`iss`** parameter of the **authorization response**, the redirect that carries the authorization code [\[5\]](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2). The parameter holds the issuer: the URL of the authorization server that sent the redirect. Lab 3's `iss` claim holds the same value. The client compares `iss` with the `issuer` value in the metadata of the authorization server the client chose, character by character, with no change to either string [\[6\]](https://www.rfc-editor.org/rfc/rfc9207#section-2.4).

The authorization server's metadata says whether the server sends `iss`, in `authorization_response_iss_parameter_supported`. The client follows this table [\[7\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#authorization-response-validation):

| The metadata says the server sends `iss` | `iss` in the redirect | The client |
| --- | --- | --- |
| Yes | Present | Compares the value |
| Yes | Missing | Refuses the redirect |
| No, or says nothing | Present | Compares the value |
| No, or says nothing | Missing | Continues |

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script gives your client four redirects:

1. The attacker's code with a wrong `state`.
2. A redirect whose `iss` is `https://attacker.example`.
3. The same redirect with no `iss`.
4. A redirect with the values that Keycloak sends.

Keycloak's metadata says that Keycloak sends `iss`. The script replaces the function that sends the client's token request, so no token request reaches Keycloak, and the script reports whether the client tried to send the authorization code. The client tries with all four.

In the first redirect, Keycloak would refuse the token request as well, because Keycloak issued the attacker's code for a different code challenge. PKCE gives the client that second protection against cross-site request forgery [\[8\]](https://www.rfc-editor.org/rfc/rfc9700#section-4.7).

## Your task

Change `readRedirect` in `client/oauth.ts` so that these rules hold:

1. A redirect whose `state` is missing or different from the value the client sent throws an error. The error's message contains the word `state`.
2. A redirect that the table refuses, or whose `iss` differs from the issuer in the metadata, throws an error. The error's message contains the word `iss`.
3. Both checks come before the function reads anything else from the redirect. A redirect can carry an `error` parameter in place of `code`, and in a forged redirect the attacker wrote that parameter.
4. When `iss` does not match, the client neither acts on the redirect's `error`, `error_description` and `error_uri` nor shows them to the user [\[7\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#authorization-response-validation).

## Check your work

Run the attack again.

- `BROKEN` gives the number of forged redirects the client still used.
- `NOT YET` means that the client refuses Keycloak's own redirect.
- `FIXED` means that the client uses only the fourth redirect.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 6 of the 8 tests fail. When all 8 tests pass, sign in once more and check that a genuine sign-in still works:

```bash
npm run signin
```

## Take the quiz

The free [Authorization quiz](https://joelstevick.com/book/mcp-for-ai-engineers/authorization/quiz) on JoelStevick.com has 10 questions on access tokens, scopes, PKCE, `resource`, `iss` and step-up. The quiz also asks about Client ID Metadata Documents, which the chapter linked from the quiz explains.

## Sources

1. [RFC 6749, OAuth 2.0, section 10.12: Cross-Site Request Forgery](https://www.rfc-editor.org/rfc/rfc6749#section-10.12)
2. [MCP specification 2026-07-28, Security Considerations: Open Redirection](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#open-redirection)
3. [MCP specification 2026-07-28, Security Considerations: Mix-Up Attacks](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#mix-up-attacks)
4. [RFC 9207, Authorization Server Issuer Identification, section 1: Introduction](https://www.rfc-editor.org/rfc/rfc9207#section-1)
5. [RFC 6749, OAuth 2.0, section 4.1.2: Authorization Response](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2)
6. [RFC 9207, Authorization Server Issuer Identification, section 2.4: Validating the Issuer Identifier](https://www.rfc-editor.org/rfc/rfc9207#section-2.4)
7. [MCP specification 2026-07-28, Authorization: Authorization Response Validation](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#authorization-response-validation)
8. [RFC 9700, OAuth 2.0 Security Best Current Practice, section 4.7: Cross-Site Request Forgery](https://www.rfc-editor.org/rfc/rfc9700#section-4.7)
