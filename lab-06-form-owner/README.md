# Lab 6: The form's owner

Booking a bike takes two requests from the client. The first receives a form that asks for the customer's height, and the second returns the answers. In this lab one user opens a form and another user finishes the form. You make the shop accept a form only from the user who opened the form.

## The idea

An MCP server can ask the user a question in the middle of a tool call. MCP calls this **elicitation** [\[1\]](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation). `book_bike` asks for the customer's height and agreement to a deposit:

1. The client calls `book_bike`. The shop answers with a form and a string named `requestState`.
2. The user fills in the form. The client calls `book_bike` again with the answers and the same `requestState`.

The shop keeps no record of the first request. `requestState` carries what the shop needs to continue, and the client must return the string unchanged [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#client-requirements-basic-workflow).

A client can change or copy any string the client holds, so an MCP server must treat `requestState` as input from an attacker [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#server-requirements-basic-workflow). The shop's `requestState` already has these protections, in `src/booking-state.ts`:

- A **message authentication code**: a value that the shop computes from the string and a secret key. A changed string gives a different value, so the shop refuses the string.
- An expiry of five minutes.
- The MCP method and a hash of the tool's arguments. The shop refuses the string when the second call's method or arguments differ from the first call's.
- A random value that the shop stores when the form is used. The shop refuses the same form a second time.

`requestState` passes through the client, so a program that can read the client's messages can copy the string.

```mermaid
sequenceDiagram
    participant R as The rider
    participant S as Bike shop
    participant M as Sam
    R->>S: book_bike M-3
    S-->>R: Form and requestState
    Note over R,M: Sam copies the rider's requestState
    M->>S: book_bike M-3, the rider's requestState
    S-->>M: Refused when you finish this lab
```

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script opens a form as the rider, then sends the form back with Sam's access token in the `Authorization` header. Both access tokens are genuine and have both scopes, so every check from labs 1 to 5 passes. The shop accepts Sam's request and makes the booking.

## Find the cause

Open `src/booking-state.ts` and read `makeStateCodec`. Find out what the shop compares when a `requestState` returns, and why the comparison gives the same answer for the rider and for Sam.

## Your task

The MCP specification says that a server should put the signed-in user in `requestState`, and refuse the string from any other user [\[3\]](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#server-requirements-basic-workflow).

Change `makeStateCodec` so that these rules hold:

1. Only the user who opened a form can finish the form.
2. The user can still finish after the client receives a new access token for the same user.
3. The shop still refuses a `requestState` that was made for another MCP method.

## Check your work

Each attack books a bike, so restore the bookings before you run the attack again:

```bash
npm run seed
npm run attack
```

- `BROKEN` means that Sam still finished the rider's form.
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
