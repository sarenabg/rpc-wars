import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request, type Server } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addEndpoint, listEndpoints } from '../src/storage/config.js';
import { createDashboardServer, DASHBOARD_HOST } from '../src/commands/serve.js';

let testRoot: string;
let server: Server;
let baseUrl: string;

beforeEach(async () => {
  testRoot = mkdtempSync(join(tmpdir(), 'rpc-wars-serve-'));
  process.env.RPCWARS_CONFIG_DIR = join(testRoot, '.rpcwars');

  server = createDashboardServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, DASHBOARD_HOST, resolve);
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://${DASHBOARD_HOST}:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  delete process.env.RPCWARS_CONFIG_DIR;
  rmSync(testRoot, { recursive: true, force: true });
});

describe('dashboard security boundary', () => {
  it('never serializes configured endpoint URLs', async () => {
    const secretUrl = 'https://eth-mainnet.g.alchemy.com/v2/SUPER_SECRET';
    expect(addEndpoint('alchemy', secretUrl).success).toBe(true);

    const response = await fetch(`${baseUrl}/api/endpoints`);
    const responseText = await response.text();

    expect(response.status).toBe(200);
    expect(responseText).toContain('alchemy');
    expect(responseText).not.toContain('SUPER_SECRET');
    expect(responseText).not.toContain('url');
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('preserves valid same-origin add/list/remove behavior', async () => {
    const addResponse = await fetch(`${baseUrl}/api/endpoints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'infura',
        url: 'https://mainnet.infura.io/v3/SUPER_SECRET',
      }),
    });

    expect(addResponse.status).toBe(200);
    expect(listEndpoints()).toHaveLength(1);

    const removeResponse = await fetch(`${baseUrl}/api/endpoints/infura`, {
      method: 'DELETE',
      headers: { Origin: baseUrl },
    });

    expect(removeResponse.status).toBe(200);
    expect(listEndpoints()).toHaveLength(0);
  });

  it('rejects cross-origin requests without mutating config', async () => {
    const response = await fetch(`${baseUrl}/api/endpoints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://attacker.example',
      },
      body: JSON.stringify({
        name: 'attacker',
        url: 'http://127.0.0.1:8545',
      }),
    });

    expect(response.status).toBe(403);
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(listEndpoints()).toHaveLength(0);
  });

  it('rejects DNS-rebinding Host headers', async () => {
    const target = new URL(baseUrl);
    const status = await new Promise<number>((resolve, reject) => {
      const req = request({
        hostname: target.hostname,
        port: target.port,
        path: '/api/endpoints',
        headers: { Host: 'attacker.example' },
      }, response => {
        response.resume();
        response.on('end', () => resolve(response.statusCode ?? 0));
      });
      req.on('error', reject);
      req.end();
    });

    expect(status).toBe(403);
  });

  it.each([0, 101, 1.5, 'many'])('rejects unsafe rounds: %s', async rounds => {
    const response = await fetch(`${baseUrl}/api/battle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({ usePublic: true, chain: 'eth', rounds }),
    });

    expect(response.status).toBe(400);
  });
});
