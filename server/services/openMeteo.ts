import fs from 'node:fs/promises';
import path from 'node:path';
import { serverConfig } from '../config.js';
import { responseCache } from './cache.js';
import { fetchWithTimeoutAndRetry } from './httpClient.js';
import {
  OpenMeteoAirQualityResponseSchema,
  OpenMeteoGeocodingResponseSchema,
  OpenMeteoWeatherResponseSchema,
  type AirQualityPoint,
  type ApiEnvelope,
  type CamsDomain,
  type GeocodeLocation,
  type NormalizedAirQualityData,
  type NormalizedWeatherData,
  type RawOpenMeteoAirQuality,
  type RawOpenMeteoWeather,
  type WeatherPoint,
} from '../../src/shared/types.js';

const AQ_VARIABLES = [
  'pm10',
  'pm2_5',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'dust',
  'uv_index',
  'aerosol_optical_depth',
  'us_aqi',
  'us_aqi_pm2_5',
  'us_aqi_pm10',
  'us_aqi_nitrogen_dioxide',
  'us_aqi_ozone',
  'us_aqi_sulphur_dioxide',
  'us_aqi_carbon_monoxide',
  'european_aqi',
  'european_aqi_pm2_5',
  'european_aqi_pm10',
  'european_aqi_nitrogen_dioxide',
  'european_aqi_ozone',
  'european_aqi_sulphur_dioxide',
].join(',');

const WEATHER_VARIABLES = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'wind_speed_10m',
  'wind_gusts_10m',
  'precipitation',
  'weather_code',
].join(',');

/**
 * Documented CAMS Europe coverage bounding box:
 * 30°N to 72°N, 25°W to 45°E.
 */
export function selectCamsDomain(lat: number, lon: number): CamsDomain {
  if (lat >= 30 && lat <= 72 && lon >= -25 && lon <= 45) {
    return 'cams_europe';
  }
  return 'cams_global';
}

function getDomainSpecs(domain: CamsDomain): {
  datasetName: string;
  modelResolution: string;
  nativeTimeStep: '1h' | '3h';
} {
  if (domain === 'cams_europe') {
    return {
      datasetName: 'Copernicus CAMS European Air Quality Forecast',
      modelResolution: '0.1° (~11 km)',
      nativeTimeStep: '1h',
    };
  }
  return {
    datasetName: 'Copernicus CAMS Global Atmospheric Composition Forecast',
    modelResolution: '0.4° (~45 km)',
    nativeTimeStep: '3h',
  };
}

type FixtureLocationFolder =
  | 'europe'
  | 'india/jaipur'
  | 'india/delhi'
  | 'india/chennai'
  | 'india/tawang';

function selectFixtureFolderByCoords(lat: number, lon: number): FixtureLocationFolder {
  if (selectCamsDomain(lat, lon) === 'cams_europe') {
    return 'europe';
  }
  const anchors: Array<{ folder: FixtureLocationFolder; lat: number; lon: number }> = [
    { folder: 'india/jaipur', lat: 26.92, lon: 75.79 },
    { folder: 'india/delhi', lat: 28.65, lon: 77.23 },
    { folder: 'india/chennai', lat: 13.09, lon: 80.28 },
    { folder: 'india/tawang', lat: 27.59, lon: 91.87 },
  ];
  let best = anchors[0];
  let bestDist = Infinity;
  for (const a of anchors) {
    const d = Math.hypot(lat - a.lat, lon - a.lon);
    if (d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return best.folder;
}

function isUtcThreeHourAligned(localIso: string, utcOffsetSeconds: number): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localIso);
  if (!match) return true;
  const [, y, m, d, hh, mm] = match;
  const asUtcMs = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm));
  const trueUtcMs = asUtcMs - utcOffsetSeconds * 1000;
  const utcHoursSinceEpoch = Math.floor(trueUtcMs / 3600000);
  return utcHoursSinceEpoch % 3 === 0;
}

function normalizeAirQuality(
  raw: RawOpenMeteoAirQuality,
  requestedLat: number,
  requestedLon: number,
  domain: CamsDomain,
): NormalizedAirQualityData {
  const specs = getDomainSpecs(domain);
  const current: AirQualityPoint | null = raw.current
    ? {
        time: raw.current.time,
        pm2_5: raw.current.pm2_5 ?? null,
        pm10: raw.current.pm10 ?? null,
        carbon_monoxide: raw.current.carbon_monoxide ?? null,
        nitrogen_dioxide: raw.current.nitrogen_dioxide ?? null,
        sulphur_dioxide: raw.current.sulphur_dioxide ?? null,
        ozone: raw.current.ozone ?? null,
        dust: raw.current.dust ?? null,
        uv_index: raw.current.uv_index ?? null,
        aerosol_optical_depth: raw.current.aerosol_optical_depth ?? null,
        us_aqi: raw.current.us_aqi ?? null,
        us_aqi_pm2_5: raw.current.us_aqi_pm2_5 ?? null,
        us_aqi_pm10: raw.current.us_aqi_pm10 ?? null,
        us_aqi_nitrogen_dioxide: raw.current.us_aqi_nitrogen_dioxide ?? null,
        us_aqi_ozone: raw.current.us_aqi_ozone ?? null,
        us_aqi_sulphur_dioxide: raw.current.us_aqi_sulphur_dioxide ?? null,
        us_aqi_carbon_monoxide: raw.current.us_aqi_carbon_monoxide ?? null,
        european_aqi: raw.current.european_aqi ?? null,
        european_aqi_pm2_5: raw.current.european_aqi_pm2_5 ?? null,
        european_aqi_pm10: raw.current.european_aqi_pm10 ?? null,
        european_aqi_nitrogen_dioxide: raw.current.european_aqi_nitrogen_dioxide ?? null,
        european_aqi_ozone: raw.current.european_aqi_ozone ?? null,
        european_aqi_sulphur_dioxide: raw.current.european_aqi_sulphur_dioxide ?? null,
      }
    : null;

  const series: AirQualityPoint[] = [];
  if (raw.hourly) {
    const times = raw.hourly.time;
    for (let i = 0; i < times.length; i += 1) {
      const time = times[i];
      if (
        domain === 'cams_global' &&
        !isUtcThreeHourAligned(time, raw.utc_offset_seconds)
      ) {
        continue;
      }
      series.push({
        time,
        pm2_5: raw.hourly.pm2_5?.[i] ?? null,
        pm10: raw.hourly.pm10?.[i] ?? null,
        carbon_monoxide: raw.hourly.carbon_monoxide?.[i] ?? null,
        nitrogen_dioxide: raw.hourly.nitrogen_dioxide?.[i] ?? null,
        sulphur_dioxide: raw.hourly.sulphur_dioxide?.[i] ?? null,
        ozone: raw.hourly.ozone?.[i] ?? null,
        dust: raw.hourly.dust?.[i] ?? null,
        uv_index: raw.hourly.uv_index?.[i] ?? null,
        aerosol_optical_depth: raw.hourly.aerosol_optical_depth?.[i] ?? null,
        us_aqi: raw.hourly.us_aqi?.[i] ?? null,
        us_aqi_pm2_5: raw.hourly.us_aqi_pm2_5?.[i] ?? null,
        us_aqi_pm10: raw.hourly.us_aqi_pm10?.[i] ?? null,
        us_aqi_nitrogen_dioxide: raw.hourly.us_aqi_nitrogen_dioxide?.[i] ?? null,
        us_aqi_ozone: raw.hourly.us_aqi_ozone?.[i] ?? null,
        us_aqi_sulphur_dioxide: raw.hourly.us_aqi_sulphur_dioxide?.[i] ?? null,
        us_aqi_carbon_monoxide: raw.hourly.us_aqi_carbon_monoxide?.[i] ?? null,
        european_aqi: raw.hourly.european_aqi?.[i] ?? null,
        european_aqi_pm2_5: raw.hourly.european_aqi_pm2_5?.[i] ?? null,
        european_aqi_pm10: raw.hourly.european_aqi_pm10?.[i] ?? null,
        european_aqi_nitrogen_dioxide: raw.hourly.european_aqi_nitrogen_dioxide?.[i] ?? null,
        european_aqi_ozone: raw.hourly.european_aqi_ozone?.[i] ?? null,
        european_aqi_sulphur_dioxide: raw.hourly.european_aqi_sulphur_dioxide?.[i] ?? null,
      });
    }
  }

  return {
    coordinates: {
      requestedLat,
      requestedLon,
      modelLat: raw.latitude,
      modelLon: raw.longitude,
    },
    timezone: raw.timezone,
    timezoneAbbreviation: raw.timezone_abbreviation,
    utcOffsetSeconds: raw.utc_offset_seconds,
    datasetName: specs.datasetName,
    modelResolution: specs.modelResolution,
    nativeTimeStep: specs.nativeTimeStep,
    interpolatedFrom3h: false,
    current,
    series,
    attribution:
      'Air quality model data via Open-Meteo (CC BY 4.0) · Copernicus Atmosphere Monitoring Service (CAMS).',
  };
}

function normalizeWeather(
  raw: RawOpenMeteoWeather,
  requestedLat: number,
  requestedLon: number,
): NormalizedWeatherData {
  const current: WeatherPoint | null = raw.current
    ? {
        time: raw.current.time,
        temperature_2m: raw.current.temperature_2m ?? null,
        relative_humidity_2m: raw.current.relative_humidity_2m ?? null,
        apparent_temperature: raw.current.apparent_temperature ?? null,
        wind_speed_10m: raw.current.wind_speed_10m ?? null,
        wind_gusts_10m: raw.current.wind_gusts_10m ?? null,
        precipitation: raw.current.precipitation ?? null,
        weather_code: raw.current.weather_code ?? null,
      }
    : null;

  const series: WeatherPoint[] = [];
  if (raw.hourly) {
    const times = raw.hourly.time;
    for (let i = 0; i < times.length; i += 1) {
      series.push({
        time: times[i],
        temperature_2m: raw.hourly.temperature_2m?.[i] ?? null,
        relative_humidity_2m: raw.hourly.relative_humidity_2m?.[i] ?? null,
        apparent_temperature: raw.hourly.apparent_temperature?.[i] ?? null,
        wind_speed_10m: raw.hourly.wind_speed_10m?.[i] ?? null,
        wind_gusts_10m: raw.hourly.wind_gusts_10m?.[i] ?? null,
        precipitation: raw.hourly.precipitation?.[i] ?? null,
        weather_code: raw.hourly.weather_code?.[i] ?? null,
      });
    }
  }

  return {
    coordinates: {
      requestedLat,
      requestedLon,
      modelLat: raw.latitude,
      modelLon: raw.longitude,
    },
    timezone: raw.timezone,
    timezoneAbbreviation: raw.timezone_abbreviation,
    utcOffsetSeconds: raw.utc_offset_seconds,
    current,
    series,
    attribution: 'Weather model data via Open-Meteo (CC BY 4.0).',
  };
}

async function readFixtureJson<T>(
  folder: FixtureLocationFolder,
  fileName: string,
): Promise<T> {
  const target = path.resolve(serverConfig.fixturesDir, folder, fileName);
  if (!target.startsWith(serverConfig.fixturesDir + path.sep)) {
    throw new Error('Invalid fixture path');
  }
  const content = await fs.readFile(target, 'utf8');
  return JSON.parse(content) as T;
}

export async function getGeocodingResults(
  query: string,
  mode: 'live' | 'demo',
  options?: { countryCode?: 'IN' | 'ALL'; language?: 'en' | 'hi' },
): Promise<ApiEnvelope<GeocodeLocation[]>> {
  const trimmed = query.trim();
  const countryCode = options?.countryCode ?? 'IN';
  const language = options?.language ?? 'en';

  if (mode === 'demo') {
    const lower = trimmed.toLowerCase();
    let folder: FixtureLocationFolder = 'india/jaipur';
    if (lower.includes('berlin')) folder = 'europe';
    else if (lower.includes('delhi') || lower.includes('दिल्ली')) folder = 'india/delhi';
    else if (lower.includes('chennai') || lower.includes('चेन्नई')) folder = 'india/chennai';
    else if (lower.includes('tawang') || lower.includes('तवांग')) folder = 'india/tawang';

    const fileName =
      folder === 'europe'
        ? 'geocoding.json'
        : language === 'hi'
          ? 'geocoding-hi.json'
          : 'geocoding-en.json';

    const raw = await readFixtureJson<unknown>(folder, fileName);
    const parsed = OpenMeteoGeocodingResponseSchema.parse(raw);
    const results = (parsed.results ?? []).filter((r) =>
      countryCode === 'IN' ? r.country_code === 'IN' : true,
    );
    return {
      data: results,
      source: `Saved Fixture (${folder}/${fileName})`,
      fetchedAt: '2026-11-26T15:29:00Z',
      validTime: null,
      provenance: 'demo',
      status: results.length ? 'success' : 'empty',
      freshness: 'cached',
      dataType: 'geocoding',
      model: null,
      resolution: null,
      nativeTimeStep: null,
      cacheAge: null,
    };
  }

  const cacheKey = `geo:${countryCode}:${language}:${trimmed.toLowerCase()}`;
  const cached = responseCache.get<GeocodeLocation[]>(cacheKey);
  if (cached) {
    return {
      data: cached.value,
      source: 'Open-Meteo Geocoding API (GeoNames)',
      fetchedAt: cached.fetchedAt,
      validTime: null,
      provenance: 'model_current',
      status: cached.value.length ? 'success' : 'empty',
      freshness: cached.freshness,
      dataType: 'geocoding',
      model: null,
      resolution: null,
      nativeTimeStep: null,
      cacheAge: cached.cacheAgeSeconds,
    };
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', language);
  url.searchParams.set('format', 'json');
  if (countryCode === 'IN') {
    url.searchParams.set('countryCode', 'IN');
  }

  const response = await fetchWithTimeoutAndRetry(url.toString());
  const raw = await response.json();
  const parsed = OpenMeteoGeocodingResponseSchema.parse(raw);
  const results = (parsed.results ?? []).filter((r) =>
    countryCode === 'IN' ? r.country_code === 'IN' : true,
  );
  const fetchedAt = new Date().toISOString();

  responseCache.set(cacheKey, results, serverConfig.cacheTtl.geocodingMs, fetchedAt);

  return {
    data: results,
    source: 'Open-Meteo Geocoding API (GeoNames)',
    fetchedAt,
    validTime: null,
    provenance: 'model_current',
    status: results.length ? 'success' : 'empty',
    freshness: 'fresh',
    dataType: 'geocoding',
    model: null,
    resolution: null,
    nativeTimeStep: null,
    cacheAge: 0,
  };
}

export async function getAirQualityData(
  lat: number,
  lon: number,
  mode: 'live' | 'demo',
): Promise<ApiEnvelope<NormalizedAirQualityData>> {
  const domain = selectCamsDomain(lat, lon);
  const specs = getDomainSpecs(domain);

  if (mode === 'demo') {
    const folder = selectFixtureFolderByCoords(lat, lon);
    const raw = await readFixtureJson<unknown>(folder, 'air-quality.json');
    const parsed = OpenMeteoAirQualityResponseSchema.parse(raw);
    const normalized = normalizeAirQuality(parsed, lat, lon, domain);
    return {
      data: normalized,
      source: `Saved Fixture (${folder}/air-quality.json)`,
      fetchedAt: '2026-11-26T15:29:00Z',
      validTime: normalized.current?.time ?? null,
      provenance: 'demo',
      status: 'success',
      freshness: 'cached',
      dataType: 'model',
      model: domain,
      resolution: specs.modelResolution,
      nativeTimeStep: specs.nativeTimeStep,
      cacheAge: null,
    };
  }

  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const cacheKey = `aq:${domain}:v2:${roundedLat},${roundedLon}`;
  const cached = responseCache.get<NormalizedAirQualityData>(cacheKey);
  if (cached) {
    return {
      data: cached.value,
      source: 'Open-Meteo Air Quality API (CAMS)',
      fetchedAt: cached.fetchedAt,
      validTime: cached.value.current?.time ?? null,
      provenance: 'model_current',
      status: 'success',
      freshness: cached.freshness,
      dataType: 'model',
      model: domain,
      resolution: specs.modelResolution,
      nativeTimeStep: specs.nativeTimeStep,
      cacheAge: cached.cacheAgeSeconds,
    };
  }

  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  url.searchParams.set('latitude', String(roundedLat));
  url.searchParams.set('longitude', String(roundedLon));
  url.searchParams.set('current', AQ_VARIABLES);
  url.searchParams.set('hourly', AQ_VARIABLES);
  url.searchParams.set('domains', domain);
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('past_days', '7');
  url.searchParams.set('forecast_days', domain === 'cams_europe' ? '4' : '5');

  const response = await fetchWithTimeoutAndRetry(url.toString());
  const raw = await response.json();
  const parsed = OpenMeteoAirQualityResponseSchema.parse(raw);
  const normalized = normalizeAirQuality(parsed, roundedLat, roundedLon, domain);
  const fetchedAt = new Date().toISOString();

  responseCache.set(cacheKey, normalized, serverConfig.cacheTtl.airQualityMs, fetchedAt);

  return {
    data: normalized,
    source: 'Open-Meteo Air Quality API (CAMS)',
    fetchedAt,
    validTime: normalized.current?.time ?? null,
    provenance: 'model_current',
    status: 'success',
    freshness: 'fresh',
    dataType: 'model',
    model: domain,
    resolution: specs.modelResolution,
    nativeTimeStep: specs.nativeTimeStep,
    cacheAge: 0,
  };
}

export async function getWeatherData(
  lat: number,
  lon: number,
  mode: 'live' | 'demo',
): Promise<ApiEnvelope<NormalizedWeatherData>> {
  if (mode === 'demo') {
    const folder = selectFixtureFolderByCoords(lat, lon);
    const raw = await readFixtureJson<unknown>(folder, 'weather.json');
    const parsed = OpenMeteoWeatherResponseSchema.parse(raw);
    const normalized = normalizeWeather(parsed, lat, lon);
    return {
      data: normalized,
      source: `Saved Fixture (${folder}/weather.json)`,
      fetchedAt: '2026-11-26T15:29:00Z',
      validTime: normalized.current?.time ?? null,
      provenance: 'demo',
      status: 'success',
      freshness: 'cached',
      dataType: 'weather',
      model: 'open_meteo_weather',
      resolution: 'NWP Forecast Grid',
      nativeTimeStep: '1h',
      cacheAge: null,
    };
  }

  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const cacheKey = `wx:v2:${roundedLat},${roundedLon}`;
  const cached = responseCache.get<NormalizedWeatherData>(cacheKey);
  if (cached) {
    return {
      data: cached.value,
      source: 'Open-Meteo Weather Forecast API',
      fetchedAt: cached.fetchedAt,
      validTime: cached.value.current?.time ?? null,
      provenance: 'weather_model',
      status: 'success',
      freshness: cached.freshness,
      dataType: 'weather',
      model: 'open_meteo_weather',
      resolution: 'NWP Forecast Grid',
      nativeTimeStep: '1h',
      cacheAge: cached.cacheAgeSeconds,
    };
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(roundedLat));
  url.searchParams.set('longitude', String(roundedLon));
  url.searchParams.set('current', WEATHER_VARIABLES);
  url.searchParams.set('hourly', WEATHER_VARIABLES);
  url.searchParams.set('wind_speed_unit', 'kmh');
  url.searchParams.set('temperature_unit', 'celsius');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('past_days', '7');
  url.searchParams.set('forecast_days', '5');

  const response = await fetchWithTimeoutAndRetry(url.toString());
  const raw = await response.json();
  const parsed = OpenMeteoWeatherResponseSchema.parse(raw);
  const normalized = normalizeWeather(parsed, roundedLat, roundedLon);
  const fetchedAt = new Date().toISOString();

  responseCache.set(cacheKey, normalized, serverConfig.cacheTtl.weatherMs, fetchedAt);

  return {
    data: normalized,
    source: 'Open-Meteo Weather Forecast API',
    fetchedAt,
    validTime: normalized.current?.time ?? null,
    provenance: 'weather_model',
    status: 'success',
    freshness: 'fresh',
    dataType: 'weather',
    model: 'open_meteo_weather',
    resolution: 'NWP Forecast Grid',
    nativeTimeStep: '1h',
    cacheAge: 0,
  };
}
