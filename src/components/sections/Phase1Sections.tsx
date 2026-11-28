import {
  Activity,
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Globe2,
  MapPinned,
  Radio,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useMemo } from 'react';
import type { DataMode } from '../../services/api';
import { classifyAqi } from '../../shared/aqi';
import {
  computeBestOutdoorWindows,
  computeDailyInsights,
  getDominantPollutant,
} from '../../shared/companionEngine';
import { getStrings } from '../../shared/i18n';
import { INDIA_VERIFIED_PRESETS } from '../../shared/indiaStates';
import type { UserSettings } from '../../shared/settings';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  ModuleId,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from '../../shared/types';
import {
  formatDateTimeIST,
  formatTemperature,
  formatTimeIST,
  formatWindSpeed,
} from '../../shared/units';
import { AqiCategoryIcon } from '../common/AqiCategoryIcon';
import {
  DataStatePanel,
  formatFreshnessLabel,
  formatProvenanceLabel,
} from '../common/StatusComponents';

interface Phase1SectionsProps {
  location: GeocodeLocation;
  settings: UserSettings;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  stations: ApiEnvelope<StationSummary[]>;
  onChangeStandard: (std: AqiStandard) => void;
  onChangeMode: (mode: DataMode) => void;
  onRetry: () => void;
  onSelectLocation: (loc: GeocodeLocation) => void;
  onOpenModule: (id: ModuleId) => void;
}

export function Phase1Sections({
  location,
  settings,
  airQuality,
  weather,
  stations,
  onChangeStandard,
  onChangeMode,
  onRetry,
  onSelectLocation,
  onOpenModule,
}: Phase1SectionsProps) {
  const strings = getStrings(settings.language);
  const standard = settings.aqiStandard;
  const mode = settings.dataMode;
  const aq = airQuality.data;
  const wx = weather.data;
  const currentAqi =
    aq?.current === null || aq?.current === undefined
      ? null
      : standard === 'us_aqi'
        ? aq.current.us_aqi
        : aq.current.european_aqi;
  const category = classifyAqi(currentAqi, standard);
  const dominant = getDominantPollutant(aq?.current, standard);

  const insights = useMemo(
    () => computeDailyInsights(aq, wx, location, standard, settings),
    [aq, wx, location, standard, settings],
  );
  const bestWindows = useMemo(
    () => computeBestOutdoorWindows(aq, wx, location, standard, settings.language),
    [aq, wx, location, standard, settings.language],
  );

  return (
    <div className="relative z-10 bg-gradient-to-b from-transparent via-[#080B0E]/82 to-[#080B0E]/95">
      {/* LIVE AQI SECTION (Phase 2 Interactive Summary + Direct Controls) */}
      <section
        id="live-aqi"
        aria-labelledby="live-aqi-heading"
        className="mx-auto max-w-6xl px-6 py-20"
      >
        <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-6">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
                PHASE 2 · LIVE AIR QUALITY DASHBOARD
              </p>
              <h2
                id="live-aqi-heading"
                className="mt-2 text-2xl font-bold text-[#F2F5F2] sm:text-3xl"
              >
                {location.name}
                {location.country ? `, ${location.country}` : ''}
              </h2>
              <p className="mt-1 text-xs text-[#89949A]">
                {formatDateTimeIST(airQuality.validTime, location.timezone, settings.language)}
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#F2F5F2]">
                  {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
                </span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="text-[#FFB547]">{strings.common.cpcbNotAvailable}</span>
              </p>
            </div>

            {/* Functional Standard, Source Mode, Refresh & Open Module Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="AQI Standard"
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#080B0E] p-1"
              >
                <button
                  type="button"
                  onClick={() => onChangeStandard('us_aqi')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    standard === 'us_aqi'
                      ? 'bg-[#A3FF5F] text-[#080B0E]'
                      : 'text-[#89949A] hover:text-[#F2F5F2]'
                  }`}
                >
                  US AQI
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStandard('european_aqi')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    standard === 'european_aqi'
                      ? 'bg-[#A3FF5F] text-[#080B0E]'
                      : 'text-[#89949A] hover:text-[#F2F5F2]'
                  }`}
                >
                  European AQI
                </button>
              </div>

              <div
                role="group"
                aria-label="Data Source Mode"
                className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#080B0E] p-1"
              >
                <button
                  type="button"
                  onClick={() => onChangeMode('live')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'live'
                      ? 'bg-[#36D6C5] text-[#080B0E]'
                      : 'text-[#89949A] hover:text-[#F2F5F2]'
                  }`}
                >
                  Live API
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('demo')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'demo'
                      ? 'bg-[#FFB547] text-[#080B0E]'
                      : 'text-[#89949A] hover:text-[#F2F5F2]'
                  }`}
                >
                  DEMO Fixtures
                </button>
              </div>

              <button
                type="button"
                onClick={onRetry}
                aria-label="Refresh air quality data"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080B0E] px-3 py-2 text-xs font-medium text-[#F2F5F2] hover:border-[#36D6C5] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#36D6C5]" />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => onOpenModule('live-aqi')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3FF5F] px-3.5 py-2 text-xs font-semibold text-[#080B0E] hover:opacity-90 whitespace-nowrap"
              >
                Open Live Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Verified India Quick City Switcher */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#89949A]">India cities:</span>
              {(['jaipur', 'delhi', 'chennai', 'tawang'] as const).map((key) => {
                const preset = INDIA_VERIFIED_PRESETS[key];
                const isSelected = location.name === preset.name;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectLocation(preset)}
                    className={`rounded border px-3 py-1 transition-colors ${
                      isSelected
                        ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                        : 'border-white/15 text-[#F2F5F2] hover:border-[#36D6C5]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
            {category && (
              <div
                className="inline-flex items-center gap-2 text-xs font-medium"
                style={{ color: category.color }}
              >
                <AqiCategoryIcon iconKey={category.iconKey} className="h-4 w-4" />
                <span>
                  {category.standardLabel} (Modelled): {Math.round(currentAqi ?? 0)} —{' '}
                  {category.label} ({category.rangeLabel})
                </span>
              </div>
            )}
          </div>

          <div className="mt-6">
            {airQuality.status !== 'success' ? (
              <DataStatePanel
                status={airQuality.status}
                message={
                  airQuality.error?.message ?? 'Loading modelled air quality telemetry...'
                }
                onRetry={onRetry}
                onUseDemo={() => onChangeMode('demo')}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {/* Envelope 1: Air Quality Model */}
                <button
                  type="button"
                  onClick={() => onOpenModule('live-aqi')}
                  className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#A3FF5F]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[#36D6C5]">Air Quality Model</p>
                    <ArrowRight className="h-3.5 w-3.5 text-[#89949A]" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#F2F5F2]">
                    {aq?.datasetName}
                  </p>
                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#89949A]">Dominant / PM2.5</dt>
                      <dd className="font-mono tabular-nums text-[#A3FF5F]">
                        {dominant?.label ?? '—'} · {aq?.current?.pm2_5?.toFixed(1) ?? '—'} µg/m³
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#89949A]">Provenance</dt>
                      <dd className="font-mono text-[#F2F5F2]">
                        {formatProvenanceLabel(airQuality.provenance)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#89949A]">Freshness / Step</dt>
                      <dd className="font-mono text-[#F2F5F2]">
                        {formatFreshnessLabel(airQuality.freshness, airQuality.cacheAge)} ·{' '}
                        {airQuality.nativeTimeStep}
                      </dd>
                    </div>
                  </dl>
                </button>

                {/* Envelope 2: Weather Model */}
                <button
                  type="button"
                  onClick={() => onOpenModule('companion')}
                  className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#A3FF5F]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[#A3FF5F]">Weather & Comfort</p>
                    <ArrowRight className="h-3.5 w-3.5 text-[#89949A]" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#F2F5F2]">
                    {formatTemperature(wx?.current?.temperature_2m, settings.temperatureUnit)} ·
                    Feels {formatTemperature(wx?.current?.apparent_temperature, settings.temperatureUnit)}
                  </p>
                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#89949A]">Wind / Humidity</dt>
                      <dd className="font-mono tabular-nums text-[#F2F5F2]">
                        {formatWindSpeed(wx?.current?.wind_speed_10m, settings.distanceUnit)} ·{' '}
                        {wx?.current?.relative_humidity_2m ?? '—'}%
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#89949A]">Best Outdoor Window</dt>
                      <dd className="font-mono text-[#36D6C5]">
                        {bestWindows[0]
                          ? `${formatTimeIST(bestWindows[0].startTime, location.timezone, settings.language).slice(0, 5)}–${formatTimeIST(bestWindows[0].endTime, location.timezone, settings.language).slice(0, 5)}`
                          : 'View Companion'}
                      </dd>
                    </div>
                  </dl>
                </button>

                {/* Envelope 3: Physical Monitoring Stations */}
                <button
                  type="button"
                  onClick={() => onOpenModule('explore-map')}
                  className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#A3FF5F]/50"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-[#FFB547]">
                      Physical Monitoring Stations (OpenAQ v3)
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 text-[#89949A]" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#F2F5F2]">
                    {stations.status === 'success'
                      ? `${stations.data?.length ?? 0} Stations Within 25 km`
                      : 'Open Map & Station Inspector'}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#89949A]">
                    {stations.status === 'success'
                      ? 'Click to inspect verified station sensors and modelled spatial grid layers.'
                      : stations.error?.message ??
                        'No physical monitoring stations retrieved for this coordinate window.'}
                  </p>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PHASE 3 CLICKABLE INTERACTIVE LAUNCH SECTION (ScrollTrigger Waypoint) */}
      <section
        id="explore-map"
        aria-labelledby="map-waypoint-heading"
        className="mx-auto max-w-6xl px-6 py-12"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenModule('explore-map')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenModule('explore-map');
            }
          }}
          className="cursor-pointer rounded-2xl border border-white/10 bg-[#10171B]/90 p-6 transition-colors hover:border-[#36D6C5]/60 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <MapPinned className="mt-1 h-6 w-6 shrink-0 text-[#36D6C5]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#36D6C5]">
                  PHASE 3 · GEOGRAPHICAL POLLUTION MAP & STATIONS
                </p>
                <h2 id="map-waypoint-heading" className="mt-1 text-xl font-bold text-[#F2F5F2]">
                  Interactive Map of India — {location.name} ({airQuality.resolution ?? '0.4°'})
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#89949A]">
                  Zoom, pan, search cities, toggle CAMS model grid cells vs OpenAQ v3 station pins
                  ({stations.data?.length ?? 0} active), and inspect station sensors.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#36D6C5] px-4 py-2 text-xs font-semibold text-[#080B0E] whitespace-nowrap">
              Open Pollution Map
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </section>

      {/* PHASE 4 CLICKABLE INTERACTIVE LAUNCH SECTION (ScrollTrigger Waypoint) */}
      <section
        id="forecast"
        aria-labelledby="forecast-waypoint-heading"
        className="mx-auto max-w-6xl px-6 py-12"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenModule('forecast')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenModule('forecast');
            }
          }}
          className="cursor-pointer rounded-2xl border border-white/10 bg-[#10171B]/90 p-6 transition-colors hover:border-[#A3FF5F]/60 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <TrendingUp className="mt-1 h-6 w-6 shrink-0 text-[#A3FF5F]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#A3FF5F]">
                  PHASE 4 · FORECAST HORIZON & ENVIRONMENTAL ANALYTICS
                </p>
                <h2 id="forecast-waypoint-heading" className="mt-1 text-xl font-bold text-[#F2F5F2]">
                  {aq?.series?.length ?? 0} Native {aq?.nativeTimeStep ?? '3h'} Intervals · 7-Day Avg:{' '}
                  {insights.sevenDayAvgAqi ?? '—'}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#89949A]">
                  Explore interactive Recharts multi-day forecasts, PM2.5 vs PM10 trajectories,
                  pollutant comparisons, and weather vs. air quality correlations.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#A3FF5F] px-4 py-2 text-xs font-semibold text-[#080B0E] whitespace-nowrap">
              Open Forecast Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </section>

      {/* PHASE 5 CLICKABLE INTERACTIVE LAUNCH SECTION (ScrollTrigger Waypoint) */}
      <section
        id="ai-assistant"
        aria-labelledby="ai-waypoint-heading"
        className="mx-auto max-w-6xl px-6 py-12"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenModule('ai-assistant')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenModule('ai-assistant');
            }
          }}
          className="cursor-pointer rounded-2xl border border-white/10 bg-[#10171B]/90 p-6 transition-colors hover:border-[#36D6C5]/60 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <Cpu className="mt-1 h-6 w-6 shrink-0 text-[#36D6C5]" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-[#36D6C5]">
                  PHASE 5 · AI AIR QUALITY ASSISTANT
                </p>
                <h2 id="ai-waypoint-heading" className="mt-1 text-xl font-bold text-[#F2F5F2]">
                  Ask Context-Grounded Questions for {location.name}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#89949A]">
                  Interactive chat with suggested questions, live context attachment, Hindi/English
                  support, and honest unavailable state when server keys are unconfigured.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-[#36D6C5]/50 bg-[#080B0E] px-4 py-2 text-xs font-semibold text-[#36D6C5] whitespace-nowrap">
              Open AI Assistant
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </section>

      {/* ALL-PHASES INTERACTIVE DIRECTORY (Phases 0, 1, 6, 7, 8 + Integrity Footer) */}
      <section
        id="insights"
        aria-labelledby="insights-heading"
        className="mx-auto max-w-6xl px-6 py-20"
      >
        <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
          <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
            ALL INTERACTIVE MODULES · PHASES 0 TO 8
          </p>
          <h2 id="insights-heading" className="mt-2 text-2xl font-bold text-[#F2F5F2] sm:text-3xl">
            Daily Air Companion, India Configuration, Awareness & Settings
          </h2>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* Phase 0 */}
            <button
              type="button"
              onClick={() => onOpenModule('foundation')}
              className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#36D6C5]/60"
            >
              <Activity className="h-5 w-5 text-[#36D6C5]" aria-hidden="true" />
              <p className="mt-3 text-xs font-mono text-[#36D6C5]">PHASE 0</p>
              <h3 className="mt-1 text-base font-semibold text-[#F2F5F2]">
                Discovery & Data Foundation
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                Run live upstream API probes, inspect Zod schemas, freshness tracking, and source
                attribution.
              </p>
            </button>

            {/* Phase 1 */}
            <button
              type="button"
              onClick={() => onOpenModule('locations')}
              className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#A3FF5F]/60"
            >
              <Compass className="h-5 w-5 text-[#A3FF5F]" aria-hidden="true" />
              <p className="mt-3 text-xs font-mono text-[#A3FF5F]">PHASE 1</p>
              <h3 className="mt-1 text-base font-semibold text-[#F2F5F2]">
                India Config & Location Manager
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                28 States & 8 UTs selector, saved cities ({settings.savedLocations.length}/5), and
                consent-gated geolocation.
              </p>
            </button>

            {/* Phase 6 */}
            <button
              type="button"
              onClick={() => onOpenModule('companion')}
              className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#A3FF5F]/60"
            >
              <Sun className="h-5 w-5 text-[#A3FF5F]" aria-hidden="true" />
              <p className="mt-3 text-xs font-mono text-[#A3FF5F]">PHASE 6</p>
              <h3 className="mt-1 text-base font-semibold text-[#F2F5F2]">
                My Daily Air Companion
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                Best outdoor windows, deterministic guidance, IMD alerts, and 7-day comparisons.
              </p>
            </button>

            {/* Phase 7 */}
            <button
              type="button"
              onClick={() => onOpenModule('awareness')}
              className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#36D6C5]/60"
            >
              <BookOpen className="h-5 w-5 text-[#36D6C5]" aria-hidden="true" />
              <p className="mt-3 text-xs font-mono text-[#36D6C5]">PHASE 7</p>
              <h3 className="mt-1 text-base font-semibold text-[#F2F5F2]">
                Health & Awareness Center
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                CPCB NAQI category guide, PM2.5/PM10 education, indoor precautions & official portals.
              </p>
            </button>

            {/* Phase 8 */}
            <button
              type="button"
              onClick={() => onOpenModule('settings')}
              className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-left transition-colors hover:border-[#FFB547]/60"
            >
              <Settings className="h-5 w-5 text-[#FFB547]" aria-hidden="true" />
              <p className="mt-3 text-xs font-mono text-[#FFB547]">PHASE 8</p>
              <h3 className="mt-1 text-base font-semibold text-[#F2F5F2]">
                Settings & Personalization
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                Language ({settings.language === 'hi' ? 'हिन्दी' : 'English'}), °{settings.temperatureUnit},{' '}
                {settings.distanceUnit}, refresh cadence & alert thresholds.
              </p>
            </button>

            {/* Integrity Reference Card */}
            <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
              <div className="flex items-center gap-2 text-[#89949A]">
                <Globe2 className="h-4 w-4 text-[#36D6C5]" />
                <Radio className="h-4 w-4 text-[#A3FF5F]" />
                <ShieldAlert className="h-4 w-4 text-[#FFB547]" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-[#F2F5F2]">
                Scientific Integrity Contract
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                CAMS Global (0.4° / 3h) vs CAMS Europe (0.1° / 1h). Model estimates are never
                presented as physical sensors or CPCB NAQI.
              </p>
            </div>
          </div>

          <footer className="mt-8 border-t border-white/10 pt-6 text-xs text-[#89949A]">
            <p>
              URBAN AIR — Stylized 3D city scenes are abstract atmospheric visualizations and do not
              represent geographical building layouts. {strings.common.medicalDisclaimer}{' '}
              {strings.common.emergencyHelpline}.
            </p>
          </footer>
        </div>
      </section>
    </div>
  );
}
