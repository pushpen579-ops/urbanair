import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  fetchAirQuality,
  fetchNearbyStations,
  fetchWeather,
  type DataMode,
} from './services/api';
import { classifyAqi, NEUTRAL_ATMOSPHERE } from './shared/aqi';
import { parseModuleFromPathname, getModuleById } from './shared/routes';
import {
  clearUserSettings,
  loadUserSettings,
  MAX_SAVED_LOCATIONS,
  roundLocationCoords,
  saveUserSettings,
  type UserSettings,
} from './shared/settings';
import type {
  ApiEnvelope,
  AqiStandard,
  GeocodeLocation,
  ModuleId,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from './shared/types';
import { DemoModeBanner } from './components/common/StatusComponents';
import { HeroSection } from './components/hero/HeroSection';
import { FloatingNav, NAV_ITEMS } from './components/layout/FloatingNav';
import { ModuleWorkspace } from './components/modules/ModuleWorkspace';
import { Phase1Sections } from './components/sections/Phase1Sections';

const UrbanCityCanvas = lazy(() => import('./components/hero/UrbanCityCanvas'));

function makeLoadingEnvelope<T>(
  dataType: ApiEnvelope<T>['dataType'],
  source: string,
  provenance: ApiEnvelope<T>['provenance'],
): ApiEnvelope<T> {
  return {
    data: null,
    source,
    fetchedAt: new Date().toISOString(),
    validTime: null,
    provenance,
    status: 'loading',
    freshness: 'fresh',
    dataType,
    model: null,
    resolution: null,
    nativeTimeStep: null,
    cacheAge: null,
  };
}

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());
  const [location, setLocation] = useState<GeocodeLocation>(
    () => loadUserSettings().preferredLocation,
  );
  const [activeModule, setActiveModule] = useState<ModuleId>(() =>
    typeof window !== 'undefined'
      ? parseModuleFromPathname(window.location.pathname)
      : 'home',
  );
  const [activeSection, setActiveSection] = useState<string>('home');

  const [airQuality, setAirQuality] = useState<ApiEnvelope<NormalizedAirQualityData>>(() =>
    makeLoadingEnvelope('model', 'Open-Meteo Air Quality API (CAMS)', 'model_current'),
  );
  const [weather, setWeather] = useState<ApiEnvelope<NormalizedWeatherData>>(() =>
    makeLoadingEnvelope('weather', 'Open-Meteo Weather Forecast API', 'weather_model'),
  );
  const [stations, setStations] = useState<ApiEnvelope<StationSummary[]>>(() =>
    makeLoadingEnvelope('station', 'OpenAQ API v3', 'station'),
  );

  // Defer 3D hydration until after initial hero heading & static poster paint
  const [hydrate3d, setHydrate3d] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const updateSettings = useCallback(
    (updater: (prev: UserSettings) => UserSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        saveUserSettings(next);
        return next;
      });
    },
    [],
  );

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setActiveModule(parseModuleFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToModule = useCallback((id: ModuleId) => {
    const def = getModuleById(id);
    if (typeof window !== 'undefined' && window.location.pathname !== def.path) {
      window.history.pushState({ moduleId: id }, '', def.path);
    }
    setActiveModule(id);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);

    const timer = window.setTimeout(() => {
      setHydrate3d(true);
    }, 60);

    return () => {
      mq.removeEventListener('change', onChange);
      window.clearTimeout(timer);
    };
  }, []);

  // Track active section during scroll on the main overview route
  useEffect(() => {
    if (activeModule !== 'home') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0 },
    );

    for (const item of NAV_ITEMS) {
      const targetId = item.id === 'companion' ? 'insights' : item.id;
      const el = document.getElementById(targetId);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [activeModule]);

  const loadEnvironmentData = useCallback(
    async (targetLoc: GeocodeLocation, targetMode: DataMode) => {
      setAirQuality(
        makeLoadingEnvelope(
          'model',
          'Open-Meteo Air Quality API (CAMS)',
          targetMode === 'demo' ? 'demo' : 'model_current',
        ),
      );
      setWeather(
        makeLoadingEnvelope(
          'weather',
          'Open-Meteo Weather Forecast API',
          targetMode === 'demo' ? 'demo' : 'weather_model',
        ),
      );
      setStations(
        makeLoadingEnvelope(
          'station',
          'OpenAQ API v3',
          targetMode === 'demo' ? 'demo' : 'station',
        ),
      );

      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (isOffline && targetMode === 'live') {
        setAirQuality((prev) => ({
          ...prev,
          status: 'offline',
          error: {
            code: 'OFFLINE',
            message: 'Browser appears offline. Reconnect or load saved DEMO fixtures.',
          },
        }));
        setWeather((prev) => ({ ...prev, status: 'offline' }));
        setStations((prev) => ({ ...prev, status: 'offline' }));
        return;
      }

      const [aqRes, wxRes, stRes] = await Promise.allSettled([
        fetchAirQuality(targetLoc.latitude, targetLoc.longitude, targetMode),
        fetchWeather(targetLoc.latitude, targetLoc.longitude, targetMode),
        fetchNearbyStations(targetLoc.latitude, targetLoc.longitude, targetMode),
      ]);

      if (aqRes.status === 'fulfilled') {
        setAirQuality(aqRes.value);
      } else {
        setAirQuality((prev) => ({
          ...prev,
          status: 'error',
          error: {
            code: 'FETCH_FAILED',
            message:
              'Unable to load live air quality data. You can retry or inspect saved DEMO fixtures.',
          },
        }));
      }

      if (wxRes.status === 'fulfilled') {
        setWeather(wxRes.value);
      } else {
        setWeather((prev) => ({
          ...prev,
          status: 'error',
          error: { code: 'FETCH_FAILED', message: 'Unable to load weather model data.' },
        }));
      }

      if (stRes.status === 'fulfilled') {
        setStations(stRes.value);
      } else {
        setStations((prev) => ({
          ...prev,
          status: 'error',
          error: { code: 'FETCH_FAILED', message: 'Unable to query physical monitoring stations.' },
        }));
      }
    },
    [],
  );

  useEffect(() => {
    void loadEnvironmentData(location, settings.dataMode);
  }, [location, settings.dataMode, loadEnvironmentData]);

  // Honor configured auto-refresh cadence when online
  useEffect(() => {
    if (settings.autoRefreshMinutes <= 0 || settings.dataMode !== 'live') return;
    const ms = settings.autoRefreshMinutes * 60 * 1000;
    const interval = window.setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        void loadEnvironmentData(location, settings.dataMode);
      }
    }, ms);
    return () => window.clearInterval(interval);
  }, [settings.autoRefreshMinutes, settings.dataMode, location, loadEnvironmentData]);

  const handleSelectLocation = useCallback(
    (loc: GeocodeLocation) => {
      const rounded = roundLocationCoords(loc);
      setLocation(rounded);
      updateSettings((prev) => ({ ...prev, preferredLocation: rounded }));
    },
    [updateSettings],
  );

  const handleSaveLocation = useCallback(
    (loc: GeocodeLocation) => {
      const rounded = roundLocationCoords(loc);
      updateSettings((prev) => {
        if (prev.savedLocations.some((s) => s.id === rounded.id)) {
          return prev;
        }
        const nextSaved = [rounded, ...prev.savedLocations].slice(0, MAX_SAVED_LOCATIONS);
        return { ...prev, savedLocations: nextSaved };
      });
    },
    [updateSettings],
  );

  const handleRemoveSavedLocation = useCallback(
    (id: number) => {
      updateSettings((prev) => {
        if (prev.savedLocations.length <= 1) return prev;
        const filtered = prev.savedLocations.filter((s) => s.id !== id);
        return {
          ...prev,
          savedLocations: filtered,
          preferredLocation:
            prev.preferredLocation.id === id ? filtered[0] : prev.preferredLocation,
        };
      });
    },
    [updateSettings],
  );

  const handleChangeStandard = useCallback(
    (standard: AqiStandard) => {
      updateSettings((prev) => ({ ...prev, aqiStandard: standard }));
    },
    [updateSettings],
  );

  const handleChangeMode = useCallback(
    (dataMode: DataMode) => {
      updateSettings((prev) => ({ ...prev, dataMode }));
    },
    [updateSettings],
  );

  const handleResetSettings = useCallback(() => {
    const fresh = clearUserSettings();
    setSettings(fresh);
    setLocation(fresh.preferredLocation);
  }, []);

  const handleWebglUnavailable = useCallback(() => {
    setWebglSupported(false);
  }, []);

  // Derive 3D atmospheric fog & bloom tint strictly from valid model AQI (neutral if unavailable)
  const aqCurrent = airQuality.status === 'success' ? airQuality.data?.current ?? null : null;
  const activeAqiVal =
    aqCurrent === null
      ? null
      : settings.aqiStandard === 'us_aqi'
        ? aqCurrent.us_aqi
        : aqCurrent.european_aqi;
  const aqiCategory = classifyAqi(activeAqiVal, settings.aqiStandard);
  const atmosphere = aqiCategory ?? NEUTRAL_ATMOSPHERE;

  const webglActive = hydrate3d && webglSupported;

  return (
    <div className="relative min-h-screen bg-[#080B0E] text-[#F2F5F2]">
      {settings.dataMode === 'demo' && (
        <div className="relative z-50">
          <DemoModeBanner onSwitchToLive={() => handleChangeMode('live')} />
        </div>
      )}

      <FloatingNav
        activeModule={activeModule}
        activeSection={activeSection}
        location={location}
        mode={settings.dataMode}
        language={settings.language}
        indiaOnlyRestriction={settings.indiaOnlyRestriction}
        geolocationPreference={settings.geolocationPreference}
        onNavigateModule={navigateToModule}
        onSelectLocation={handleSelectLocation}
      />

      {webglActive && (
        <Suspense fallback={null}>
          <UrbanCityCanvas
            fogHex={atmosphere.fogHex}
            accentHex={atmosphere.bloomTintHex}
            fogDensityMultiplier={atmosphere.fogDensityMultiplier}
            reducedMotion={reducedMotion}
            onWebglUnavailable={handleWebglUnavailable}
          />
        </Suspense>
      )}

      <main>
        {activeModule === 'home' ? (
          <>
            <HeroSection
              location={location}
              standard={settings.aqiStandard}
              language={settings.language}
              temperatureUnit={settings.temperatureUnit}
              airQuality={airQuality}
              weather={weather}
              webglActive={webglActive}
              reducedMotion={reducedMotion}
              onExploreClick={() => navigateToModule('live-aqi')}
              onHowItWorksClick={() => navigateToModule('awareness')}
            />

            <Phase1Sections
              location={location}
              settings={settings}
              airQuality={airQuality}
              weather={weather}
              stations={stations}
              onChangeStandard={handleChangeStandard}
              onChangeMode={handleChangeMode}
              onRetry={() => void loadEnvironmentData(location, settings.dataMode)}
              onSelectLocation={handleSelectLocation}
              onOpenModule={navigateToModule}
            />
          </>
        ) : (
          <ModuleWorkspace
            activeModule={activeModule}
            location={location}
            settings={settings}
            airQuality={airQuality}
            weather={weather}
            stations={stations}
            onNavigateModule={navigateToModule}
            onSelectLocation={handleSelectLocation}
            onSaveLocation={handleSaveLocation}
            onRemoveSavedLocation={handleRemoveSavedLocation}
            onChangeMode={handleChangeMode}
            onUpdateSettings={updateSettings}
            onResetSettings={handleResetSettings}
            onRefresh={() => void loadEnvironmentData(location, settings.dataMode)}
          />
        )}
      </main>
    </div>
  );
}
