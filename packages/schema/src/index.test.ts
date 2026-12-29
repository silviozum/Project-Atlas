import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Evidence, SystemDesign, applyScenario, describeEvidence } from './index.ts';

const file = new URL('../../../examples/acme-surveys/survey-dispatch.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));

function rejects(change: (d: any) => void, message: RegExp) {
  const copy = structuredClone(raw);
  change(copy);
  const result = SystemDesign.safeParse(copy);
  assert.equal(result.success, false);
  assert.match(result.error!.issues.map((i) => i.message).join('\n'), message);
}

test('the example is valid and applying a scenario leaves the current state untouched', () => {
  const d = SystemDesign.parse(raw);
  const next = applyScenario(d, d.scenarios[0]!);
  assert.equal(next.components.length, 9);
  assert.equal(next.steps.length, 9);
  assert.deepEqual(next.steps.map((s) => s.order), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(d.components.length, 8);
});

test('rejects a step pointing to an unknown component', () =>
  rejects((d) => (d.steps[0].to = 'ghost'), /unknown component "ghost"/));
test('rejects "confirmed" without evidence', () =>
  rejects((d) => (d.components[0].evidence = []), /dashboard: "confirmed" without evidence/));
test('rejects a scenario that breaks the flow', () =>
  rejects((d) => (d.scenarios[0].removeComponents = ['fn-send']), /queue-between-functions: s7/));
test('rejects an id that is unsafe as a file name', () =>
  rejects((d) => (d.id = '../secret'), /kebab-case/));

test('GitHub evidence requires a SHA and becomes a permalink', () => {
  const e = { type: 'github', kind: 'code', repo: 'org/api', commit: 'a1b2c3d', path: 'src/a.ts', line: 42 } as const;
  assert.equal(describeEvidence(Evidence.parse(e)).href, 'https://github.com/org/api/blob/a1b2c3d/src/a.ts#L42');
  assert.equal(Evidence.safeParse({ ...e, commit: 'main' }).success, false);
});

test('URL evidence only accepts http(s)', () =>
  assert.equal(Evidence.safeParse({ type: 'url', url: 'javascript:alert(1)' }).success, false));
