# Lab 9: Final project

A user can book a bike and cannot cancel the booking. In this lab you add `cancel_booking` from the rules below and a set of failing tests. The starting code has no TODO comments.

## The rules

1. `cancel_booking` takes one argument, `booking_id`, the number that `book_bike` returned.
2. The tool requires the scopes `bookings:read` and `bookings:cancel`. An access token without `bookings:cancel` gets a 403 that names both scopes.
3. The tool cancels a booking only when the signed-in user made the booking.
4. The tool gives the same error message, apart from the booking's number, for another user's booking and for a booking that does not exist. Two different messages would tell any user which booking numbers exist.
5. The tool never cancels a booking that has no owner. The shop's first 10 bookings have no owner.
6. The tool returns `booking_id` and `cancelled: true` as structured content.
7. The tool's annotations set `readOnlyHint` to `false` and `destructiveHint` to `true`.

## What you have

- Each booking has an `owner` column, which holds the `sub` claim of the access token on the request that made the booking. `book` in `src/shop.ts` writes the column.
- Keycloak already lists `bookings:cancel` among the scopes that the client may ask for.
- `book_bike` in `src/server.ts` is a complete example of a tool with scopes, annotations and an error message.

## See what is missing

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The script books a bike as the rider, then tries four cancellations: one without the scope, one by Sam, one of a booking that does not exist, and one by the rider. The shop has no `cancel_booking` tool yet, so all four fail and the last line says `NOT YET`.

## Your task

Write the tool. The work touches three files in `src`: the new scope's name in `auth.ts`, the change to the database in `shop.ts`, and the tool in `server.ts`.

Read the tests in `tests/lab.test.ts` first. Each test's name states one rule.

## Check your work

Each attack books a bike, so restore the bookings before you run the attack again:

```bash
npm run seed
npm run attack
```

The last line says `DONE` when rules 2, 3 and 4 hold in the running shop. Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, all 6 tests fail.

## What the finished shop checks

| Question | Checked in | Lab |
| --- | --- | --- |
| Does the `Authorization` header have an access token? | `requireBearerAuth` | 1 |
| Did Keycloak sign the access token? | `jwtVerify` | 3 |
| Was the access token issued for the shop? | `expectedResource` | 4 |
| Does the access token allow this tool? | `requireScopes` | 5 |
| Did this user open the form? | `bind` | 6 |
| Does the second service get an access token of its own? | `exchangeToken` | 8 |
| Does the booking belong to this user? | `cancelBooking` | 9 |
