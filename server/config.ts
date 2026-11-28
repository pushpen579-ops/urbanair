import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const serverConfig = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appUrl: process.env.APP_URL ?? '',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  openAqApiKey: process.env.OPENAQ_API_KEY ?? '',
  dataGovInApiKey: process.env.DATA_GOV_IN_API_KEY ?? '',
  fixturesDir: path.resolve(process.cwd(), 'fixtures'),
  requestTimeoutMs: 8000,
  maxRetries: 2,
  cacheTtl: {
    airQualityMs: 10 * 60 * 1000,
    weatherMs: 10 * 60 * 1000,
    geocodingMs: 30 * 60 * 1000,
    stationsMs: 10 * 60 * 1000,
  },
  staleAfterMs: 15 * 60 * 1000,
  freshUnderMs: 5 * 60 * 1000,
  rateLimits: {
    perIpWindowMs: 60 * 1000,
    perIpMaxRequests: 90,
    globalWindowMs: 60 * 1000,
    globalMaxRequests: 600,
  },
} as const;

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (serverConfig.appUrl && serverConfig.appUrl !== 'MY_APP_URL') {
    try {
      origins.add(new URL(serverConfig.appUrl).origin);
    } catch {
      // Ignore malformed APP_URL placeholder
    }
  }
  return Array.from(origins);
}
