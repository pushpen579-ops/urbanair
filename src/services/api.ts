import type {
  ApiEnvelope,
  AssistantChatMessage,
  AssistantContextPayload,
  GeocodeLocation,
  HealthStatusPayload,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from '../shared/types';
import type { AppLanguage } from '../shared/units';

export type DataMode = 'live' | 'demo';

async function fetchEnvelope<T>(url: string): Promise<ApiEnvelope<T>> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok && payload.status !== 'error') {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return payload;
}

export async function fetchHealthStatus(probe = false): Promise<HealthStatusPayload> {
  const url = probe ? '/api/health?probe=true' : '/api/health';
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Health check failed (${response.status})`);
  }
  return (await response.json()) as HealthStatusPayload;
}

export async function searchCities(
  query: string,
  mode: DataMode,
  options?: { countryCode?: 'IN' | 'ALL'; language?: AppLanguage },
): Promise<ApiEnvelope<GeocodeLocation[]>> {
  const params = new URLSearchParams({
    q: query,
    mode,
    countryCode: options?.countryCode ?? 'IN',
    language: options?.language ?? 'en',
  });
  return fetchEnvelope<GeocodeLocation[]>(`/api/geocode?${params.toString()}`);
}

export async function fetchAirQuality(
  lat: number,
  lon: number,
  mode: DataMode,
): Promise<ApiEnvelope<NormalizedAirQualityData>> {
  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const params = new URLSearchParams({
    lat: String(roundedLat),
    lon: String(roundedLon),
    mode,
  });
  return fetchEnvelope<NormalizedAirQualityData>(`/api/air-quality?${params.toString()}`);
}

export async function fetchWeather(
  lat: number,
  lon: number,
  mode: DataMode,
): Promise<ApiEnvelope<NormalizedWeatherData>> {
  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const params = new URLSearchParams({
    lat: String(roundedLat),
    lon: String(roundedLon),
    mode,
  });
  return fetchEnvelope<NormalizedWeatherData>(`/api/weather?${params.toString()}`);
}

export async function fetchNearbyStations(
  lat: number,
  lon: number,
  mode: DataMode,
): Promise<ApiEnvelope<StationSummary[]>> {
  const roundedLat = Number(lat.toFixed(2));
  const roundedLon = Number(lon.toFixed(2));
  const params = new URLSearchParams({
    lat: String(roundedLat),
    lon: String(roundedLon),
    mode,
  });
  return fetchEnvelope<StationSummary[]>(`/api/stations?${params.toString()}`);
}

export type AssistantApiResponse =
  | { status: 'success'; reply: string; model: string; timestamp: string }
  | { status: 'error'; error: { code: string; message: string } };

export async function sendAssistantMessage(params: {
  message: string;
  history: AssistantChatMessage[];
  language: AppLanguage;
  context: AssistantContextPayload | null;
}): Promise<AssistantApiResponse> {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(params),
  });
  return (await response.json()) as AssistantApiResponse;
}
