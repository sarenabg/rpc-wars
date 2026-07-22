import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addEndpoint,
  listEndpointSummaries,
  loadConfig,
  saveConfig,
} from '../src/storage/config.js';

let testRoot: string;
let configDir: string;

beforeEach(() => {
  testRoot = mkdtempSync(join(tmpdir(), 'rpc-wars-config-'));
  configDir = join(testRoot, '.rpcwars');
  process.env.RPCWARS_CONFIG_DIR = configDir;
});

afterEach(() => {
  delete process.env.RPCWARS_CONFIG_DIR;
  rmSync(testRoot, { recursive: true, force: true });
});

describe('config storage', () => {
  it('stores credentials with owner-only permissions on POSIX', () => {
    saveConfig({
      endpoints: [{ name: 'alchemy', url: 'https://example.test/v2/SUPER_SECRET' }],
    });

    expect(loadConfig().endpoints).toHaveLength(1);

    if (process.platform !== 'win32') {
      expect(statSync(configDir).mode & 0o777).toBe(0o700);
      expect(statSync(join(configDir, 'config.json')).mode & 0o777).toBe(0o600);
    }
  });

  it('repairs permissive permissions on an existing config', () => {
    mkdirSync(configDir, { recursive: true, mode: 0o777 });
    const configFile = join(configDir, 'config.json');
    writeFileSync(configFile, '{"endpoints":[]}', { mode: 0o666 });

    if (process.platform !== 'win32') {
      chmodSync(configDir, 0o777);
      chmodSync(configFile, 0o666);
    }

    expect(loadConfig()).toEqual({ endpoints: [] });

    if (process.platform !== 'win32') {
      expect(statSync(configDir).mode & 0o777).toBe(0o700);
      expect(statSync(configFile).mode & 0o777).toBe(0o600);
    }
  });

  it('exposes endpoint summaries without URLs', () => {
    const secretUrl = 'https://example.test/v2/SUPER_SECRET';
    expect(addEndpoint('alchemy', secretUrl).success).toBe(true);

    const serialized = JSON.stringify(listEndpointSummaries());
    expect(serialized).toContain('alchemy');
    expect(serialized).not.toContain('SUPER_SECRET');
    expect(serialized).not.toContain('url');
  });

  it.each([
    ['bad\nname', 'https://example.test'],
    ['alchemy', 'file:///tmp/rpc'],
    ['alchemy', 'ws://example.test'],
    ['alchemy', 'not a URL'],
  ])('rejects unsafe endpoint input: %s / %s', (name, url) => {
    expect(addEndpoint(name, url).success).toBe(false);
    const configFile = join(configDir, 'config.json');
    if (existsSync(configFile)) {
      expect(readFileSync(configFile, 'utf8')).not.toContain(url);
    }
  });
});
