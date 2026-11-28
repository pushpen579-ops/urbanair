import type { ModuleId } from './types.js';

export interface ModuleDefinition {
  id: ModuleId;
  phaseNumber: number | null;
  path: string;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
}

export const MODULE_DEFINITIONS: readonly ModuleDefinition[] = [
  {
    id: 'home',
    phaseNumber: null,
    path: '/',
    titleEn: 'Dashboard Overview',
    titleHi: 'मुख्य डैशबोर्ड',
    subtitleEn: '3D atmospheric skyline and live module hub',
    subtitleHi: '3D वायुमंडलीय दृश्य और सभी सक्रिय मॉड्यूल',
  },
  {
    id: 'foundation',
    phaseNumber: 0,
    path: '/foundation',
    titleEn: 'Phase 0 · Discovery & Data Foundation',
    titleHi: 'चरण 0 · डेटा आधार और सत्यापन',
    subtitleEn: 'Live upstream health probes, validation schemas, freshness & attribution',
    subtitleHi: 'लाइव API जांच, डेटा ताज़गी और स्रोत विवरण',
  },
  {
    id: 'locations',
    phaseNumber: 1,
    path: '/locations',
    titleEn: 'Phase 1 · India Config & Locations',
    titleHi: 'चरण 1 · भारत कॉन्फ़िगरेशन और शहर प्रबंधन',
    subtitleEn: '28 States & 8 UTs selector, Indian city search, saved cities & geolocation',
    subtitleHi: 'भारतीय राज्य/केंद्र शासित प्रदेश चयन, खोज और सहेजे गए शहर',
  },
  {
    id: 'live-aqi',
    phaseNumber: 2,
    path: '/live-aqi',
    titleEn: 'Phase 2 · Live Air Quality Dashboard',
    titleHi: 'चरण 2 · लाइव वायु गुणवत्ता डैशबोर्ड',
    subtitleEn: 'Current AQI, pollutant breakdown, weather metrics & native readings',
    subtitleHi: 'वर्तमान AQI, सभी प्रदूषक, मौसम और विस्तृत रीडिंग',
  },
  {
    id: 'explore-map',
    phaseNumber: 3,
    path: '/explore-map',
    titleEn: 'Phase 3 · Geographical Pollution Map',
    titleHi: 'चरण 3 · भौगोलिक प्रदूषण मानचित्र',
    subtitleEn: 'Interactive MapLibre India map, CAMS grid cells & OpenAQ station markers',
    subtitleHi: 'इंटरैक्टिव भारत मानचित्र, मॉडल ग्रिड और मॉनिटरिंग स्टेशन',
  },
  {
    id: 'forecast',
    phaseNumber: 4,
    path: '/forecast',
    titleEn: 'Phase 4 · Forecast & Analytics',
    titleHi: 'चरण 4 · पूर्वानुमान और विश्लेषण',
    subtitleEn: 'Native-resolution multi-day trends, pollutant comparisons & weather correlation',
    subtitleHi: 'बहु-दिवसीय रुझान, प्रदूषक तुलना और मौसम सहसंबंध',
  },
  {
    id: 'ai-assistant',
    phaseNumber: 5,
    path: '/ai-assistant',
    titleEn: 'Phase 5 · AI Air Quality Assistant',
    titleHi: 'चरण 5 · AI वायु गुणवत्ता सहायक',
    subtitleEn: 'Context-grounded Gemini chat with honest availability & scientific guardrails',
    subtitleHi: 'सत्यापित डेटा पर आधारित संवादात्मक AI सहायक',
  },
  {
    id: 'companion',
    phaseNumber: 6,
    path: '/companion',
    titleEn: 'Phase 6 · My Daily Air Companion',
    titleHi: 'चरण 6 · मेरा दैनिक एयर साथी',
    subtitleEn: 'Best outdoor windows, IMD weather cautions, alerts & weekly comparison',
    subtitleHi: 'बाहर जाने का बेहतर समय, मौसम चेतावनी और साप्ताहिक तुलना',
  },
  {
    id: 'awareness',
    phaseNumber: 7,
    path: '/awareness',
    titleEn: 'Phase 7 · Health & Awareness Center',
    titleHi: 'चरण 7 · स्वास्थ्य और जागरूकता केंद्र',
    subtitleEn: 'CPCB NAQI guide, PM2.5/PM10 education, indoor precautions & official sources',
    subtitleHi: 'CPCB NAQI श्रेणी मार्गदर्शिका, सावधानियां और आधिकारिक स्रोत',
  },
  {
    id: 'settings',
    phaseNumber: 8,
    path: '/settings',
    titleEn: 'Phase 8 · Settings & Personalization',
    titleHi: 'चरण 8 · सेटिंग्स और निजीकरण',
    subtitleEn: 'Language, AQI scale, units, refresh interval, alerts & privacy controls',
    subtitleHi: 'भाषा, मानक, इकाइयां, अलर्ट सीमा और गोपनीयता नियंत्रण',
  },
] as const;

export function getModuleById(id: ModuleId): ModuleDefinition {
  return (
    MODULE_DEFINITIONS.find((m) => m.id === id) ?? MODULE_DEFINITIONS[0]
  );
}

export function parseModuleFromPathname(pathname: string): ModuleId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = MODULE_DEFINITIONS.find((m) => m.path === clean);
  return match ? match.id : 'home';
}
