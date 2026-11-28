export type TemperatureUnit = 'C' | 'F';
export type DistanceUnit = 'km' | 'mi';
export type AppLanguage = 'en' | 'hi';

export function formatTemperature(
  celsius: number | null | undefined,
  unit: TemperatureUnit,
  decimals = 1,
): string {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) {
    return '—';
  }
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return `${value.toFixed(decimals)}°${unit}`;
}

export function formatTempValue(
  celsius: number | null | undefined,
  unit: TemperatureUnit,
  decimals = 1,
): string {
  if (celsius === null || celsius === undefined || !Number.isFinite(celsius)) {
    return '—';
  }
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return value.toFixed(decimals);
}

export function formatWindSpeed(
  kmh: number | null | undefined,
  distanceUnit: DistanceUnit,
  decimals = 1,
): string {
  if (kmh === null || kmh === undefined || !Number.isFinite(kmh)) {
    return '—';
  }
  const value = distanceUnit === 'mi' ? kmh * 0.621371 : kmh;
  const suffix = distanceUnit === 'mi' ? 'mph' : 'km/h';
  return `${value.toFixed(decimals)} ${suffix}`;
}

export function formatDistance(
  km: number | null | undefined,
  distanceUnit: DistanceUnit,
  decimals = 1,
): string {
  if (km === null || km === undefined || !Number.isFinite(km)) {
    return '—';
  }
  const value = distanceUnit === 'mi' ? km * 0.621371 : km;
  return `${value.toFixed(decimals)} ${distanceUnit}`;
}

/**
 * Formats ISO or local wall timestamps into DD/MM/YYYY and HH:MM IST (or location timezone).
 * Always preserves Western digits (`latn` numbering system) per India addendum spec.
 */
export function formatDateDDMMYYYY(
  isoString: string | null | undefined,
  timezone = 'Asia/Kolkata',
  lang: AppLanguage = 'en',
): string {
  if (!isoString) return '—';
  try {
    // Handle wall-time strings without offset ("YYYY-MM-DDTHH:MM") directly
    const wall = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoString);
    if (wall && !isoString.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(isoString)) {
      return `${wall[3]}/${wall[2]}/${wall[1]}`;
    }
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    const locale = lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN';
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return isoString;
  }
}

export function formatTimeIST(
  isoString: string | null | undefined,
  timezone = 'Asia/Kolkata',
  lang: AppLanguage = 'en',
): string {
  if (!isoString) return '—';
  try {
    const wall = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(isoString);
    if (wall && !isoString.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(isoString)) {
      const tzTag = timezone === 'Asia/Kolkata' ? 'IST' : timezone;
      return `${wall[4]}:${wall[5]} ${tzTag}`;
    }
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    const locale = lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN';
    const hm = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
    const tzTag = timezone === 'Asia/Kolkata' ? 'IST' : timezone;
    return `${hm} ${tzTag}`;
  } catch {
    return isoString;
  }
}

export function formatDateTimeIST(
  isoString: string | null | undefined,
  timezone = 'Asia/Kolkata',
  lang: AppLanguage = 'en',
): string {
  if (!isoString) return '—';
  return `${formatDateDDMMYYYY(isoString, timezone, lang)} · ${formatTimeIST(isoString, timezone, lang)}`;
}

export function describeWeatherCode(code: number | null | undefined, lang: AppLanguage = 'en'): string {
  if (code === null || code === undefined) return lang === 'hi' ? 'अज्ञात' : 'Unavailable';
  const enMap: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    80: 'Rain showers',
    95: 'Thunderstorm',
  };
  const hiMap: Record<number, string> = {
    0: 'साफ़ आसमान',
    1: 'मुख्यतः साफ़',
    2: 'आंशिक बादल',
    3: 'घने बादल',
    45: 'कोहरा',
    48: 'घना कोहरा',
    51: 'हल्की बूंदाबांदी',
    53: 'मध्यम बूंदाबांदी',
    55: 'तेज़ बूंदाबांदी',
    61: 'हल्की बारिश',
    63: 'मध्यम बारिश',
    65: 'भारी बारिश',
    71: 'हल्की बर्फबारी',
    80: 'बौछारें',
    95: 'आंधी-तूफ़ान',
  };
  const map = lang === 'hi' ? hiMap : enMap;
  if (map[code]) return map[code];
  if (code >= 60 && code < 70) return lang === 'hi' ? 'बारिश' : 'Rain';
  if (code >= 80 && code < 90) return lang === 'hi' ? 'बौछारें' : 'Showers';
  if (code >= 95) return lang === 'hi' ? 'गरज के साथ तूफ़ान' : 'Thunderstorm';
  return lang === 'hi' ? `WMO कोड ${code}` : `WMO Code ${code}`;
}
