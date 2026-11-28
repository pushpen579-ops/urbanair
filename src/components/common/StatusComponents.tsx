import { AlertTriangle, Database, RefreshCw, WifiOff } from 'lucide-react';
import type { Freshness, Provenance, RequestStatus } from '../../shared/types';

export function formatProvenanceLabel(provenance: Provenance): string {
  switch (provenance) {
    case 'station':
      return 'Physical Station';
    case 'model_historical':
      return 'Model Historical';
    case 'model_current':
      return 'Model Current';
    case 'model_forecast':
      return 'Model Forecast';
    case 'weather_model':
      return 'Weather Model';
    case 'demo':
      return 'DEMO Fixture';
  }
}

export function formatFreshnessLabel(freshness: Freshness, cacheAge: number | null): string {
  if (freshness === 'cached' && cacheAge !== null) {
    return `Cached (${Math.max(1, Math.round(cacheAge / 60))}m ago)`;
  }
  if (freshness === 'stale') return 'Stale';
  if (freshness === 'cached') return 'Cached';
  return 'Fresh';
}

export function DemoModeBanner({
  onSwitchToLive,
}: {
  onSwitchToLive: () => void;
}) {
  return (
    <div
      role="status"
      className="border-b border-[#FFB547]/40 bg-[#FFB547]/10 px-4 py-2.5 text-xs text-[#F2F5F2]"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#FFB547] px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#080B0E]">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            DEMO
          </span>
          <span>
            Displaying saved Phase 0 API fixtures for offline verification. These are historical snapshot records, not live readings.
          </span>
        </div>
        <button
          type="button"
          onClick={onSwitchToLive}
          className="shrink-0 rounded border border-[#FFB547]/60 px-3 py-1 font-medium text-[#FFB547] transition-colors hover:bg-[#FFB547]/15 whitespace-nowrap"
        >
          Switch to Live API
        </button>
      </div>
    </div>
  );
}

export function DataStatePanel({
  status,
  message,
  onRetry,
  onUseDemo,
}: {
  status: RequestStatus;
  message: string;
  onRetry?: () => void;
  onUseDemo?: () => void;
}) {
  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-white/10 bg-[#10171B] p-6"
      >
        <div className="flex items-center gap-3 text-sm text-[#89949A]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#36D6C5]" aria-hidden="true" />
          <span>{message}</span>
        </div>
      </div>
    );
  }

  if (status === 'error' || status === 'offline') {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[#FF5252]/35 bg-[#10171B] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {status === 'offline' ? (
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB547]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF5252]" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold text-[#F2F5F2]">
                {status === 'offline' ? 'Connection Unavailable' : 'Upstream Data Unavailable'}
              </p>
              <p className="mt-1 text-sm text-[#89949A]">{message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#F2F5F2] transition-colors hover:bg-white/5 whitespace-nowrap"
              >
                Retry Request
              </button>
            )}
            {onUseDemo && (
              <button
                type="button"
                onClick={onUseDemo}
                className="rounded-lg bg-[#FFB547] px-3.5 py-1.5 text-xs font-semibold text-[#080B0E] transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                Load DEMO Fixtures
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#10171B] p-6 text-sm text-[#89949A]">
      {message}
    </div>
  );
}
