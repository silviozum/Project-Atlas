import { createServer } from 'node:http';
import { defaultDir, readDesign } from './store.ts';

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/** The only route the front end knows: GET /api/designs/:code */
export function createHttpServer(dir = defaultDir) {
  return createServer(async (req, res) => {
    const json = (status: number, body: unknown) =>
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));

    // Keeps an external site from reading the maps through DNS rebinding.
    if (!LOCAL_HOST.test(req.headers.host ?? '')) return json(403, { error: 'host not allowed' });

    const match = /^\/api\/designs\/([^/?]+)$/.exec(req.url ?? '');
    if (req.method !== 'GET' || !match) return json(404, { error: 'route not found' });
    try {
      const design = await readDesign(match[1]!, dir);
      return design ? json(200, design) : json(404, { error: 'design not found' });
    } catch (e) {
      console.error(e);
      return json(500, { error: 'the saved file is not a valid design' });
    }
  });
}
