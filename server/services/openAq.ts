import { z } from 'zod';
import { serverConfig } from '../config.js';
import { responseCache } from './cache.js';
import { fetchWithTimeoutAndRetry } from './httpClient.js';
import type {
  ApiEnvelope,
  StationReading,
  StationSummary,
} from '../../src/shared/types.js';

const OpenAQLocationsResponseSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      name: z.string().nullable().optional(),
      locality: z.string().nullable().optional(),
      provider: z
        .object({
          name: z.string().optional(),
        })
        .optional(),
      coordinates: z.object({
        latitude: z.number(),
        longitude: z.number(),
      }),
      sensors: z
        .array(
          z.object({
            id: z.number(),
            name: z.string(),
            parameter: z.object({
              name: z.string(),
              units: z.string(),
            }),
          }),
        )
        .default([]),
      datetimeLast: z
        .object({
          utc: z.string(),
        })
        .nullable()
        .optional(),
    }),
  ),
});

const OpenAQLatestResponseSchema = z.object({
  results: z
    .array(
      z.object({
        sensorsId: z.number().optional(),
        value: z.number().nullable().optional(),
        datetime: z
          .object({
            utc: z.string().optional(),
          })
          .optional(),
      }),
    )
    .default([]),
});

export async function getNearbyStations(
  lat: number,
  lon: number,
  mode: 'live' | 'demo',
): Promise<ApiEnvelope<StationSummary[]>> {
  const nowIso = new Date().toISOString();

  if (mode === 'demo') {
    return {
      data: [],
      source: 'OpenAQ v3 (Saved Fixture — Unauthenticated 401)',
      fetchedAt: '2026-11-26T15:29:00Z',
      validTime: null,
      provenance: 'demo',
      status: 'empty',
      freshness: 'cached',
      dataType: 'station',
      model: null,
      resolution: null,
      nativeTimeStep: null,
      cacheAge: null,
      error: {
        code: 'OPENAQ_KEY_NOT_CONFIGURED',
        message:
          'Saved fixtures reflect unauthenticated OpenAQ responses (HTTP 401) because OPENAQ_API_KEY was absent. No synthetic stations are fabricated.',
      },
    };
  }

  if (!serverConfig.openAqApiKey || serverConfig.openAqApiKey === 'MY_OPENAQ_API_KEY') {
    return {
      data: [],
      source: 'OpenAQ API v3',
      fetchedAt: nowIso,
      validTime: null,
      provenance: 'station',
      status: 'empty',
      freshness: 'fresh',
      dataType: 'station',
      model: null,
      resolution: null,
      nativeTimeStep: null,
      cacheAge: null,
      error: {
        code: 'OPENAQ_KEY_MISSING',
        message:
          'Physical monitoring stations require a server-side OPENAQ_API_KEY. Modelled CAMS estimates remain active separately.',
      },
    };
  }

  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const cacheKey = `oaq:v2:${roundedLat},${roundedLon}`;
  const cached = responseCache.get<StationSummary[]>(cacheKey);

  if (cached) {
    return {
      data: cached.value,
      source: 'OpenAQ API v3',
      fetchedAt: cached.fetchedAt,
      validTime: cached.value[0]?.lastUpdated ?? null,
      provenance: 'station',
      status: cached.value.length ? 'success' : 'empty',
      freshness: cached.freshness,
      dataType: 'station',
      model: null,
      resolution: null,
      nativeTimeStep: null,
      cacheAge: cached.cacheAgeSeconds,
    };
  }

  const url = new URL('https://api.openaq.org/v3/locations');
  url.searchParams.set('coordinates', `${roundedLat},${roundedLon}`);
  url.searchParams.set('radius', '25000');
  url.searchParams.set('limit', '10');

  const response = await fetchWithTimeoutAndRetry(url.toString(), {
    headers: {
      'X-API-Key': serverConfig.openAqApiKey,
    },
  });

  const raw = await response.json();
  const parsed = OpenAQLocationsResponseSchema.parse(raw);

  // Fetch latest sensor values for up to 6 nearest stations when key is present
  const latestMap = new Map<number, StationReading[]>();
  const topStations = parsed.results.slice(0, 6);
  await Promise.allSettled(
    topStations.map(async (item) => {
      const latestUrl = `https://api.openaq.org/v3/locations/${item.id}/latest`;
      const latestResp = await fetchWithTimeoutAndRetry(latestUrl, {
        headers: { 'X-API-Key': serverConfig.openAqApiKey },
      });
      const latestRaw = await latestResp.json();
      const latestParsed = OpenAQLatestResponseSchema.parse(latestRaw);
      const sensorLookup = new Map(item.sensors.map((s) => [s.id, s]));
      const readings: StationReading[] = latestParsed.results.map((r) => {
        const meta = r.sensorsId ? sensorLookup.get(r.sensorsId) : undefined;
        return {
          sensorId: r.sensorsId ?? 0,
          parameter: meta?.parameter.name ?? 'unknown',
          value: r.value ?? null,
          unit: meta?.parameter.units ?? '',
          datetimeUtc: r.datetime?.utc ?? null,
        };
      });
      latestMap.set(item.id, readings);
    }),
  );

  const stations: StationSummary[] = parsed.results.map((item) => ({
    stationId: item.id,
    stationName: item.name || `Station #${item.id}`,
    locality: item.locality ?? null,
    provider: item.provider?.name ?? 'OpenAQ v3 / Monitoring Network',
    coordinates: item.coordinates,
    sensors: item.sensors.map((s) => ({
      sensorId: s.id,
      name: s.name,
      parameter: s.parameter.name,
      unit: s.parameter.units,
    })),
    latestReadings: latestMap.get(item.id) ?? [],
    lastUpdated: item.datetimeLast?.utc ?? null,
  }));

  responseCache.set(cacheKey, stations, serverConfig.cacheTtl.stationsMs, nowIso);

  return {
    data: stations,
    source: 'OpenAQ API v3',
    fetchedAt: nowIso,
    validTime: stations[0]?.lastUpdated ?? null,
    provenance: 'station',
    status: stations.length ? 'success' : 'empty',
    freshness: 'fresh',
    dataType: 'station',
    model: null,
    resolution: null,
    nativeTimeStep: null,
    cacheAge: 0,
  };
}
