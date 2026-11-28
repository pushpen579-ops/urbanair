import { classifyAqi, type AqiCategoryKey } from './aqi.js';
import { isCoastalIndianCity, isHillyIndianLocation } from './indiaStates.js';
import type {
  AirQualityPoint,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
} from './types.js';
import type { UserSettings } from './settings.js';
import type { AppLanguage } from './units.js';

export interface DominantPollutantInfo {
  key: string;
  label: string;
  subIndex: number | null;
}

export interface OutdoorWindowRecommendation {
  startTime: string;
  endTime: string;
  avgAqi: number;
  categoryLabel: string;
  categoryColor: string;
  stepCount: number;
  stepDurationHours: number;
  heatRisk: boolean;
  weatherCaution: boolean;
  improvementDelta: number | null;
  note: string;
}

export interface CompanionAlert {
  id: string;
  type: 'aqi' | 'heat' | 'wind' | 'rain' | 'improvement';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  timestamp: string;
}

export interface DailyInsightsSummary {
  todayAqi: number | null;
  yesterdaySameHourAqi: number | null;
  yesterdayDelta: number | null;
  sevenDayAvgAqi: number | null;
  sevenDayDelta: number | null;
  forecastTrend: 'improving' | 'steady' | 'worsening' | 'insufficient';
  heatRiskActive: boolean;
  heatThresholdC: number;
  rainRiskActive: boolean;
  windRiskActive: boolean;
}

export interface ActivityGuidanceItem {
  audience: string;
  recommendation: string;
  level: AqiCategoryKey | 'unknown';
  statusNote?: string;
}

function parseWallHour(timeStr: string): number | null {
  const m = /T(\d{2}):(\d{2})/.exec(timeStr);
  return m ? Number(m[1]) : null;
}

function parseWallDateKey(timeStr: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(timeStr);
  return m ? m[1] : null;
}

export function getDominantPollutant(
  point: AirQualityPoint | null | undefined,
  standard: AqiStandard,
): DominantPollutantInfo | null {
  if (!point) return null;

  const candidates: Array<{ key: string; label: string; value: number | null | undefined }> =
    standard === 'us_aqi'
      ? [
          { key: 'pm2_5', label: 'PM2.5', value: point.us_aqi_pm2_5 },
          { key: 'pm10', label: 'PM10', value: point.us_aqi_pm10 },
          { key: 'ozone', label: 'O3', value: point.us_aqi_ozone },
          { key: 'nitrogen_dioxide', label: 'NO2', value: point.us_aqi_nitrogen_dioxide },
          { key: 'sulphur_dioxide', label: 'SO2', value: point.us_aqi_sulphur_dioxide },
          { key: 'carbon_monoxide', label: 'CO', value: point.us_aqi_carbon_monoxide },
        ]
      : [
          { key: 'pm2_5', label: 'PM2.5', value: point.european_aqi_pm2_5 },
          { key: 'pm10', label: 'PM10', value: point.european_aqi_pm10 },
          { key: 'ozone', label: 'O3', value: point.european_aqi_ozone },
          { key: 'nitrogen_dioxide', label: 'NO2', value: point.european_aqi_nitrogen_dioxide },
          { key: 'sulphur_dioxide', label: 'SO2', value: point.european_aqi_sulphur_dioxide },
        ];

  const valid = candidates.filter(
    (c): c is { key: string; label: string; value: number } =>
      typeof c.value === 'number' && Number.isFinite(c.value),
  );

  if (valid.length === 0) return null;
  valid.sort((a, b) => b.value - a.value);
  return {
    key: valid[0].key,
    label: valid[0].label,
    subIndex: Math.round(valid[0].value),
  };
}

export function computeBestOutdoorWindows(
  aq: NormalizedAirQualityData | null,
  wx: NormalizedWeatherData | null,
  location: GeocodeLocation,
  standard: AqiStandard,
  lang: AppLanguage,
): OutdoorWindowRecommendation[] {
  if (!aq?.series?.length) return [];

  const currentTime = aq.current?.time ?? null;
  const currentAqi =
    aq.current === null
      ? null
      : standard === 'us_aqi'
        ? aq.current.us_aqi
        : aq.current.european_aqi;

  const stepHours = aq.nativeTimeStep === '3h' ? 3 : 1;
  const wxByTime = new Map(wx?.series.map((w) => [w.time, w]) ?? []);

  // Restrict to upcoming ~24h daytime/evening hours (05:00 - 22:00 local time)
  const upcoming = aq.series
    .filter((pt) => {
      if (currentTime && pt.time < currentTime.slice(0, 13)) return false;
      const hour = parseWallHour(pt.time);
      return hour !== null && hour >= 5 && hour <= 22;
    })
    .slice(0, aq.nativeTimeStep === '3h' ? 8 : 24);

  if (upcoming.length < 2) return [];

  const heatThreshold = isHillyIndianLocation(location.elevation)
    ? 30
    : isCoastalIndianCity(location.latitude, location.longitude)
      ? 37
      : 40;

  const windows: OutdoorWindowRecommendation[] = [];
  const windowSize = 2; // >= 2 contiguous native model steps

  for (let i = 0; i <= upcoming.length - windowSize; i += 1) {
    const slice = upcoming.slice(i, i + windowSize);
    const aqis = slice
      .map((s) => (standard === 'us_aqi' ? s.us_aqi : s.european_aqi))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

    if (aqis.length < windowSize) continue;
    const avgAqi = Math.round(aqis.reduce((acc, v) => acc + v, 0) / aqis.length);
    const cat = classifyAqi(avgAqi, standard);
    if (!cat) continue;

    let heatRisk = false;
    let weatherCaution = false;
    for (const pt of slice) {
      const w = wxByTime.get(pt.time);
      if (w) {
        if (
          (w.temperature_2m !== null && w.temperature_2m >= heatThreshold) ||
          (w.apparent_temperature !== null &&
            w.apparent_temperature !== undefined &&
            w.apparent_temperature >= 40)
        ) {
          heatRisk = true;
        }
        if (
          (w.wind_speed_10m !== null && w.wind_speed_10m >= 40) ||
          (w.wind_gusts_10m !== null &&
            w.wind_gusts_10m !== undefined &&
            w.wind_gusts_10m >= 55) ||
          (w.precipitation !== null &&
            w.precipitation !== undefined &&
            w.precipitation >= 10)
        ) {
          weatherCaution = true;
        }
      }
    }

    const improvementDelta =
      currentAqi !== null && currentAqi !== undefined
        ? Math.round(currentAqi - avgAqi)
        : null;

    const note = heatRisk
      ? lang === 'hi'
        ? `मॉडल ${aq.nativeTimeStep} चरण · IMD ताप जोखिम सावधानी (>= ${heatThreshold}°C)`
        : `Model ${aq.nativeTimeStep} steps · IMD heat-risk caution (>= ${heatThreshold}°C)`
      : weatherCaution
        ? lang === 'hi'
          ? `मॉडल ${aq.nativeTimeStep} चरण · तेज़ हवा या बारिश की संभावना`
          : `Model ${aq.nativeTimeStep} steps · Wind/rain caution`
        : lang === 'hi'
          ? `मॉडल ${aq.nativeTimeStep} चरण · सापेक्षिक रूप से बेहतर विंडो (अनिश्चितता लागू)`
          : `Model ${aq.nativeTimeStep} steps · Lower modelled burden (uncertainty applies)`;

    windows.push({
      startTime: slice[0].time,
      endTime: slice[slice.length - 1].time,
      avgAqi,
      categoryLabel: cat.label,
      categoryColor: cat.color,
      stepCount: windowSize,
      stepDurationHours: windowSize * stepHours,
      heatRisk,
      weatherCaution,
      improvementDelta,
      note,
    });
  }

  return windows
    .sort((a, b) => {
      if (a.heatRisk !== b.heatRisk) return a.heatRisk ? 1 : -1;
      return a.avgAqi - b.avgAqi;
    })
    .slice(0, 3);
}

export function computeDailyInsights(
  aq: NormalizedAirQualityData | null,
  wx: NormalizedWeatherData | null,
  location: GeocodeLocation,
  standard: AqiStandard,
  settings: UserSettings,
): DailyInsightsSummary {
  const heatThresholdC = isHillyIndianLocation(location.elevation)
    ? Math.min(settings.alertThresholds.heatWarningC, 30)
    : isCoastalIndianCity(location.latitude, location.longitude)
      ? Math.min(settings.alertThresholds.heatWarningC, 37)
      : settings.alertThresholds.heatWarningC;

  const wxCurr = wx?.current;
  const heatRiskActive = Boolean(
    wxCurr &&
      ((wxCurr.temperature_2m !== null && wxCurr.temperature_2m >= heatThresholdC) ||
        (wxCurr.apparent_temperature !== null &&
          wxCurr.apparent_temperature !== undefined &&
          wxCurr.apparent_temperature >= 40)),
  );
  const windRiskActive = Boolean(
    wxCurr &&
      ((wxCurr.wind_speed_10m !== null &&
        wxCurr.wind_speed_10m >= settings.alertThresholds.windWarningKmh) ||
        (wxCurr.wind_gusts_10m !== null &&
          wxCurr.wind_gusts_10m !== undefined &&
          wxCurr.wind_gusts_10m >= 55)),
  );

  // Sum last 24h precipitation if hourly weather exists
  const recent24Precip = (wx?.series ?? [])
    .slice(-24)
    .reduce((sum, p) => sum + (p.precipitation ?? 0), 0);
  const rainRiskActive = recent24Precip >= 64.5;

  if (!aq?.current || !aq.series.length) {
    return {
      todayAqi: null,
      yesterdaySameHourAqi: null,
      yesterdayDelta: null,
      sevenDayAvgAqi: null,
      sevenDayDelta: null,
      forecastTrend: 'insufficient',
      heatRiskActive,
      heatThresholdC,
      rainRiskActive,
      windRiskActive,
    };
  }

  const todayAqi =
    standard === 'us_aqi' ? aq.current.us_aqi : aq.current.european_aqi;
  const currDate = parseWallDateKey(aq.current.time);
  const currHour = parseWallHour(aq.current.time);

  // Historical points strictly before current timestamp
  const historical = aq.series.filter((p) => p.time < aq.current!.time);
  const historicalAqis = historical
    .map((p) => (standard === 'us_aqi' ? p.us_aqi : p.european_aqi))
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const sevenDayAvgAqi =
    historicalAqis.length >= 6
      ? Math.round(historicalAqis.reduce((s, v) => s + v, 0) / historicalAqis.length)
      : null;

  // Match yesterday's closest hour
  let yesterdaySameHourAqi: number | null = null;
  if (currDate && currHour !== null) {
    const yesterdayTarget = aq.series.find((p) => {
      const d = parseWallDateKey(p.time);
      const h = parseWallHour(p.time);
      return d !== null && d < currDate && h !== null && Math.abs(h - currHour) <= 2;
    });
    // Prefer the most recent prior day
    const priorMatches = aq.series.filter((p) => {
      const d = parseWallDateKey(p.time);
      const h = parseWallHour(p.time);
      return d !== null && d < currDate && h !== null && Math.abs(h - currHour) <= 2;
    });
    const lastPrior = priorMatches[priorMatches.length - 1] ?? yesterdayTarget;
    if (lastPrior) {
      yesterdaySameHourAqi =
        standard === 'us_aqi' ? lastPrior.us_aqi : lastPrior.european_aqi;
    }
  }

  const forecastPoints = aq.series
    .filter((p) => p.time > aq.current!.time)
    .slice(0, aq.nativeTimeStep === '3h' ? 16 : 48)
    .map((p) => (standard === 'us_aqi' ? p.us_aqi : p.european_aqi))
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  let forecastTrend: DailyInsightsSummary['forecastTrend'] = 'insufficient';
  if (todayAqi !== null && forecastPoints.length >= 4) {
    const nextAvg = forecastPoints.reduce((s, v) => s + v, 0) / forecastPoints.length;
    const diff = nextAvg - todayAqi;
    if (diff <= -10) forecastTrend = 'improving';
    else if (diff >= 10) forecastTrend = 'worsening';
    else forecastTrend = 'steady';
  }

  return {
    todayAqi: todayAqi !== null ? Math.round(todayAqi) : null,
    yesterdaySameHourAqi:
      yesterdaySameHourAqi !== null ? Math.round(yesterdaySameHourAqi) : null,
    yesterdayDelta:
      todayAqi !== null && yesterdaySameHourAqi !== null
        ? Math.round(todayAqi - yesterdaySameHourAqi)
        : null,
    sevenDayAvgAqi,
    sevenDayDelta:
      todayAqi !== null && sevenDayAvgAqi !== null
        ? Math.round(todayAqi - sevenDayAvgAqi)
        : null,
    forecastTrend,
    heatRiskActive,
    heatThresholdC,
    rainRiskActive,
    windRiskActive,
  };
}

export function buildCompanionAlerts(
  aq: NormalizedAirQualityData | null,
  insights: DailyInsightsSummary,
  settings: UserSettings,
  lang: AppLanguage,
): CompanionAlert[] {
  const alerts: CompanionAlert[] = [];
  const ts = aq?.current?.time ?? new Date().toISOString();

  if (
    insights.todayAqi !== null &&
    insights.todayAqi >= settings.alertThresholds.aqiWarning
  ) {
    alerts.push({
      id: `aqi-${ts.slice(0, 10)}`,
      type: 'aqi',
      severity: insights.todayAqi >= 201 ? 'critical' : 'warning',
      title:
        lang === 'hi'
          ? `वायु गुणवत्ता चेतावनी (AQI ${insights.todayAqi})`
          : `Air Quality Advisory (AQI ${insights.todayAqi})`,
      detail:
        lang === 'hi'
          ? `मॉडल AQI आपकी निर्धारित सीमा (${settings.alertThresholds.aqiWarning}) से अधिक है। संवेदनशील समूह बाहर भारी गतिविधि सीमित रखें।`
          : `Modelled AQI exceeds your configured threshold (${settings.alertThresholds.aqiWarning}). Sensitive groups should limit prolonged outdoor exertion.`,
      timestamp: ts,
    });
  }

  if (insights.heatRiskActive) {
    alerts.push({
      id: `heat-${ts.slice(0, 10)}`,
      type: 'heat',
      severity: 'warning',
      title: lang === 'hi' ? 'IMD ताप जोखिम चेतावनी' : 'IMD Heat-Risk Threshold Triggered',
      detail:
        lang === 'hi'
          ? `तापमान या अनुभव होने वाला तापमान क्षेत्र सीमा (${insights.heatThresholdC}°C) से ऊपर है। दोपहर में धूप से बचें और हाइड्रेटेड रहें।`
          : `Temperature or apparent temperature meets/exceeds regional threshold (${insights.heatThresholdC}°C). Avoid peak midday heat and stay hydrated.`,
      timestamp: ts,
    });
  }

  if (insights.windRiskActive) {
    alerts.push({
      id: `wind-${ts.slice(0, 10)}`,
      type: 'wind',
      severity: 'warning',
      title: lang === 'hi' ? 'तेज़ हवा चेतावनी' : 'Strong Wind / Gust Advisory',
      detail:
        lang === 'hi'
          ? `हवा की गति आपकी सीमा (${settings.alertThresholds.windWarningKmh} km/h) से अधिक है; धूल उड़ने का जोखिम संभव है।`
          : `Surface winds or gusts exceed threshold (${settings.alertThresholds.windWarningKmh} km/h); local dust resuspension may occur.`,
      timestamp: ts,
    });
  }

  if (insights.rainRiskActive) {
    alerts.push({
      id: `rain-${ts.slice(0, 10)}`,
      type: 'rain',
      severity: 'info',
      title: lang === 'hi' ? 'भारी वर्षा संकेत (IMD)' : 'Heavy Rain Indicator (IMD >= 64.5 mm/24h)',
      detail:
        lang === 'hi'
          ? 'पिछले 24 घंटों में भारी वर्षा का अनुमान दर्ज किया गया है।'
          : '24-hour accumulated precipitation reaches heavy-rain criteria (>= 64.5 mm).',
      timestamp: ts,
    });
  }

  if (insights.forecastTrend === 'improving' && alerts.length < 4) {
    alerts.push({
      id: `imp-${ts.slice(0, 10)}`,
      type: 'improvement',
      severity: 'info',
      title: lang === 'hi' ? 'आगामी सुधार का संकेत' : 'Modelled Air Quality Improvement Ahead',
      detail:
        lang === 'hi'
          ? 'अगले 48 घंटों में मॉडल किए गए AQI स्तर में सुधार का रुझान दिख रहा है।'
          : 'Upcoming 48h model horizon indicates lower average AQI compared with current conditions.',
      timestamp: ts,
    });
  }

  // Enforce deterministic cap of max 4 alerts per IST day
  return alerts.slice(0, 4);
}

export function getDeterministicGuidance(
  aqi: number | null,
  standard: AqiStandard,
  heatRisk: boolean,
  lang: AppLanguage,
): ActivityGuidanceItem[] {
  const cat = classifyAqi(aqi, standard);
  const key = cat?.key ?? 'unknown';

  const enGuidance: Record<AqiCategoryKey | 'unknown', ActivityGuidanceItem[]> = {
    level_1: [
      {
        audience: 'General Public',
        level: 'level_1',
        recommendation: 'Air quality poses minimal risk. Normal outdoor activities and cross-ventilation are appropriate.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_1',
        recommendation: heatRisk
          ? 'AQI is favourable, but IMD heat-risk caution applies—shift vigorous runs to early morning or evening.'
          : 'Good conditions for outdoor running, cycling, and brisk walking.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_1',
        recommendation: 'Comfortable for regular outdoor play and light exercise; continue standard prescribed medications if applicable.',
      },
    ],
    level_2: [
      {
        audience: 'General Public',
        level: 'level_2',
        recommendation: 'Acceptable air quality for most people; consider avoiding busy roadside traffic corridors during rush hour.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_2',
        recommendation: 'Outdoor exercise is generally acceptable; watch for symptoms if exerting near arterial roads.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_2',
        recommendation: 'Unusually sensitive individuals may prefer shorter outdoor sessions during peak traffic hours.',
      },
    ],
    level_3: [
      {
        audience: 'General Public',
        level: 'level_3',
        recommendation: 'Moderately elevated pollution burden. Monitor symptoms such as throat irritation or coughing.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_3',
        recommendation: 'Reduce intensity and duration of prolonged outdoor cardio; select green parks away from main roads.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_3',
        recommendation: 'Limit prolonged or heavy outdoor exertion; keep prescribed inhalers or medical plans accessible.',
      },
    ],
    level_4: [
      {
        audience: 'General Public',
        level: 'level_4',
        recommendation: 'Everyone may begin to experience irritation. Keep windows closed during peak haze hours and prefer indoor spaces.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_4',
        recommendation: 'Move strenuous workouts indoors; wear a well-fitted N95/FFP2 mask when commuting through high-traffic zones.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_4',
        recommendation: 'Avoid prolonged outdoor exposure; seek medical guidance promptly if breathing discomfort worsens (Helpline: 112).',
      },
    ],
    level_5: [
      {
        audience: 'General Public',
        level: 'level_5',
        recommendation: 'High health-alert level. Avoid non-essential outdoor exposure and run HEPA filtration indoors if available.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_5',
        recommendation: 'Suspend outdoor athletic training; shift all exercise indoors.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_5',
        recommendation: 'Remain indoors with reduced physical exertion; follow doctor-prescribed action plans.',
      },
    ],
    level_6: [
      {
        audience: 'General Public',
        level: 'level_6',
        recommendation: 'Severe/Hazardous episode. Remain indoors, minimize indoor smoke/dust sources, and wear N95 protection if going out is unavoidable.',
      },
      {
        audience: 'Outdoor Exercise & Commuters',
        level: 'level_6',
        recommendation: 'Avoid all outdoor physical exertion.',
      },
      {
        audience: 'Children, Older Adults & Sensitive Groups',
        level: 'level_6',
        recommendation: 'Stay indoors in filtered air; contact medical services immediately if acute respiratory symptoms appear (Helpline: 112).',
      },
    ],
    unknown: [
      {
        audience: 'General Notice',
        level: 'unknown',
        recommendation: 'Current modelled AQI is unavailable. Refresh telemetry or inspect forecast intervals once connectivity returns.',
      },
    ],
  };

  if (lang === 'hi') {
    const hiFallbackNotice =
      'स्वस्थता मार्गदर्शिका: हिंदी अनुवाद की मानव समीक्षा लंबित है — सटीकता के लिए नीचे अंग्रेज़ी दिशानिर्देश दिखाए गए हैं।';
    return enGuidance[key].map((item) => ({
      ...item,
      statusNote: hiFallbackNotice,
    }));
  }

  return enGuidance[key];
}
