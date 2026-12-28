# Hints for lab 9

<details><summary>Hint 1: where each part goes</summary>

- `src/auth.ts`: a constant for the new scope, beside `READ` and `WRITE`.
- `src/shop.ts`: a function that deletes one booking of one user, and says whether a booking was deleted.
- `src/server.ts`: the tool.
</details>

<details><summary>Hint 2: one check instead of two</summary>

Put the owner in the SQL statement: delete the row whose `id` and `owner` both match. `run` returns an object whose `changes` value is the number of deleted rows. Another user's booking and a missing booking both give 0, so both take the same path in your code.
</details>

<details><summary>Hint 3: a booking with no owner</summary>

`owner` is `NULL` for the shop's first 10 bookings. In SQL, `owner = ?` matches no row where `owner` is `NULL`, so the statement from hint 2 leaves those bookings in place.
</details>
