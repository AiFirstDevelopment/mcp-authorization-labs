# MCP Authorization Labs

Ten hands-on labs in TypeScript. You start with an MCP server that answers every request, attack the server from the terminal, and add the missing check in each lab until every attack fails.

The server belongs to a bike shop. The shop lists available bikes, shows the bookings for a day, and books a bike.

## The programs

**OAuth** is the standard that lets a user give a program access to the user's data on a server without giving the program the user's password [\[1\]](https://www.rfc-editor.org/rfc/rfc6749#section-1). OAuth 2.1 combines OAuth 2.0 with the security requirements that came later [\[2\]](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13#section-10), and MCP authorization is based on OAuth 2.1 [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#standards-compliance).

An **authorization server** signs users in and issues **access tokens** [\[4\]](https://www.rfc-editor.org/rfc/rfc6749#section-1.1). An access token is a string that the client gets when the user signs in. The access token represents the access that the user approved for the client [\[5\]](https://www.rfc-editor.org/rfc/rfc6749#section-1.4). The client sends the access token in the `Authorization` header of each request [\[6\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage). The labs use Keycloak, an open source authorization server that runs in Docker on your machine.

An MCP server that requires access tokens is a **resource server** in OAuth 2.1, and an MCP client is an OAuth 2.1 **client** [\[7\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#roles).

| Program | URL | Role |
| --- | --- | --- |
| Bike shop | `http://localhost:8000/mcp` | The MCP server you secure |
| Keycloak | `http://localhost:8080` | The authorization server |
| Your client | `http://127.0.0.1:8976/callback` | The MCP client you write in labs 2 and 7 |
| Deposits service | `http://localhost:8001/deposits` | A separate API that the shop calls in lab 8 |

The labs use plain HTTP, because every program runs on your machine. In production, serve every authorization server endpoint over HTTPS [\[8\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#communication-security).

## The labs

| Lab | The attack | What you add |
| --- | --- | --- |
| 1. Sign-in required | Read the bookings with no `Authorization` header | A 401 response that tells a client where to find the authorization server |
| 2. The authorization code flow | None: you build the client | Sign-in in the browser |
| 3. Token signature | Write an access token yourself | A signature check |
| 4. Token audience | Send an access token issued for another service | An audience check |
| 5. Scopes and step-up | Book a bike with an access token that has only `bookings:read` | A scope check for one tool |
| 6. The form's owner | Finish a booking form that another user opened | A form bound to the signed-in user |
| 7. Redirect checks | Deliver a forged redirect to the client | Two checks on the redirect |
| 8. Token exchange | Send the user's access token to a second service | A separate access token for that service |
| 9. Final project | Cancel another user's booking | A new tool, from tests and rules alone |
| 10. What authorization does not stop | Plant an instruction in a document that the agent reads | A list of reviewed paragraphs, and a form where the user states the booking |

Do the labs in order. Each lab's folder starts with the solutions of the labs before.

## Set up

You need Git, Node 22.18 or later, and Docker running. The labs run on macOS, Linux or WSL (Windows Subsystem for Linux), not in Windows' own shells. Download the labs and check your machine:

```bash
git clone https://github.com/AiFirstDevelopment/mcp-authorization-labs.git
cd mcp-authorization-labs
npm run check
```

Fix anything the check reports, then install the packages and start Keycloak:

```bash
npm ci
npm run keycloak:up
```

Keycloak is ready when the command prints `the users rider and sam are ready`. Keycloak keeps the course's users and clients in a **realm**, a separate set of users and settings, named `bikeshop` [\[9\]](https://www.keycloak.org/docs/latest/server_admin/index.html#core-concepts-and-terms). The realm has two test users, `rider` and `sam`. The labs call them the rider and Sam. In labs 6 and 9, Sam is the attacker. Both users have the password on the `KEYCLOAK_TEST_PASSWORD` line of the `.env` file, which the command writes in this folder. Keep Keycloak running for all the labs.

## How each lab works

1. Open the lab's folder in a terminal and run `npm start`. The shop is ready when the shop prints a line that begins `bikeshop: serving on http://localhost:8000/mcp`.
2. Open the same folder in a second terminal and run `npm run attack`. The last line says `BROKEN`, which means that the attack succeeded.
3. Find the cause, and change the code until the lab's rules hold. The shop restarts each time you save a file in `src`.
4. Run `npm run attack` again until the last line says `FIXED`. In lab 9, the last line is `DONE`. `NOT YET` means that the attack fails and that something else is still missing.
5. Run `npm test`. You're done when the last line of the attack says `FIXED` (`DONE` in lab 9) and `npm test` passes. Then `npm run typecheck` confirms that the code has no type errors.

The two commands do different jobs:

- `npm run attack` shows you the problem. In most labs, it does what an attacker would do to the running shop, and prints what the attacker got.
- `npm test` checks that your fix is broad enough. The attack tries only the most obvious cases, and the tests try the less obvious cases too. The tests also check that real customers can still get in.

Lab 2 has no attack script, and lab 9's attack starts at `NOT YET`.

The tests sign their own access tokens and call the server's code directly, so `npm test` needs neither the shop nor Keycloak running.

The attack scripts get genuine access tokens by sending a user's name and password to Keycloak, so the scripts need no browser. OAuth 2.0 calls this method the **resource owner password credentials grant**. An application must never use this grant [\[10\]](https://www.rfc-editor.org/rfc/rfc9700#section-2.4). In lab 2 you build the sign-in that an application uses.

Each lab's README gives the rules that the finished code follows, and leaves the code to you. When you are stuck, open `HINTS.md`. Each of the three hints stays hidden until you click its title: the first gives a direction, and the last comes close to the code. The complete solution is there whenever you want it. `SOLUTION.md` explains the change, and the `solution` folder holds the finished files. To run a lab's finished code, run this command in the lab's folder. The command replaces your changes:

```bash
cp -R solution/. .
```

Stop the shop with Ctrl+C before you start the next lab, because every lab's shop uses port 8000.

## When you finish

Take the free [MCP quizzes](https://joelstevick.com/book/mcp-for-ai-engineers) on JoelStevick.com, one for each chapter of the book *MCP for AI Engineers*. The Authorization quiz covers labs 1 to 7. Then stop Keycloak:

```bash
npm run keycloak:down
```

## Sources

1. [RFC 6749, OAuth 2.0, section 1: Introduction](https://www.rfc-editor.org/rfc/rfc6749#section-1)
2. [The OAuth 2.1 Authorization Framework, draft 13, section 10: Differences from OAuth 2.0](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13#section-10)
3. [MCP specification 2026-07-28, Authorization: Standards Compliance](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#standards-compliance)
4. [RFC 6749, OAuth 2.0, section 1.1: Roles](https://www.rfc-editor.org/rfc/rfc6749#section-1.1)
5. [RFC 6749, OAuth 2.0, section 1.4: Access Token](https://www.rfc-editor.org/rfc/rfc6749#section-1.4)
6. [MCP specification 2026-07-28, Authorization: Access Token Usage](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#access-token-usage)
7. [MCP specification 2026-07-28, Authorization: Roles](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#roles)
8. [MCP specification 2026-07-28, Security Considerations: Communication Security](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations#communication-security)
9. [Keycloak Server Administration Guide: Core concepts and terms](https://www.keycloak.org/docs/latest/server_admin/index.html#core-concepts-and-terms)
10. [RFC 9700, OAuth 2.0 Security Best Current Practice, section 2.4: Resource Owner Password Credentials Grant](https://www.rfc-editor.org/rfc/rfc9700#section-2.4)
