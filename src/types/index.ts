export interface RpcEndpoint {
  name: string;
  url: string;
  chainId?: number;
}

export interface Config {
  endpoints: RpcEndpoint[];
}

export interface RpcRequest {
  method: string;
  params: unknown[];
}

export interface RpcResponse {
  jsonrpc: string;
  id: number;
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
}

export interface TimedRpcResponse {
  response: RpcResponse | null;
  latency: number;
  error?: string;
  isTimeout: boolean;
}

export interface TestDefinition {
  name: string;
  method: string;
  params: unknown[];
  description: string;
}

export interface TestResult {
  testName: string;
  latency: number;
  success: boolean;
  error?: string;
  isTimeout: boolean;
}

export interface ProviderResults {
  provider: string;
  url: string;
  results: TestResult[];
}

export interface BenchmarkStats {
  provider: string;
  avgLatency: number;
  minLatency: number;
  maxLatency: number;
  p95Latency: number;
  successCount: number;
  errorCount: number;
  timeoutCount: number;
}

export interface BenchmarkOptions {
  rounds: number;
  timeout: number;
  onProgress?: (current: number, total: number, provider: string, test: string) => void;
}

export interface ChainConfig {
  chainId: number;
  name: string;
  symbol: string;
}
