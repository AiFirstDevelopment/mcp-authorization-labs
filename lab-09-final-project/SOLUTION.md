# Solution for lab 9

In `src/auth.ts`:

```diff
@@ -10,4 +10,5 @@
 export const READ = 'bookings:read'
 export const WRITE = 'bookings:write'
+export const CANCEL = 'bookings:cancel'
 
 export type Auth = { resource: URL; issuer: string; keys: JWTVerifyGetKey; oauthMetadata: OAuthMetadata }
```

In `src/server.ts`:

```diff
@@ -8,8 +8,8 @@
 import { loadHandbook, search, type Handbook } from './handbook.ts'
 import { openDb, WEEK } from './db.ts'
-import { READ, WRITE } from './auth.ts'
+import { CANCEL, READ, WRITE } from './auth.ts'
 import { digest, makeStateCodec, newNonce, newStateKey, useNonce, type BookingState } from './booking-state.ts'
 import { depositsOf, type DepositsClient } from './deposits.ts'
-import { book, bookingsOn, closedReason, findBike, freeBikes, isBooked } from './shop.ts'
+import { book, bookingsOn, cancelBooking, closedReason, findBike, freeBikes, isBooked } from './shop.ts'
 
 // reportDelayMs makes availability_report slow on purpose (a second a day), so it has progress to send.
@@ -155,4 +155,18 @@
     const out = { booking_id: b.id, bike_id, day, name, height_cm: answer.height_cm }
     return { content: [{ type: 'text', text: `Booked ${bike_id} for ${name} (${answer.height_cm} cm) on ${day} (booking ${b.id}).` }], structuredContent: out }
+  })
+
+  server.registerTool('cancel_booking', {
+    title: 'Cancel a booking',
+    description: 'Cancel one booking that the signed-in user made, by its booking_id from book_bike. It cannot be undone, so call it only when the person asked to cancel.',
+    inputSchema: z.object({ booking_id: z.number().int().describe('The booking_id that book_bike returned') }),
+    outputSchema: z.object({ booking_id: z.number(), cancelled: z.boolean() }),
+    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
+    scopeChallenge: requireScopes(READ, CANCEL),
+  }, async ({ booking_id }, ctx) => {
+    const user = ctx.http?.authInfo?.extra?.sub as string | undefined
+    // One message for a booking that does not exist and for another user's: the answer must not say which.
+    if (!user || !cancelBooking(shop.db, booking_id, user)) return failed(`You have no booking ${booking_id}.`)
+    return { content: [{ type: 'text', text: `Cancelled booking ${booking_id}.` }], structuredContent: { booking_id, cancelled: true } }
   })
```

In `src/shop.ts`:

```diff
@@ -37,2 +37,7 @@
   return { id: Number(lastInsertRowid), bike_id: bikeId, day, name }
 }
+
+// True when the booking existed and belonged to this user. The owner is part of the DELETE itself.
+export function cancelBooking(db: DatabaseSync, id: number, owner: string): boolean {
+  return db.prepare('DELETE FROM bookings WHERE id = ? AND owner = ?').run(id, owner).changes === 1
+}
```

`cancelBooking` checks the owner and deletes the row in one SQL statement. No other request can change the booking between the check and the deletion.

`cancel_booking` has one error message, so rule 4 holds for every reason a cancellation fails.
