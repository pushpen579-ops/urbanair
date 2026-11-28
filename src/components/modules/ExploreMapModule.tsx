import { Layers, MapPin, Radio, Search } from 'lucide-react';
import { useState } from 'react';
import { searchCities, type DataMode } from '../../services/api';
import { classifyAqi, US_AQI_CATEGORIES } from '../../shared/aqi';
import { isWithinIndiaBounds } from '../../shared/indiaStates';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  StationSummary,
} from '../../shared/types';
import { formatDateTimeIST, type AppLanguage } from '../../shared/units';
import { formatFreshnessLabel } from '../common/StatusComponents';
import { PollutionMap, type MapLayerVisibility } from '../map/PollutionMap';

interface ExploreMapModuleProps {
  location: GeocodeLocation;
  standard: AqiStandard;
  mode: DataMode;
  language: AppLanguage;
  indiaOnlyRestriction: boolean;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  stations: ApiEnvelope<StationSummary[]>;
  onSelectLocation: (loc: GeocodeLocation) => void;
}

export function ExploreMapModule({
  location,
  standard,
  mode,
  language,
  indiaOnlyRestriction,
  airQuality,
  stations,
  onSelectLocation,
}: ExploreMapModuleProps) {
  const [layers, setLayers] = useState<MapLayerVisibility>({
    indiaBoundary: true,
    modelGrid: true,
    stations: true,
    basemapTiles: true,
  });
  const [selectedStation, setSelectedStation] = useState<StationSummary | null>(null);
  const [inspectTarget, setInspectTarget] = useState<'model' | 'station'>('model');

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<GeocodeLocation[]>([]);

  async function handleMapSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError('Enter at least 2 characters.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const env = await searchCities(trimmed, mode, {
        countryCode: indiaOnlyRestriction ? 'IN' : 'ALL',
        language,
      });
      const list = env.data ?? [];
      setResults(list);
      if (!list.length) {
        setSearchError('No matching Indian location found.');
      }
    } catch {
      setSearchError('Geocoding lookup failed.');
    } finally {
      setSearching(false);
    }
  }

  const aq = airQuality.data;
  const activeAqi =
    aq?.current === null || aq?.current === undefined
      ? null
      : standard === 'us_aqi'
        ? aq.current.us_aqi
        : aq.current.european_aqi;
  const category = classifyAqi(activeAqi, standard);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 3 · भौगोलिक प्रदूषण मानचित्र'
                : 'PHASE 3 · GEOGRAPHICAL POLLUTION MAP & STATIONS'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {language === 'hi'
                ? 'भारत वायु गुणवत्ता मानचित्र और मॉनिटरिंग स्टेशन'
                : 'Interactive Map of India: Model Grid vs. Physical Stations'}
            </h2>
            <p className="mt-1 text-sm text-[#89949A]">
              Pan, drag, zoom, search Indian locations, toggle spatial layers, and inspect verified monitoring stations without mixing modelled and physical data.
            </p>
          </div>

          <form onSubmit={handleMapSearch} className="flex w-full max-w-sm gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump map to Indian city..."
              aria-label="Search city on map"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#080B0E] px-3 py-2 text-xs text-[#F2F5F2] placeholder:text-[#89949A]"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1 rounded-lg bg-[#A3FF5F] px-3.5 py-2 text-xs font-semibold text-[#080B0E] whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5" />
              Locate
            </button>
          </form>
        </div>

        {searchError && (
          <p role="alert" className="mt-3 text-xs text-[#FFB547]">
            {searchError}
          </p>
        )}

        {results.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {results.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (
                    indiaOnlyRestriction &&
                    item.country_code &&
                    item.country_code !== 'IN' &&
                    !isWithinIndiaBounds(item.latitude, item.longitude)
                  ) {
                    setSearchError('Outside India bounds. Keeping last valid Indian location.');
                    return;
                  }
                  onSelectLocation(item);
                  setResults([]);
                  setSelectedStation(null);
                  setInspectTarget('model');
                }}
                className="rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-xs text-[#F2F5F2] hover:border-[#36D6C5]"
              >
                {item.name}
                {item.admin1 ? `, ${item.admin1}` : ''}
              </button>
            ))}
          </div>
        )}

        {/* Layer Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#89949A]">
              <Layers className="h-3.5 w-3.5 text-[#36D6C5]" />
              Map Layers:
            </span>
            {(
              [
                ['modelGrid', 'Modelled CAMS Grid Cell'],
                ['stations', 'OpenAQ Physical Stations'],
                ['indiaBoundary', 'India Outline & Graticule'],
                ['basemapTiles', 'Dark Basemap Tiles'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                aria-pressed={layers[key]}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
                  layers[key]
                    ? 'border-[#36D6C5] bg-[#36D6C5]/15 text-[#F2F5F2]'
                    : 'border-white/10 bg-[#080B0E] text-[#89949A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Interactive MapLibre Map */}
          <div className="space-y-4 lg:col-span-8">
            <PollutionMap
              location={location}
              standard={standard}
              airQuality={airQuality}
              stations={stations}
              layers={layers}
              onSelectModelCell={() => setInspectTarget('model')}
              onSelectStation={(st) => {
                setSelectedStation(st);
                setInspectTarget('station');
              }}
            />

            {/* Explicit Map Legend */}
            <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-2 text-[#F2F5F2]">
                    <span className="h-3 w-3 rounded-full bg-[#36D6C5]" />
                    Selected City Pin
                  </span>
                  <span className="inline-flex items-center gap-2 text-[#F2F5F2]">
                    <span className="h-3 w-3 border border-[#36D6C5] bg-[#36D6C5]/30" />
                    Modelled Grid Cell ({airQuality.resolution ?? '0.4°'})
                  </span>
                  <span className="inline-flex items-center gap-2 text-[#F2F5F2]">
                    <span className="h-3 w-3 rotate-45 bg-[#A3FF5F]" />
                    Verified Physical Station (OpenAQ v3)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#89949A]">
                  {US_AQI_CATEGORIES.slice(0, 5).map((band) => (
                    <span key={band.key} className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-xs"
                        style={{ backgroundColor: band.color }}
                      />
                      {band.rangeLabel}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Inspector Detail Panel */}
          <div className="space-y-4 lg:col-span-4">
            {inspectTarget === 'station' && selectedStation ? (
              <div className="rounded-xl border border-[#A3FF5F]/40 bg-[#080B0E] p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#A3FF5F]">
                    PHYSICAL MONITORING STATION
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectTarget('model')}
                    className="text-[#89949A] hover:text-[#F2F5F2]"
                  >
                    View Model Cell
                  </button>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#F2F5F2]">
                  {selectedStation.stationName}
                </h3>
                <p className="mt-1 text-[#89949A]">
                  {selectedStation.locality ?? 'Locality unspecified'} ·{' '}
                  {selectedStation.provider ?? 'OpenAQ v3'}
                </p>
                <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Coordinates</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {selectedStation.coordinates.latitude.toFixed(3)}°,{' '}
                      {selectedStation.coordinates.longitude.toFixed(3)}°
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Measurement Time</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {formatDateTimeIST(selectedStation.lastUpdated, 'Asia/Kolkata', language)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Freshness</dt>
                    <dd className="font-mono text-[#F2F5F2]">
                      {formatFreshnessLabel(stations.freshness, stations.cacheAge)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-white/10 pt-3">
                  <p className="font-semibold text-[#F2F5F2]">Sensors & Latest Values</p>
                  {selectedStation.latestReadings?.length ? (
                    <ul className="mt-2 space-y-1.5 font-mono tabular-nums">
                      {selectedStation.latestReadings.map((r) => (
                        <li
                          key={`${r.sensorId}-${r.parameter}`}
                          className="flex justify-between"
                        >
                          <span className="text-[#89949A]">{r.parameter.toUpperCase()}</span>
                          <span className="text-[#A3FF5F]">
                            {r.value !== null ? `${r.value.toFixed(1)} ${r.unit}` : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="mt-2 space-y-1">
                      {selectedStation.sensors.map((s) => (
                        <li key={s.sensorId} className="text-[#89949A]">
                          {s.parameter.toUpperCase()} ({s.unit}) — reading unavailable
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-[11px] text-[#89949A]">
                    Station AQI is intentionally excluded in v1 unless a verified CPCB NAQI pipeline is active.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
                <p className="font-semibold text-[#36D6C5]">MODELLED GRID CELL INSPECTOR</p>
                <h3 className="mt-2 text-base font-bold text-[#F2F5F2]">
                  {location.name}
                  {location.admin1 ? `, ${location.admin1}` : ''}
                </h3>
                <p className="mt-1 text-[#89949A]">
                  Modelled atmospheric grid cell ({airQuality.model ?? 'cams_global'} ·{' '}
                  {airQuality.resolution ?? '0.4°'}) — not a physical roadside sensor.
                </p>

                <dl className="mt-4 space-y-2 border-t border-white/10 pt-3">
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">
                      {standard === 'us_aqi' ? 'US AQI (Model)' : 'European AQI (Model)'}
                    </dt>
                    <dd
                      className="font-mono font-bold tabular-nums"
                      style={{ color: category?.color ?? '#F2F5F2' }}
                    >
                      {activeAqi !== null && activeAqi !== undefined
                        ? `${Math.round(activeAqi)} (${category?.label ?? ''})`
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">PM2.5 / PM10</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {aq?.current?.pm2_5?.toFixed(1) ?? '—'} /{' '}
                      {aq?.current?.pm10?.toFixed(1) ?? '—'} µg/m³
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Grid Center</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {aq ? `${aq.coordinates.modelLat.toFixed(2)}°, ${aq.coordinates.modelLon.toFixed(2)}°` : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#89949A]">Valid Time</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {formatDateTimeIST(airQuality.validTime, location.timezone, language)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Physical Stations Status List (Honest when empty or unconfigured) */}
            <div className="rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#F2F5F2]">
                <Radio className="h-4 w-4 text-[#A3FF5F]" />
                Physical Monitoring Stations (25 km radius)
              </div>

              {stations.status === 'success' && stations.data?.length ? (
                <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {stations.data.map((st) => (
                    <li key={st.stationId}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStation(st);
                          setInspectTarget('station');
                        }}
                        className={`flex w-full items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          selectedStation?.stationId === st.stationId
                            ? 'border-[#A3FF5F] bg-[#10171B]'
                            : 'border-white/10 hover:border-[#36D6C5]/50'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-[#F2F5F2]">{st.stationName}</p>
                          <p className="text-[11px] text-[#89949A]">
                            {st.sensors.map((s) => s.parameter.toUpperCase()).join(', ') || 'Sensors listed'}
                          </p>
                        </div>
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A3FF5F]" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3 rounded-lg border border-white/10 bg-[#10171B] p-3 text-[#89949A]">
                  <p className="font-medium text-[#FFB547]">No Verified Station Markers Loaded</p>
                  <p className="mt-1 leading-relaxed">
                    {stations.error?.message ??
                      'No OpenAQ v3 stations were returned within 25 km of this coordinate. Modelled grid telemetry remains active independently.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
