import { z } from 'zod';

// Single contract shared by the MCP server, the front end and the evals. Nothing here is company-specific.
// Text a person reads (names, actions, summaries, questions, notes) is written in pt-BR; keys, ids and enums stay in English.
export const SCHEMA_VERSION = '0.2';

/** Also used in URLs and file names: kebab-case rules out "../" and the like. */
export const Id = z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use kebab-case');

const kind = z.enum(['code', 'iac', 'doc']);
const path = z.string().min(1);
const line = z.number().int().positive().optional();

/** Where a piece of information came from. */
export const Evidence = z.discriminatedUnion('type', [
  // Read through the GitHub MCP. Requires the SHA: line numbers shift with every push to a branch.
  z.object({
    type: z.literal('github'),
    kind,
    repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'use "org/repo"'),
    commit: z.string().regex(/^[0-9a-f]{7,40}$/, 'use the commit SHA, not the branch name'),
    path,
    line,
  }),
  // Read from disk; path is relative to the project root.
  z.object({ type: z.literal('local'), kind, path, line }),
  // Notion, Confluence, etc.
  z.object({ type: z.literal('url'), url: z.url({ protocol: /^https?$/ }), title: z.string().optional() }),
  // Provided by a person.
  z.object({ type: z.literal('human'), note: z.string().min(1) }),
]);
export type Evidence = z.infer<typeof Evidence>;

export function describeEvidence(e: Evidence): { label: string; href?: string } {
  switch (e.type) {
    case 'github': {
      const file = e.path.split('/').map(encodeURIComponent).join('/');
      return {
        label: `${e.repo}/${e.path}${e.line ? `:${e.line}` : ''}`,
        href: `https://github.com/${e.repo}/blob/${e.commit}/${file}${e.line ? `#L${e.line}` : ''}`,
      };
    }
    case 'local':
      return { label: `${e.path}${e.line ? `:${e.line}` : ''}` };
    case 'url':
      return { label: e.title ?? e.url, href: e.url };
    case 'human':
      return { label: e.note };
  }
}

/** "confirmed" requires evidence; anything inferred must be "assumed". */
const claim = {
  confidence: z.enum(['confirmed', 'assumed']),
  evidence: z.array(Evidence).default([]),
};

export const Component = z.object({
  id: Id,
  name: z.string(),
  kind: z.enum(['client', 'lb', 'api', 'function', 'worker', 'db', 'cache', 'queue', 'storage', 'external']),
  tech: z.string().optional(),
  status: z.enum(['existing', 'proposed']).default('existing'),
  // Capacity is rarely in the code: missing means "unknown", never a guess.
  capacity: z.object({
    replicas: z.number().int().positive().optional(),
    maxRps: z.number().positive().optional(),
    maxConnections: z.number().int().positive().optional(),
  }).default({}),
  ...claim,
});

export const Step = z.object({
  id: Id,
  order: z.number().int().positive(),
  from: Id,
  to: Id,
  action: z.string(),
  mode: z.enum(['sync', 'async']),
  ...claim,
});

/** A scenario is a diff over the current state. */
export const Scenario = z.object({
  id: Id,
  title: z.string(),
  rationale: z.string(),
  addComponents: z.array(Component).default([]),
  removeComponents: z.array(Id).default([]),
  addSteps: z.array(Step).default([]),
  removeSteps: z.array(Id).default([]),
});

export type Component = z.infer<typeof Component>;
export type Step = z.infer<typeof Step>;
export type Scenario = z.infer<typeof Scenario>;
export type Graph = { components: Component[]; steps: Step[] };

function graphErrors({ components, steps }: Graph): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const item of [...components, ...steps]) {
    if (ids.has(item.id)) errors.push(`duplicate id: ${item.id}`);
    ids.add(item.id);
    if (item.confidence === 'confirmed' && item.evidence.length === 0)
      errors.push(`${item.id}: "confirmed" without evidence`);
  }
  const known = new Set(components.map((c) => c.id));
  for (const s of steps)
    for (const end of [s.from, s.to])
      if (!known.has(end)) errors.push(`${s.id}: unknown component "${end}"`);
  return errors;
}

export function applyScenario(g: Graph, s: Scenario): Graph {
  return {
    components: [...g.components.filter((c) => !s.removeComponents.includes(c.id)), ...s.addComponents],
    steps: [...g.steps.filter((x) => !s.removeSteps.includes(x.id)), ...s.addSteps].sort((a, b) => a.order - b.order)
      // Renumber: one removed step may be replaced by several.
      .map((step, i) => ({ ...step, order: i + 1 })),
  };
}

export const SystemDesign = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: Id,
  project: Id,
  feature: z.string(),
  summary: z.string(),
  components: z.array(Component).min(1),
  steps: z.array(Step).min(1),
  scenarios: z.array(Scenario).default([]),
  openQuestions: z.array(z.string()).default([]),
}).superRefine((d, ctx) => {
  const add = (message: string) => ctx.addIssue({ code: 'custom', message });
  graphErrors(d).forEach(add);
  for (const s of d.scenarios) {
    for (const r of s.removeComponents) if (!d.components.some((c) => c.id === r)) add(`${s.id}: removes unknown component "${r}"`);
    for (const r of s.removeSteps) if (!d.steps.some((x) => x.id === r)) add(`${s.id}: removes unknown step "${r}"`);
    graphErrors(applyScenario(d, s)).forEach((e) => add(`${s.id}: ${e}`));
  }
});

export type SystemDesign = z.infer<typeof SystemDesign>;
