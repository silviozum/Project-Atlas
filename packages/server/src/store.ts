import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SystemDesign } from '@project-atlas/schema';

/** Temporary on purpose: the operating system cleans it up. Set PROJECT_ATLAS_DIR to keep designs. */
export const defaultDir = process.env.PROJECT_ATLAS_DIR ?? join(tmpdir(), 'project-atlas');

const CODE = /^[0-9a-z]{8}$/;

/** Derived from the content: publishing the same design again returns the same code. */
const codeOf = (json: string) =>
  BigInt(`0x${createHash('sha256').update(json).digest('hex')}`).toString(36).slice(-8);

export async function saveDesign(input: unknown, dir = defaultDir): Promise<string> {
  const json = JSON.stringify(SystemDesign.parse(input));
  const code = codeOf(json);
  const file = join(dir, `${code}.json`);
  // Readable only by the current user: on Linux the temp folder is shared.
  await mkdir(dir, { recursive: true, mode: 0o700 });
  // Write then rename, so the front end never reads a half-written file.
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, json, { mode: 0o600 });
  await rename(tmp, file);
  return code;
}

export async function readDesign(code: string, dir = defaultDir): Promise<SystemDesign | null> {
  if (!CODE.test(code)) return null;
  try {
    return SystemDesign.parse(JSON.parse(await readFile(join(dir, `${code}.json`), 'utf8')));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
}
