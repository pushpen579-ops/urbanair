import { Bell, CalendarClock, ShieldAlert, Sun, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { classifyAqi } from '../../shared/aqi';
import {
  buildCompanionAlerts,
  computeBestOutdoorWindows,
  computeDailyInsights,
  getDeterministicGuidance,
  getDominantPollutant,
} from '../../shared/companionEngine';
import { getStrings } from '../../shared/i18n';
import type { UserSettings } from '../../shared/settings';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
} from '../../shared/types';
import {
  formatDateDDMMYYYY,
  formatDateTimeIST,
  formatTemperature,
  formatTimeIST,
  formatWindSpeed,
  type AppLanguage,
} from '../../shared/units';

interface CompanionModuleProps {
  location: GeocodeLocation;
  savedLocations: GeocodeLocation[];
  standard: AqiStandard;
  language: AppLanguage;
  settings: UserSettings;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  onSelectLocation: (loc: GeocodeLocation) => void;
  onOpenSettings: () => void;
}

export function CompanionModule({
  location,
  savedLocations,
  standard,
  language,
  settings,
  airQuality,
  weather,
  onSelectLocation,
  onOpenSettings,
}: CompanionModuleProps) {
  const strings = getStrings(language);
  const aq = airQuality.data;
  const wx = weather.data;

  const activeAqi =
    aq?.current === null || aq?.current === undefined
      ? null
      : standard === 'us_aqi'
        ? aq.current.us_aqi
        : aq.current.european_aqi;
  const category = classifyAqi(activeAqi, standard);
  const dominant = getDominantPollutant(aq?.current, standard);

  const insights = useMemo(
    () => computeDailyInsights(aq, wx, location, standard, settings),
    [aq, wx, location, standard, settings],
  );
  const bestWindows = useMemo(
    () => computeBestOutdoorWindows(aq, wx, location, standard, language),
    [aq, wx, location, standard, language],
  );
  const alerts = useMemo(
    () => buildCompanionAlerts(aq, insights, settings, language),
    [aq, insights, settings, language],
  );
  const guidance = useMemo(
    () => getDeterministicGuidance(activeAqi, standard, insights.heatRiskActive, language),
    [activeAqi, standard, insights.heatRiskActive, language],
  );

  // Compact 7-day trend chart series (historical up to now)
  const weeklyChartData = useMemo(() => {
    if (!aq?.series?.length) return [];
    const currPrefix = aq.current?.time.slice(0, 13) ?? '';
    return aq.series
      .filter((p) => (currPrefix ? p.time.slice(0, 13) <= currPrefix : true))
      .map((p) => ({
        label: formatDateDDMMYYYY(p.time, location.timezone, language).slice(0, 5),
        fullTime: formatDateTimeIST(p.time, location.timezone, language),
        aqi: standard === 'us_aqi' ? p.us_aqi : p.european_aqi,
      }));
  }, [aq, standard, location.timezone, language]);

  function handleSendBrowserPreviewAlert() {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      onOpenSettings();
      return;
    }
    const topAlert = alerts[0];
    new Notification(`URBAN AIR · ${location.name}`, {
      body: topAlert
        ? `${topAlert.title}: ${topAlert.detail}`
        : `Current ${standard === 'us_aqi' ? 'US AQI' : 'EAQI'}: ${activeAqi ?? '—'} (${category?.label ?? 'Unavailable'})`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#A3FF5F]">
              {language === 'hi'
                ? 'चरण 6 · मेरा दैनिक एयर साथी'
                : 'PHASE 6 · MY DAILY AIR COMPANION'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {location.name}: Today&apos;s Summary, Windows & Activity Guidance
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              {strings.common.cpcbNotAvailable} · Deterministic rules & IMD thresholds
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-lg border border-white/15 bg-[#080B0E] px-3.5 py-2 text-xs font-medium text-[#36D6C5] hover:border-[#36D6C5] whitespace-nowrap"
          >
            Configure Thresholds & Alerts
          </button>
        </div>

        {/* Today Summary + Daily/Weekly Insights */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
            <p className="text-xs text-[#89949A]">Today&apos;s Air Summary</p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-3xl font-bold tabular-nums text-[#F2F5F2]">
                {activeAqi !== null && activeAqi !== undefined ? Math.round(activeAqi) : '—'}
              </span>
              {category && (
                <span className="text-xs font-semibold" style={{ color: category.color }}>
                  {category.label}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-[#89949A]">
              Dominant: <span className="font-mono text-[#36D6C5]">{dominant?.label ?? '—'}</span> ·{' '}
              {formatDateTimeIST(airQuality.validTime, location.timezone, language)}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
            <p className="text-xs text-[#89949A]">Daily & Weekly Comparison</p>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#89949A]">vs Yesterday Same Hour</dt>
                <dd className="font-mono tabular-nums text-[#F2F5F2]">
                  {insights.yesterdayDelta !== null
                    ? `${insights.yesterdayDelta > 0 ? '+' : ''}${insights.yesterdayDelta} (${insights.yesterdaySameHourAqi})`
                    : strings.common.insufficientData}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#89949A]">vs 7-Day Average</dt>
                <dd className="font-mono tabular-nums text-[#F2F5F2]">
                  {insights.sevenDayDelta !== null
                    ? `${insights.sevenDayDelta > 0 ? '+' : ''}${insights.sevenDayDelta} (avg ${insights.sevenDayAvgAqi})`
                    : strings.common.insufficientData}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#89949A]">48h Outlook</dt>
                <dd className="inline-flex items-center gap-1 font-mono text-[#36D6C5]">
                  {insights.forecastTrend === 'improving' && (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-[#A3FF5F]" /> Improving
                    </>
                  )}
                  {insights.forecastTrend === 'worsening' && (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-[#FFB547]" /> Rising
                    </>
                  )}
                  {insights.forecastTrend === 'steady' && 'Steady'}
                  {insights.forecastTrend === 'insufficient' && 'Insufficient data'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
            <p className="text-xs text-[#89949A]">Weather & Comfort Flags</p>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#89949A]">Temp / Feels Like</dt>
                <dd className="font-mono tabular-nums text-[#F2F5F2]">
                  {formatTemperature(wx?.current?.temperature_2m, settings.temperatureUnit)} /{' '}
                  {formatTemperature(wx?.current?.apparent_temperature, settings.temperatureUnit)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#89949A]">Wind / Humidity</dt>
                <dd className="font-mono tabular-nums text-[#F2F5F2]">
                  {formatWindSpeed(wx?.current?.wind_speed_10m, settings.distanceUnit)} ·{' '}
                  {wx?.current?.relative_humidity_2m ?? '—'}%
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#89949A]">IMD Heat Threshold</dt>
                <dd
                  className={`font-mono ${
                    insights.heatRiskActive ? 'text-[#FFB547]' : 'text-[#A3FF5F]'
                  }`}
                >
                  {insights.heatRiskActive ? `Triggered (>=${insights.heatThresholdC}°C)` : 'Normal'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Better Available Outdoor Time Windows */}
        <div className="mt-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F5F2]">
            <CalendarClock className="h-4 w-4 text-[#36D6C5]" />
            Better Available Outdoor Time Windows (05:00–22:00 IST, Next 24h)
          </div>
          {bestWindows.length > 0 ? (
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {bestWindows.map((w, idx) => (
                <div
                  key={`${w.startTime}-${idx}`}
                  className="rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#F2F5F2]">
                      {formatTimeIST(w.startTime, location.timezone, language).slice(0, 5)} –{' '}
                      {formatTimeIST(w.endTime, location.timezone, language)}
                    </span>
                    <span className="font-mono font-bold" style={{ color: w.categoryColor }}>
                      Avg {w.avgAqi}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#36D6C5]">
                    {w.categoryLabel} · {w.stepDurationHours}h window
                    {w.improvementDelta !== null && w.improvementDelta > 0
                      ? ` (-${w.improvementDelta} vs now)`
                      : ''}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#89949A]">{w.note}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs text-[#89949A]">
              No upcoming daytime forecast windows available right now.
            </p>
          )}
        </div>

        {/* Daily Activity Guidance + Alerts */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F5F2]">
              <Sun className="h-4 w-4 text-[#A3FF5F]" />
              Daily Activity Guidance
            </div>
            {guidance[0]?.statusNote && (
              <p className="mt-2 text-[11px] text-[#FFB547]">{guidance[0].statusNote}</p>
            )}
            <div className="mt-3 space-y-3">
              {guidance.map((g) => (
                <div key={g.audience} className="border-t border-white/10 pt-3 first:border-0 first:pt-0">
                  <p className="text-xs font-semibold text-[#36D6C5]">{g.audience}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#F2F5F2]">{g.recommendation}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-[#89949A]">
              {strings.common.medicalDisclaimer} · {strings.common.emergencyHelpline}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F5F2]">
                <Bell className="h-4 w-4 text-[#FFB547]" />
                Active Alerts ({alerts.length}/4 daily cap)
              </div>
              <button
                type="button"
                onClick={handleSendBrowserPreviewAlert}
                className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#36D6C5] hover:border-[#36D6C5]"
              >
                {settings.browserNotificationsEnabled ? 'Test Notification' : 'Enable Notifications'}
              </button>
            </div>

            {alerts.length === 0 ? (
              <p className="mt-4 text-xs text-[#89949A]">
                No AQI or weather threshold alerts triggered for {location.name}.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {alerts.map((al) => (
                  <li
                    key={al.id}
                    className="rounded-lg border border-white/10 bg-[#10171B] p-3 text-xs"
                  >
                    <p
                      className={`flex items-center gap-1.5 font-semibold ${
                        al.severity === 'critical'
                          ? 'text-[#FF5252]'
                          : al.severity === 'warning'
                            ? 'text-[#FFB547]'
                            : 'text-[#36D6C5]'
                      }`}
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      {al.title}
                    </p>
                    <p className="mt-1 text-[#89949A]">{al.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* 7-Day Historical Mini Chart + Saved Cities Quick Deck */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-7">
            <p className="text-xs font-semibold text-[#F2F5F2]">
              7-Day Modelled AQI Trajectory ({standard === 'us_aqi' ? 'US AQI' : 'EAQI'})
            </p>
            <div className="mt-3 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyChartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="#89949A" tick={{ fontSize: 10 }} minTickGap={24} />
                  <YAxis stroke="#89949A" tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10171B',
                      borderColor: 'rgba(255,255,255,0.15)',
                      color: '#F2F5F2',
                      fontSize: '11px',
                    }}
                  />
                  <Area type="monotone" dataKey="aqi" stroke="#36D6C5" fill="#36D6C5" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-5">
            <p className="text-xs font-semibold text-[#F2F5F2]">Saved Indian Cities</p>
            <div className="mt-3 space-y-2">
              {savedLocations.map((loc) => (
                <button
                  key={`${loc.id}-${loc.name}`}
                  type="button"
                  onClick={() => onSelectLocation(loc)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                    loc.id === location.id
                      ? 'border-[#A3FF5F] bg-[#10171B] text-[#A3FF5F]'
                      : 'border-white/10 text-[#F2F5F2] hover:border-[#36D6C5]'
                  }`}
                >
                  <span>
                    {loc.name}
                    {loc.admin1 ? `, ${loc.admin1}` : ''}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#89949A]">
                    {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
