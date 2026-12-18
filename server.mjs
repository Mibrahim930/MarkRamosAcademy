// Production entry point: `npm start` runs this after `npm run build`.
//
// It serves the built site with the Astro Node adapter's own handler (static
// files first, then the pages), wrapped by src/server/nodeListener.mjs, which
// adds compression, security headers on static files and cache lifetimes for
// public files. PORT and HOST are read the way the adapter's own server reads
// them.
import http from 'node:http';
import { createListener } from './src/server/nodeListener.mjs';

// The built entry starts its own server on import unless told not to.
process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler, options } = await import('./dist/server/entry.mjs').catch((err) => {
  console.error('Could not load dist/server/entry.mjs. Run `npm run build` first.');
  throw err;
});

const port = process.env.PORT ? Number(process.env.PORT) : (options.port ?? 8080);
const host = process.env.HOST ?? (options.host === true ? '0.0.0.0' : options.host === false ? 'localhost' : options.host);

const server = http.createServer(createListener(handler));
server.listen(port, host, () => {
  console.log(`Server listening on http://${host}:${port}`);
  startBackgroundJobs();
});

/**
 * The scheduler (reminders, follow-ups, the owner's 7am digest) is started by
 * src/middleware.ts on a request. After a deploy the first visitor may be
 * hours away, so the server asks itself once, straight after it starts
 * listening. /api/health/ changes nothing; the middleware's own guard means
 * the scheduler still starts only once. `astro dev` never runs this file:
 * there the first request starts it, as before.
 */
function startBackgroundJobs() {
  const address = server.address();
  const ownPort = typeof address === 'object' && address ? address.port : port;
  // Listening on every interface: ask over loopback. IPv6 literals need brackets.
  const ownHost = !host || host === '0.0.0.0' ? '127.0.0.1' : host === '::' ? '[::1]' : host.includes(':') ? `[${host}]` : host;
  fetch(`http://${ownHost}:${ownPort}/api/health/`, {
    // A canonical-host redirect (ALLOW_INDEXING) must not send this to the public site.
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  })
    .then((res) => res.body?.cancel())
    .catch((err) =>
      console.warn(
        `[server] could not start the scheduler at boot (${err instanceof Error ? err.name : 'error'}); the first request will start it.`,
      ),
    );
}

// Railway sends SIGTERM before replacing the container: let the requests in
// flight finish (up to 10 s) instead of cutting them off.
process.once('SIGTERM', () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10_000).unref();
});
