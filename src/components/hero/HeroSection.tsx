import { ArrowDownRight, Compass, Layers } from 'lucide-react';
import { classifyAqi } from '../../shared/aqi';
import { getStrings } from '../../shared/i18n';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
} from '../../shared/types';
import {
  formatTempValue,
  type AppLanguage,
  type TemperatureUnit,
} from '../../shared/units';
import { AqiCategoryIcon } from '../common/AqiCategoryIcon';
import { formatFreshnessLabel, formatProvenanceLabel } from '../common/StatusComponents';
import { StaticHeroPoster } from './StaticHeroPoster';

interface HeroSectionProps {
  location: GeocodeLocation;
  standard: AqiStandard;
  language: AppLanguage;
  temperatureUnit: TemperatureUnit;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  webglActive: boolean;
  reducedMotion: boolean;
  onExploreClick: () => void;
  onHowItWorksClick: () => void;
}

export function HeroSection({
  location,
  standard,
  language,
  temperatureUnit,
  airQuality,
  weather,
  webglActive,
  reducedMotion,
  onExploreClick,
  onHowItWorksClick,
}: HeroSectionProps) {
  const strings = getStrings(language);
  const aqCurrent = airQuality.data?.current ?? null;
  const wxCurrent = weather.data?.current ?? null;

  const rawAqiValue =
    aqCurrent === null
      ? null
      : standard === 'us_aqi'
        ? aqCurrent.us_aqi
        : aqCurrent.european_aqi;

  const category = classifyAqi(rawAqiValue, standard);

  const aqProvenanceText = formatProvenanceLabel(airQuality.provenance);
  const aqFreshnessText = formatFreshnessLabel(airQuality.freshness, airQuality.cacheAge);
  const wxProvenanceText = formatProvenanceLabel(weather.provenance);
  const wxFreshnessText = formatFreshnessLabel(weather.freshness, weather.cacheAge);

  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative flex min-h-screen items-center pt-24 pb-16"
    >
      {/* Static architectural poster renders immediately for LCP and acts as fallback */}
      {!webglActive && <StaticHeroPoster accentHex={category?.bloomTintHex ?? '#36D6C5'} />}

      {/* Contrast scrim ensuring >= 4.5:1 WCAG AA contrast over the 3D scene */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,11,14,0.92) 0%, rgba(8,11,14,0.74) 48%, rgba(8,11,14,0.34) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6">
        <div className="grid items-end gap-12 lg:grid-cols-12">
          {/* Left Hero Copy Column */}
          <div className="max-w-2xl lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.22em] text-[#36D6C5]">
              {strings.hero.kicker}
            </p>

            <h1
              id="hero-heading"
              className="mt-4 text-balance text-4xl font-bold leading-[1.04] tracking-tight text-[#F2F5F2] sm:text-5xl lg:text-6xl"
            >
              {strings.hero.line1}
              <br />
              {strings.hero.line2}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#89949A] sm:text-lg">
              {strings.hero.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-2 rounded-lg bg-[#A3FF5F] px-6 py-3 text-sm font-semibold text-[#080B0E] transition-transform duration-150 hover:translate-y-[-1px] hover:bg-[#b5ff7a] whitespace-nowrap shrink-0"
              >
                {strings.hero.exploreCta}
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onHowItWorksClick}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#10171B]/85 px-6 py-3 text-sm font-medium text-[#F2F5F2] transition-colors hover:border-[#36D6C5]/50 hover:text-[#36D6C5] whitespace-nowrap shrink-0"
              >
                {strings.hero.howItWorksCta}
              </button>
            </div>

            {/* Active location & scene framing note */}
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#89949A]">
              <span className="inline-flex items-center gap-1.5 text-[#F2F5F2]">
                <Compass className="h-3.5 w-3.5 text-[#36D6C5]" aria-hidden="true" />
                {location.name}
                {location.country ? `, ${location.country}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#89949A]" aria-hidden="true" />
                {webglActive
                  ? reducedMotion
                    ? 'Stylized 3D city (reduced motion)'
                    : 'Stylized 3D city · EffectComposer Bloom'
                  : 'Static architectural backdrop'}
              </span>
            </div>
          </div>

          {/* Right Column: Max 4 Floating Metrics on Desktop */}
          <div className="lg:col-span-5">
            <div
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              aria-label="Key atmospheric indicators"
            >
              {/* 1. Model AQI */}
              <div className="rounded-xl border border-white/10 bg-[#10171B]/90 p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#89949A]">
                  <span>{standard === 'us_aqi' ? 'US AQI' : 'European AQI'}</span>
                  {airQuality.provenance === 'demo' && (
                    <span className="font-mono text-[11px] font-semibold text-[#FFB547]">
                      DEMO
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-semibold tabular-nums text-[#F2F5F2]">
                    {rawAqiValue !== null && rawAqiValue !== undefined
                      ? Math.round(rawAqiValue)
                      : '—'}
                  </span>
                  {category && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium"
                      style={{ color: category.color }}
                    >
                      <AqiCategoryIcon iconKey={category.iconKey} className="h-3.5 w-3.5" />
                      {category.label}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-[#89949A]">
                  {aqProvenanceText} · {aqFreshnessText}
                </p>
              </div>

              {/* 2. PM2.5 */}
              <div className="rounded-xl border border-white/10 bg-[#10171B]/90 p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#89949A]">
                  <span>PM2.5</span>
                  {airQuality.provenance === 'demo' && (
                    <span className="font-mono text-[11px] font-semibold text-[#FFB547]">
                      DEMO
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-semibold tabular-nums text-[#F2F5F2]">
                    {aqCurrent?.pm2_5 !== null && aqCurrent?.pm2_5 !== undefined
                      ? aqCurrent.pm2_5.toFixed(1)
                      : '—'}
                  </span>
                  <span className="font-mono text-xs text-[#89949A]">μg/m³</span>
                </div>
                <p className="mt-2 text-[11px] text-[#89949A]">
                  {aqProvenanceText} · {aqFreshnessText}
                </p>
              </div>

              {/* 3. PM10 */}
              <div className="rounded-xl border border-white/10 bg-[#10171B]/90 p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#89949A]">
                  <span>PM10</span>
                  {airQuality.provenance === 'demo' && (
                    <span className="font-mono text-[11px] font-semibold text-[#FFB547]">
                      DEMO
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-semibold tabular-nums text-[#F2F5F2]">
                    {aqCurrent?.pm10 !== null && aqCurrent?.pm10 !== undefined
                      ? aqCurrent.pm10.toFixed(1)
                      : '—'}
                  </span>
                  <span className="font-mono text-xs text-[#89949A]">μg/m³</span>
                </div>
                <p className="mt-2 text-[11px] text-[#89949A]">
                  {aqProvenanceText} · {aqFreshnessText}
                </p>
              </div>

              {/* 4. Temperature */}
              <div className="rounded-xl border border-white/10 bg-[#10171B]/90 p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#89949A]">
                  <span>Temperature</span>
                  {weather.provenance === 'demo' && (
                    <span className="font-mono text-[11px] font-semibold text-[#FFB547]">
                      DEMO
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-semibold tabular-nums text-[#F2F5F2]">
                    {formatTempValue(wxCurrent?.temperature_2m, temperatureUnit)}
                  </span>
                  <span className="font-mono text-xs text-[#89949A]">°{temperatureUnit}</span>
                </div>
                <p className="mt-2 text-[11px] text-[#89949A]">
                  {wxProvenanceText} · {wxFreshnessText}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
