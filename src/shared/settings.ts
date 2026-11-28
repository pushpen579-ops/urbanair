import { INDIA_DEFAULT_LOCATION } from './indiaStates.js';
import type { AqiStandard, GeocodeLocation } from './types.js';
import type { AppLanguage, DistanceUnit, TemperatureUnit } from './units.js';

export const SETTINGS_STORAGE_KEY = 'urban-air:settings:v2';
export const LEGACY_SETTINGS_KEY = 'urban-air:settings:v1';
export const MAX_SAVED_LOCATIONS = 5;

export interface UserSettings {
  version: 2;
  language: AppLanguage;
  indiaOnlyRestriction: boolean;
  aqiStandard: AqiStandard;
  temperatureUnit: TemperatureUnit;
  distanceUnit: DistanceUnit;
  dataMode: 'live' | 'demo';
  autoRefreshMinutes: 0 | 10 | 15 | 30;
  browserNotificationsEnabled: boolean;
  alertThresholds: {
    aqiWarning: number;
    heatWarningC: number;
    windWarningKmh: number;
  };
  geolocationPreference: 'ask' | 'disabled';
  preferredLocation: GeocodeLocation;
  savedLocations: GeocodeLocation[];
}

export function roundLocationCoords(loc: GeocodeLocation): GeocodeLocation {
  return {
    ...loc,
    latitude: Number(loc.latitude.toFixed(2)),
    longitude: Number(loc.longitude.toFixed(2)),
  };
}

export function getDefaultSettings(): UserSettings {
  return {
    version: 2,
    language: 'en',
    indiaOnlyRestriction: true,
    aqiStandard: 'us_aqi',
    temperatureUnit: 'C',
    distanceUnit: 'km',
    dataMode: 'live',
    autoRefreshMinutes: 15,
    browserNotificationsEnabled: false,
    alertThresholds: {
      aqiWarning: 101,
      heatWarningC: 40,
      windWarningKmh: 40,
    },
    geolocationPreference: 'ask',
    preferredLocation: INDIA_DEFAULT_LOCATION,
    savedLocations: [INDIA_DEFAULT_LOCATION],
  };
}

export function loadUserSettings(): UserSettings {
  const defaults = getDefaultSettings();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  try {
    const rawV2 = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<UserSettings>;
      return mergeWithDefaults(parsed, defaults);
    }

    // Automatic v1 -> v2 migration preserving any earlier preferences
    const rawV1 = window.localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Record<string, unknown>;
      const migrated = mergeWithDefaults(
        {
          aqiStandard:
            legacy.standard === 'european_aqi' ? 'european_aqi' : 'us_aqi',
          dataMode: legacy.mode === 'demo' ? 'demo' : 'live',
        },
        defaults,
      );
      saveUserSettings(migrated);
      return migrated;
    }
  } catch {
    // Ignore corrupted storage and fall back to defaults
  }

  return defaults;
}

function mergeWithDefaults(
  partial: Partial<UserSettings>,
  defaults: UserSettings,
): UserSettings {
  const saved = Array.isArray(partial.savedLocations)
    ? partial.savedLocations
        .filter(
          (item): item is GeocodeLocation =>
            Boolean(item) &&
            typeof item.name === 'string' &&
            typeof item.latitude === 'number' &&
            typeof item.longitude === 'number',
        )
        .slice(0, MAX_SAVED_LOCATIONS)
        .map(roundLocationCoords)
    : defaults.savedLocations;

  const preferred =
    partial.preferredLocation &&
    typeof partial.preferredLocation.latitude === 'number' &&
    typeof partial.preferredLocation.longitude === 'number'
      ? roundLocationCoords(partial.preferredLocation)
      : defaults.preferredLocation;

  const autoRefresh =
    partial.autoRefreshMinutes === 0 ||
    partial.autoRefreshMinutes === 10 ||
    partial.autoRefreshMinutes === 15 ||
    partial.autoRefreshMinutes === 30
      ? partial.autoRefreshMinutes
      : defaults.autoRefreshMinutes;

  return {
    version: 2,
    language: partial.language === 'hi' ? 'hi' : 'en',
    indiaOnlyRestriction:
      typeof partial.indiaOnlyRestriction === 'boolean'
        ? partial.indiaOnlyRestriction
        : defaults.indiaOnlyRestriction,
    aqiStandard:
      partial.aqiStandard === 'european_aqi' ? 'european_aqi' : 'us_aqi',
    temperatureUnit: partial.temperatureUnit === 'F' ? 'F' : 'C',
    distanceUnit: partial.distanceUnit === 'mi' ? 'mi' : 'km',
    dataMode: partial.dataMode === 'demo' ? 'demo' : 'live',
    autoRefreshMinutes: autoRefresh,
    browserNotificationsEnabled: Boolean(partial.browserNotificationsEnabled),
    alertThresholds: {
      aqiWarning:
        typeof partial.alertThresholds?.aqiWarning === 'number' &&
        partial.alertThresholds.aqiWarning >= 50 &&
        partial.alertThresholds.aqiWarning <= 300
          ? partial.alertThresholds.aqiWarning
          : defaults.alertThresholds.aqiWarning,
      heatWarningC:
        typeof partial.alertThresholds?.heatWarningC === 'number' &&
        partial.alertThresholds.heatWarningC >= 28 &&
        partial.alertThresholds.heatWarningC <= 48
          ? partial.alertThresholds.heatWarningC
          : defaults.alertThresholds.heatWarningC,
      windWarningKmh:
        typeof partial.alertThresholds?.windWarningKmh === 'number' &&
        partial.alertThresholds.windWarningKmh >= 20 &&
        partial.alertThresholds.windWarningKmh <= 80
          ? partial.alertThresholds.windWarningKmh
          : defaults.alertThresholds.windWarningKmh,
    },
    geolocationPreference:
      partial.geolocationPreference === 'disabled' ? 'disabled' : 'ask',
    preferredLocation: preferred,
    savedLocations: saved.length > 0 ? saved : [preferred],
  };
}

export function saveUserSettings(settings: UserSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearUserSettings(): UserSettings {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_SETTINGS_KEY);
    } catch {
      // Ignore
    }
  }
  return getDefaultSettings();
}
