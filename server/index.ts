import { createApp } from './app.ts';

const host =
  process.env.MCP_HOST?.trim() ||
  (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const port = Number(process.env.PORT ?? process.env.MCP_PORT ?? 3001);
const isLoopbackHost = ['127.0.0.1', 'localhost', '::1'].includes(host);
const renderHostname = process.env.RENDER_EXTERNAL_HOSTNAME?.trim();
const localHosts = ['127.0.0.1', 'localhost', '[::1]'];
const localOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://[::1]:5173',
];

function readList(name: string, fallback: string[]): string[] {
  const raw = process.env[name];
  if (raw === undefined) return fallback;

  const values = raw.split(',').map((value) => value.trim()).filter(Boolean);
  if (values.length === 0) {
    throw new Error(`${name} must contain at least one comma-separated value.`);
  }
  return values;
}

const allowedHosts = readList(
  'MCP_ALLOWED_HOSTS',
  isLoopbackHost ? localHosts : renderHostname ? [renderHostname] : [],
);
const allowedOrigins = readList(
  'MCP_ALLOWED_ORIGINS',
  isLoopbackHost
    ? localOrigins
    : renderHostname
      ? [`https://${renderHostname}`]
      : [],
);
const trustProxyHops = Number(process.env.MCP_TRUST_PROXY_HOPS ?? 0);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT or MCP_PORT must be a valid TCP port between 1 and 65535.');
}

if (allowedHosts.length === 0) {
  throw new Error(
    'Set MCP_ALLOWED_HOSTS or provide a Render external hostname when binding to a non-loopback MCP_HOST.',
  );
}

if (allowedOrigins.length === 0) {
  throw new Error(
    'Set MCP_ALLOWED_ORIGINS or provide a Render external hostname when binding to a non-loopback MCP_HOST.',
  );
}

if (allowedHosts.some((allowedHost) => allowedHost.includes('*'))) {
  throw new Error('MCP_ALLOWED_HOSTS must not contain wildcard entries.');
}

if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 10) {
  throw new Error('MCP_TRUST_PROXY_HOPS must be an integer between 0 and 10.');
}

for (const allowedOrigin of allowedOrigins) {
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(allowedOrigin);
  } catch {
    throw new Error(`MCP_ALLOWED_ORIGINS contains an invalid origin: ${allowedOrigin}`);
  }
  if (
    !['http:', 'https:'].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== allowedOrigin
  ) {
    throw new Error(`MCP_ALLOWED_ORIGINS entries must be origins without paths: ${allowedOrigin}`);
  }
}

const server = createApp({ allowedHosts, allowedOrigins, trustProxyHops }).listen(port, host, () => {
  console.log(`HomeHelp AI MCP server listening at http://${host}:${port}/api/mcp`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  console.error('Failed to start the HomeHelp AI MCP server:', error.code ?? error.name);
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close((error) => {
      if (error) {
        console.error('Failed to close the HomeHelp AI MCP server:', error.name);
        process.exitCode = 1;
      }
    });
  });
}
