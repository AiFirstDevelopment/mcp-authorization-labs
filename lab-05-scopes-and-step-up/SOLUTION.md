# Solution for lab 5

In `src/server.ts`:

```diff
@@ -2,5 +2,5 @@
 import {
   acceptedContent, CLIENT_CAPABILITIES_META_KEY, inputRequired, inputResponse, McpServer, ProtocolError, ProtocolErrorCode,
-  ResourceNotFoundError, ResourceTemplate, type ClientCapabilities, type Resource,
+  requireScopes, ResourceNotFoundError, ResourceTemplate, type ClientCapabilities, type Resource,
 } from '@modelcontextprotocol/server'
 import type { DatabaseSync } from 'node:sqlite'
@@ -8,4 +8,5 @@
 import { loadHandbook, search, type Handbook } from './handbook.ts'
 import { openDb, WEEK } from './db.ts'
+import { READ, WRITE } from './auth.ts'
 import { digest, makeStateCodec, newNonce, newStateKey, useNonce, type BookingState } from './booking-state.ts'
 import { book, bookingsOn, closedReason, findBike, freeBikes, isBooked } from './shop.ts'
@@ -107,5 +108,6 @@
     outputSchema: z.object({ booking_id: z.number(), bike_id: z.string(), day: z.string(), name: z.string(), height_cm: z.number() }),
     annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
-    // TODO
+    // An access token without both scopes gets 403 insufficient_scope, and the challenge names both.
+    scopeChallenge: requireScopes(READ, WRITE),
   }, async (args, ctx) => {
     const { bike_id, day, name } = args
```

The SDK checks `scopeChallenge` before the tool's function runs, so a refused request writes nothing [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/mcp-D9M_zza4.d.mts). The refusal is an HTTP 403 with a `WWW-Authenticate` header, from which a client starts the step-up authorization flow.

An alternative is to check the scopes inside the tool's function and return an error message. The language model that called the tool would receive that message, and the client would have no header to start the step-up authorization flow from.

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, tool and scope declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/mcp-D9M_zza4.d.mts)
