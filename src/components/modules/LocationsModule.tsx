import { Bookmark, Check, LocateFixed, MapPin, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { searchCities, type DataMode } from '../../services/api';
import {
  INDIA_STATES_AND_UTS,
  INDIA_VERIFIED_PRESETS,
  isWithinIndiaBounds,
} from '../../shared/indiaStates';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  NormalizedAirQualityData,
  StationSummary,
} from '../../shared/types';
import type { AppLanguage } from '../../shared/units';
import { PollutionMap } from '../map/PollutionMap';

interface LocationsModuleProps {
  location: GeocodeLocation;
  savedLocations: GeocodeLocation[];
  mode: DataMode;
  language: AppLanguage;
  indiaOnlyRestriction: boolean;
  geolocationPreference: 'ask' | 'disabled';
  standard: AqiStandard;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  stations: ApiEnvelope<StationSummary[]>;
  onSelectLocation: (loc: GeocodeLocation) => void;
  onSaveLocation: (loc: GeocodeLocation) => void;
  onRemoveSavedLocation: (id: number) => void;
  onOpenFullMap: () => void;
}

export function LocationsModule({
  location,
  savedLocations,
  mode,
  language,
  indiaOnlyRestriction,
  geolocationPreference,
  standard,
  airQuality,
  stations,
  onSelectLocation,
  onSaveLocation,
  onRemoveSavedLocation,
  onOpenFullMap,
}: LocationsModuleProps) {
  const [selectedStateCode, setSelectedStateCode] = useState<string>('RJ');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<GeocodeLocation[]>([]);
  const [geoConsentOpen, setGeoConsentOpen] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  async function runCitySearch(searchTerm: string) {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setSearchError(
        language === 'hi'
          ? 'खोजने के लिए कम से कम 2 अक्षर दर्ज करें।'
          : 'Enter at least 2 characters to search.',
      );
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const env = await searchCities(trimmed, mode, {
        countryCode: indiaOnlyRestriction ? 'IN' : 'ALL',
        language,
      });
      if (env.status === 'error') {
        setSearchError(env.error?.message ?? 'Search failed.');
        setResults([]);
      } else {
        const list = env.data ?? [];
        setResults(list);
        if (!list.length) {
          setSearchError(
            indiaOnlyRestriction
              ? 'No matching Indian cities found for this query.'
              : 'No matching cities found.',
          );
        }
      }
    } catch {
      setSearchError('Unable to reach geocoding service right now.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  function handleSelectState(code: string) {
    setSelectedStateCode(code);
    const st = INDIA_STATES_AND_UTS.find((s) => s.code === code);
    if (st) {
      setQuery(st.defaultSearchCity);
      void runCitySearch(st.defaultSearchCity);
    }
  }

  function handleSelectCandidate(item: GeocodeLocation) {
    if (
      indiaOnlyRestriction &&
      item.country_code &&
      item.country_code !== 'IN' &&
      !isWithinIndiaBounds(item.latitude, item.longitude)
    ) {
      setSearchError(
        'Selected location falls outside India. Keeping your last valid Indian location.',
      );
      return;
    }
    setSearchError(null);
    onSelectLocation(item);
  }

  function handleRequestGeolocation() {
    if (geolocationPreference === 'disabled') {
      setGeoStatus(
        'Browser geolocation is currently disabled in Settings > Privacy. Enable "Ask before use" to request location.',
      );
      return;
    }
    if (!('geolocation' in navigator)) {
      setGeoStatus('Geolocation is not supported by this browser.');
      return;
    }

    setGeoStatus('Requesting approximate browser location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const roundedLat = Number(pos.coords.latitude.toFixed(2));
        const roundedLon = Number(pos.coords.longitude.toFixed(2));
        if (indiaOnlyRestriction && !isWithinIndiaBounds(roundedLat, roundedLon)) {
          setGeoStatus(
            `Detected coordinates (${roundedLat}°, ${roundedLon}°) fall outside India. Keeping your last valid Indian location (${location.name}).`,
          );
          return;
        }
        onSelectLocation({
          id: Math.round((roundedLat + 90) * 10000 + (roundedLon + 180) * 100),
          name: language === 'hi' ? 'वर्तमान स्थान' : 'Current Indian Area',
          latitude: roundedLat,
          longitude: roundedLon,
          country_code: 'IN',
          country: 'India',
          admin1: 'Browser Geolocation (2-decimal rounded)',
          timezone: 'Asia/Kolkata',
        });
        setGeoStatus(null);
        setGeoConsentOpen(false);
      },
      (err) => {
        setGeoStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission declined. Search by state or city name instead.'
            : 'Unable to determine browser location.',
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  const isSaved = savedLocations.some((s) => s.id === location.id);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 1 · भारत कॉन्फ़िगरेशन और स्थान प्रबंधन'
                : 'PHASE 1 · INDIA CONFIGURATION & LOCATION MANAGEMENT'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {language === 'hi'
                ? 'भारतीय राज्य, शहर खोज और सहेजे गए स्थान'
                : 'Indian States, City Search & Saved Locations'}
            </h2>
            <p className="mt-1 text-sm text-[#89949A]">
              Default: India · Jaipur (when unset) · IST (UTC+05:30) · °C · km · DD/MM/YYYY
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSaveLocation(location)}
              disabled={isSaved}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                isSaved
                  ? 'border border-[#A3FF5F]/40 bg-[#A3FF5F]/10 text-[#A3FF5F]'
                  : 'bg-[#A3FF5F] text-[#080B0E] hover:opacity-90'
              }`}
            >
              {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {isSaved ? 'Saved' : 'Save Current City'}
            </button>
            <button
              type="button"
              onClick={onOpenFullMap}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080B0E] px-3.5 py-2 text-xs font-medium text-[#36D6C5] hover:border-[#36D6C5] whitespace-nowrap"
            >
              <MapPin className="h-3.5 w-3.5" />
              View on Full Pollution Map
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left column: State selector, search, geolocation, saved locations */}
          <div className="space-y-5 lg:col-span-7">
            {/* State/UT Selector + City Search */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="indian-state-select"
                  className="block text-xs font-medium text-[#89949A]"
                >
                  Indian State / Union Territory (28 + 8)
                </label>
                <select
                  id="indian-state-select"
                  value={selectedStateCode}
                  onChange={(e) => handleSelectState(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#080B0E] px-3 py-2 text-xs text-[#F2F5F2]"
                >
                  {INDIA_STATES_AND_UTS.map((st) => (
                    <option key={st.code} value={st.code}>
                      {language === 'hi' ? `${st.nameHi} (${st.nameEn})` : st.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runCitySearch(query);
                }}
              >
                <label
                  htmlFor="india-city-input"
                  className="block text-xs font-medium text-[#89949A]"
                >
                  Search Indian City (English / हिन्दी)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="india-city-input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Jaipur, दिल्ली, Chennai, Tawang..."
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#080B0E] px-3 py-2 text-xs text-[#F2F5F2] placeholder:text-[#89949A]"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#36D6C5] px-3.5 py-2 text-xs font-semibold text-[#080B0E] disabled:opacity-60 whitespace-nowrap"
                  >
                    <Search className="h-3.5 w-3.5" />
                    {searching ? '...' : 'Search'}
                  </button>
                </div>
              </form>
            </div>

            {/* Verified India Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#89949A]">Verified India presets:</span>
              {(['jaipur', 'delhi', 'chennai', 'tawang'] as const).map((key) => {
                const preset = INDIA_VERIFIED_PRESETS[key];
                const active = location.name === preset.name;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectLocation(preset)}
                    className={`rounded-md border px-2.5 py-1 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                        : 'border-white/15 bg-[#080B0E] text-[#F2F5F2] hover:border-[#36D6C5]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            {searchError && (
              <p role="alert" className="text-xs text-[#FFB547]">
                {searchError}
              </p>
            )}

            {/* Geocoding Results */}
            {results.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#89949A]">
                  Geocoding Results ({results.length})
                </p>
                <ul className="mt-2 max-h-52 space-y-1.5 overflow-y-auto">
                  {results.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCandidate(item)}
                        className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-[#080B0E] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#A3FF5F]/50"
                      >
                        <div>
                          <p className="font-medium text-[#F2F5F2]">
                            {item.name}
                            {item.admin1 ? `, ${item.admin1}` : ''}
                          </p>
                          <p className="text-[#89949A]">
                            {item.country || item.country_code} · {item.timezone}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-[#89949A]">
                          {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Explicit-Consent Browser Geolocation */}
            <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
              {!geoConsentOpen ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#F2F5F2]">
                      Use Current Device Location
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#89949A]">
                      Permission is never requested automatically. Coordinates are rounded to ~1.1 km.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGeoStatus(null);
                      setGeoConsentOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#36D6C5]/40 px-3 py-1.5 text-xs font-medium text-[#36D6C5] hover:bg-[#36D6C5]/10 whitespace-nowrap"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    Request Location
                  </button>
                </div>
              ) : (
                <div className="text-xs">
                  <p className="font-semibold text-[#F2F5F2]">Location Privacy Notice</p>
                  <p className="mt-1 leading-relaxed text-[#89949A]">
                    Coordinates are rounded to 2 decimal places before querying Open-Meteo / OpenAQ.
                    {indiaOnlyRestriction
                      ? ' Locations outside India are rejected while keeping your last valid Indian city.'
                      : ''}
                  </p>
                  {geoStatus && <p className="mt-2 text-[#FFB547]">{geoStatus}</p>}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={handleRequestGeolocation}
                      className="rounded-lg bg-[#36D6C5] px-3 py-1.5 font-semibold text-[#080B0E]"
                    >
                      Allow Approximate Location
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeoConsentOpen(false)}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-[#89949A] hover:text-[#F2F5F2]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Saved Preferred Locations */}
            <div>
              <p className="text-xs font-medium text-[#89949A]">
                Saved Preferred Locations ({savedLocations.length}/5 in local browser storage)
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {savedLocations.map((saved) => {
                  const active =
                    saved.id === location.id ||
                    (saved.latitude === Number(location.latitude.toFixed(2)) &&
                      saved.longitude === Number(location.longitude.toFixed(2)));
                  return (
                    <div
                      key={`${saved.id}-${saved.name}`}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        active
                          ? 'border-[#A3FF5F]/60 bg-[#080B0E]'
                          : 'border-white/10 bg-[#080B0E]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectLocation(saved)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-semibold text-[#F2F5F2]">{saved.name}</p>
                        <p className="truncate font-mono text-[11px] tabular-nums text-[#89949A]">
                          {saved.admin1 ? `${saved.admin1} · ` : ''}
                          {saved.latitude.toFixed(2)}°, {saved.longitude.toFixed(2)}°
                        </p>
                      </button>
                      {savedLocations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveSavedLocation(saved.id)}
                          aria-label={`Remove ${saved.name} from saved locations`}
                          className="ml-2 rounded p-1 text-[#89949A] hover:text-[#FF5252]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Mini India Map Preview */}
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-medium text-[#89949A]">
              Selected Location Preview ({location.name})
            </p>
            <PollutionMap
              location={location}
              standard={standard}
              airQuality={airQuality}
              stations={stations}
              layers={{
                indiaBoundary: true,
                modelGrid: true,
                stations: true,
                basemapTiles: false,
              }}
              compact
            />
            <div className="rounded-xl border border-white/10 bg-[#080B0E] p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#89949A]">Active Location</span>
                <span className="font-semibold text-[#F2F5F2]">
                  {location.name}
                  {location.admin1 ? `, ${location.admin1}` : ''}
                </span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-[#89949A]">Timezone</span>
                <span className="font-mono text-[#F2F5F2]">{location.timezone}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
