import { BookOpen, ChevronDown, ChevronUp, ExternalLink, Search, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CPCB_NAQI_REFERENCE_BANDS,
  EUROPEAN_AQI_CATEGORIES,
  POLLUTANT_INFO,
  US_AQI_CATEGORIES,
} from '../../shared/aqi';
import { getStrings } from '../../shared/i18n';
import type { AppLanguage } from '../../shared/units';

interface AwarenessModuleProps {
  language: AppLanguage;
}

type TopicCategory = 'all' | 'scales' | 'pollutants' | 'precautions' | 'sources';

interface TopicCard {
  id: string;
  category: Exclude<TopicCategory, 'all'>;
  title: string;
  summary: string;
}

const EDUCATIONAL_TOPICS: readonly TopicCard[] = [
  {
    id: 'cpcb-naqi',
    category: 'scales',
    title: 'Indian National Air Quality Index (CPCB NAQI) Explained',
    summary:
      'CPCB NAQI converts 8 pollutants (PM10, PM2.5, NO2, SO2, NH3, Pb over 24h; O3 and CO over 8h) into 6 colour-coded categories from 0–500. Requires >= 3 pollutants including PM2.5 or PM10 and >= 16h completeness.',
  },
  {
    id: 'us-vs-eu',
    category: 'scales',
    title: 'How US AQI and European AQI Differ from CPCB NAQI',
    summary:
      'Copernicus CAMS via Open-Meteo supplies US AQI (0–500 scale) and European AQI (0–100+ bands), not Indian NAQI. Urban Air always labels the exact standard shown and never calls US AQI a CPCB value.',
  },
  {
    id: 'pm-guide',
    category: 'pollutants',
    title: 'PM2.5 vs PM10: Particle Size, Sources & Seasonal Patterns in India',
    summary:
      'PM2.5 (fine particles <= 2.5 µm) comes largely from combustion, traffic, and winter inversions; PM10 (coarse <= 10 µm) includes dust resuspension and arid winds.',
  },
  {
    id: 'indoor-outdoor',
    category: 'precautions',
    title: 'Practical Indoor & Outdoor Air Quality Precautions',
    summary:
      'Time vigorous outdoor exercise during lower-AQI windows, cross-ventilate only when outdoor AQI is low, prefer wet mopping over dry sweeping indoors, and use properly fitted N95/FFP2 masks during Poor/Very Poor episodes.',
  },
  {
    id: 'official-sources',
    category: 'sources',
    title: 'Official Indian Environmental & Meteorological Information Sources',
    summary:
      'Direct verified portals for CPCB (Central Pollution Control Board), SAFAR-India, IMD (India Meteorological Department), MoEFCC, and WHO 2021 Air Quality Guidelines.',
  },
];

const OFFICIAL_LINKS = [
  {
    name: 'Central Pollution Control Board (CPCB)',
    desc: 'National Air Quality Index (NAQI), CAAQMS network & NAAQS standards.',
    url: 'https://cpcb.nic.in/',
  },
  {
    name: 'SAFAR — India (IITM Pune / MoES)',
    desc: 'System of Air Quality and Weather Forecasting And Research.',
    url: 'https://safar.tropmet.res.in/',
  },
  {
    name: 'India Meteorological Department (IMD)',
    desc: 'Official heatwave, rainfall, wind & weather warnings across India.',
    url: 'https://mausam.imd.gov.in/',
  },
  {
    name: 'Ministry of Environment, Forest & Climate Change (NCAP)',
    desc: 'National Clean Air Programme policy updates and city action plans.',
    url: 'https://moef.gov.in/',
  },
  {
    name: 'WHO Global Air Quality Guidelines (2021)',
    desc: 'Evidence-based global reference concentrations for key pollutants.',
    url: 'https://www.who.int/publications/i/item/9789240034228',
  },
] as const;

export function AwarenessModule({ language }: AwarenessModuleProps) {
  const strings = getStrings(language);
  const [filter, setFilter] = useState<TopicCategory>('all');
  const [search, setSearch] = useState('');
  const [openIds, setOpenIds] = useState<string[]>(['cpcb-naqi', 'pm-guide']);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EDUCATIONAL_TOPICS.filter((t) => {
      if (filter !== 'all' && t.category !== filter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)
      );
    });
  }, [filter, search]);

  function toggleCard(id: string) {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#10171B]/95 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#36D6C5]">
              {language === 'hi'
                ? 'चरण 7 · स्वास्थ्य और जागरूकता केंद्र'
                : 'PHASE 7 · HEALTH & AWARENESS CENTER'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#F2F5F2]">
              {language === 'hi'
                ? 'भारतीय AQI श्रेणियां, प्रदूषक विज्ञान और आधिकारिक स्रोत'
                : 'CPCB NAQI Guide, Pollutant Science & Precautions'}
            </h2>
            <p className="mt-1 text-xs text-[#89949A]">
              Educational non-diagnostic reference · {strings.common.medicalDisclaimer}
            </p>
          </div>

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#89949A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topics (e.g. PM2.5, CPCB)..."
              aria-label="Filter awareness topics"
              className="w-full rounded-lg border border-white/15 bg-[#080B0E] py-2 pr-3 pl-8 text-xs text-[#F2F5F2] placeholder:text-[#89949A]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          {(
            [
              ['all', 'All Topics'],
              ['scales', 'Indian & Global AQI Scales'],
              ['pollutants', 'PM2.5, PM10 & Gases'],
              ['precautions', 'Indoor & Outdoor Precautions'],
              ['sources', 'Official Indian Sources'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                filter === id
                  ? 'border-[#A3FF5F] bg-[#A3FF5F]/15 text-[#A3FF5F]'
                  : 'border-white/10 bg-[#080B0E] text-[#89949A] hover:text-[#F2F5F2]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Expandable Educational Cards */}
        <div className="mt-6 space-y-4">
          {filteredTopics.map((topic) => {
            const expanded = openIds.includes(topic.id);
            return (
              <div
                key={topic.id}
                className="rounded-xl border border-white/10 bg-[#080B0E] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCard(topic.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-white/[0.02]"
                >
                  <div className="flex items-start gap-3">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#36D6C5]" />
                    <div>
                      <h3 className="text-sm font-semibold text-[#F2F5F2]">
                        {topic.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#89949A]">{topic.summary}</p>
                    </div>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#89949A]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#89949A]" />
                  )}
                </button>

                {expanded && (
                  <div className="border-t border-white/10 p-5 text-xs">
                    {topic.id === 'cpcb-naqi' && (
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {CPCB_NAQI_REFERENCE_BANDS.map((band) => (
                          <div
                            key={band.label}
                            className="rounded-lg border border-white/10 bg-[#10171B] p-3"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className="rounded px-2 py-0.5 font-semibold"
                                style={{
                                  backgroundColor: band.color,
                                  color: band.textColor,
                                }}
                              >
                                {language === 'hi' ? band.labelHi : band.label}
                              </span>
                              <span className="font-mono text-[#F2F5F2]">
                                {band.range}
                              </span>
                            </div>
                            <p className="mt-2 leading-relaxed text-[#89949A]">
                              {band.healthImpact}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {topic.id === 'us-vs-eu' && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="font-semibold text-[#A3FF5F]">US AQI Bands (0–500)</p>
                          <ul className="mt-2 space-y-1 text-[#89949A]">
                            {US_AQI_CATEGORIES.map((c) => (
                              <li key={c.key} className="flex justify-between">
                                <span style={{ color: c.color }}>{c.label}</span>
                                <span className="font-mono">{c.rangeLabel}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-[#36D6C5]">European AQI Bands</p>
                          <ul className="mt-2 space-y-1 text-[#89949A]">
                            {EUROPEAN_AQI_CATEGORIES.map((c) => (
                              <li key={c.key} className="flex justify-between">
                                <span style={{ color: c.color }}>{c.label}</span>
                                <span className="font-mono">{c.rangeLabel}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {topic.id === 'pm-guide' && (
                      <div className="grid gap-3 md:grid-cols-2">
                        {(['pm2_5', 'pm10', 'nitrogen_dioxide', 'ozone'] as const).map((k) => {
                          const p = POLLUTANT_INFO[k];
                          return (
                            <div
                              key={k}
                              className="rounded-lg border border-white/10 bg-[#10171B] p-3"
                            >
                              <p className="font-semibold text-[#F2F5F2]">
                                {p.symbol} — {p.name}
                              </p>
                              <p className="mt-1 text-[#89949A]">{p.summary}</p>
                              <p className="mt-1.5 text-[11px] text-[#36D6C5]">
                                Indian Sources: {p.indianSources}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {topic.id === 'indoor-outdoor' && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-white/10 bg-[#10171B] p-3.5">
                          <p className="font-semibold text-[#A3FF5F]">Outdoor Actions</p>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[#89949A]">
                            <li>Schedule exercise during lower-AQI morning/evening windows identified in Daily Companion.</li>
                            <li>Avoid brisk walking or cycling directly along heavy diesel arterial roads.</li>
                            <li>Wear a well-sealed N95/FFP2 respirator during Poor to Severe episodes (surgical cloth masks do not filter PM2.5 effectively).</li>
                          </ul>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-[#10171B] p-3.5">
                          <p className="font-semibold text-[#36D6C5]">Indoor Actions</p>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[#89949A]">
                            <li>Keep windows closed during morning/evening winter inversions or dust storms.</li>
                            <li>Wet-mop floors instead of dry sweeping to avoid resuspending settled coarse dust.</li>
                            <li>Avoid indoor incense, mosquito coils, or biomass smoke when ventilation is restricted.</li>
                          </ul>
                        </div>
                      </div>
                    )}

                    {topic.id === 'official-sources' && (
                      <div className="grid gap-3 md:grid-cols-2">
                        {OFFICIAL_LINKS.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-start justify-between gap-2 rounded-lg border border-white/10 bg-[#10171B] p-3 hover:border-[#36D6C5]"
                          >
                            <div>
                              <p className="font-semibold text-[#F2F5F2]">{link.name}</p>
                              <p className="mt-0.5 text-[#89949A]">{link.desc}</p>
                            </div>
                            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#36D6C5]" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Non-diagnostic medical notice + India 112 */}
        <div className="mt-6 rounded-xl border border-white/10 bg-[#080B0E] p-4 text-xs text-[#89949A]">
          <p className="flex items-center gap-2 font-semibold text-[#FFB547]">
            <ShieldAlert className="h-4 w-4" />
            Medical Guidance & Emergency Notice
          </p>
          <p className="mt-1">
            {strings.common.medicalDisclaimer} If you experience chest pain, wheezing, or acute
            shortness of breath, seek prompt clinical care or call{' '}
            <strong className="text-[#F2F5F2]">{strings.common.emergencyHelpline}</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
