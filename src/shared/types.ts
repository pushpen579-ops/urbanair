import { z } from 'zod';

export const ProvenanceSchema = z.enum([
  'station',
  'model_historical',
  'model_current',
  'model_forecast',
  'weather_model',
  'demo',
]);
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const RequestStatusSchema = z.enum([
  'loading',
  'success',
  'empty',
  'error',
  'offline',
]);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

export const FreshnessSchema = z.enum(['fresh', 'cached', 'stale']);
export type Freshness = z.infer<typeof FreshnessSchema>;

export const AqiStandardSchema = z.enum(['us_aqi', 'european_aqi']);
export type AqiStandard = z.infer<typeof AqiStandardSchema>;

export const CamsDomainSchema = z.enum(['cams_europe', 'cams_global']);
export type CamsDomain = z.infer<typeof CamsDomainSchema>;

export const ModuleIdSchema = z.enum([
  'home',
  'foundation',
  'locations',
  'live-aqi',
  'explore-map',
  'forecast',
  'ai-assistant',
  'companion',
  'awareness',
  'settings',
]);
export type ModuleId = z.infer<typeof ModuleIdSchema>;

export const OpenMeteoGeocodeResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().optional(),
  feature_code: z.string().optional(),
  country_code: z.string().default(''),
  country: z.string().optional(),
  admin1: z.string().optional(),
  timezone: z.string(),
  population: z.number().optional(),
});
export type GeocodeLocation = z.infer<typeof OpenMeteoGeocodeResultSchema>;

export const OpenMeteoGeocodingResponseSchema = z.object({
  results: z.array(OpenMeteoGeocodeResultSchema).optional(),
  generationtime_ms: z.number().optional(),
});

export const OpenMeteoAirQualityResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().optional(),
  utc_offset_seconds: z.number(),
  timezone: z.string(),
  timezone_abbreviation: z.string(),
  current_units: z.record(z.string(), z.string()).optional(),
  current: z
    .object({
      time: z.string(),
      interval: z.number(),
      pm10: z.number().nullable().optional(),
      pm2_5: z.number().nullable().optional(),
      carbon_monoxide: z.number().nullable().optional(),
      nitrogen_dioxide: z.number().nullable().optional(),
      sulphur_dioxide: z.number().nullable().optional(),
      ozone: z.number().nullable().optional(),
      dust: z.number().nullable().optional(),
      uv_index: z.number().nullable().optional(),
      uv_index_clear_sky: z.number().nullable().optional(),
      aerosol_optical_depth: z.number().nullable().optional(),
      us_aqi: z.number().nullable().optional(),
      us_aqi_pm2_5: z.number().nullable().optional(),
      us_aqi_pm10: z.number().nullable().optional(),
      us_aqi_nitrogen_dioxide: z.number().nullable().optional(),
      us_aqi_ozone: z.number().nullable().optional(),
      us_aqi_sulphur_dioxide: z.number().nullable().optional(),
      us_aqi_carbon_monoxide: z.number().nullable().optional(),
      european_aqi: z.number().nullable().optional(),
      european_aqi_pm2_5: z.number().nullable().optional(),
      european_aqi_pm10: z.number().nullable().optional(),
      european_aqi_nitrogen_dioxide: z.number().nullable().optional(),
      european_aqi_ozone: z.number().nullable().optional(),
      european_aqi_sulphur_dioxide: z.number().nullable().optional(),
    })
    .optional(),
  hourly_units: z.record(z.string(), z.string()).optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      pm10: z.array(z.number().nullable()).optional(),
      pm2_5: z.array(z.number().nullable()).optional(),
      carbon_monoxide: z.array(z.number().nullable()).optional(),
      nitrogen_dioxide: z.array(z.number().nullable()).optional(),
      sulphur_dioxide: z.array(z.number().nullable()).optional(),
      ozone: z.array(z.number().nullable()).optional(),
      dust: z.array(z.number().nullable()).optional(),
      uv_index: z.array(z.number().nullable()).optional(),
      uv_index_clear_sky: z.array(z.number().nullable()).optional(),
      aerosol_optical_depth: z.array(z.number().nullable()).optional(),
      us_aqi: z.array(z.number().nullable()).optional(),
      us_aqi_pm2_5: z.array(z.number().nullable()).optional(),
      us_aqi_pm10: z.array(z.number().nullable()).optional(),
      us_aqi_nitrogen_dioxide: z.array(z.number().nullable()).optional(),
      us_aqi_ozone: z.array(z.number().nullable()).optional(),
      us_aqi_sulphur_dioxide: z.array(z.number().nullable()).optional(),
      us_aqi_carbon_monoxide: z.array(z.number().nullable()).optional(),
      european_aqi: z.array(z.number().nullable()).optional(),
      european_aqi_pm2_5: z.array(z.number().nullable()).optional(),
      european_aqi_pm10: z.array(z.number().nullable()).optional(),
      european_aqi_nitrogen_dioxide: z.array(z.number().nullable()).optional(),
      european_aqi_ozone: z.array(z.number().nullable()).optional(),
      european_aqi_sulphur_dioxide: z.array(z.number().nullable()).optional(),
    })
    .optional(),
});
export type RawOpenMeteoAirQuality = z.infer<typeof OpenMeteoAirQualityResponseSchema>;

export const OpenMeteoWeatherResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().optional(),
  utc_offset_seconds: z.number(),
  timezone: z.string(),
  timezone_abbreviation: z.string(),
  current_units: z.record(z.string(), z.string()).optional(),
  current: z
    .object({
      time: z.string(),
      interval: z.number(),
      temperature_2m: z.number().nullable().optional(),
      relative_humidity_2m: z.number().nullable().optional(),
      apparent_temperature: z.number().nullable().optional(),
      wind_speed_10m: z.number().nullable().optional(),
      wind_gusts_10m: z.number().nullable().optional(),
      precipitation: z.number().nullable().optional(),
      weather_code: z.number().nullable().optional(),
    })
    .optional(),
  hourly_units: z.record(z.string(), z.string()).optional(),
  hourly: z
    .object({
      time: z.array(z.string()),
      temperature_2m: z.array(z.number().nullable()).optional(),
      relative_humidity_2m: z.array(z.number().nullable()).optional(),
      apparent_temperature: z.array(z.number().nullable()).optional(),
      wind_speed_10m: z.array(z.number().nullable()).optional(),
      wind_gusts_10m: z.array(z.number().nullable()).optional(),
      precipitation: z.array(z.number().nullable()).optional(),
      weather_code: z.array(z.number().nullable()).optional(),
    })
    .optional(),
});
export type RawOpenMeteoWeather = z.infer<typeof OpenMeteoWeatherResponseSchema>;

export interface AirQualityPoint {
  time: string;
  pm2_5: number | null;
  pm10: number | null;
  carbon_monoxide: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  ozone: number | null;
  dust?: number | null;
  uv_index?: number | null;
  aerosol_optical_depth?: number | null;
  us_aqi: number | null;
  us_aqi_pm2_5?: number | null;
  us_aqi_pm10?: number | null;
  us_aqi_nitrogen_dioxide?: number | null;
  us_aqi_ozone?: number | null;
  us_aqi_sulphur_dioxide?: number | null;
  us_aqi_carbon_monoxide?: number | null;
  european_aqi: number | null;
  european_aqi_pm2_5?: number | null;
  european_aqi_pm10?: number | null;
  european_aqi_nitrogen_dioxide?: number | null;
  european_aqi_ozone?: number | null;
  european_aqi_sulphur_dioxide?: number | null;
}

export interface NormalizedAirQualityData {
  coordinates: {
    requestedLat: number;
    requestedLon: number;
    modelLat: number;
    modelLon: number;
  };
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  datasetName: string;
  modelResolution: string;
  nativeTimeStep: '1h' | '3h';
  interpolatedFrom3h: boolean;
  current: AirQualityPoint | null;
  series: AirQualityPoint[];
  attribution: string;
}

export interface WeatherPoint {
  time: string;
  temperature_2m: number | null;
  relative_humidity_2m: number | null;
  apparent_temperature?: number | null;
  wind_speed_10m: number | null;
  wind_gusts_10m?: number | null;
  precipitation?: number | null;
  weather_code: number | null;
}

export interface NormalizedWeatherData {
  coordinates: {
    requestedLat: number;
    requestedLon: number;
    modelLat: number;
    modelLon: number;
  };
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  current: WeatherPoint | null;
  series: WeatherPoint[];
  attribution: string;
}

export interface StationReading {
  sensorId: number;
  parameter: string;
  value: number | null;
  unit: string;
  datetimeUtc: string | null;
}

export interface StationSummary {
  stationId: number;
  stationName: string;
  locality: string | null;
  provider?: string;
  coordinates: { latitude: number; longitude: number };
  sensors: Array<{
    sensorId: number;
    name: string;
    parameter: string;
    unit: string;
  }>;
  latestReadings?: StationReading[];
  lastUpdated: string | null;
}

export interface ApiEnvelope<T> {
  data: T | null;
  source: string;
  fetchedAt: string;
  validTime: string | null;
  provenance: Provenance;
  status: RequestStatus;
  freshness: Freshness;
  dataType: 'model' | 'station' | 'weather' | 'geocoding';
  model: CamsDomain | 'open_meteo_weather' | null;
  resolution: string | null;
  nativeTimeStep: string | null;
  cacheAge: number | null;
  error?: {
    code: string;
    message: string;
  };
}

export interface HealthStatusPayload {
  status: 'ok';
  timestamp: string;
  capabilities: {
    openMeteo: boolean;
    openAqConfigured: boolean;
    aiConfigured: boolean;
    cpcbConfigured: boolean;
  };
  cacheEntries?: number;
  probes?: {
    openMeteoAirQuality?: { ok: boolean; latencyMs: number; status?: number };
    openMeteoWeather?: { ok: boolean; latencyMs: number; status?: number };
    openMeteoGeocoding?: { ok: boolean; latencyMs: number; status?: number };
    openAq?: { ok: boolean; latencyMs?: number; status?: number; note: string };
  };
}

export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AssistantContextPayload {
  locationName: string;
  stateOrRegion?: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
  standard: AqiStandard;
  mode: 'live' | 'demo';
  aqi: number | null;
  aqiCategory: string | null;
  dominantPollutant: string | null;
  validTime: string | null;
  freshness: Freshness;
  provenance: Provenance;
  pollutants: {
    pm2_5: number | null;
    pm10: number | null;
    nitrogen_dioxide: number | null;
    sulphur_dioxide: number | null;
    ozone: number | null;
    carbon_monoxide: number | null;
  };
  weather: {
    temperatureC: number | null;
    apparentTemperatureC: number | null;
    humidityPct: number | null;
    windSpeedKmh: number | null;
    precipitationMm: number | null;
  };
  weeklyAverageAqi: number | null;
  stationCount: number;
}
