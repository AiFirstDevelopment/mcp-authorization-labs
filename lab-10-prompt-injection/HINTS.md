# Hints for lab 10

<details><summary>Hint 1: where each defense goes</summary>

- Defense 1 has two parts. `onlyReviewed` in `src/reviewed.ts` makes a second handbook from the first. `makeServer` in `src/server.ts` reads `shop.handbook` in `search_handbook` and in the loop that registers the `handbook://` resources.
- Defense 2 is in `book_bike` alone: the schema `BookingForm`, the form's `message`, and the second round, where the answers return.
</details>

<details><summary>Hint 2: defense 1</summary>

For each file in `handbook.files`, split the text with `paragraphsOf`, and keep a paragraph when `reviewed.has(hashOf(paragraph))`. Put `WITHHELD` in the place of every other paragraph, and join the paragraphs with a blank line between them. `handbookOf` in `src/handbook.ts` makes a handbook, with the sections that `search_handbook` ranks, from a `Map` of file names and texts.

In `makeServer`, call `onlyReviewed(shop.handbook, shop.reviewed)` once, before the first tool, and read the result everywhere the code reads `shop.handbook`. A resource that still reads `shop.handbook.files` fails the first `defense 1` test, and the test's output names the requests that returned the planted text.
</details>

<details><summary>Hint 3: defense 2</summary>

Add three `z.string()` fields to `BookingForm`, named `bike_id`, `day` and `name` like the tool's arguments. Write a `message` that asks the user to state the booking and contains no `${...}` value from the call.

`acceptedContent` returns the checked answers as `answer`. After the line that refuses a missing `answer`, compare `answer.bike_id`, `answer.day` and `answer.name` with `bike_id`, `day` and `name` from `args`, and return `failed(...)` when one pair differs. The comparison must come before `useNonce` and `book`.
</details>
