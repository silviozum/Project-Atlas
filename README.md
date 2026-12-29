# Project Atlas

Shows the infrastructure behind a feature and lets you compare scenarios.

An agent (Claude Code, Cursor, etc.) reads the code and docs and builds a JSON file.
The server validates and stores it. The front end draws it.

## Running

```bash
pnpm install
pnpm dev          # http://localhost:5173, home page (no design loaded)
pnpm dev:server   # optional: serves the published designs
pnpm publish-design path/to/design.json   # validates and prints a temporary link
pnpm test && pnpm typecheck
```

Each published design gets a short link, such as `localhost:5173/k3x9d2ma`. It is stored in the system's temporary
folder, so the link stops working once the system cleans it up. Set `PROJECT_ATLAS_DIR` to keep designs.

## Structure

| Folder | Role |
|---|---|
| `packages/schema` | Zod contract used by the other two |
| `packages/server` | Local HTTP API and `publish-design`; the [MCP tools](docs/mcp.md) will live here |
| `packages/web` | Vite + React Flow |
| `examples` | Fictional designs |
| `skills/map-feature` | The agent's investigation guide |
| `docs` | Design documents |

## Rules

- All floating windows over the system design diagram must follow the [shared positioning and interaction rules](docs/floating-components.md).
- `web` and `server` depend on `schema`, never on each other.
- `confirmed` requires evidence. Anything inferred is `assumed`; anything not found is left out.
- Maps of real systems never go into this repository.

## Roadmap

- [x] v0: schema and a front end that opens the JSON by URL
- [x] Skill that maps a feature and publishes it
- [ ] v1: [MCP server](docs/mcp.md) (`publish_design`, `get_design`)
- [ ] v2: scenario editing and bottleneck calculation
- [ ] v3: Python evals against a reference set
- [ ] v4: CI runs through the model gateway
