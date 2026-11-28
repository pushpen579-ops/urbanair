import { Droplets, Info, MapPin, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DataMode } from '../../services/api';
import { classifyAqi, POLLUTANT_INFO, type PollutantInfo } from '../../shared/aqi';
import { getDominantPollutant } from '../../shared/companionEngine';
import { getStrings } from '../../shared/i18n';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
} from '../../shared/types';
import {
  describeWeatherCode,
  formatDateTimeIST,
  formatTemperature,
  formatWindSpeed,
  type AppLanguage,
  type DistanceUnit,
  type TemperatureUnit,
} from '../../shared/units';
import { AqiCategoryIcon } from '../common/AqiCategoryIcon';
import {
  DataStatePanel,
  formatFreshnessLabel,
  formatProvenanceLabel,
} from '../common/StatusComponents';

interface LiveAqiModuleProps {
  location: GeocodeLocation;
  savedLocations: GeocodeLocation[];
  standard: AqiStandard;
  mode: DataMode;
  language: AppLanguage;
  temperatureUnit: TemperatureUnit;
  distanceUnit: DistanceUnit;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  onChangeStandard: (std: AqiStandard) => void;
  onChangeMode: (mode: DataMode) => void;
  onSelectLocation: (loc: GeocodeLocation) => void;
  onOpenLocationPicker: () => void;
  onRefresh: () => void;
}

type TimeRangeFilter = '24h' | '72h' | '7d' | 'forecast_48h';

export function LiveAqiModule({
  location,
  savedLocations,
  standard,
  mode,
  language,
  temperatureUnit,
  distanceUnit,
  airQuality,
  weather,
  onChangeStandard,
  onChangeMode,
  onSelectLocation,
  onOpenLocationPicker,
  onRefresh,
}: LiveAqiModuleProps) {
  const strings = getStrings(language);
  const [selectedPollutant, setSelectedPollutant] = useState<PollutantInfo['key']>('pm2_5');
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('24h');

  const aq = airQuality.data;
  const wx = weather.data;
  const currAq = aq?.current ?? null;
  const currWx = wx?.current ?? null;

  const activeAqiVal =
    currAq === null
      ? null
      : standard === 'us_aqi'
        ? currAq.us_aqi
        : currAq.european_aqi;
  const category = classifyAqi(activeAqiVal, standard);
  const dominant = getDominantPollutant(currAq, standard);

  // Only include pollutants actually returned and non-null
  const availablePollutants = useMemo(() => {
    if (!currAq) return [];
    const entries: Array<{
      key: PollutantInfo['key'];
      label: string;
      value: number;
      unit: string;
      subIndex: number | null | undefined;
    }> = [];

    if (currAq.pm2_5 !== null) {
      entries.push({
        key: 'pm2_5',
        label: 'PM2.5',
        value: currAq.pm2_5,
        unit: 'µg/m³',
        subIndex: standard === 'us_aqi' ? currAq.us_aqi_pm2_5 : currAq.european_aqi_pm2_5,
      });
    }
    if (currAq.pm10 !== null) {
      entries.push({
        key: 'pm10',
        label: 'PM10',
        value: currAq.pm10,
        unit: 'µg/m³',
        subIndex: standard === 'us_aqi' ? currAq.us_aqi_pm10 : currAq.european_aqi_pm10,
      });
    }
    if (currAq.nitrogen_dioxide !== null) {
      entries.push({
        key: 'nitrogen_dioxide',
        label: 'NO2',
        value: currAq.nitrogen_dioxide,
        unit: 'µg/m³',
        subIndex:
          standard === 'us_aqi'
            ? currAq.us_aqi_nitrogen_dioxide
            : currAq.european_aqi_nitrogen_dioxide,
      });
    }
    if (currAq.sulphur_dioxide !== null) {
      entries.push({
        key: 'sulphur_dioxide',
        label: 'SO2',
        value: currAq.sulphur_dioxide,
        unit: 'µg/m³',
        subIndex:
          standard === 'us_aqi'
            ? currAq.us_aqi_sulphur_dioxide
            : currAq.european_aqi_sulphur_dioxide,
      });
    }
    if (currAq.ozone !== null) {
      entries.push({
        key: 'ozone',
        label: 'O3',
        value: currAq.ozone,
        unit: 'µg/m³',
        subIndex: standard === 'us_aqi' ? currAq.us_aqi_ozone : currAq.european_aqi_ozone,
      });
    }
    if (currAq.carbon_monoxide !== null) {
      entries.push({
        key: 'carbon_monoxide',
        label: 'CO',
        value: currAq.carbon_monoxide,
        unit: 'µg/m³',
        subIndex: standard === 'us_aqi' ? currAq.us_aqi_carbon_monoxide : null,
      });
    }
    if (currAq.dust !== null && currAq.dust !== undefined) {
      entries.push({
        key: 'dust',
        label: 'Dust',
        value: currAq.dust,
        unit: 'µg/m³',
        subIndex: null,
      });
    }
    return entries;
  }, [currAq, standard]);

  // Filter native interval series for selected time range
  const detailedReadings = useMemo(() => {
    if (!aq?.series?.length || !currAq) return [];
    const currPrefix = currAq.time.slice(0, 13);
    if (timeRange === 'forecast_48h') {
      const future = aq.series.filter((p) => p.time > currPrefix);
      return future.slice(0, aq.nativeTimeStep === '3h' ? 16 : 48);
    }
    const pastAndNow = aq.series.filter((p) => p.time <= currPrefix);
    const count =
      timeRange === '24h'
        ? aq.nativeTimeStep === '3h'
          ? 8
          : 24
        : timeRange === '72h'
          ? aq.nativeTimeStep === '3h'
            ? 24
            : 72
          : pastAndNow.length;
    return pastAndNow.slice(-count).reverse();
  }, [aq, currAq, timeRange]);

  const activePollutantMeta = POLLUTANT_INFO[selectedPollutant] ?? POLLUTANT_INFO.pm2_5;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        {/* Top Header + Controls */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 2 · लाइव वायु गुणवत्ता डैशबोर्ड'
                : 'PHASE 2 · LIVE AIR QUALITY DASHBOARD'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2] sm:text-3xl">
              {location.name}
              {location.admin1 ? `, ${location.admin1}` : ''}
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              {formatDateTimeIST(airQuality.validTime, location.timezone, language)} ·{' '}
              <span className="font-mono text-[#F2F5F2]">
                {formatProvenanceLabel(airQuality.provenance)}
              </span>{' '}
              · {formatFreshnessLabel(airQuality.freshness, airQuality.cacheAge)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Saved City Switcher */}
            {savedLocations.length > 0 && (
              <select
                aria-label="Switch saved city"
                value={location.id}
                onChange={(e) => {
                  const found = savedLocations.find((s) => s.id === Number(e.target.value));
                  if (found) onSelectLocation(found);
                }}
                className="rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-xs text-[#F2F5F2]"
              >
                {savedLocations.map((s) => (
                  <option key={`${s.id}-${s.name}`} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onOpenLocationPicker}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-xs text-[#F2F5F2] hover:border-[#36D6C5] whitespace-nowrap"
            >
              <MapPin className="h-3.5 w-3.5 text-[#36D6C5]" />
              Change City
            </button>

            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3FF5F] px-3.5 py-1.5 text-xs font-semibold text-[#080B0E] hover:opacity-90 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {strings.common.refresh}
            </button>
          </div>
        </div>

        {/* Standard & Mode Bar + India AQI Honest Policy */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#89949A]">
            {location.country_code === 'IN' ? (
              <>
                <span className="text-[#FFB547]">{strings.common.cpcbNotAvailable}</span> Showing{' '}
                <span className="text-[#F2F5F2]">
                  {standard === 'us_aqi'
                    ? 'US AQI (modelled estimate)'
                    : 'European AQI (modelled estimate)'}
                </span>
                .
              </>
            ) : (
              <span>Showing modelled estimate from Copernicus CAMS.</span>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-[#89949A]">{strings.common.otherStandards}:</span>
            <div
              role="group"
              aria-label="AQI Standard"
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#080B0E] p-1"
            >
              <button
                type="button"
                onClick={() => onChangeStandard('us_aqi')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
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
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  standard === 'european_aqi'
                    ? 'bg-[#A3FF5F] text-[#080B0E]'
                    : 'text-[#89949A] hover:text-[#F2F5F2]'
                }`}
              >
                European AQI
              </button>
            </div>
          </div>
        </div>

        {airQuality.status !== 'success' ? (
          <div className="mt-6">
            <DataStatePanel
              status={airQuality.status}
              message={airQuality.error?.message ?? 'Loading air quality data...'}
              onRetry={onRefresh}
              onUseDemo={() => onChangeMode('demo')}
            />
          </div>
        ) : (
          <>
            {/* Main Hero Summary Cards: AQI + Dominant Pollutant + Weather */}
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
                <p className="text-xs text-[#89949A]">
                  {standard === 'us_aqi' ? 'US AQI (Modelled Estimate)' : 'European AQI (Modelled)'}
                </p>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="font-mono text-4xl font-bold tabular-nums text-[#F2F5F2]">
                    {activeAqiVal !== null && activeAqiVal !== undefined
                      ? Math.round(activeAqiVal)
                      : '—'}
                  </span>
                  {category && (
                    <span
                      className="inline-flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: category.color }}
                    >
                      <AqiCategoryIcon iconKey={category.iconKey} className="h-4 w-4" />
                      {category.label}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                  {category?.implication ?? 'Category unavailable.'}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
                <p className="text-xs text-[#89949A]">Dominant Pollutant & UV</p>
                <p className="mt-3 font-mono text-2xl font-bold text-[#36D6C5]">
                  {dominant ? dominant.label : '—'}
                  {dominant?.subIndex !== null && dominant?.subIndex !== undefined && (
                    <span className="ml-2 text-sm font-normal text-[#89949A]">
                      (sub-index {dominant.subIndex})
                    </span>
                  )}
                </p>
                <dl className="mt-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">UV Index (Model)</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {currAq?.uv_index !== null && currAq?.uv_index !== undefined
                        ? currAq.uv_index.toFixed(1)
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Aerosol Optical Depth</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {currAq?.aerosol_optical_depth !== null &&
                      currAq?.aerosol_optical_depth !== undefined
                        ? currAq.aerosol_optical_depth.toFixed(2)
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5">
                <p className="text-xs text-[#89949A]">Weather Context</p>
                <div className="mt-3 flex items-baseline gap-2">
                  <Thermometer className="h-4 w-4 text-[#A3FF5F]" aria-hidden="true" />
                  <span className="font-mono text-2xl font-bold tabular-nums text-[#F2F5F2]">
                    {formatTemperature(currWx?.temperature_2m, temperatureUnit)}
                  </span>
                  <span className="text-xs text-[#89949A]">
                    Feels {formatTemperature(currWx?.apparent_temperature, temperatureUnit)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[#89949A]">
                    <Droplets className="h-3.5 w-3.5 text-[#36D6C5]" />
                    <span className="font-mono tabular-nums text-[#F2F5F2]">
                      {currWx?.relative_humidity_2m ?? '—'}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#89949A]">
                    <Wind className="h-3.5 w-3.5 text-[#36D6C5]" />
                    <span className="font-mono tabular-nums text-[#F2F5F2]">
                      {formatWindSpeed(currWx?.wind_speed_10m, distanceUnit)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[#89949A]">
                  {describeWeatherCode(currWx?.weather_code, language)} · Rain:{' '}
                  <span className="font-mono tabular-nums text-[#F2F5F2]">
                    {currWx?.precipitation ?? 0} mm
                  </span>
                </p>
              </div>
            </div>

            {/* Interactive Pollutant Cards (only non-null returned pollutants) */}
            <div className="mt-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F2F5F2]">
                  Returned Atmospheric Pollutants (Click any card to inspect)
                </h3>
                <span className="font-mono text-[11px] text-[#89949A]">
                  Grid: {aq?.modelResolution} · Native Step: {aq?.nativeTimeStep}
                </span>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {availablePollutants.map((p) => {
                  const selected = selectedPollutant === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setSelectedPollutant(p.key)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[#A3FF5F] bg-[#080B0E]'
                          : 'border-white/10 bg-[#080B0E] hover:border-[#36D6C5]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F2F5F2]">{p.label}</span>
                        {p.subIndex !== null && p.subIndex !== undefined && (
                          <span className="font-mono text-[11px] text-[#36D6C5]">
                            idx {Math.round(p.subIndex)}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="font-mono text-2xl font-bold tabular-nums text-[#F2F5F2]">
                          {p.value.toFixed(1)}
                        </span>
                        <span className="font-mono text-xs text-[#89949A]">{p.unit}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Pollutant Info + Detailed Native Readings Table */}
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#36D6C5]">
                  <Info className="h-4 w-4" aria-hidden="true" />
                  POLLUTANT INSPECTOR · {activePollutantMeta.symbol}
                </div>
                <h4 className="mt-2 text-base font-bold text-[#F2F5F2]">
                  {activePollutantMeta.name}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-[#89949A]">
                  {activePollutantMeta.summary}
                </p>
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div>
                    <span className="font-semibold text-[#F2F5F2]">Common Indian Sources: </span>
                    <span className="text-[#89949A]">{activePollutantMeta.indianSources}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#F2F5F2]">Reference Guidelines: </span>
                    <span className="font-mono text-[#A3FF5F]">
                      {activePollutantMeta.who24hGuideline}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-[#F2F5F2]">
                    Native {aq?.nativeTimeStep} Readings ({activePollutantMeta.symbol} & AQI)
                  </h4>
                  <div className="flex items-center gap-1 rounded-lg border border-white/10 p-0.5 text-[11px]">
                    {(
                      [
                        ['24h', 'Last 24h'],
                        ['72h', '72h'],
                        ['7d', '7d'],
                        ['forecast_48h', 'Next 48h'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTimeRange(id)}
                        className={`rounded px-2 py-1 whitespace-nowrap ${
                          timeRange === id
                            ? 'bg-[#36D6C5] font-semibold text-[#080B0E]'
                            : 'text-[#89949A] hover:text-[#F2F5F2]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#080B0E] text-[11px] text-[#89949A]">
                      <tr className="border-b border-white/10">
                        <th className="py-2 pr-3 font-medium">Timestamp ({location.timezone})</th>
                        <th className="py-2 pr-3 text-right font-medium">
                          {activePollutantMeta.symbol} ({activePollutantMeta.unit})
                        </th>
                        <th className="py-2 pr-3 text-right font-medium">US AQI</th>
                        <th className="py-2 text-right font-medium">EAQI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {detailedReadings.map((pt) => {
                        const val = pt[selectedPollutant];
                        return (
                          <tr key={pt.time} className="hover:bg-white/[0.02]">
                            <td className="py-2 pr-3 text-[#F2F5F2]">
                              {formatDateTimeIST(pt.time, location.timezone, language)}
                            </td>
                            <td className="py-2 pr-3 text-right text-[#A3FF5F]">
                              {val !== null && val !== undefined ? val.toFixed(1) : '—'}
                            </td>
                            <td className="py-2 pr-3 text-right text-[#F2F5F2]">
                              {pt.us_aqi !== null ? Math.round(pt.us_aqi) : '—'}
                            </td>
                            <td className="py-2 text-right text-[#89949A]">
                              {pt.european_aqi !== null ? Math.round(pt.european_aqi) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-[#89949A]">
              <span>Source: {airQuality.source}</span>
              <span>Last fetched: {formatDateTimeIST(airQuality.fetchedAt, 'Asia/Kolkata', language)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
