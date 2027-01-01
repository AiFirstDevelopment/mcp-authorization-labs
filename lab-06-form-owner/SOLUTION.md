# Solution for lab 6

In `src/booking-state.ts`:

```diff
@@ -14,6 +14,6 @@
     key,
     ttlSeconds: 300,
-    // TODO
-    bind: (ctx: ServerContext) => ctx.mcpReq.method,
+    // The method and the signed-in user: a form opened by one user is refused from any other.
+    bind: (ctx: ServerContext) => `${ctx.mcpReq.method}\0${String(ctx.http?.authInfo?.extra?.sub ?? '')}`,
   })
 }
```

The SDK computes a message authentication code of the string that `bind` returns, and stores that message authentication code inside `requestState` [\[1\]](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts). When the rider's `requestState` arrives with Sam's access token, `bind` returns the method joined with Sam's ID, the two message authentication codes differ, and the SDK refuses the request before `book_bike` runs.

The refused request leaves the form usable, so the rider can still finish the form. The assistant still has its bug: Sam gets an error and has to ask for M-4 again. But Sam's answers no longer finish the rider's booking.

## Sources

1. [MCP TypeScript SDK, @modelcontextprotocol/server 2.5.0, type declarations](https://unpkg.com/@modelcontextprotocol/server@2.5.0/dist/index.d.mts)
