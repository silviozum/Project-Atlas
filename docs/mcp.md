# MCP server

> **Status: planned, not implemented.** Today the `map-feature` skill publishes through
> `skills/map-feature/scripts/atlas.sh`. This document is the contract for the server that will offer the same
> operations as tools.

## Why, if the skill already works

The skill teaches an agent *how* to investigate a feature. The MCP server only gives it a way to publish the result
without a terminal. Build it when at least one of these is true:

- the agent runs in a client that has no shell;
- other people need to publish without cloning this repository;
- we want to ask questions across designs, such as "which features depend on Elasticsearch?".

The skill stays necessary either way.

## Who does what

| Piece | Responsibility |
|---|---|
| Agent | Reads code and docs (GitHub MCP or disk), reasons, builds the design |
| `map-feature` skill | Investigation steps and what counts as evidence |
| Project Atlas MCP | Validates, stores, returns a link |
| Front end | Draws the design |

The server never reads source code, never calls an LLM and holds no credentials.
An MCP server cannot call another server's tools, so it does not check evidence against GitHub.

## Tools

| Tool | Version | Writes | Purpose |
|---|---|---|---|
| [`publish_design`](#publish_design) | v1 | Yes | Validate and store a design, return its link |
| [`get_design`](#get_design) | v1 | No | Read a design back, to update it |
| [`list_designs`](#list_designs) | Later | No | List stored designs |
| [`find_dependents`](#find_dependents) | Later | No | Find the features that use a component |

There is no `get_schema`. The input schema of `publish_design` is the contract itself: about 4 KB as JSON Schema,
so the client already hands it to the agent.

### `publish_design`

Validates a design against `SystemDesign`, stores it and returns a link.

**Input:** `{ "design": SystemDesign }`, defined in [`packages/schema/src/index.ts`](../packages/schema/src/index.ts).

**Output:**

```json
{ "code": "k3x9d2ma", "url": "http://localhost:5173/k3x9d2ma" }
```

**Errors:** returned as a tool error, so the agent can fix the design and call again. Problems are listed together. The
exception: while a field is missing or has the wrong type, the rules that compare fields are not checked yet, so a
second round may show more.

```text
Invalid design. Fix these and publish again:
- steps.6.evidence.0.commit: use the commit SHA, not the branch name
- design: dashboard: "confirmed" without evidence
- design: s1: unknown component "ghost"
```

JSON Schema cannot express the last two rules, or that a scenario must leave a valid flow. The tool description must
state them, and the server must check them.

**Behavior:** idempotent. The code comes from the content, so the same design returns the same link and a changed
design returns a new one. Nothing is overwritten. Annotations: `readOnlyHint: false`, `destructiveHint: false`,
`idempotentHint: true`.

### `get_design`

Returns a stored design, so the agent can update it instead of starting over.

**Input:** `{ "code": "k3x9d2ma" }`, eight characters, `0-9` and `a-z`.

**Output:** `{ "design": SystemDesign }`

**Errors:** `Design not found. It may have expired.` The agent should map the feature again, not guess its content.

Annotations: `readOnlyHint: true`.

### `list_designs`

Needs permanent storage (`PROJECT_ATLAS_DIR`); a list of temporary files would be misleading.

**Input:** `{ "project"?: string }`

**Output:** `{ "designs": [{ "code", "project", "feature", "url", "publishedAt" }] }`

To decide: publishing a new version creates a new code, so the list must show only the latest one per
`project` and `id`.

### `find_dependents`

Answers "what breaks if this goes down?" across features. This is what the skill alone cannot do well.

**Input:** `{ "project": string, "componentId": string }`

**Output:** `{ "features": [{ "code", "feature", "url", "steps": [{ "id", "action", "confidence" }] }] }`

It depends on the same component having the same id in every design. Today only the skill asks for that; nothing
enforces it. `confidence` is returned so an assumption is not read as a fact.

## Running it

Local, over stdio. One process per client session:

```json
{
  "mcpServers": {
    "project-atlas": {
      "command": "npx",
      "args": ["-y", "<package-name>"]
    }
  }
}
```

The package name is open: `project-atlas` is taken on npm. The configuration file varies by client.

- **stdout belongs to the protocol.** Logs go to stderr.
- **The same process serves the app** (the built front end and `GET /api/designs/:code`), so the user starts nothing
  else. The link then uses the server's port, not Vite's 5173.
- **Several sessions share one app.** If the port is already used by Project Atlas, reuse it. Designs are on disk, so
  any session can serve them.
- **Links stop opening when the last session closes.** An `open <code>` command should bring the app back.

## Security

- Listen on `127.0.0.1` only, and reject unknown `Host` headers (already in `http.ts`).
- Accept only eight-character codes, so a code can never become a path (already in `store.ts`).
- Treat design text as data. The front end renders it as text and links only to `http(s)`.
- A hosted version needs authentication and per-project access. It is a separate project, not a flag.

## Implementation notes

- Lives in `packages/server/src/mcp.ts`, on top of `saveDesign` and `readDesign`. No new business logic.
- SDK: `@modelcontextprotocol/server` (v2). It replaces `@modelcontextprotocol/sdk` (v1).
- Comments in the Zod schema do not reach the agent. Move the ones it needs to `.describe()`.
- Move the error formatting out of `publish.ts`, so the command and the tool return the same text.

## Done when

- [ ] An agent with no shell maps a feature and gets a link that opens.
- [ ] An invalid design comes back with a list of errors, and the agent fixes it without help.
- [ ] Publishing twice returns the same link.
- [ ] Two sessions at once do not conflict.
- [ ] Nothing but protocol messages is written to stdout.
