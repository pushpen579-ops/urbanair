import type { NextFunction, Request, Response } from 'express';
import { getAllowedOrigins, serverConfig } from '../config.js';

interface Bucket {
  count: number;
  resetAtMs: number;
}

const ipBuckets = new Map<string, Bucket>();
let globalBucket: Bucket = {
  count: 0,
  resetAtMs: Date.now() + serverConfig.rateLimits.globalWindowMs,
};

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), payment=(), geolocation=(self)',
  );

  // In production, enforce strict CSP without unsafe-inline scripts;
  // Vite dev preamble requires unsafe-inline in dev only.
  const scriptSrc =
    serverConfig.nodeEnv === 'production'
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  const csp = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com https://tile.openstreetmap.org",
    "connect-src 'self' ws: wss: https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com https://tile.openstreetmap.org",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);
  next();
}

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowed = getAllowedOrigins();
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const derivedSameOrigin =
    typeof hostHeader === 'string' ? [`https://${hostHeader}`, `http://${hostHeader}`] : [];

  if (allowed.includes(origin) || derivedSameOrigin.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
    return;
  }

  res.status(403).json({
    status: 'error',
    error: {
      code: 'CORS_FORBIDDEN',
      message: 'Origin not permitted by CORS allowlist.',
    },
  });
}

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const now = Date.now();

  if (now > globalBucket.resetAtMs) {
    globalBucket = {
      count: 0,
      resetAtMs: now + serverConfig.rateLimits.globalWindowMs,
    };
  }
  globalBucket.count += 1;
  if (globalBucket.count > serverConfig.rateLimits.globalMaxRequests) {
    res.status(429).json({
      status: 'error',
      error: {
        code: 'GLOBAL_RATE_LIMIT',
        message: 'Global API request quota exceeded. Please retry shortly.',
      },
    });
    return;
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  let bucket = ipBuckets.get(ip);
  if (!bucket || now > bucket.resetAtMs) {
    bucket = {
      count: 0,
      resetAtMs: now + serverConfig.rateLimits.perIpWindowMs,
    };
  }
  bucket.count += 1;
  ipBuckets.set(ip, bucket);

  if (ipBuckets.size > 2000) {
    const firstKey = ipBuckets.keys().next().value;
    if (firstKey) ipBuckets.delete(firstKey);
  }

  if (bucket.count > serverConfig.rateLimits.perIpMaxRequests) {
    res.status(429).json({
      status: 'error',
      error: {
        code: 'IP_RATE_LIMIT',
        message: 'Too many requests from this address. Please wait a minute.',
      },
    });
    return;
  }

  next();
}
