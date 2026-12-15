import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import { resolve } from 'node:path';
import { hostHeaderValidation } from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { mcpRateLimit } from './rateLimit.ts';
import { createHomeHelpMcpServer } from './tools.ts';

const requestBodyLimit = '64kb';
const defaultAllowedHosts = ['127.0.0.1', 'localhost', '[::1]'];
const defaultAllowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://[::1]:5173',
];

export interface AppOptions {
  allowedHosts?: string[];
  allowedOrigins?: string[];
  trustProxyHops?: number;
}

export function createApp(options: AppOptions = {}) {
  const allowedHosts = options.allowedHosts ?? defaultAllowedHosts;
  const allowedOrigins = options.allowedOrigins ?? defaultAllowedOrigins;
  const app = express();
  app.use(hostHeaderValidation(allowedHosts));
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && !allowedOrigins.includes(origin)) {
      res.status(403).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Origin not allowed.' },
        id: null,
      });
      return;
    }
    next();
  });
  app.use(express.json({ limit: requestBodyLimit }));
  app.set('trust proxy', options.trustProxyHops ?? 0);
  app.disable('x-powered-by');

  app.post('/api/mcp', mcpRateLimit, async (req: Request, res: Response) => {
    if (!req.is('application/json')) {
      res.status(415).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Content-Type must be application/json.' },
        id: null,
      });
      return;
    }

    const mcpServer = createHomeHelpMcpServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
      maxRequestBodySize: 64 * 1024,
    });

    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error(
        'MCP request failed:',
        error instanceof Error ? error.name : 'Unknown error',
      );
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        });
      } else {
        res.end();
      }
    } finally {
      await transport.close();
      await mcpServer.close();
    }
  });

  const methodNotAllowed = (_req: Request, res: Response) => {
    res
      .status(405)
      .set('Allow', 'POST')
      .json({ error: 'The MCP endpoint accepts POST requests only.' });
  };
  app.get('/api/mcp', methodNotAllowed);
  app.delete('/api/mcp', methodNotAllowed);
  app.all('/api/mcp', methodNotAllowed);

  const parserErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    if (typeof error === 'object' && error !== null && 'type' in error) {
      const parserError = error as { type?: unknown };
      if (parserError.type === 'entity.too.large') {
        res.status(413).json({
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Request body exceeds the 64kb limit.' },
          id: null,
        });
        return;
      }
      if (parserError.type === 'entity.parse.failed') {
        res.status(400).json({
          jsonrpc: '2.0',
          error: { code: -32700, message: 'Request body must contain valid JSON.' },
          id: null,
        });
        return;
      }
    }

    next(error);
  };
  app.use(parserErrorHandler);

  if (process.env.NODE_ENV === 'production') {
    const frontendDist = resolve(process.cwd(), 'dist');
    app.use(express.static(frontendDist));
    app.use((req, res, next) => {
      if (
        req.method !== 'GET' ||
        !req.accepts('html') ||
        req.path.startsWith('/api/')
      ) {
        next();
        return;
      }

      res.sendFile(resolve(frontendDist, 'index.html'));
    });
  }

  return app;
}
