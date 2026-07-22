import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import type { Config, RpcEndpoint } from '../types/index.js';

const CONFIG_DIR_MODE = 0o700;
const CONFIG_FILE_MODE = 0o600;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;
const MAX_ENDPOINT_URL_LENGTH = 4096;

function getConfigDir(): string {
  return process.env.RPCWARS_CONFIG_DIR || join(homedir(), '.rpcwars');
}

function getConfigFile(): string {
  return join(getConfigDir(), 'config.json');
}

function setOwnerOnlyPermissions(path: string, mode: number): void {
  if (process.platform !== 'win32') {
    chmodSync(path, mode);
  }
}

function ensureConfigDir(): string {
  const configDir = getConfigDir();
  mkdirSync(configDir, { recursive: true, mode: CONFIG_DIR_MODE });
  setOwnerOnlyPermissions(configDir, CONFIG_DIR_MODE);
  return configDir;
}

function getDefaultConfig(): Config {
  return {
    endpoints: [],
  };
}

export function loadConfig(): Config {
  ensureConfigDir();
  const configFile = getConfigFile();

  if (!existsSync(configFile)) {
    return getDefaultConfig();
  }

  setOwnerOnlyPermissions(configFile, CONFIG_FILE_MODE);

  try {
    const data = readFileSync(configFile, 'utf-8');
    return JSON.parse(data) as Config;
  } catch {
    return getDefaultConfig();
  }
}

export function saveConfig(config: Config): void {
  ensureConfigDir();
  const configFile = getConfigFile();
  writeFileSync(configFile, JSON.stringify(config, null, 2), {
    encoding: 'utf8',
    mode: CONFIG_FILE_MODE,
  });
  setOwnerOnlyPermissions(configFile, CONFIG_FILE_MODE);
}

export function addEndpoint(name: unknown, url: unknown): { success: boolean; message: string } {
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  if (
    normalizedName.length === 0 ||
    normalizedName.length > 64 ||
    CONTROL_CHARACTER_PATTERN.test(normalizedName)
  ) {
    return {
      success: false,
      message: 'Name must be 1-64 printable characters.',
    };
  }

  const normalizedUrl = typeof url === 'string' ? url.trim() : '';
  if (normalizedUrl.length === 0 || normalizedUrl.length > MAX_ENDPOINT_URL_LENGTH) {
    return { success: false, message: 'Invalid RPC endpoint URL.' };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    return { success: false, message: 'Invalid RPC endpoint URL.' };
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return { success: false, message: 'RPC endpoint URL must use HTTP or HTTPS.' };
  }

  const config = loadConfig();

  const existing = config.endpoints.find(
    endpoint => endpoint.name.toLowerCase() === normalizedName.toLowerCase()
  );
  if (existing) {
    return {
      success: false,
      message: `Endpoint "${normalizedName}" already exists. Remove it first to update.`,
    };
  }

  const endpoint: RpcEndpoint = { name: normalizedName, url: normalizedUrl };
  config.endpoints.push(endpoint);
  saveConfig(config);

  return { success: true, message: `Added endpoint "${normalizedName}"` };
}

export function removeEndpoint(name: unknown): { success: boolean; message: string } {
  if (typeof name !== 'string' || name.length === 0) {
    return { success: false, message: 'Endpoint name is required.' };
  }

  const config = loadConfig();

  const index = config.endpoints.findIndex(e => e.name.toLowerCase() === name.toLowerCase());
  if (index === -1) {
    return { success: false, message: `Endpoint "${name}" not found.` };
  }

  config.endpoints.splice(index, 1);
  saveConfig(config);

  return { success: true, message: `Removed endpoint "${name}"` };
}

export function listEndpoints(): RpcEndpoint[] {
  const config = loadConfig();
  return config.endpoints;
}

export function listEndpointSummaries(): Array<Pick<RpcEndpoint, 'name' | 'chainId'>> {
  return listEndpoints().map(({ name, chainId }) => ({ name, chainId }));
}

export function getEndpoint(name: string): RpcEndpoint | undefined {
  const config = loadConfig();
  return config.endpoints.find(e => e.name.toLowerCase() === name.toLowerCase());
}
