import { createHttpServer } from './http.ts';
import { defaultDir } from './store.ts';

const port = Number(process.env.PORT ?? 4600);
// console.error on purpose: with MCP over stdio, stdout belongs to the protocol.
createHttpServer().listen(port, '127.0.0.1', () =>
  console.error(`project-atlas: http://localhost:${port} (reading ${defaultDir})`),
);
