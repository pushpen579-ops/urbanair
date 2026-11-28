import { RotateCcw, Settings, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { UserSettings } from '../../shared/settings';

interface SettingsModuleProps {
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onResetAll: () => void;
  onOpenLocations: () => void;
}

export function SettingsModule({
  settings,
  onUpdateSettings,
  onResetAll,
  onOpenLocations,
}: SettingsModuleProps) {
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  async function handleToggleNotifications(enable: boolean) {
    if (!enable) {
      setNotifFeedback(null);
      onUpdateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: false,
      }));
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedback('Browser Notification API is not supported in this browser.');
      return;
    }

    if (Notification.permission === 'granted') {
      setNotifFeedback('In-app browser notifications enabled while tab is open.');
      onUpdateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: true,
      }));
      return;
    }

    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setNotifFeedback('Permission granted. Alerts will fire only while Urban Air is open.');
      onUpdateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: true,
      }));
    } else {
      setNotifFeedback('Notification permission was declined by the browser.');
      onUpdateSettings((prev) => ({
        ...prev,
        browserNotificationsEnabled: false,
      }));
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {settings.language === 'hi'
                ? 'चरण 8 · सेटिंग्स और निजीकरण'
                : 'PHASE 8 · SETTINGS & PERSONALIZATION'}
            </p>
            <h2 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#F2F5F2]">
              <Settings className="h-5 w-5 text-[#A3FF5F]" aria-hidden="true" />
              {settings.language === 'hi'
                ? 'भाषा, मानक, इकाइयां और गोपनीयता नियंत्रण'
                : 'Application Preferences, Units, Alerts & Privacy'}
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              All controls update the live dashboard immediately and persist in versioned local browser storage (`v2`).
            </p>
          </div>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF5252]/40 bg-[#080B0E] px-3.5 py-2 text-xs font-medium text-[#FF5252] hover:bg-[#FF5252]/10 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to India Defaults
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Language & Regional Restrictions */}
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
            <h3 className="text-sm font-semibold text-[#F2F5F2]">
              Language & Geographic Scope
            </h3>

            <div>
              <label className="block text-[#89949A]">Preferred Language</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, language: 'en' }))
                  }
                  className={`rounded-lg border px-3 py-2 font-medium ${
                    settings.language === 'en'
                      ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                      : 'border-white/10 text-[#89949A]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, language: 'hi' }))
                  }
                  className={`rounded-lg border px-3 py-2 font-medium ${
                    settings.language === 'hi'
                      ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                      : 'border-white/10 text-[#89949A]'
                  }`}
                >
                  हिन्दी (Hindi)
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div>
                <p className="font-medium text-[#F2F5F2]">India-Only City Lock</p>
                <p className="text-[11px] text-[#89949A]">
                  Restrict geocoding & geolocation to India (rejects outside coordinates).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.indiaOnlyRestriction}
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    indiaOnlyRestriction: !prev.indiaOnlyRestriction,
                  }))
                }
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  settings.indiaOnlyRestriction
                    ? 'bg-[#36D6C5] text-[#080B0E]'
                    : 'border border-white/15 text-[#89949A]'
                }`}
              >
                {settings.indiaOnlyRestriction ? 'India Only' : 'Global'}
              </button>
            </div>
          </div>

          {/* AQI Standard & Units */}
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
            <h3 className="text-sm font-semibold text-[#F2F5F2]">
              AQI Display Standard & Units
            </h3>

            <div>
              <label className="block text-[#89949A]">Model AQI Standard</label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, aqiStandard: 'us_aqi' }))
                  }
                  className={`rounded-lg border px-3 py-2 font-medium ${
                    settings.aqiStandard === 'us_aqi'
                      ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                      : 'border-white/10 text-[#89949A]'
                  }`}
                >
                  US AQI (0–500)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      aqiStandard: 'european_aqi',
                    }))
                  }
                  className={`rounded-lg border px-3 py-2 font-medium ${
                    settings.aqiStandard === 'european_aqi'
                      ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                      : 'border-white/10 text-[#89949A]'
                  }`}
                >
                  European AQI
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
              <div>
                <label className="block text-[#89949A]">Temperature Unit</label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {(['C', 'F'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, temperatureUnit: u }))
                      }
                      className={`rounded-md border py-1.5 font-mono ${
                        settings.temperatureUnit === u
                          ? 'border-[#36D6C5] bg-[#36D6C5]/15 text-[#36D6C5]'
                          : 'border-white/10 text-[#89949A]'
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#89949A]">Distance & Wind Unit</label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {(['km', 'mi'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, distanceUnit: u }))
                      }
                      className={`rounded-md border py-1.5 font-mono ${
                        settings.distanceUnit === u
                          ? 'border-[#36D6C5] bg-[#36D6C5]/15 text-[#36D6C5]'
                          : 'border-white/10 text-[#89949A]'
                      }`}
                    >
                      {u === 'km' ? 'km · km/h' : 'mi · mph'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Data Refresh & Alert Thresholds */}
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
            <h3 className="text-sm font-semibold text-[#F2F5F2]">
              Data Refresh & Alert Thresholds
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="data-mode-select" className="block text-[#89949A]">
                  Data Source Mode
                </label>
                <select
                  id="data-mode-select"
                  value={settings.dataMode}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      dataMode: e.target.value === 'demo' ? 'demo' : 'live',
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#10171B] px-3 py-2 text-[#F2F5F2]"
                >
                  <option value="live">Live API Proxy</option>
                  <option value="demo">Saved Fixtures (DEMO)</option>
                </select>
              </div>

              <div>
                <label htmlFor="auto-refresh-select" className="block text-[#89949A]">
                  Auto-Refresh Cadence
                </label>
                <select
                  id="auto-refresh-select"
                  value={settings.autoRefreshMinutes}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      autoRefreshMinutes: Number(e.target.value) as 0 | 10 | 15 | 30,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#10171B] px-3 py-2 text-[#F2F5F2]"
                >
                  <option value={0}>Manual Only</option>
                  <option value={10}>Every 10 min</option>
                  <option value={15}>Every 15 min</option>
                  <option value={30}>Every 30 min</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
              <div>
                <label htmlFor="aqi-threshold-input" className="block text-[11px] text-[#89949A]">
                  AQI Alert (&gt;=)
                </label>
                <input
                  id="aqi-threshold-input"
                  type="number"
                  min={50}
                  max={300}
                  value={settings.alertThresholds.aqiWarning}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      alertThresholds: {
                        ...prev.alertThresholds,
                        aqiWarning: Math.min(300, Math.max(50, Number(e.target.value) || 101)),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-white/15 bg-[#10171B] px-2.5 py-1.5 font-mono text-[#F2F5F2]"
                />
              </div>
              <div>
                <label htmlFor="heat-threshold-input" className="block text-[11px] text-[#89949A]">
                  Heat Alert (°C)
                </label>
                <input
                  id="heat-threshold-input"
                  type="number"
                  min={28}
                  max={48}
                  value={settings.alertThresholds.heatWarningC}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      alertThresholds: {
                        ...prev.alertThresholds,
                        heatWarningC: Math.min(48, Math.max(28, Number(e.target.value) || 40)),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-white/15 bg-[#10171B] px-2.5 py-1.5 font-mono text-[#F2F5F2]"
                />
              </div>
              <div>
                <label htmlFor="wind-threshold-input" className="block text-[11px] text-[#89949A]">
                  Wind (km/h)
                </label>
                <input
                  id="wind-threshold-input"
                  type="number"
                  min={20}
                  max={80}
                  value={settings.alertThresholds.windWarningKmh}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      alertThresholds: {
                        ...prev.alertThresholds,
                        windWarningKmh: Math.min(80, Math.max(20, Number(e.target.value) || 40)),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-white/15 bg-[#10171B] px-2.5 py-1.5 font-mono text-[#F2F5F2]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div>
                <p className="font-medium text-[#F2F5F2]">In-App Browser Notifications</p>
                <p className="text-[11px] text-[#89949A]">
                  Only fires while app is open after explicit permission.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.browserNotificationsEnabled}
                onClick={() =>
                  void handleToggleNotifications(!settings.browserNotificationsEnabled)
                }
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  settings.browserNotificationsEnabled
                    ? 'bg-[#A3FF5F] text-[#080B0E]'
                    : 'border border-white/15 text-[#89949A]'
                }`}
              >
                {settings.browserNotificationsEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            {notifFeedback && (
              <p className="text-[11px] text-[#36D6C5]">{notifFeedback}</p>
            )}
          </div>

          {/* Privacy, Geolocation & Saved Locations */}
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#080B0E] p-5 text-xs">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F2F5F2]">
              <ShieldCheck className="h-4 w-4 text-[#A3FF5F]" />
              Location Privacy & Saved Cities
            </h3>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-[#F2F5F2]">Geolocation Policy</p>
                <p className="text-[11px] text-[#89949A]">
                  Never auto-requested on load; rounded to 2 decimals.
                </p>
              </div>
              <select
                aria-label="Geolocation permission policy"
                value={settings.geolocationPreference}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    geolocationPreference:
                      e.target.value === 'disabled' ? 'disabled' : 'ask',
                  }))
                }
                className="rounded-lg border border-white/15 bg-[#10171B] px-3 py-1.5 text-[#F2F5F2]"
              >
                <option value="ask">Ask Before Use</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center justify-between">
                <p className="font-medium text-[#F2F5F2]">
                  Saved Preferred Cities ({settings.savedLocations.length}/5)
                </p>
                <button
                  type="button"
                  onClick={onOpenLocations}
                  className="text-[#36D6C5] hover:underline"
                >
                  Manage in Phase 1
                </button>
              </div>
              <ul className="mt-2 space-y-1.5">
                {settings.savedLocations.map((loc) => (
                  <li
                    key={`${loc.id}-${loc.name}`}
                    className="flex items-center justify-between rounded border border-white/10 bg-[#10171B] px-3 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({ ...prev, preferredLocation: loc }))
                      }
                      className="text-left text-[#F2F5F2] hover:text-[#A3FF5F]"
                    >
                      {loc.name}
                      {settings.preferredLocation.id === loc.id ? ' (Preferred)' : ''}
                    </button>
                    {settings.savedLocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => {
                            const filtered = prev.savedLocations.filter(
                              (s) => s.id !== loc.id,
                            );
                            return {
                              ...prev,
                              savedLocations: filtered,
                              preferredLocation:
                                prev.preferredLocation.id === loc.id
                                  ? filtered[0]
                                  : prev.preferredLocation,
                            };
                          })
                        }
                        aria-label={`Delete ${loc.name}`}
                        className="text-[#89949A] hover:text-[#FF5252]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
