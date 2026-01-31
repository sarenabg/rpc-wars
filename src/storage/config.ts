import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import type { Config, RpcEndpoint } from '../types/index.js';

const CONFIG_DIR = join(homedir(), '.rpcwars');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function getDefaultConfig(): Config {
  return {
    endpoints: [],
  };
}

export function loadConfig(): Config {
  ensureConfigDir();

  if (!existsSync(CONFIG_FILE)) {
    return getDefaultConfig();
  }

  try {
    const data = readFileSync(CONFIG_FILE, 'utf-8');
    return JSON.parse(data) as Config;
  } catch {
    return getDefaultConfig();
  }
}

export function saveConfig(config: Config): void {
  ensureConfigDir();
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export function addEndpoint(name: string, url: string): { success: boolean; message: string } {
  const config = loadConfig();

  const existing = config.endpoints.find(e => e.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    return { success: false, message: `Endpoint "${name}" already exists. Remove it first to update.` };
  }

  const endpoint: RpcEndpoint = { name, url };
  config.endpoints.push(endpoint);
  saveConfig(config);

  return { success: true, message: `Added endpoint "${name}"` };
}

export function removeEndpoint(name: string): { success: boolean; message: string } {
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

export function getEndpoint(name: string): RpcEndpoint | undefined {
  const config = loadConfig();
  return config.endpoints.find(e => e.name.toLowerCase() === name.toLowerCase());
}
