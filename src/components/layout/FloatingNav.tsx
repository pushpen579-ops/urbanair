import { LocateFixed, MapPin, Menu, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { searchCities, type DataMode } from '../../services/api';
import { getStrings } from '../../shared/i18n';
import { INDIA_VERIFIED_PRESETS, isWithinIndiaBounds } from '../../shared/indiaStates';
import { MODULE_DEFINITIONS } from '../../shared/routes';
import type { GeocodeLocation, ModuleId } from '../../shared/types';
import type { AppLanguage } from '../../shared/units';

export interface NavSectionItem {
  id: ModuleId;
  label: string;
}

export const NAV_ITEMS: readonly NavSectionItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'live-aqi', label: 'Live AQI' },
  { id: 'explore-map', label: 'Explore Map' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'ai-assistant', label: 'AI Assistant' },
  { id: 'companion', label: 'Insights' },
] as const;

interface FloatingNavProps {
  activeModule: ModuleId;
  activeSection: string;
  location: GeocodeLocation;
  mode: DataMode;
  language: AppLanguage;
  indiaOnlyRestriction: boolean;
  geolocationPreference: 'ask' | 'disabled';
  onNavigateModule: (id: ModuleId) => void;
  onSelectLocation: (loc: GeocodeLocation) => void;
}

export function FloatingNav({
  activeModule,
  activeSection,
  location,
  mode,
  language,
  indiaOnlyRestriction,
  geolocationPreference,
  onNavigateModule,
  onSelectLocation,
}: FloatingNavProps) {
  const strings = getStrings(language);
  const [compact, setCompact] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [geoConsentOpen, setGeoConsentOpen] = useState(false);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<GeocodeLocation[]>([]);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLabels: Record<ModuleId, string> = {
    home: strings.nav.home,
    foundation: strings.nav.foundation,
    locations: strings.nav.locations,
    'live-aqi': strings.nav.liveAqi,
    'explore-map': strings.nav.exploreMap,
    forecast: strings.nav.forecast,
    'ai-assistant': strings.nav.aiAssistant,
    companion: strings.nav.companion,
    awareness: strings.nav.awareness,
    settings: strings.nav.settings,
  };

  async function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError('Enter at least 2 characters to search.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const envelope = await searchCities(trimmed, mode, {
        countryCode: indiaOnlyRestriction ? 'IN' : 'ALL',
        language,
      });
      if (envelope.status === 'error') {
        setSearchError(envelope.error?.message ?? 'Search failed.');
        setResults([]);
      } else {
        setResults(envelope.data ?? []);
        if (!envelope.data?.length) {
          setSearchError(
            indiaOnlyRestriction
              ? 'No matching Indian cities found.'
              : 'No matching cities found.',
          );
        }
      }
    } catch {
      setSearchError('Unable to reach geocoding service.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  function handleRequestGeolocation() {
    if (geolocationPreference === 'disabled') {
      setGeoStatus('Geolocation is disabled in Settings > Privacy.');
      return;
    }
    if (!('geolocation' in navigator)) {
      setGeoStatus('Geolocation is not supported by this browser.');
      return;
    }
    setGeoStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const roundedLat = Number(pos.coords.latitude.toFixed(2));
        const roundedLon = Number(pos.coords.longitude.toFixed(2));
        if (indiaOnlyRestriction && !isWithinIndiaBounds(roundedLat, roundedLon)) {
          setGeoStatus(
            `Detected coordinates (${roundedLat}°, ${roundedLon}°) fall outside India. Keeping ${location.name}.`,
          );
          return;
        }
        const tz = indiaOnlyRestriction
          ? 'Asia/Kolkata'
          : Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
        onSelectLocation({
          id: Math.round((roundedLat + 90) * 10000 + (roundedLon + 180) * 100),
          name: language === 'hi' ? 'वर्तमान स्थान' : 'Current Area',
          latitude: roundedLat,
          longitude: roundedLon,
          country_code: indiaOnlyRestriction ? 'IN' : '',
          country: indiaOnlyRestriction ? 'India' : 'Browser Geolocation (2-decimal rounded)',
          timezone: tz,
        });
        setGeoStatus(null);
        setGeoConsentOpen(false);
        setCityModalOpen(false);
      },
      (err) => {
        setGeoStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was declined. You can search by city name instead.'
            : 'Unable to determine browser location.',
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  return (
    <>
      <header
        className={`fixed top-0 right-0 left-0 z-40 transition-all duration-200 ${
          compact ? 'px-3 pt-2 sm:px-6' : 'px-4 pt-4 sm:px-8'
        }`}
      >
        <div
          className={`mx-auto flex max-w-6xl items-center justify-between gap-8 rounded-xl border border-white/10 bg-[#080B0E]/90 px-4 transition-all duration-200 sm:px-6 ${
            compact ? 'h-12' : 'h-14'
          }`}
        >
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateModule('home');
            }}
            className="font-display text-base font-bold tracking-[0.12em] text-[#F2F5F2] whitespace-nowrap shrink-0"
          >
            URBAN AIR
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                activeModule === 'home'
                  ? activeSection === item.id || (item.id === 'companion' && activeSection === 'insights')
                  : activeModule === item.id;
              const def = MODULE_DEFINITIONS.find((m) => m.id === item.id);
              return (
                <a
                  key={item.id}
                  href={def?.path ?? '/'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateModule(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`border-b-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#A3FF5F] text-[#F2F5F2]'
                      : 'border-transparent text-[#89949A] hover:text-[#F2F5F2]'
                  }`}
                >
                  {navLabels[item.id]}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (City Selector) + Mobile menu trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCityModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#10171B] px-3 py-1.5 text-xs font-medium text-[#F2F5F2] transition-colors hover:border-[#36D6C5]/50 whitespace-nowrap shrink-0"
            >
              <MapPin className="h-3.5 w-3.5 text-[#36D6C5]" aria-hidden="true" />
              <span className="max-w-[120px] truncate">{location.name}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#F2F5F2] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Mobile Navigation Drawer (All Phases 0–8 reachable) */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex justify-end bg-black/75 lg:hidden"
        >
          <div className="flex h-full w-76 flex-col overflow-y-auto border-l border-white/10 bg-[#080B0E] p-6">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold tracking-[0.12em] text-[#F2F5F2]">
                URBAN AIR
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg border border-white/10 p-2 text-[#89949A] hover:text-[#F2F5F2]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-1.5">
              {MODULE_DEFINITIONS.map((item) => {
                const active = activeModule === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileDrawerOpen(false);
                      onNavigateModule(item.id);
                    }}
                    className={`rounded-lg px-3 py-2.5 text-xs font-medium ${
                      active
                        ? 'bg-[#10171B] text-[#A3FF5F]'
                        : 'text-[#89949A] hover:bg-[#10171B] hover:text-[#F2F5F2]'
                    }`}
                  >
                    {language === 'hi' ? item.titleHi : item.titleEn}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Searchable India City Selector & Explicit Geolocation Consent Modal */}
      {cityModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="city-selector-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#10171B] p-6">
            <div className="flex items-center justify-between">
              <h2 id="city-selector-title" className="text-lg font-semibold text-[#F2F5F2]">
                Select Monitoring Location
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCityModalOpen(false);
                  setGeoConsentOpen(false);
                }}
                aria-label="Close location selector"
                className="rounded-lg border border-white/10 p-1.5 text-[#89949A] hover:text-[#F2F5F2]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
              <label htmlFor="city-search-input" className="sr-only">
                Search city name
              </label>
              <input
                id="city-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  indiaOnlyRestriction
                    ? 'Search Indian city (e.g. Jaipur, दिल्ली, Chennai)...'
                    : 'Search city...'
                }
                className="flex-1 rounded-lg border border-white/15 bg-[#080B0E] px-3.5 py-2 text-sm text-[#F2F5F2] placeholder:text-[#89949A]"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3FF5F] px-4 py-2 text-xs font-semibold text-[#080B0E] disabled:opacity-60 whitespace-nowrap"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>

            {/* Verified India quick presets */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#89949A]">India presets:</span>
              {(['jaipur', 'delhi', 'chennai', 'tawang'] as const).map((presetKey) => {
                const preset = INDIA_VERIFIED_PRESETS[presetKey];
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => {
                      onSelectLocation(preset);
                      setCityModalOpen(false);
                    }}
                    className="rounded border border-white/15 px-2.5 py-1 text-[#F2F5F2] hover:border-[#36D6C5]"
                  >
                    {preset.name}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setCityModalOpen(false);
                  onNavigateModule('locations');
                }}
                className="text-[#36D6C5] hover:underline"
              >
                All 28 States & 8 UTs →
              </button>
            </div>

            {/* Geolocation consent flow */}
            <div className="mt-4 border-t border-white/10 pt-4">
              {!geoConsentOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setGeoStatus(null);
                    setGeoConsentOpen(true);
                  }}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#36D6C5] hover:underline"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  Use browser geolocation (consent required)
                </button>
              ) : (
                <div className="rounded-lg border border-[#36D6C5]/30 bg-[#080B0E] p-3.5 text-xs">
                  <p className="font-medium text-[#F2F5F2]">Location Privacy Notice</p>
                  <p className="mt-1 leading-relaxed text-[#89949A]">
                    Your approximate coordinates are rounded to 2 decimal places (~1.1 km) before
                    server transmission and are never stored on the server.
                  </p>
                  {geoStatus && <p className="mt-2 text-[#FFB547]">{geoStatus}</p>}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={handleRequestGeolocation}
                      className="rounded bg-[#36D6C5] px-3 py-1.5 font-semibold text-[#080B0E]"
                    >
                      Allow Approximate Location
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeoConsentOpen(false)}
                      className="rounded border border-white/15 px-3 py-1.5 text-[#89949A] hover:text-[#F2F5F2]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {searchError && (
              <p role="alert" className="mt-4 text-xs text-[#FFB547]">
                {searchError}
              </p>
            )}

            {results.length > 0 && (
              <ul className="mt-4 max-h-56 space-y-1.5 overflow-y-auto">
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          indiaOnlyRestriction &&
                          item.country_code &&
                          item.country_code !== 'IN' &&
                          !isWithinIndiaBounds(item.latitude, item.longitude)
                        ) {
                          setSearchError(
                            'Outside India bounds. Disable India-only lock in Settings to pick global cities.',
                          );
                          return;
                        }
                        onSelectLocation(item);
                        setCityModalOpen(false);
                      }}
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
                        {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}
