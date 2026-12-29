import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createHttpServer } from './http.ts';
import { saveDesign } from './store.ts';

const example = new URL('../../../examples/acme-surveys/survey-dispatch.json', import.meta.url);
let server: ReturnType<typeof createHttpServer>;
let dir: string;
let code: string;

const get = (path: string, host = 'localhost') =>
  new Promise<{ status: number; body: any }>((resolve, reject) => {
    const { port } = server.address() as AddressInfo;
    request({ port, host: '127.0.0.1', path, headers: { host } }, (res) => {
      let text = '';
      res.on('data', (c) => (text += c)).on('end', () => resolve({ status: res.statusCode!, body: JSON.parse(text) }));
    }).on('error', reject).end();
  });

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'atlas-'));
  code = await saveDesign(JSON.parse(await readFile(example, 'utf8')), dir);
  server = createHttpServer(dir);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
});
after(() => server.close());

test('returns the saved design', async () => {
  const { status, body } = await get(`/api/designs/${code}`);
  assert.equal(status, 200);
  assert.equal(body.feature, 'Disparo de pesquisa');
});
test('the same design keeps its code; a changed one gets a new code', async () => {
  const design = JSON.parse(await readFile(example, 'utf8'));
  assert.match(code, /^[0-9a-z]{8}$/);
  assert.equal(await saveDesign(design, dir), code);
  assert.notEqual(await saveDesign({ ...design, summary: 'Changed' }, dir), code);
});
test('404 for a missing design or a malicious path', async () => {
  assert.equal((await get('/api/designs/00000000')).status, 404);
  assert.equal((await get('/api/designs/..%2f..%2fetc/passwd')).status, 404);
});
test('403 for an external host', async () => {
  assert.equal((await get(`/api/designs/${code}`, 'evil.com')).status, 403);
});
