import type { AppLanguage } from './units.js';

export interface I18nStrings {
  nav: {
    home: string;
    liveAqi: string;
    exploreMap: string;
    forecast: string;
    aiAssistant: string;
    insights: string;
    companion: string;
    awareness: string;
    locations: string;
    foundation: string;
    settings: string;
    backToDashboard: string;
  };
  hero: {
    kicker: string;
    line1: string;
    line2: string;
    subtitle: string;
    exploreCta: string;
    howItWorksCta: string;
  };
  common: {
    refresh: string;
    saveLocation: string;
    saved: string;
    cpcbNotAvailable: string;
    otherStandards: string;
    medicalDisclaimer: string;
    emergencyHelpline: string;
    noData: string;
    insufficientData: string;
  };
  ai: {
    suggestedQuestions: readonly string[];
    placeholder: string;
    send: string;
    clear: string;
    unavailableTitle: string;
    unavailableBody: string;
  };
}

const EN_STRINGS: I18nStrings = {
  nav: {
    home: 'Home',
    liveAqi: 'Live AQI',
    exploreMap: 'Explore Map',
    forecast: 'Forecast',
    aiAssistant: 'AI Assistant',
    insights: 'Insights',
    companion: 'Daily Companion',
    awareness: 'Health & Awareness',
    locations: 'India Locations',
    foundation: 'Data Foundation',
    settings: 'Settings',
    backToDashboard: 'Back to Main Dashboard',
  },
  hero: {
    kicker: 'ENVIRONMENTAL INTELLIGENCE SYSTEM',
    line1: 'BREATHE BETTER.',
    line2: 'LIVE SMARTER.',
    subtitle:
      'Understand the air around you. Explore near-real-time modelled air quality, nearby station readings where available, and pollution patterns to make informed decisions for a healthier urban future.',
    exploreCta: 'EXPLORE AIR QUALITY',
    howItWorksCta: 'HOW IT WORKS',
  },
  common: {
    refresh: 'Refresh Data',
    saveLocation: 'Save Location',
    saved: 'Saved',
    cpcbNotAvailable: 'CPCB AQI is not available for this location.',
    otherStandards: 'Other standards',
    medicalDisclaimer: 'AQI guidance does not replace professional medical advice.',
    emergencyHelpline: 'India Emergency Helpline: 112',
    noData: "I don't have that data.",
    insufficientData: 'Insufficient historical data for comparison',
  },
  ai: {
    suggestedQuestions: [
      'How is the air quality today?',
      'What does PM2.5 mean?',
      'Is this a suitable time for outdoor exercise?',
      'How has air quality changed this week?',
      'What precautions should I consider today?',
    ],
    placeholder: 'Ask about local air quality, pollutants, or outdoor timing...',
    send: 'Send',
    clear: 'Clear Chat',
    unavailableTitle: 'AI Assistant Unavailable (Server Key Not Configured)',
    unavailableBody:
      'The server-side GEMINI_API_KEY is not currently configured in this environment. No simulated responses are generated. Configure GEMINI_API_KEY in Settings > Secrets on the host to activate live grounded Gemini responses.',
  },
};

const HI_STRINGS: I18nStrings = {
  nav: {
    home: 'होम',
    liveAqi: 'लाइव AQI',
    exploreMap: 'प्रदूषण मानचित्र',
    forecast: 'पूर्वानुमान',
    aiAssistant: 'AI सहायक',
    insights: 'विश्लेषण',
    companion: 'दैनिक एयर साथी',
    awareness: 'स्वास्थ्य व जागरूकता',
    locations: 'भारतीय शहर',
    foundation: 'डेटा आधार',
    settings: 'सेटिंग्स',
    backToDashboard: 'मुख्य डैशबोर्ड पर लौटें',
  },
  hero: {
    kicker: 'पर्यावरणीय खुफिया प्रणाली',
    line1: 'स्वच्छ सांस लें।',
    line2: 'स्मार्ट जीवन जिएं।',
    subtitle:
      'अपने आसपास की हवा को समझें। निकट-वास्तविक समय के मॉडल किए गए वायु गुणवत्ता अनुमान, उपलब्ध मॉनिटरिंग स्टेशन रीडिंग और प्रदूषण पैटर्न देखें।',
    exploreCta: 'वायु गुणवत्ता देखें',
    howItWorksCta: 'यह कैसे काम करता है',
  },
  common: {
    refresh: 'डेटा ताज़ा करें',
    saveLocation: 'स्थान सहेजें',
    saved: 'सहेजा गया',
    cpcbNotAvailable: 'इस स्थान के लिए CPCB AQI उपलब्ध नहीं है।',
    otherStandards: 'अन्य मानक',
    medicalDisclaimer: 'AQI सलाह पेशेवर चिकित्सा सलाह का विकल्प नहीं है।',
    emergencyHelpline: 'भारत आपातकालीन हेल्पलाइन: 112',
    noData: 'मेरे पास यह डेटा उपलब्ध नहीं है।',
    insufficientData: 'तुलना के लिए पर्याप्त ऐतिहासिक डेटा उपलब्ध नहीं है',
  },
  ai: {
    suggestedQuestions: [
      'आज हवा की गुणवत्ता कैसी है?',
      'PM2.5 का क्या मतलब है?',
      'क्या अभी बाहर व्यायाम करने का सही समय है?',
      'इस सप्ताह वायु गुणवत्ता कैसे बदली है?',
      'आज मुझे क्या सावधानियां बरतनी चाहिए?',
    ],
    placeholder: 'स्थानीय वायु गुणवत्ता, प्रदूषक या बाहरी समय के बारे में पूछें...',
    send: 'भेजें',
    clear: 'चैट साफ़ करें',
    unavailableTitle: 'AI सहायक अनुपलब्ध (सर्वर कुंजी कॉन्फ़िगर नहीं है)',
    unavailableBody:
      'इस वातावरण में सर्वर-साइड GEMINI_API_KEY कॉन्फ़िगर नहीं है। कोई नकली उत्तर नहीं बनाया जाता। लाइव प्रतिक्रियाओं के लिए होस्ट की Settings > Secrets में कुंजी जोड़ें।',
  },
};

export function getStrings(lang: AppLanguage): I18nStrings {
  return lang === 'hi' ? HI_STRINGS : EN_STRINGS;
}
