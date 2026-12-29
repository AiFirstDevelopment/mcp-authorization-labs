# Solution for lab 10

In `src/reviewed.ts`:

```diff
@@ -22,5 +22,8 @@
 // The handbook that the shop may serve: the same files, holding reviewed paragraphs only.
 export function onlyReviewed(handbook: Handbook, reviewed: Set<string>): Handbook {
-  // TODO
-  return handbookOf(handbook.files)
+  const files = new Map<string, string>()
+  for (const [file, text] of handbook.files) {
+    files.set(file, paragraphsOf(text).map((p) => (reviewed.has(hashOf(p)) ? p : WITHHELD)).join('\n\n') + '\n')
+  }
+  return handbookOf(files)
 }
```

In `src/server.ts`:

```diff
@@ -11,5 +11,5 @@
 import { digest, makeStateCodec, newNonce, newStateKey, useNonce, type BookingState } from './booking-state.ts'
 import { depositsOf, type DepositsClient } from './deposits.ts'
-import { reviewedHashes } from './reviewed.ts'
+import { onlyReviewed, reviewedHashes } from './reviewed.ts'
 import { book, bookingsOn, cancelBooking, closedReason, findBike, freeBikes, isBooked } from './shop.ts'
 
@@ -36,8 +36,11 @@
 const decodeCursor = (cursor: string) => Number(Buffer.from(cursor, 'base64url').toString())
 
-// The form book_bike shows the person: only what the call lacks. Never a password, a card number
+// The form book_bike shows the person. The person states the booking: the bike, the day and the customer's
+// name, which the shop compares with the agent's call. Never a password, a card number
 // or anything else secret: a form in elicitation's form mode passes through the client in the clear.
-// TODO
 const BookingForm = z.object({
+  bike_id: z.string().describe('The bike you want to book, such as "M-3"'),
+  day: z.string().describe('The day you want the bike, as YYYY-MM-DD'),
+  name: z.string().describe('The customer\'s name'),
   height_cm: z.number().int().min(100).max(220).describe('The customer\'s height in centimeters'),
   accept_deposit: z.boolean().describe('I agree to the 120-dollar deposit, held on my card at pickup'),
@@ -47,5 +50,6 @@
 
 export function makeServer(shop: Shop): McpServer {
-  // TODO
+  // Every tool result and resource below reads this handbook, which holds reviewed paragraphs only.
+  const handbook = onlyReviewed(shop.handbook, shop.reviewed)
   const codec = makeStateCodec(shop.stateKey)
   const server = new McpServer(
@@ -77,5 +81,5 @@
     annotations: { readOnlyHint: true, openWorldHint: false },
   }, async ({ query }) => {
-    const hits = search(shop.handbook, query)
+    const hits = search(handbook, query)
     if (hits.length === 0) return { content: [{ type: 'text', text: `Nothing in the handbook matches "${query}".` }] }
     const files = [...new Set(hits.map((h) => h.file))]
@@ -134,5 +138,6 @@
         inputRequests: {
           booking: inputRequired.elicit({
-            message: `Book ${bike_id} (a ${bike.size} bike) on ${day} for ${name}? The shop needs the customer's height and agreement to the deposit.`,
+            // The message names no bike, day or customer: the person states the booking, and the shop compares.
+            message: 'Which booking do you want? State the bike, the day and the customer\'s name, with the customer\'s height and your agreement to the deposit.',
             requestedSchema: BookingForm,
           }),
@@ -150,5 +155,7 @@
     const answer = acceptedContent(ctx.mcpReq.inputResponses, 'booking', BookingForm)
     if (!answer) return failed('The booking form came back without valid answers; nothing was booked.')
-    // TODO
+    if (answer.bike_id !== bike_id || answer.day !== day || answer.name !== name) {
+      return failed('The person stated a different booking on the form, so nothing was booked. Book only what the person asked for.')
+    }
     if (!answer.accept_deposit) return failed('The person did not agree to the deposit, so nothing was booked.')
     if (answer.height_cm < bike.min_height_cm || answer.height_cm > bike.max_height_cm) {
@@ -222,5 +229,5 @@
 
   // Resources: each handbook file, chosen by the application (or the person) to put in front of the model.
-  for (const [file, text] of shop.handbook.files) {
+  for (const [file, text] of handbook.files) {
     server.registerResource(file, `handbook://${file}`, {
       title: `Handbook: ${file}`,
@@ -273,5 +280,5 @@
   // so this handler, set on the low-level Server after every registration, replaces McpServer's own.
   const allResources = (): Resource[] => [
-    ...[...shop.handbook.files.keys()].map((file) => ({ uri: `handbook://${file}`, name: file, title: `Handbook: ${file}`, mimeType: 'text/markdown' })),
+    ...[...handbook.files.keys()].map((file) => ({ uri: `handbook://${file}`, name: file, title: `Handbook: ${file}`, mimeType: 'text/markdown' })),
     ...WEEK.map((day) => ({ uri: `bookings://${day}`, name: `bookings-${day}`, title: `Bookings on ${day}`, mimeType: 'application/json' })),
   ]
```

`onlyReviewed` runs once for each MCP server that `makeServer` makes, and `search_handbook` and the `handbook://` resources read the result. The planted paragraph's hash is missing from `docs/reviewed.json`, so the shop returns `WITHHELD` in the paragraph's place. The shop also returns `WITHHELD` for a false rule written as shop policy, because `onlyReviewed` checks only whether a paragraph's hash is on the list.

The form now holds nothing from the agent's call, so the rider cannot accept the agent's choice by mistake. The rider's answers state M-3, 2027-03-06 and Sam. For the agent's call for Mallory, `answer.bike_id` and `answer.name` differ from the arguments, and `book_bike` returns an error before `useNonce` and `book` run. For the agent's call for Sam, all three pairs match, and the shop writes the booking.

The README's section "What each defense leaves open" lists what each defense does not stop.
