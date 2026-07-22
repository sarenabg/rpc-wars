import { Command } from 'commander';
import { createServer, IncomingMessage, ServerResponse } from 'http';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import {
  listEndpoints,
  listEndpointSummaries,
  addEndpoint,
  removeEndpoint,
} from '../storage/config.js';
import { runBenchmark, rankProviders } from '../core/benchmark.js';
import { TESTS, getDefaultTests } from '../core/tests.js';
import { CHAINS } from '../constants/chains.js';
import { getPublicEndpoints, getSupportedChains } from '../constants/public-endpoints.js';
import type { RpcEndpoint } from '../types/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DASHBOARD_HOST = '127.0.0.1';

const LOCAL_HOSTNAMES = new Set([DASHBOARD_HOST, 'localhost']);

// Find public folder - check multiple possible locations
function findPublicFolder(): string {
  const candidates = [
    join(__dirname, '../public'),           // When running from dist/
    join(__dirname, '../../public'),         // Alternative
    join(process.cwd(), 'public'),           // From project root
  ];
  for (const path of candidates) {
    if (existsSync(join(path, 'index.html'))) {
      return path;
    }
  }
  return join(process.cwd(), 'public');
}

// Store for SSE clients
let sseClients: ServerResponse[] = [];

function sendSSE(data: object) {
  const message = `data: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(client => {
    client.write(message);
  });
}

function parseBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function json(res: ServerResponse, data: object, status = 200) {
  setSecurityHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function isTrustedRequest(req: IncomingMessage): boolean {
  const host = req.headers.host;
  if (!host) {
    return false;
  }

  let requestOrigin: string;
  try {
    const requestUrl = new URL(`http://${host}`);
    if (!LOCAL_HOSTNAMES.has(requestUrl.hostname)) {
      return false;
    }
    requestOrigin = requestUrl.origin;
  } catch {
    return false;
  }

  const origin = req.headers.origin;
  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).origin === requestOrigin;
  } catch {
    return false;
  }
}

async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  if (!isTrustedRequest(req)) {
    json(res, { error: 'Forbidden' }, 403);
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const path = url.pathname;

  // SSE endpoint for live updates
  if (path === '/api/events' && req.method === 'GET') {
    setSecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });
    sseClients.push(res);
    req.on('close', () => {
      sseClients = sseClients.filter(c => c !== res);
    });
    return;
  }

  // API: Get endpoints
  if (path === '/api/endpoints' && req.method === 'GET') {
    const endpoints = listEndpointSummaries();
    json(res, { endpoints });
    return;
  }

  // API: Add endpoint
  if (path === '/api/endpoints' && req.method === 'POST') {
    const body = await parseBody(req);
    const result = addEndpoint(body.name, body.url);
    json(res, result, result.success ? 200 : 400);
    return;
  }

  // API: Remove endpoint
  if (path.startsWith('/api/endpoints/') && req.method === 'DELETE') {
    const name = decodeURIComponent(path.split('/')[3]);
    const result = removeEndpoint(name);
    json(res, result, result.success ? 200 : 400);
    return;
  }

  // API: Get public endpoints
  if (path === '/api/public-endpoints' && req.method === 'GET') {
    const chain = url.searchParams.get('chain') || 'eth';
    const endpoints = getPublicEndpoints(chain);
    json(res, { endpoints, chains: getSupportedChains() });
    return;
  }

  // API: Get chains
  if (path === '/api/chains' && req.method === 'GET') {
    json(res, { chains: CHAINS, supported: getSupportedChains() });
    return;
  }

  // API: Run battle
  if (path === '/api/battle' && req.method === 'POST') {
    const body = await parseBody(req);
    const usePublic = body.usePublic === true;
    const chain = body.chain ?? 'eth';
    const rounds = body.rounds ?? 10;
    const allTests = body.allTests === true;

    if (typeof chain !== 'string' || !getSupportedChains().includes(chain)) {
      json(res, { error: 'Unsupported chain' }, 400);
      return;
    }

    if (!Number.isInteger(rounds) || rounds < 1 || rounds > 100) {
      json(res, { error: 'Rounds must be an integer from 1 to 100' }, 400);
      return;
    }

    let endpoints: RpcEndpoint[];
    if (usePublic) {
      endpoints = getPublicEndpoints(chain);
    } else {
      endpoints = listEndpoints();
    }

    if (endpoints.length < 2) {
      json(res, { error: 'Need at least 2 endpoints' }, 400);
      return;
    }

    const tests = allTests ? TESTS : getDefaultTests();

    // Send initial response
    json(res, { status: 'started', total: endpoints.length * tests.length * rounds });

    // Run benchmark in background
    runBenchmark(endpoints, tests, {
      rounds,
      timeout: 10000,
      onProgress: (current, total, provider, test) => {
        sendSSE({ type: 'progress', current, total, provider, test });
      },
    }).then(results => {
      const ranked = rankProviders(results);
      sendSSE({
        type: 'complete',
        results: ranked.map(s => ({
          provider: s.provider,
          avgLatency: Math.round(s.avgLatency),
          minLatency: Math.round(s.minLatency),
          maxLatency: Math.round(s.maxLatency),
          p95Latency: Math.round(s.p95Latency),
          successCount: s.successCount,
          errorCount: s.errorCount,
          timeoutCount: s.timeoutCount,
        })),
        chain: CHAINS[chain]?.name || chain,
        rounds,
        tests: tests.map(t => t.name),
      });
    });

    return;
  }

  // Serve static files
  if (path === '/' || path === '/index.html') {
    try {
      const html = readFileSync(join(findPublicFolder(), 'index.html'), 'utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } catch {
      res.writeHead(500);
      res.end('Failed to load UI');
    }
    return;
  }

  // 404
  res.writeHead(404);
  res.end('Not found');
}

export function createDashboardServer() {
  return createServer((req, res) => {
    handleRequest(req, res).catch(err => {
      console.error('Request error:', err);
      json(res, { error: 'Internal server error' }, 500);
    });
  });
}

export const serveCommand = new Command('serve')
  .description('Start the web UI dashboard')
  .option('-p, --port <number>', 'Port to run on', '3000')
  .action((options) => {
    const port = parseInt(options.port, 10);

    const server = createDashboardServer();

    server.listen(port, DASHBOARD_HOST, () => {
      console.log(`\n⚔️  RPC Wars Dashboard`);
      console.log(`   http://${DASHBOARD_HOST}:${port}\n`);
    });
  });
