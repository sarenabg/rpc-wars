import type { RpcRequest, RpcResponse, TimedRpcResponse } from '../types/index.js';

const DEFAULT_TIMEOUT = 10000; // 10 seconds

export async function timedRpcRequest(
  url: string,
  request: RpcRequest,
  timeout: number = DEFAULT_TIMEOUT
): Promise<TimedRpcResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: request.method,
    params: request.params,
  };

  const start = performance.now();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const latency = performance.now() - start;
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        response: null,
        latency,
        error: `HTTP ${response.status}: ${response.statusText}`,
        isTimeout: false,
      };
    }

    const data = (await response.json()) as RpcResponse;

    if (data.error) {
      return {
        response: data,
        latency,
        error: `RPC Error ${data.error.code}: ${data.error.message}`,
        isTimeout: false,
      };
    }

    return {
      response: data,
      latency,
      isTimeout: false,
    };
  } catch (err) {
    const latency = performance.now() - start;
    clearTimeout(timeoutId);

    if (err instanceof Error && err.name === 'AbortError') {
      return {
        response: null,
        latency: timeout,
        error: 'Request timed out',
        isTimeout: true,
      };
    }

    return {
      response: null,
      latency,
      error: err instanceof Error ? err.message : 'Unknown error',
      isTimeout: false,
    };
  }
}

// Quick health check - just verify endpoint responds
export async function checkEndpointHealth(url: string): Promise<{ healthy: boolean; chainId?: number; error?: string }> {
  const result = await timedRpcRequest(url, { method: 'eth_chainId', params: [] }, 5000);

  if (result.error) {
    return { healthy: false, error: result.error };
  }

  if (result.response?.result) {
    const chainId = parseInt(result.response.result as string, 16);
    return { healthy: true, chainId };
  }

  return { healthy: false, error: 'Invalid response' };
}
