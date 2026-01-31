import { timedRpcRequest } from './rpc-client.js';
import type { TestDefinition, TestResult, ProviderResults, BenchmarkStats, BenchmarkOptions, RpcEndpoint } from '../types/index.js';

const DEFAULT_OPTIONS: BenchmarkOptions = {
  rounds: 10,
  timeout: 10000,
};

export async function runBenchmark(
  endpoints: RpcEndpoint[],
  tests: TestDefinition[],
  options: Partial<BenchmarkOptions> = {}
): Promise<ProviderResults[]> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const results: ProviderResults[] = [];
  const totalOperations = endpoints.length * tests.length * opts.rounds;
  let currentOperation = 0;

  for (const endpoint of endpoints) {
    const providerResults: TestResult[] = [];

    for (let round = 0; round < opts.rounds; round++) {
      for (const test of tests) {
        currentOperation++;
        opts.onProgress?.(currentOperation, totalOperations, endpoint.name, test.name);

        const result = await timedRpcRequest(
          endpoint.url,
          { method: test.method, params: test.params },
          opts.timeout
        );

        providerResults.push({
          testName: test.name,
          latency: result.latency,
          success: !result.error,
          error: result.error,
          isTimeout: result.isTimeout,
        });
      }
    }

    results.push({
      provider: endpoint.name,
      url: endpoint.url,
      results: providerResults,
    });
  }

  return results;
}

export function calculateStats(providerResults: ProviderResults): BenchmarkStats {
  const successfulResults = providerResults.results.filter(r => r.success);
  const latencies = successfulResults.map(r => r.latency).sort((a, b) => a - b);

  const avgLatency = latencies.length > 0
    ? latencies.reduce((a, b) => a + b, 0) / latencies.length
    : 0;

  const minLatency = latencies.length > 0 ? latencies[0] : 0;
  const maxLatency = latencies.length > 0 ? latencies[latencies.length - 1] : 0;

  // P95 calculation
  const p95Index = Math.floor(latencies.length * 0.95);
  const p95Latency = latencies.length > 0 ? latencies[Math.min(p95Index, latencies.length - 1)] : 0;

  const errorCount = providerResults.results.filter(r => !r.success && !r.isTimeout).length;
  const timeoutCount = providerResults.results.filter(r => r.isTimeout).length;
  const successCount = successfulResults.length;

  return {
    provider: providerResults.provider,
    avgLatency,
    minLatency,
    maxLatency,
    p95Latency,
    successCount,
    errorCount,
    timeoutCount,
  };
}

export function rankProviders(results: ProviderResults[]): BenchmarkStats[] {
  const stats = results.map(calculateStats);

  // Sort by: lowest error rate first, then lowest avg latency
  return stats.sort((a, b) => {
    const aErrorRate = (a.errorCount + a.timeoutCount) / (a.successCount + a.errorCount + a.timeoutCount);
    const bErrorRate = (b.errorCount + b.timeoutCount) / (b.successCount + b.errorCount + b.timeoutCount);

    if (aErrorRate !== bErrorRate) {
      return aErrorRate - bErrorRate;
    }

    return a.avgLatency - b.avgLatency;
  });
}
