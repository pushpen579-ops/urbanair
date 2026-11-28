import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { serverConfig } from './server/config.js';
import {
  corsMiddleware,
  rateLimitMiddleware,
  securityHeadersMiddleware,
} from './server/middleware/security.js';
import {
  getAirQualityData,
  getGeocodingResults,
  getWeatherData,
} from './server/services/openMeteo.js';
import { getNearbyStations } from './server/services/openAq.js';
import {
  AssistantUnavailableError,
  generateGroundedAssistantReply,
} from './server/services/geminiAssistant.js';
import { UpstreamHttpError, fetchWithTimeoutAndRetry } from './server/services/httpClient.js';
import { AqiStandardSchema, FreshnessSchema, ProvenanceSchema } from './src/shared/types.js';

const CoordinatesQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  mode: z.enum(['live', 'demo']).default('live'),
});

const GeocodeQuerySchema = z.object({
  q: z.string().trim().min(2).max(80),
  mode: z.enum(['live', 'demo']).default('live'),
  countryCode: z.enum(['IN', 'ALL']).default('IN'),
  language: z.enum(['en', 'hi']).default('en'),
});

const AssistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  language: z.enum(['en', 'hi']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
        timestamp: z.string().max(64),
      }),
    )
    .max(16)
    .default([]),
  context: z
    .object({
      locationName: z.string().max(120),
      stateOrRegion: z.string().max(120).optional(),
      countryCode: z.string().max(10),
      latitude: z.number(),
      longitude: z.number(),
      timezone: z.string().max(80),
      standard: AqiStandardSchema,
      mode: z.enum(['live', 'demo']),
      aqi: z.number().nullable(),
      aqiCategory: z.string().nullable(),
      dominantPollutant: z.string().nullable(),
      validTime: z.string().nullable(),
      freshness: FreshnessSchema,
      provenance: ProvenanceSchema,
      pollutants: z.object({
        pm2_5: z.number().nullable(),
        pm10: z.number().nullable(),
        nitrogen_dioxide: z.number().nullable(),
        sulphur_dioxide: z.number().nullable(),
        ozone: z.number().nullable(),
        carbon_monoxide: z.number().nullable(),
      }),
      weather: z.object({
        temperatureC: z.number().nullable(),
        apparentTemperatureC: z.number().nullable(),
        humidityPct: z.number().nullable(),
        windSpeedKmh: z.number().nullable(),
        precipitationMm: z.number().nullable(),
      }),
      weeklyAverageAqi: z.number().nullable(),
      stationCount: z.number().int().min(0),
    })
    .nullable(),
});

async function probeEndpoint(url: string): Promise<{ ok: boolean; latencyMs: number; status?: number }> {
  const started = Date.now();
  try {
    const resp = await fetchWithTimeoutAndRetry(url);
    return {
      ok: resp.ok,
      latencyMs: Date.now() - started,
      status: resp.status,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      status: err instanceof UpstreamHttpError ? err.status : undefined,
    };
  }
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '48kb' }));
  app.use('/api', rateLimitMiddleware);

  app.get('/api/health', async (req, res) => {
    const openAqConfigured = Boolean(
      serverConfig.openAqApiKey && serverConfig.openAqApiKey !== 'MY_OPENAQ_API_KEY',
    );
    const aiConfigured = Boolean(
      serverConfig.geminiApiKey && serverConfig.geminiApiKey !== 'MY_GEMINI_API_KEY',
    );
    const cpcbConfigured = Boolean(
      serverConfig.dataGovInApiKey && serverConfig.dataGovInApiKey !== 'MY_DATA_GOV_IN_API_KEY',
    );

    const runProbes = req.query.probe === 'true';
    let probes: Record<string, unknown> | undefined;

    if (runProbes) {
      const [aqProbe, wxProbe, geoProbe] = await Promise.all([
        probeEndpoint(
          'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=26.92&longitude=75.79&current=us_aqi&domains=cams_global',
        ),
        probeEndpoint(
          'https://api.open-meteo.com/v1/forecast?latitude=26.92&longitude=75.79&current=temperature_2m&wind_speed_unit=kmh',
        ),
        probeEndpoint(
          'https://geocoding-api.open-meteo.com/v1/search?name=Jaipur&count=1&countryCode=IN&format=json',
        ),
      ]);

      probes = {
        openMeteoAirQuality: aqProbe,
        openMeteoWeather: wxProbe,
        openMeteoGeocoding: geoProbe,
        openAq: openAqConfigured
          ? { ok: true, note: 'OPENAQ_API_KEY configured on server.' }
          : { ok: false, status: 401, note: 'OPENAQ_API_KEY not configured on server.' },
      };
    }

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      capabilities: {
        openMeteo: true,
        openAqConfigured,
        aiConfigured,
        cpcbConfigured,
      },
      ...(probes ? { probes } : {}),
    });
  });

  app.get('/api/geocode', async (req, res) => {
    const parsed = GeocodeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_QUERY',
          message: 'Search query must be between 2 and 80 characters.',
        },
      });
      return;
    }

    try {
      const envelope = await getGeocodingResults(parsed.data.q, parsed.data.mode, {
        countryCode: parsed.data.countryCode,
        language: parsed.data.language,
      });
      res.json(envelope);
    } catch (error) {
      const status = error instanceof UpstreamHttpError ? 502 : 500;
      res.status(status).json({
        status: 'error',
        error: {
          code: 'GEOCODE_FAILED',
          message: 'Unable to retrieve city coordinates from geocoding service.',
        },
      });
    }
  });

  app.get('/api/air-quality', async (req, res) => {
    const parsed = CoordinatesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_COORDINATES',
          message: 'Valid latitude (-90..90) and longitude (-180..180) are required.',
        },
      });
      return;
    }

    try {
      const envelope = await getAirQualityData(
        parsed.data.lat,
        parsed.data.lon,
        parsed.data.mode,
      );
      res.json(envelope);
    } catch (error) {
      const status = error instanceof UpstreamHttpError ? 502 : 500;
      res.status(status).json({
        status: 'error',
        error: {
          code: 'AIR_QUALITY_FAILED',
          message: 'Unable to retrieve air-quality model data from upstream provider.',
        },
      });
    }
  });

  app.get('/api/weather', async (req, res) => {
    const parsed = CoordinatesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_COORDINATES',
          message: 'Valid latitude (-90..90) and longitude (-180..180) are required.',
        },
      });
      return;
    }

    try {
      const envelope = await getWeatherData(
        parsed.data.lat,
        parsed.data.lon,
        parsed.data.mode,
      );
      res.json(envelope);
    } catch (error) {
      const status = error instanceof UpstreamHttpError ? 502 : 500;
      res.status(status).json({
        status: 'error',
        error: {
          code: 'WEATHER_FAILED',
          message: 'Unable to retrieve weather model data from upstream provider.',
        },
      });
    }
  });

  app.get('/api/stations', async (req, res) => {
    const parsed = CoordinatesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_COORDINATES',
          message: 'Valid latitude (-90..90) and longitude (-180..180) are required.',
        },
      });
      return;
    }

    try {
      const envelope = await getNearbyStations(
        parsed.data.lat,
        parsed.data.lon,
        parsed.data.mode,
      );
      res.json(envelope);
    } catch (error) {
      const status = error instanceof UpstreamHttpError ? 502 : 500;
      res.status(status).json({
        status: 'error',
        error: {
          code: 'STATIONS_FAILED',
          message: 'Unable to retrieve physical station metadata from OpenAQ.',
        },
      });
    }
  });

  app.post('/api/assistant', async (req, res) => {
    const parsed = AssistantRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_ASSISTANT_REQUEST',
          message: 'Message and valid environmental context payload are required.',
        },
      });
      return;
    }

    try {
      const result = await generateGroundedAssistantReply({
        message: parsed.data.message,
        history: parsed.data.history,
        language: parsed.data.language,
        context: parsed.data.context,
      });
      res.json({
        status: 'success',
        reply: result.reply,
        model: result.model,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof AssistantUnavailableError) {
        res.status(503).json({
          status: 'error',
          error: {
            code: error.code,
            message: error.message,
          },
        });
        return;
      }

      const status = error instanceof UpstreamHttpError ? 502 : 500;
      res.status(status).json({
        status: 'error',
        error: {
          code: 'ASSISTANT_FAILED',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to reach Gemini AI service right now.',
        },
      });
    }
  });

  if (serverConfig.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '1d' }));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(serverConfig.port, '0.0.0.0', () => {
    console.log(`URBAN AIR server listening on http://0.0.0.0:${serverConfig.port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
