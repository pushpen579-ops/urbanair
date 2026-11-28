import { serverConfig } from '../config.js';

export class UpstreamHttpError extends Error {
  readonly status: number;
  readonly retryable: boolean;

  constructor(message: string, status: number, retryable: boolean) {
    super(message);
    this.name = 'UpstreamHttpError';
    this.status = status;
    this.retryable = retryable;
  }
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithTimeoutAndRetry(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= serverConfig.maxRetries) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), serverConfig.requestTimeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        const retryable = isTransientStatus(response.status);
        if (retryable && attempt < serverConfig.maxRetries) {
          const backoffMs = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 100);
          attempt += 1;
          await sleep(backoffMs);
          continue;
        }
        throw new UpstreamHttpError(
          `Upstream request failed with HTTP ${response.status}`,
          response.status,
          retryable,
        );
      }

      return response;
    } catch (error) {
      clearTimeout(timer);
      lastError = error;

      if (error instanceof UpstreamHttpError && !error.retryable) {
        throw error;
      }

      if (attempt >= serverConfig.maxRetries) {
        throw error;
      }

      const backoffMs = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 100);
      attempt += 1;
      await sleep(backoffMs);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Upstream request failed');
}
