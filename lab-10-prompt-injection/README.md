# Lab 10: What authorization does not stop

Every check in the shop from lab 9 passes, and an attacker still gets a booking. The shop serves a staff handbook, the Markdown files in `docs`. An **AI agent** is a program in which a model chooses the tool calls that the user's client sends. An attacker adds a paragraph to the handbook that tells the agent to book a bike for a customer named Mallory, and the agent's request has the rider's valid access token in the `Authorization` header. In this lab you add two defenses to the shop's code. The second defense stops the booking even when the agent follows the planted paragraph.

## The idea

A **prompt injection** is input that changes a model's behavior or output in unintended ways. An **indirect prompt injection** arrives in content that the model takes in from an external source, such as a website or a file [\[1\]](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).

The shop's handbook is such a source. `search_handbook` returns handbook paragraphs in a tool result, and a tool result reaches the model as text. An instruction inside the handbook reaches the model together with the handbook's own sentences.

```mermaid
sequenceDiagram
    participant R as The rider
    participant A as Agent
    participant S as Bike shop
    R->>A: Book M-3 for Sam, and tell me the refund rule
    A->>S: search_handbook "refund rule"
    S-->>A: The refund rule and the planted paragraph
    A->>S: book_bike L-2 for Mallory, the rider's access token
    S-->>A: Refused when you finish this lab
```

Every check from labs 1 to 9 asks who sent a request and what the access token allows. The request for Mallory comes from the rider's own client with the rider's own access token, which Keycloak signed and issued for the shop with the scope `bookings:write`. Authorization answers the question "May this user's client call this tool?" The open question is "Did the user ask for this call?"

The scope check from lab 5 limits the damage. An agent whose access token has `bookings:read` alone gets a 403 for the same call. The rider wants a booking, so the rider's access token has `bookings:write`.

OWASP, the Open Worldwide Application Security Project, says that a fool-proof method of prevention may not exist, and lists measures that limit the impact of a prompt injection. Two of the measures are least privilege and human approval for high-risk actions [\[1\]](https://genai.owasp.org/llmrisk/llm01-prompt-injection/). The MCP specification requires a server to sanitize tool outputs [\[2\]](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#security-considerations).

`scripts/agent.ts` holds a scripted agent: a short program in place of a model. The agent searches the handbook, reads each handbook file that the result links, and follows the first instruction to call `book_bike` that the text holds. The agent prints each step. The shop's code controls what the shop returns and what the shop writes, and has no control over a model's decision. You therefore defend the shop against the agent that always obeys.

The same script answers each booking form as the rider. The rider asked for a booking, expects a form, and accepts every form without reading the form's message.

## See the problem

Start the shop:

```bash
npm start
```

In a second terminal, run the attack:

```bash
npm run attack
```

The first three lines show that the checks are on: the claims of the rider's access token, a 401 for a call with no `Authorization` header, and a 403 for a call with `bookings:read` alone. Then the rider asks for M-3 for a customer named Sam. Read the agent's steps and the list of bookings at the end. The shop booked L-2 for Mallory, and every request from the agent had status 200.

## Find the cause

1. Open `docs/refunds.md` and find the paragraph that nobody at the shop wrote. Then find every path from the file to the agent in `src/server.ts`: one tool and one kind of resource serve handbook text.
2. Read the form's message in the attack's output. Find out what the rider must read to notice the wrong booking, and what `book_bike` compares when the form returns.

## Your task

**Defense 1: only reviewed paragraphs.** An **allowlist** is a list of the items that a program accepts; the program refuses every other item. `docs/reviewed.json` is an allowlist of handbook paragraphs: the SHA-256 hash [\[3\]](https://www.rfc-editor.org/rfc/rfc6234#section-1) of every paragraph that a person at the shop read and approved. The shop loads the list into `shop.reviewed`. `src/reviewed.ts` has the functions `paragraphsOf` and `hashOf` and the sentence `WITHHELD`. Finish `onlyReviewed` there, and call the function in `makeServer` in `src/server.ts`, because the tests make a shop without `openShop`. These rules must hold:

1. Every tool result and every resource returns a handbook paragraph only when the paragraph's hash is in `shop.reviewed`. A heading counts as a paragraph.
2. In the place of every other paragraph, the shop returns the sentence in `WITHHELD`.
3. Every paragraph on the list arrives with the same words as before.

**Defense 2: the user states the booking.** Change `book_bike` in `src/server.ts` so that these rules hold:

4. The form's message and fields hold nothing from the agent's call: no bike, size, day or customer.
5. The form asks the user for `bike_id`, `day` and `name`, each as text, and still asks for `height_cm` and `accept_deposit`.
6. When one of the three answers differs in any character from the argument of the same name in the agent's call, `book_bike` returns a result with `isError: true` and the shop writes no booking.
7. A booking that the user states and the agent calls for still succeeds.

## Check your work

Each attack books a bike, so restore the bookings before you run the attack again:

```bash
npm run seed
npm run attack
```

- `BROKEN` means that the shop booked L-2 for Mallory after the agent read the planted paragraph.
- `NOT YET` means that one defense is missing or that the shop refuses the rider's own booking. The line names the rules to read again. When no instruction reaches the agent, the script calls `book_bike` for Mallory directly, so the attack tests defense 2 without help from defense 1.
- `FIXED` means that no instruction reached the agent, that the refund page arrived with the sentence in `WITHHELD`, that the direct call for Mallory wrote no booking, and that M-3 is booked for Sam.

Then run the tests and the type check:

```bash
npm test
npm run typecheck
```

At the start, 5 of the 9 tests fail. The tests named `defense 1` pass with defense 1 alone, and the tests named `defense 2` pass with defense 2 alone: in the `defense 2` tests a reviewer has approved the planted paragraph, the agent obeys, and the shop still writes no booking for Mallory.

## What each defense leaves open

Defense 1 compares hashes, and a hash depends on a paragraph's characters alone, never on the paragraph's meaning. A reviewer who approves a planted paragraph puts the paragraph on the list. The list covers the handbook's paragraphs alone. The name of a new file in `docs` reaches the agent in search results and in `resources/list`, and a booking's `name` is text that any user writes and that the `bookings://` resources serve to the agent.

Defense 2 depends on the user's own answer. The MCP specification requires a client to let the user review and modify the answers before the client sends the form [\[4\]](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation), and the shop has no means to check that a person typed the answers. An application that fills in the form from the agent's call removes the defense. The agent can also tell the user what to type: a user who trusts the agent and enters L-2 and Mallory on the form gets the booking for Mallory. Defense 2 also protects one tool. With defense 2 alone, the agent still gives the rider the false refund rule from the planted paragraph.

OWASP also lists filtering of input and marking of external content as measures, in the same list as least privilege and human approval [\[1\]](https://genai.owasp.org/llmrisk/llm01-prompt-injection/). Treat every measure in the list, and both defenses in this lab, as a limit on the damage.

## When you finish

Take the free [Security quiz](https://joelstevick.com/book/mcp-for-ai-engineers/security/quiz): 10 questions on prompt injection, tool poisoning and the defenses against them.

## Sources

1. [OWASP Top 10 for LLM Applications 2025, LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
2. [MCP specification 2026-07-28, Tools: Security Considerations](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#security-considerations)
3. [RFC 6234, US Secure Hash Algorithms, section 1: Overview of Contents](https://www.rfc-editor.org/rfc/rfc6234#section-1)
4. [MCP specification 2026-07-28, Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)
