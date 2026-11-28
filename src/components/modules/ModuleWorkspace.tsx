import { ArrowLeft } from 'lucide-react';
import { lazy, Suspense } from 'react';
import type { DataMode } from '../../services/api';
import { getStrings } from '../../shared/i18n';
import { MODULE_DEFINITIONS } from '../../shared/routes';
import type { UserSettings } from '../../shared/settings';
import type {
  ApiEnvelope,
  GeocodeLocation,
  ModuleId,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from '../../shared/types';
import { AiAssistantModule } from './AiAssistantModule';
import { AwarenessModule } from './AwarenessModule';
import { FoundationModule } from './FoundationModule';
import { LiveAqiModule } from './LiveAqiModule';
import { LocationsModule } from './LocationsModule';
import { SettingsModule } from './SettingsModule';

const ExploreMapModule = lazy(() =>
  import('./ExploreMapModule').then((m) => ({ default: m.ExploreMapModule })),
);
const ForecastModule = lazy(() =>
  import('./ForecastModule').then((m) => ({ default: m.ForecastModule })),
);
const CompanionModule = lazy(() =>
  import('./CompanionModule').then((m) => ({ default: m.CompanionModule })),
);

interface ModuleWorkspaceProps {
  activeModule: Exclude<ModuleId, 'home'>;
  location: GeocodeLocation;
  settings: UserSettings;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  stations: ApiEnvelope<StationSummary[]>;
  onNavigateModule: (id: ModuleId) => void;
  onSelectLocation: (loc: GeocodeLocation) => void;
  onSaveLocation: (loc: GeocodeLocation) => void;
  onRemoveSavedLocation: (id: number) => void;
  onChangeMode: (mode: DataMode) => void;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onResetSettings: () => void;
  onRefresh: () => void;
}

export function ModuleWorkspace({
  activeModule,
  location,
  settings,
  airQuality,
  weather,
  stations,
  onNavigateModule,
  onSelectLocation,
  onSaveLocation,
  onRemoveSavedLocation,
  onChangeMode,
  onUpdateSettings,
  onResetSettings,
  onRefresh,
}: ModuleWorkspaceProps) {
  const strings = getStrings(settings.language);
  const phaseModules = MODULE_DEFINITIONS.filter((m) => m.id !== 'home');

  return (
    <div className="relative z-10 min-h-screen bg-[#080B0E]/88 pt-24 pb-20">
      <div className="mx-auto max-w-6xl px-6">
        {/* Return to Main Dashboard + Active Phase Switcher Strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigateModule('home')}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#10171B] px-4 py-2 text-xs font-semibold text-[#F2F5F2] transition-colors hover:border-[#A3FF5F] hover:text-[#A3FF5F] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {strings.nav.backToDashboard}
          </button>

          <div
            role="navigation"
            aria-label="Application modules"
            className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-1"
          >
            {phaseModules.map((mod) => {
              const active = mod.id === activeModule;
              const shortTitle =
                mod.phaseNumber !== null
                  ? `P${mod.phaseNumber}`
                  : mod.titleEn;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigateModule(mod.id)}
                  title={settings.language === 'hi' ? mod.titleHi : mod.titleEn}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#A3FF5F] bg-[#A3FF5F] font-semibold text-[#080B0E]'
                      : 'border-white/10 bg-[#10171B] text-[#89949A] hover:border-[#36D6C5]/50 hover:text-[#F2F5F2]'
                  }`}
                >
                  {shortTitle} ·{' '}
                  {(settings.language === 'hi' ? mod.titleHi : mod.titleEn)
                    .replace(/^Phase \d+ · /, '')
                    .replace(/^चरण \d+ · /, '')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Module Content */}
        <Suspense
          fallback={
            <div className="rounded-2xl border border-white/10 bg-[#10171B] p-8 text-sm text-[#89949A]">
              Loading module workspace...
            </div>
          }
        >
          {activeModule === 'foundation' && (
            <FoundationModule
              mode={settings.dataMode}
              language={settings.language}
              airQuality={airQuality}
              weather={weather}
              stations={stations}
              onChangeMode={onChangeMode}
              onRefreshAll={onRefresh}
            />
          )}

          {activeModule === 'locations' && (
            <LocationsModule
              location={location}
              savedLocations={settings.savedLocations}
              mode={settings.dataMode}
              language={settings.language}
              indiaOnlyRestriction={settings.indiaOnlyRestriction}
              geolocationPreference={settings.geolocationPreference}
              standard={settings.aqiStandard}
              airQuality={airQuality}
              stations={stations}
              onSelectLocation={onSelectLocation}
              onSaveLocation={onSaveLocation}
              onRemoveSavedLocation={onRemoveSavedLocation}
              onOpenFullMap={() => onNavigateModule('explore-map')}
            />
          )}

          {activeModule === 'live-aqi' && (
            <LiveAqiModule
              location={location}
              savedLocations={settings.savedLocations}
              standard={settings.aqiStandard}
              mode={settings.dataMode}
              language={settings.language}
              temperatureUnit={settings.temperatureUnit}
              distanceUnit={settings.distanceUnit}
              airQuality={airQuality}
              weather={weather}
              onChangeStandard={(std) =>
                onUpdateSettings((prev) => ({ ...prev, aqiStandard: std }))
              }
              onChangeMode={onChangeMode}
              onSelectLocation={onSelectLocation}
              onOpenLocationPicker={() => onNavigateModule('locations')}
              onRefresh={onRefresh}
            />
          )}

          {activeModule === 'explore-map' && (
            <ExploreMapModule
              location={location}
              standard={settings.aqiStandard}
              mode={settings.dataMode}
              language={settings.language}
              indiaOnlyRestriction={settings.indiaOnlyRestriction}
              airQuality={airQuality}
              stations={stations}
              onSelectLocation={onSelectLocation}
            />
          )}

          {activeModule === 'forecast' && (
            <ForecastModule
              location={location}
              standard={settings.aqiStandard}
              language={settings.language}
              temperatureUnit={settings.temperatureUnit}
              distanceUnit={settings.distanceUnit}
              airQuality={airQuality}
              weather={weather}
              onChangeMode={onChangeMode}
              onRefresh={onRefresh}
            />
          )}

          {activeModule === 'ai-assistant' && (
            <AiAssistantModule
              location={location}
              standard={settings.aqiStandard}
              mode={settings.dataMode}
              language={settings.language}
              settings={settings}
              airQuality={airQuality}
              weather={weather}
              stations={stations}
            />
          )}

          {activeModule === 'companion' && (
            <CompanionModule
              location={location}
              savedLocations={settings.savedLocations}
              standard={settings.aqiStandard}
              language={settings.language}
              settings={settings}
              airQuality={airQuality}
              weather={weather}
              onSelectLocation={onSelectLocation}
              onOpenSettings={() => onNavigateModule('settings')}
            />
          )}

          {activeModule === 'awareness' && (
            <AwarenessModule language={settings.language} />
          )}

          {activeModule === 'settings' && (
            <SettingsModule
              settings={settings}
              onUpdateSettings={onUpdateSettings}
              onResetAll={onResetSettings}
              onOpenLocations={() => onNavigateModule('locations')}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}
