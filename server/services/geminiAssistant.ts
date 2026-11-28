import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { serverConfig } from '../config.js';
import type {
  AssistantChatMessage,
  AssistantContextPayload,
} from '../../src/shared/types.js';
import type { AppLanguage } from '../../src/shared/units.js';

export class AssistantUnavailableError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function generateGroundedAssistantReply(params: {
  message: string;
  history: AssistantChatMessage[];
  language: AppLanguage;
  context: AssistantContextPayload | null;
}): Promise<{ reply: string; model: string }> {
  const apiKey = serverConfig.geminiApiKey;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AssistantUnavailableError(
      'GEMINI_KEY_MISSING',
      'Server-side GEMINI_API_KEY is not configured. Configure it in Settings > Secrets to enable the AI Air Quality Assistant.',
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const targetLang = params.language === 'hi' ? 'Hindi (Devanagari script, concise and respectful)' : 'English';

  const systemInstruction = [
    'You are the Urban Air Environmental Intelligence Assistant.',
    `Respond in ${targetLang}.`,
    'STRICT SCIENTIFIC HONESTY RULES:',
    '1. Ground every numeric claim exclusively in the verified ENVIRONMENTAL CONTEXT JSON provided below.',
    '2. Never invent live readings, station measurements, forecasts, or coordinates that are not in the context.',
    '3. If the user asks for something not present in the context (for example CPCB station readings when stationCount is 0 or null metrics), explicitly say "I don\'t have that data." (or "मेरे पास यह डेटा उपलब्ध नहीं है।" in Hindi) and explain what modelled data is available.',
    '4. Clearly distinguish Copernicus CAMS modelled estimates from physical monitoring stations.',
    '5. Never label US AQI or European AQI as CPCB AQI.',
    '6. Never provide personalized medical diagnoses or prescriptions. Give non-diagnostic, general precautions and note that AQI guidance does not replace professional medical advice (and India Emergency Helpline: 112 for acute distress).',
    '7. Keep answers concise, structured, and easy to act upon (under 180 words unless detailed breakdown is requested).',
  ].join('\n');

  const contextBlock = params.context
    ? `VERIFIED ENVIRONMENTAL CONTEXT:\n${JSON.stringify(params.context, null, 2)}`
    : 'VERIFIED ENVIRONMENTAL CONTEXT: Unavailable (no telemetry loaded yet).';

  const recentHistory = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = [
    contextBlock,
    recentHistory ? `RECENT CONVERSATION:\n${recentHistory}` : '',
    `USER QUESTION:\n${params.message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const model = 'gemini-4-hydrogen';
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    throw new Error('Gemini returned an empty response.');
  }

  return { reply, model };
}
