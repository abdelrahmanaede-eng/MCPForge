import type {
  ConcreteAIProviderId,
  ProviderStatus,
  ProvidersStatusResponse,
} from '../../lib/types';
import { getRateLimitMode } from '../rate-limit';
import { type AIProvider } from './providers/base-provider';
import { GeminiProvider } from './providers/gemini-provider';
import { GroqProvider } from './providers/groq-provider';
import { OpenRouterProvider } from './providers/openrouter-provider';

export function getPlatformProviderStatus(): ProvidersStatusResponse {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();

  const providers: ProviderStatus[] = [
    {
      id: 'gemini',
      label: 'Google Gemini',
      configured: Boolean(geminiKey),
      model: '',
      mode: geminiKey ? 'platform' : 'byok_only',
    },
    {
      id: 'groq',
      label: 'Groq',
      configured: Boolean(groqKey),
      model: '',
      mode: groqKey ? 'platform' : 'byok_only',
    },
    {
      id: 'openrouter',
      label: 'OpenRouter',
      configured: Boolean(openrouterKey),
      model: '',
      mode: openrouterKey ? 'platform' : 'byok_only',
    },
  ];

  return {
    providers,
    platformDefaultAvailable: providers.some((p) => p.configured),
    adminPasscodeRequired: Boolean(process.env.PLATFORM_ADMIN_PASSCODE?.trim()),
    rateLimitMode: getRateLimitMode(),
  };
}

export function createAIProvider(
  id: ConcreteAIProviderId,
  options?: { byokApiKey?: string; modelOverride?: string; timeoutMs?: number }
): AIProvider {
  const byokKey = options?.byokApiKey?.trim();
  switch (id) {
    case 'gemini':
      return new GeminiProvider({
        apiKey: byokKey || process.env.GEMINI_API_KEY || '',
        model: options?.modelOverride?.trim() || process.env.GEMINI_MODEL?.trim(),
        timeoutMs: options?.timeoutMs,
      });
    case 'groq':
      return new GroqProvider({
        apiKey: byokKey || process.env.GROQ_API_KEY || '',
        model: options?.modelOverride?.trim() || process.env.GROQ_MODEL?.trim(),
        timeoutMs: options?.timeoutMs,
      });
    case 'openrouter':
      return new OpenRouterProvider({
        apiKey: byokKey || process.env.OPENROUTER_API_KEY || '',
        model: options?.modelOverride?.trim() || process.env.OPENROUTER_MODEL?.trim(),
        timeoutMs: options?.timeoutMs,
      });
  }
}

export function listConfiguredPlatformProviders(): ConcreteAIProviderId[] {
  const ids: ConcreteAIProviderId[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) ids.push('gemini');
  if (process.env.GROQ_API_KEY?.trim()) ids.push('groq');
  if (process.env.OPENROUTER_API_KEY?.trim()) ids.push('openrouter');
  return ids;
}
