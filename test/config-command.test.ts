import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configCommand } from '../src/commands/config.js';
import { addEndpoint } from '../src/storage/config.js';

let testRoot: string | undefined;

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.RPCWARS_CONFIG_DIR;
  if (testRoot) {
    rmSync(testRoot, { recursive: true, force: true });
    testRoot = undefined;
  }
});

describe('config CLI privacy', () => {
  it('lists configured providers without printing credential-bearing URLs', async () => {
    testRoot = mkdtempSync(join(tmpdir(), 'rpc-wars-cli-'));
    process.env.RPCWARS_CONFIG_DIR = join(testRoot, '.rpcwars');
    const secretUrl = 'https://mainnet.infura.io/v3/SUPER_SECRET';
    expect(addEndpoint('infura', secretUrl).success).toBe(true);

    const output: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => {
      output.push(args.join(' '));
    });

    await configCommand.parseAsync(['node', 'config', 'list']);

    expect(output.join('\n')).toContain('infura');
    expect(output.join('\n')).toContain('credentials hidden');
    expect(output.join('\n')).not.toContain('SUPER_SECRET');
    expect(output.join('\n')).not.toContain(secretUrl);
  });
});
