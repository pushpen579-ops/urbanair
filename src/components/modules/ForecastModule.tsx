import { AlertCircle, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DataMode } from '../../services/api';
import { POLLUTANT_INFO, type PollutantInfo } from '../../shared/aqi';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
} from '../../shared/types';
import {
  formatDateDDMMYYYY,
  formatTimeIST,
  type AppLanguage,
  type DistanceUnit,
  type TemperatureUnit,
} from '../../shared/units';
import { DataStatePanel } from '../common/StatusComponents';

interface ForecastModuleProps {
  location: GeocodeLocation;
  standard: AqiStandard;
  language: AppLanguage;
  temperatureUnit: TemperatureUnit;
  distanceUnit: DistanceUnit;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  onChangeMode: (mode: DataMode) => void;
  onRefresh: () => void;
}

type ChartView = 'aqi' | 'particulates' | 'pollutants' | 'weather';
type DateRangeOption = 'next_24h' | 'next_48h' | 'forecast_all' | 'past_48h_plus' | 'all_7d_5d';
type WeatherMetricOption = 'temperature' | 'wind' | 'humidity';

export function ForecastModule({
  location,
  standard,
  language,
  temperatureUnit,
  distanceUnit,
  airQuality,
  weather,
  onChangeMode,
  onRefresh,
}: ForecastModuleProps) {
  const [chartView, setChartView] = useState<ChartView>('aqi');
  const [dateRange, setDateRange] = useState<DateRangeOption>('past_48h_plus');
  const [primaryPollutant, setPrimaryPollutant] = useState<PollutantInfo['key']>('pm2_5');
  const [secondaryPollutant, setSecondaryPollutant] = useState<PollutantInfo['key']>('ozone');
  const [weatherMetric, setWeatherMetric] = useState<WeatherMetricOption>('temperature');

  const aq = airQuality.data;
  const wx = weather.data;
  const currPrefix = aq?.current?.time.slice(0, 13) ?? '';

  const chartData = useMemo(() => {
    if (!aq?.series?.length) return [];
    const wxMap = new Map(wx?.series.map((w) => [w.time.slice(0, 13), w]) ?? []);

    const nowIdx = currPrefix
      ? aq.series.findIndex((p) => p.time.slice(0, 13) >= currPrefix)
      : -1;
    const anchorIdx = nowIdx >= 0 ? nowIdx : Math.floor(aq.series.length / 2);
    const stepsPerDay = aq.nativeTimeStep === '3h' ? 8 : 24;

    let start = 0;
    let end = aq.series.length;

    if (dateRange === 'next_24h') {
      start = anchorIdx;
      end = Math.min(aq.series.length, anchorIdx + stepsPerDay);
    } else if (dateRange === 'next_48h') {
      start = anchorIdx;
      end = Math.min(aq.series.length, anchorIdx + stepsPerDay * 2);
    } else if (dateRange === 'forecast_all') {
      start = anchorIdx;
      end = aq.series.length;
    } else if (dateRange === 'past_48h_plus') {
      start = Math.max(0, anchorIdx - stepsPerDay * 2);
      end = aq.series.length;
    }

    return aq.series.slice(start, end).map((pt) => {
      const w = wxMap.get(pt.time.slice(0, 13));
      const tempC = w?.temperature_2m ?? null;
      const tempConverted =
        tempC !== null ? (temperatureUnit === 'F' ? Number(((tempC * 9) / 5 + 32).toFixed(1)) : tempC) : null;
      const windKmh = w?.wind_speed_10m ?? null;
      const windConverted =
        windKmh !== null
          ? Number((distanceUnit === 'mi' ? windKmh * 0.621371 : windKmh).toFixed(1))
          : null;

      return {
        time: pt.time,
        shortLabel: `${formatDateDDMMYYYY(pt.time, location.timezone, language).slice(0, 5)} ${formatTimeIST(pt.time, location.timezone, language).slice(0, 5)}`,
        provenance: pt.time.slice(0, 13) <= currPrefix ? 'Model Historical' : 'Model Forecast',
        aqi: standard === 'us_aqi' ? pt.us_aqi : pt.european_aqi,
        pm2_5: pt.pm2_5,
        pm10: pt.pm10,
        primaryVal: pt[primaryPollutant] ?? null,
        secondaryVal: pt[secondaryPollutant] ?? null,
        temperature: tempConverted,
        wind: windConverted,
        humidity: w?.relative_humidity_2m ?? null,
      };
    });
  }, [
    aq,
    wx,
    currPrefix,
    dateRange,
    standard,
    primaryPollutant,
    secondaryPollutant,
    temperatureUnit,
    distanceUnit,
    location.timezone,
    language,
  ]);

  const nowPointLabel = useMemo(() => {
    const match = chartData.find((d) => d.time.slice(0, 13) >= currPrefix);
    return match?.shortLabel;
  }, [chartData, currPrefix]);

  const periodStats = useMemo(() => {
    if (!aq?.series?.length) return null;
    const pastPoints = aq.series
      .filter((p) => p.time.slice(0, 13) < currPrefix)
      .map((p) => (standard === 'us_aqi' ? p.us_aqi : p.european_aqi))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

    const futurePoints = aq.series
      .filter((p) => p.time.slice(0, 13) >= currPrefix)
      .map((p) => (standard === 'us_aqi' ? p.us_aqi : p.european_aqi))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

    const past24Count = aq.nativeTimeStep === '3h' ? 8 : 24;
    const past24Slice = pastPoints.slice(-past24Count);

    const avg = (arr: number[]) =>
      arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : null;

    return {
      past24Avg: avg(past24Slice),
      past7dAvg: avg(pastPoints),
      forecastPeak: futurePoints.length ? Math.round(Math.max(...futurePoints)) : null,
      forecastLow: futurePoints.length ? Math.round(Math.min(...futurePoints)) : null,
    };
  }, [aq, currPrefix, standard]);

  const weatherSeriesLabel =
    weatherMetric === 'temperature'
      ? `Temperature (°${temperatureUnit})`
      : weatherMetric === 'wind'
        ? `Wind Speed (${distanceUnit === 'mi' ? 'mph' : 'km/h'})`
        : 'Relative Humidity (%)';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#A3FF5F]">
              {language === 'hi'
                ? 'चरण 4 · पूर्वानुमान और पर्यावरणीय विश्लेषण'
                : 'PHASE 4 · FORECAST HORIZON & ENVIRONMENTAL ANALYTICS'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {location.name}: {aq?.nativeTimeStep ?? '3h'} Native Timeline & Correlations
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              Respecting native {aq?.modelResolution ?? '0.4°'} resolution · Never interpolating missing values
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#080B0E] p-1 text-xs">
            {(
              [
                ['aqi', 'AQI Horizon'],
                ['particulates', 'PM2.5 & PM10'],
                ['pollutants', 'Pollutant Comparison'],
                ['weather', 'Weather vs Air'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChartView(id)}
                className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
                  chartView === id
                    ? 'bg-[#A3FF5F] text-[#080B0E]'
                    : 'text-[#89949A] hover:text-[#F2F5F2]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {airQuality.status !== 'success' ? (
          <div className="mt-6">
            <DataStatePanel
              status={airQuality.status}
              message={airQuality.error?.message ?? 'Loading forecast data...'}
              onRetry={onRefresh}
              onUseDemo={() => onChangeMode('demo')}
            />
          </div>
        ) : (
          <>
            {/* Interactive Controls Row */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="forecast-range-select" className="text-[#89949A]">
                  Date Range:
                </label>
                <select
                  id="forecast-range-select"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as DateRangeOption)}
                  className="rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-xs text-[#F2F5F2]"
                >
                  <option value="next_24h">Next 24 Hours</option>
                  <option value="next_48h">Next 48 Hours</option>
                  <option value="forecast_all">Full Forecast Horizon (4–5 Days)</option>
                  <option value="past_48h_plus">Past 48h + Forecast</option>
                  <option value="all_7d_5d">Full 7-Day History + Forecast</option>
                </select>
              </div>

              {chartView === 'pollutants' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="primary-pollutant-select" className="text-[#89949A]">
                    Primary:
                  </label>
                  <select
                    id="primary-pollutant-select"
                    value={primaryPollutant}
                    onChange={(e) => setPrimaryPollutant(e.target.value as PollutantInfo['key'])}
                    className="rounded-lg border border-white/15 bg-[#080B0E] px-2.5 py-1.5 text-xs text-[#F2F5F2]"
                  >
                    {Object.values(POLLUTANT_INFO).map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.symbol}
                      </option>
                    ))}
                  </select>
                  <label htmlFor="secondary-pollutant-select" className="text-[#89949A]">
                    Compare:
                  </label>
                  <select
                    id="secondary-pollutant-select"
                    value={secondaryPollutant}
                    onChange={(e) =>
                      setSecondaryPollutant(e.target.value as PollutantInfo['key'])
                    }
                    className="rounded-lg border border-white/15 bg-[#080B0E] px-2.5 py-1.5 text-xs text-[#F2F5F2]"
                  >
                    {Object.values(POLLUTANT_INFO).map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.symbol}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {chartView === 'weather' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label htmlFor="weather-metric-select" className="text-[#89949A]">
                    Weather Factor:
                  </label>
                  <select
                    id="weather-metric-select"
                    value={weatherMetric}
                    onChange={(e) => setWeatherMetric(e.target.value as WeatherMetricOption)}
                    className="rounded-lg border border-white/15 bg-[#080B0E] px-2.5 py-1.5 text-xs text-[#F2F5F2]"
                  >
                    <option value="temperature">Temperature (°{temperatureUnit})</option>
                    <option value="wind">Wind Speed ({distanceUnit === 'mi' ? 'mph' : 'km/h'})</option>
                    <option value="humidity">Relative Humidity (%)</option>
                  </select>
                </div>
              )}
            </div>

            {/* Period Comparison Summary Cards */}
            {periodStats && (
              <div className="mt-5 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
                  <p className="text-[11px] text-[#89949A]">Past 24h Average</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F2F5F2]">
                    {periodStats.past24Avg ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
                  <p className="text-[11px] text-[#89949A]">7-Day Model Average</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#36D6C5]">
                    {periodStats.past7dAvg ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
                  <p className="text-[11px] text-[#89949A]">Forecast Peak</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#FFB547]">
                    {periodStats.forecastPeak ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
                  <p className="text-[11px] text-[#89949A]">Forecast Lowest</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#A3FF5F]">
                    {periodStats.forecastLow ?? '—'}
                  </p>
                </div>
              </div>
            )}

            {/* Chart Viewport */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#080B0E] p-4">
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartView === 'aqi' ? (
                    <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                      <XAxis dataKey="shortLabel" stroke="#89949A" tick={{ fontSize: 11 }} minTickGap={28} />
                      <YAxis stroke="#89949A" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#10171B',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F2F5F2',
                          fontSize: '12px',
                        }}
                      />
                      {nowPointLabel && (
                        <ReferenceLine x={nowPointLabel} stroke="#FFB547" strokeDasharray="4 4" label={{ value: 'Now', fill: '#FFB547', fontSize: 11 }} />
                      )}
                      <Area
                        type="monotone"
                        dataKey="aqi"
                        name={standard === 'us_aqi' ? 'US AQI' : 'European AQI'}
                        stroke="#A3FF5F"
                        fill="#A3FF5F"
                        fillOpacity={0.16}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  ) : chartView === 'particulates' ? (
                    <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                      <XAxis dataKey="shortLabel" stroke="#89949A" tick={{ fontSize: 11 }} minTickGap={28} />
                      <YAxis stroke="#89949A" tick={{ fontSize: 11 }} unit=" µg" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#10171B',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F2F5F2',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      {nowPointLabel && (
                        <ReferenceLine x={nowPointLabel} stroke="#FFB547" strokeDasharray="4 4" />
                      )}
                      <Line type="monotone" dataKey="pm2_5" name="PM2.5 (µg/m³)" stroke="#A3FF5F" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#36D6C5" strokeWidth={2} dot={false} />
                    </LineChart>
                  ) : chartView === 'pollutants' ? (
                    <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                      <XAxis dataKey="shortLabel" stroke="#89949A" tick={{ fontSize: 11 }} minTickGap={28} />
                      <YAxis stroke="#89949A" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#10171B',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F2F5F2',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      {nowPointLabel && (
                        <ReferenceLine x={nowPointLabel} stroke="#FFB547" strokeDasharray="4 4" />
                      )}
                      <Line
                        type="monotone"
                        dataKey="primaryVal"
                        name={`${POLLUTANT_INFO[primaryPollutant].symbol} (µg/m³)`}
                        stroke="#A3FF5F"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="secondaryVal"
                        name={`${POLLUTANT_INFO[secondaryPollutant].symbol} (µg/m³)`}
                        stroke="#36D6C5"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  ) : (
                    <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                      <XAxis dataKey="shortLabel" stroke="#89949A" tick={{ fontSize: 11 }} minTickGap={28} />
                      <YAxis yAxisId="left" stroke="#A3FF5F" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" stroke="#36D6C5" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#10171B',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F2F5F2',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      {nowPointLabel && (
                        <ReferenceLine yAxisId="left" x={nowPointLabel} stroke="#FFB547" strokeDasharray="4 4" />
                      )}
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="aqi"
                        name={standard === 'us_aqi' ? 'US AQI' : 'European AQI'}
                        stroke="#A3FF5F"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey={weatherMetric}
                        name={weatherSeriesLabel}
                        stroke="#36D6C5"
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Source & Forecast Limitations */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs text-[#89949A]">
              <p className="flex items-center gap-2 font-semibold text-[#F2F5F2]">
                <AlertCircle className="h-4 w-4 text-[#36D6C5]" />
                Source & Forecast Model Limitations ({aq?.datasetName})
              </p>
              <p className="mt-1.5 leading-relaxed">
                Data displays native {aq?.nativeTimeStep ?? '3h'} intervals from{' '}
                {airQuality.source} at {aq?.modelResolution ?? '0.4° (~45 km)'} grid resolution.
                Regional chemical transport forecasts smooth hyperlocal roadside or industrial spikes
                and should be interpreted alongside physical monitoring stations when available.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
