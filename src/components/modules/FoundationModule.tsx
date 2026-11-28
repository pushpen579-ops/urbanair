import { Activity, CheckCircle2, Database, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus, type DataMode } from '../../services/api';
import type {
  ApiEnvelope,
  HealthStatusPayload,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from '../../shared/types';
import { formatDateTimeIST, type AppLanguage } from '../../shared/units';
import { formatFreshnessLabel, formatProvenanceLabel } from '../common/StatusComponents';

interface FoundationModuleProps {
  mode: DataMode;
  language: AppLanguage;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  stations: ApiEnvelope<StationSummary[]>;
  onChangeMode: (mode: DataMode) => void;
  onRefreshAll: () => void;
}

export function FoundationModule({
  mode,
  language,
  airQuality,
  weather,
  stations,
  onChangeMode,
  onRefreshAll,
}: FoundationModuleProps) {
  const [health, setHealth] = useState<HealthStatusPayload | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  const runProbe = useCallback(async (withUpstreamProbes: boolean) => {
    setProbing(true);
    setProbeError(null);
    try {
      const payload = await fetchHealthStatus(withUpstreamProbes);
      setHealth(payload);
    } catch {
      setProbeError('Unable to reach /api/health verification endpoint.');
    } finally {
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    void runProbe(false);
  }, [runProbe]);

  const envelopes = [
    {
      name: 'Open-Meteo Air Quality (CAMS)',
      env: airQuality,
    },
    {
      name: 'Open-Meteo Weather Forecast',
      env: weather,
    },
    {
      name: 'OpenAQ v3 Physical Stations',
      env: stations,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 0 · डेटा आधार और सत्यापन'
                : 'PHASE 0 · DISCOVERY & DATA FOUNDATION'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {language === 'hi'
                ? 'API कनेक्शन, स्कीमा सत्यापन और डेटा ताज़गी'
                : 'Upstream Connection Verification & Data Integrity'}
            </h2>
            <p className="mt-1 text-sm text-[#89949A]">
              {language === 'hi'
                ? 'वास्तविक अपस्ट्रीम सेवाओं की लाइव स्थिति, कैश आयु और स्रोत प्रमाणन देखें।'
                : 'Inspect live upstream health probes, Zod response contracts, cache TTL freshness, and attribution.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runProbe(true)}
              disabled={probing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#A3FF5F] px-4 py-2 text-xs font-semibold text-[#080B0E] transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              {probing ? 'Verifying Upstream APIs...' : 'Verify Live API Connections'}
            </button>

            <button
              type="button"
              onClick={onRefreshAll}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#080B0E] px-3.5 py-2 text-xs font-medium text-[#F2F5F2] hover:border-[#36D6C5] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Telemetry
            </button>
          </div>
        </div>

        {/* Source Mode Switcher */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h3 className="text-sm font-semibold text-[#F2F5F2]">Data Source Mode</h3>
            <p className="mt-0.5 text-xs text-[#89949A]">
              Switch between live upstream Open-Meteo / OpenAQ proxies and saved real API fixture snapshots.
            </p>
          </div>
          <div
            role="group"
            aria-label="Data source mode"
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#080B0E] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeMode('live')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'live'
                  ? 'bg-[#36D6C5] text-[#080B0E]'
                  : 'text-[#89949A] hover:text-[#F2F5F2]'
              }`}
            >
              Live API Proxy
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('demo')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'demo'
                  ? 'bg-[#FFB547] text-[#080B0E]'
                  : 'text-[#89949A] hover:text-[#F2F5F2]'
              }`}
            >
              Saved Fixtures (DEMO)
            </button>
          </div>
        </div>

        {probeError && (
          <div role="alert" className="mt-6 rounded-xl border border-[#FF5252]/40 bg-[#080B0E] p-4 text-xs text-[#FF5252]">
            {probeError}
          </div>
        )}

        {/* Server Capabilities & Live Probe Latency */}
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
            <p className="text-xs text-[#89949A]">Open-Meteo Proxy</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#A3FF5F]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Active (No Key Needed)
            </p>
            {health?.probes?.openMeteoAirQuality && (
              <p className="mt-2 font-mono text-[11px] tabular-nums text-[#89949A]">
                AQ: {health.probes.openMeteoAirQuality.ok ? '200 OK' : 'Fail'} ·{' '}
                {health.probes.openMeteoAirQuality.latencyMs} ms
              </p>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
            <p className="text-xs text-[#89949A]">OpenAQ v3 Stations</p>
            <p
              className={`mt-2 flex items-center gap-2 text-sm font-semibold ${
                health?.capabilities.openAqConfigured ? 'text-[#A3FF5F]' : 'text-[#FFB547]'
              }`}
            >
              {health?.capabilities.openAqConfigured ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Key Configured
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  OPENAQ_API_KEY Absent
                </>
              )}
            </p>
            <p className="mt-2 text-[11px] text-[#89949A]">
              Physical station pins appear only when server key is present.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
            <p className="text-xs text-[#89949A]">Gemini AI Assistant</p>
            <p
              className={`mt-2 flex items-center gap-2 text-sm font-semibold ${
                health?.capabilities.aiConfigured ? 'text-[#A3FF5F]' : 'text-[#FFB547]'
              }`}
            >
              {health?.capabilities.aiConfigured ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Server Ready
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  GEMINI_API_KEY Absent
                </>
              )}
            </p>
            <p className="mt-2 text-[11px] text-[#89949A]">
              Assistant shows honest unavailable state when unconfigured.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B0E] p-4">
            <p className="text-xs text-[#89949A]">CPCB / data.gov.in Feed</p>
            <p
              className={`mt-2 flex items-center gap-2 text-sm font-semibold ${
                health?.capabilities.cpcbConfigured ? 'text-[#A3FF5F]' : 'text-[#89949A]'
              }`}
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              {health?.capabilities.cpcbConfigured ? 'Key Configured' : 'Unconfigured'}
            </p>
            <p className="mt-2 text-[11px] text-[#89949A]">
              US AQI (modelled) used honestly with explicit CPCB notice.
            </p>
          </div>
        </div>

        {/* Probe details when run */}
        {health?.probes && (
          <div className="mt-4 rounded-xl border border-[#36D6C5]/30 bg-[#080B0E] p-4 text-xs">
            <p className="font-semibold text-[#36D6C5]">
              Live Probe Results ({formatDateTimeIST(health.timestamp, 'Asia/Kolkata', language)})
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 font-mono tabular-nums">
              <div>
                <span className="text-[#89949A]">Air Quality: </span>
                <span className="text-[#F2F5F2]">
                  {health.probes.openMeteoAirQuality?.ok ? 'OK' : 'Error'} (
                  {health.probes.openMeteoAirQuality?.latencyMs ?? '—'} ms)
                </span>
              </div>
              <div>
                <span className="text-[#89949A]">Weather: </span>
                <span className="text-[#F2F5F2]">
                  {health.probes.openMeteoWeather?.ok ? 'OK' : 'Error'} (
                  {health.probes.openMeteoWeather?.latencyMs ?? '—'} ms)
                </span>
              </div>
              <div>
                <span className="text-[#89949A]">Geocoding: </span>
                <span className="text-[#F2F5F2]">
                  {health.probes.openMeteoGeocoding?.ok ? 'OK' : 'Error'} (
                  {health.probes.openMeteoGeocoding?.latencyMs ?? '—'} ms)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Active Envelope Freshness & Validation Audit */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-[#F2F5F2]">
            Active Data Envelopes & Schema Validation
          </h3>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {envelopes.map(({ name, env }) => (
              <div key={name} className="rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs">
                <p className="font-semibold text-[#F2F5F2]">{name}</p>
                <dl className="mt-3 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#89949A]">Status</dt>
                    <dd className="font-mono text-[#F2F5F2]">{env.status}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#89949A]">Provenance</dt>
                    <dd className="font-mono text-[#F2F5F2]">
                      {formatProvenanceLabel(env.provenance)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#89949A]">Freshness</dt>
                    <dd className="font-mono text-[#F2F5F2]">
                      {formatFreshnessLabel(env.freshness, env.cacheAge)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#89949A]">Resolution / Step</dt>
                    <dd className="font-mono text-[#F2F5F2]">
                      {env.resolution ?? '—'} · {env.nativeTimeStep ?? '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#89949A]">Valid Time</dt>
                    <dd className="font-mono tabular-nums text-[#F2F5F2]">
                      {formatDateTimeIST(env.validTime, 'Asia/Kolkata', language)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>

        {/* Attribution & Security Guarantees */}
        <div className="mt-6 rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs text-[#89949A]">
          <p className="flex items-center gap-2 font-semibold text-[#F2F5F2]">
            <ShieldCheck className="h-4 w-4 text-[#A3FF5F]" aria-hidden="true" />
            Source Licensing & Scientific Honesty Guarantees
          </p>
          <p className="mt-2 leading-relaxed">
            Air quality & weather model data: Open-Meteo (CC BY 4.0) & Copernicus Atmosphere Monitoring
            Service (CAMS). City search: GeoNames via Open-Meteo Geocoding. Physical station metadata:
            OpenAQ API v3 (CC BY 4.0). All API keys stay strictly on the Express backend; coordinates
            are rounded to 2 decimal places (~1.1 km) before server transmission.
          </p>
        </div>
      </div>
    </div>
  );
}
