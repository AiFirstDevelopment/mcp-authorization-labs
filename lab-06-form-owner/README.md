# Lab 6: The form's owner

Booking a bike takes two requests from the client. The first receives a form that asks for the customer's height, and the second returns the answers. In this lab, a bug in a chat assistant mixes up two customers, and one customer's answers finish the other customer's form. You make the shop accept a form only from the user who opened the form.

## The idea

An MCP server can ask the user a question in the middle of a tool call. MCP calls this **elicitation** [\[1\]](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation). `book_bike` asks for the customer's height and agreement to a deposit:

1. The client calls `book_bike`. The shop answers with a form and a string named `requestState`.
2. The user fills in the form. The client calls `book_bike` again with the answers and the same `requestState`.

The shop keeps no record of the first request. `requestState` carries what the shop needs to continue, and the client must return the string unchanged [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#client-requirements-basic-workflow).

A client can change any string the client holds, or send the string for the wrong user, so an MCP server must treat `requestState` as input from an attacker [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#server-requirements-basic-workflow). The shop's `requestState` already has these protections, in `src/booking-state.ts`:

- A **message authentication code**: a value that the shop computes from the string and a secret key. A changed string gives a different value, so the shop refuses the string.
- An expiry of five minutes.
- The MCP method and a hash of the tool's arguments. The shop refuses the string when the second call's method or arguments differ from the first call's.
- A random value that the shop stores when the form is used. The shop refuses the same form a second time.

None of these protections checks which user opened the form. Suppose the bike shop's website has a chat assistant. The assistant is an MCP client, and one copy of the assistant serves every customer. The assistant sends each customer's own access token, but has a bug: one variable holds the waiting booking, and every customer shares the variable.

1. Sam asks for the bike M-4. The assistant stores Sam's booking: the tool's arguments and `requestState`.
2. The rider asks for M-3. The rider's booking replaces Sam's in the variable.
3. Sam answers first. The assistant sends the waiting booking, which is now the rider's, with Sam's answers and Sam's access token.

```mermaid
sequenceDiagram
    participant M as Sam
    participant R as The rider
    participant A as Chat assistant
    participant S as Bike shop
    M->>A: Book M-4
    A->>S: book_bike M-4, Sam's access token
    S-->>A: Form and Sam's requestState
    R->>A: Book M-3
    A->>S: book_bike M-3, the rider's access token
    S-->>A: Form and the rider's requestState
    Note over A: The rider's booking replaces Sam's
    M->>A: Sam's answers
    A->>S: book_bike M-3, the rider's requestState, Sam's answers, Sam's access token
    S-->>A: Refused when you finish this lab
```

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the script:

```bash
npm run attack
```

The script plays the chat assistant with the bug. Both access tokens are genuine and have both scopes, so every check from labs 1 to 5 passes. The shop books M-3 in the rider's name with Sam's height, 178 cm, and Sam gets no booking for M-4.

The bug is in the assistant, but the shop cannot rely on every client to be free of bugs. In this lab you change the shop. The same change stops a person who copies another user's `requestState` and sends the copy to the shop.

## Find the cause

Open `src/booking-state.ts` and read `makeStateCodec`. Find out what the shop compares when a `requestState` returns, and why the comparison gives the same answer for the rider and for Sam.

## Your task

The MCP specification says that a server should put the signed-in user in `requestState`, and refuse the string from any other user [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#server-requirements-basic-workflow).

Change `makeStateCodec` so that these rules hold:

1. Only the user who opened a form can finish the form.
2. The user can still finish after the client receives a new access token for the same user.
3. The shop still refuses a `requestState` that was made for another MCP method.

## Check your work

Each run books a bike, so restore the bookings before you run the script again:

```bash
npm run seed
npm run attack
```

- `BROKEN` means that Sam's answers still finished the rider's form.
- `NOT YET` means that the shop refuses the rider too. Your code compares a value that differs between the rider's own two requests.
- `FIXED` means that the shop refuses Sam and accepts the rider.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 2 of the 3 tests fail.

## Sources

1. [MCP specification 2026-07-28, Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)
2. [MCP specification 2026-07-28, Multi Round-Trip Requests: Client Requirements](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#client-requirements-basic-workflow)
3. [MCP specification 2026-07-28, Multi Round-Trip Requests: Server Requirements](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#server-requirements-basic-workflow)
