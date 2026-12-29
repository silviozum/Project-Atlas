import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { SystemDesign } from '@project-atlas/schema';
import { saveDesign } from './store.ts';

const [file] = process.argv.slice(2);
if (!file && process.stdin.isTTY) {
  console.error('Usage: pnpm publish-design <file.json>, or pipe the JSON in');
  process.exit(1);
}

// pnpm runs scripts from the package folder; INIT_CWD is where the user called it.
const json = file
  ? await readFile(resolve(process.env.INIT_CWD ?? process.cwd(), file), 'utf8')
  : await text(process.stdin);

const result = SystemDesign.safeParse(JSON.parse(json));
if (!result.success) {
  console.error('Invalid design. Fix these and publish again:');
  for (const i of result.error.issues) console.error(`- ${i.path.join('.') || 'design'}: ${i.message}`);
  process.exit(1);
}

console.log(`http://localhost:5173/${await saveDesign(result.data)}`);
