const { app } = require('@azure/functions');

// One catch-all function for /api/*. The real logic lives in site/src/api (bundled to api/dist/portal.cjs by
// `npm run build:api` in the deploy workflow), so it can share code and validation with the website.
let portal;
app.http('portal', {
  route: '{*rest}',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    portal ??= require('../../dist/portal.cjs');
    const hasBody = !['GET', 'HEAD'].includes(request.method);
    const req = new Request(request.url, { method: request.method, headers: request.headers, body: hasBody ? await request.arrayBuffer() : undefined });
    const res = await portal.handle(req, process.env);
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    return { status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) };
  },
});
