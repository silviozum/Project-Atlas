---
name: map-feature
description: Map the infrastructure behind one feature of a codebase into a Project Atlas design (JSON) with evidence for every claim. Use when asked to show, diagram or map the system design, architecture or infrastructure of a feature.
---

# Map a feature

Turn "show me the infrastructure of <feature>" into a validated Project Atlas design.

`scripts/atlas.sh` sits next to this file and works from any folder. Call it by its full path; below,
`$SKILL` stands for the folder that contains this SKILL.md. Stay in the repository you are mapping.

Read the contract first:

```bash
sh "$SKILL/scripts/atlas.sh" schema
```

## 1. Pick the source

- **GitHub MCP**: use it when the code is not on disk. Resolve the default branch to a commit SHA
  before reading, and read every file at that SHA. Code search may cover only the default branch.
- **Local clone**: search is faster and more complete. Never check out, pull or edit.
  If the clone has a GitHub remote, compare the files you cite with the default branch. When they match,
  cite the default branch SHA. When they differ, cite the current commit if it is pushed, else use `local`.

Line numbers must belong to the commit you cite, not to the working tree.

## 2. Follow the feature

1. Find the entry point: route, controller, job, queue consumer or cron. If several match, map the one
   the user named, or the most recent one, and list the others in `openQuestions`.
2. Read what runs before the handler: authentication, middleware, injected dependencies. These often
   touch a database.
3. Follow each call until it leaves the process: database, cache, queue, function, external API.
   Read the client's setup to learn what it really connects to.
4. For each data store that is read, ask who writes to it. Look for sync jobs, workers and pipelines.
5. Look for infrastructure: deploy scripts, Terraform, Kubernetes, Docker, CI.
6. Search for callers of the entry point. If none are in the repository, the client is `assumed`.

Follow calls. Do not read the whole repository.

## 3. Decide what is confirmed

- `confirmed`: you read the line that proves it, and you cite that line.
- `assumed`: inferred, or seen only in local development or old documentation. Cite what suggested it.
- Not found: leave the field out and add a question to `openQuestions`. Never guess a capacity.

A local Docker Compose file proves the development setup, not production.
A deploy script proves the intent, not what is running now.

## 4. Never copy secrets

Do not open `.env`, key or certificate files. Mask values when printing config files.
Leave credentials, hosts, connection strings and customer data out of the design.
If you notice a committed secret, tell the user where it is without showing it.

## 5. Write the design

**Write every text a person reads in Brazilian Portuguese (pt-BR), with correct accents**, whatever the language of the
code, the docs or the conversation:

- `feature`, `summary` and `openQuestions`
- component `name` and `tech`
- step `action`
- scenario `title` and `rationale`
- evidence `note`, and `title` when you write it yourself

Keep these as they are:

- JSON keys, enum values (`confirmed`, `sync`, `db`...) and ids. Ids stay in English, kebab-case, without accents.
- Proper names: products, services, repositories, routes, functions, tables and file paths. Write "Banco de envios" for a
  descriptive name, but keep "Elasticsearch", "api-v1" and `GET /api/ranking`.
- Terms Brazilian developers use in English: load balancer, worker, cache, API, deploy.
- Titles of existing documents.

Example: `"action": "Grava as entregas"`, `"openQuestions": ["Qual é o limite de conexões do MySQL?"]`.

- One component per deployable or managed service, not per class or file.
- Use kebab-case ids, and keep the same id for the same component across features.
- One step per hop between components, in execution order. Start `action` with a verb in the third person ("Lê", "Grava", "Envia").
- Say in `action` when a step runs in parallel or in the background. Never cite step numbers: scenarios renumber them.
- Add a scenario only when asked, or when the code suggests a clear improvement. State in `rationale`
  whether it is measured or a hypothesis.

## 6. Publish

Pipe the JSON in. There is no need to save a file:

```bash
sh "$SKILL/scripts/atlas.sh" publish <<'JSON'
{ ... }
JSON
```

If it asks for a newer Node version, switch only for this command and leave the repository's setup alone.
Before publishing, check that no English sentence is left in the fields listed in step 5.
Fix every error it lists and run it again. Do not turn `confirmed` into `assumed` just to pass:
go back and find the evidence.

The link is temporary, and any change to the design produces a new one.
Finish with the URL, any warning from the script, what is assumed, and the open questions.
