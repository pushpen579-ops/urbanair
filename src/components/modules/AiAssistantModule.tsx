import { AlertTriangle, Bot, Send, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchHealthStatus,
  sendAssistantMessage,
  type DataMode,
} from '../../services/api';
import { classifyAqi } from '../../shared/aqi';
import {
  computeDailyInsights,
  getDominantPollutant,
} from '../../shared/companionEngine';
import { getStrings } from '../../shared/i18n';
import type { UserSettings } from '../../shared/settings';
import type {
  ApiEnvelope,
  AqiStandard,
  AssistantChatMessage,
  AssistantContextPayload,
  GeocodeLocation,
  NormalizedAirQualityData,
  NormalizedWeatherData,
  StationSummary,
} from '../../shared/types';
import { formatDateTimeIST, type AppLanguage } from '../../shared/units';

interface AiAssistantModuleProps {
  location: GeocodeLocation;
  standard: AqiStandard;
  mode: DataMode;
  language: AppLanguage;
  settings: UserSettings;
  airQuality: ApiEnvelope<NormalizedAirQualityData>;
  weather: ApiEnvelope<NormalizedWeatherData>;
  stations: ApiEnvelope<StationSummary[]>;
}

export function AiAssistantModule({
  location,
  standard,
  mode,
  language,
  settings,
  airQuality,
  weather,
  stations,
}: AiAssistantModuleProps) {
  const strings = getStrings(language);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchHealthStatus(false)
      .then((h) => {
        if (active) setAiConfigured(h.capabilities.aiConfigured);
      })
      .catch(() => {
        if (active) setAiConfigured(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const contextPayload: AssistantContextPayload | null = useMemo(() => {
    const aq = airQuality.data;
    const wx = weather.data;
    const currAq = aq?.current ?? null;
    const currWx = wx?.current ?? null;

    const aqiVal =
      currAq === null
        ? null
        : standard === 'us_aqi'
          ? currAq.us_aqi
          : currAq.european_aqi;
    const category = classifyAqi(aqiVal, standard);
    const dominant = getDominantPollutant(currAq, standard);
    const insights = computeDailyInsights(aq, wx, location, standard, settings);

    return {
      locationName: location.name,
      stateOrRegion: location.admin1,
      countryCode: location.country_code || 'IN',
      latitude: Number(location.latitude.toFixed(2)),
      longitude: Number(location.longitude.toFixed(2)),
      timezone: location.timezone,
      standard,
      mode,
      aqi: aqiVal !== null && aqiVal !== undefined ? Math.round(aqiVal) : null,
      aqiCategory: category?.label ?? null,
      dominantPollutant: dominant?.label ?? null,
      validTime: airQuality.validTime,
      freshness: airQuality.freshness,
      provenance: airQuality.provenance,
      pollutants: {
        pm2_5: currAq?.pm2_5 ?? null,
        pm10: currAq?.pm10 ?? null,
        nitrogen_dioxide: currAq?.nitrogen_dioxide ?? null,
        sulphur_dioxide: currAq?.sulphur_dioxide ?? null,
        ozone: currAq?.ozone ?? null,
        carbon_monoxide: currAq?.carbon_monoxide ?? null,
      },
      weather: {
        temperatureC: currWx?.temperature_2m ?? null,
        apparentTemperatureC: currWx?.apparent_temperature ?? null,
        humidityPct: currWx?.relative_humidity_2m ?? null,
        windSpeedKmh: currWx?.wind_speed_10m ?? null,
        precipitationMm: currWx?.precipitation ?? null,
      },
      weeklyAverageAqi: insights.sevenDayAvgAqi,
      stationCount: stations.data?.length ?? 0,
    };
  }, [airQuality, weather, stations, location, standard, mode, settings]);

  async function submitPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userMsg: AssistantChatMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);
    setErrorBanner(null);

    try {
      const resp = await sendAssistantMessage({
        message: trimmed,
        history: nextHistory.slice(0, -1),
        language,
        context: contextPayload,
      });

      if (resp.status === 'success') {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: resp.reply,
            timestamp: resp.timestamp,
          },
        ]);
      } else {
        setErrorBanner(resp.error.message);
      }
    } catch {
      setErrorBanner('Unable to reach /api/assistant endpoint.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 5 · AI वायु गुणवत्ता सहायक'
                : 'PHASE 5 · AI AIR QUALITY ASSISTANT'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {language === 'hi'
                ? 'सत्यापित डेटा पर आधारित संवादात्मक सहायक'
                : 'Grounded Atmospheric & Activity Guidance Assistant'}
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              Responses are grounded strictly in active telemetry context for {location.name}. No synthetic readings or medical diagnoses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setErrorBanner(null);
            }}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-xs text-[#89949A] hover:text-[#F2F5F2] disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {strings.ai.clear}
          </button>
        </div>

        {/* Attached Context Strip */}
        <div className="mt-5 rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs">
          <p className="font-semibold text-[#36D6C5]">Attached Location Context</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono tabular-nums text-[#89949A]">
            <span>
              City: <strong className="text-[#F2F5F2]">{location.name}</strong>
            </span>
            <span>
              {standard === 'us_aqi' ? 'US AQI' : 'EAQI'}:{' '}
              <strong className="text-[#A3FF5F]">{contextPayload?.aqi ?? '—'}</strong> (
              {contextPayload?.aqiCategory ?? 'Unavailable'})
            </span>
            <span>
              PM2.5:{' '}
              <strong className="text-[#F2F5F2]">
                {contextPayload?.pollutants.pm2_5?.toFixed(1) ?? '—'} µg/m³
              </strong>
            </span>
            <span>
              Stations: <strong className="text-[#F2F5F2]">{contextPayload?.stationCount ?? 0}</strong>
            </span>
            <span>
              Valid:{' '}
              <strong className="text-[#F2F5F2]">
                {formatDateTimeIST(contextPayload?.validTime, location.timezone, language)}
              </strong>
            </span>
          </div>
        </div>

        {/* Honest Server Availability Banner when GEMINI_API_KEY is absent */}
        {aiConfigured === false && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/10 p-4 text-xs"
          >
            <p className="flex items-center gap-2 font-semibold text-[#FFB547]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {strings.ai.unavailableTitle}
            </p>
            <p className="mt-1.5 leading-relaxed text-[#F2F5F2]/90">
              {strings.ai.unavailableBody}
            </p>
          </div>
        )}

        {/* Suggested Questions */}
        <div className="mt-5">
          <p className="text-xs font-medium text-[#89949A]">Suggested Questions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {strings.ai.suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void submitPrompt(q)}
                disabled={sending}
                className="rounded-lg border border-white/15 bg-[#080B0E] px-3 py-1.5 text-left text-xs text-[#F2F5F2] transition-colors hover:border-[#36D6C5] disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Session Chat History */}
        <div className="mt-5 min-h-[260px] max-h-[380px] space-y-3 overflow-y-auto rounded-xl border border-white/10 bg-[#080B0E] p-4">
          {messages.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center text-center text-xs text-[#89949A]">
              <Bot className="h-7 w-7 text-[#36D6C5]" aria-hidden="true" />
              <p className="mt-2 font-medium text-[#F2F5F2]">
                Ask a question grounded in {location.name}&apos;s environmental context
              </p>
              <p className="mt-1 max-w-md">
                {strings.common.medicalDisclaimer}
              </p>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={`${m.timestamp}-${idx}`}
                className={`rounded-xl border p-3.5 text-xs ${
                  m.role === 'user'
                    ? 'ml-auto max-w-xl border-[#36D6C5]/40 bg-[#10171B]'
                    : 'mr-auto max-w-2xl border-white/10 bg-[#10171B]/60'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-[#89949A]">
                  <span className="font-semibold text-[#F2F5F2]">
                    {m.role === 'user' ? 'You' : 'Urban Air Assistant'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatDateTimeIST(m.timestamp, 'Asia/Kolkata', language)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[#F2F5F2]">
                  {m.content}
                </p>
              </div>
            ))
          )}
        </div>

        {errorBanner && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-[#FF5252]/40 bg-[#080B0E] p-3 text-xs text-[#FF5252]"
          >
            {errorBanner}
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPrompt(input);
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={strings.ai.placeholder}
            aria-label="Ask AI air quality assistant"
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#080B0E] px-4 py-2.5 text-xs text-[#F2F5F2] placeholder:text-[#89949A]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3FF5F] px-5 py-2.5 text-xs font-semibold text-[#080B0E] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? 'Sending...' : strings.ai.send}
          </button>
        </form>
      </div>
    </div>
  );
}
