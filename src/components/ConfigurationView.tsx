import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff, KeyRound, Trash2, XCircle } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type {
  AIProviderId,
  ByokSessionConfig,
  ConcreteAIProviderId,
  ProvidersStatusResponse,
} from '../lib/types';

interface ConfigurationViewProps {
  t: Translations;
  byokConfig: ByokSessionConfig;
  onChangeByokConfig: (next: ByokSessionConfig) => void;
  providerStatus: ProvidersStatusResponse | null;
  onClearKeys: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const PROVIDER_META: Array<{
  id: ConcreteAIProviderId;
  label: string;
  keyPlaceholder: string;
  defaultModel: string;
  docsUrl: string;
}> = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    keyPlaceholder: 'AIza...',
    defaultModel: 'gemini-helium',
    docsUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'groq',
    label: 'Groq',
    keyPlaceholder: 'gsk_...',
    defaultModel: 'llama-3.3-70b-versatile',
    docsUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    keyPlaceholder: 'sk-or-...',
    defaultModel: 'openai/gpt-4o-mini',
    docsUrl: 'https://openrouter.ai/keys',
  },
];

interface TestState {
  status: 'idle' | 'testing' | 'ok' | 'error';
  message?: string;
}

export function ConfigurationView({
  t,
  byokConfig,
  onChangeByokConfig,
  providerStatus,
  onClearKeys,
  onNotify,
}: ConfigurationViewProps) {
  const [visibleKeys, setVisibleKeys] = useState<Record<ConcreteAIProviderId, boolean>>({
    gemini: false,
    groq: false,
    openrouter: false,
  });
  const [testStates, setTestStates] = useState<Record<ConcreteAIProviderId, TestState>>({
    gemini: { status: 'idle' },
    groq: { status: 'idle' },
    openrouter: { status: 'idle' },
  });
  const [confirmClear, setConfirmClear] = useState(false);

  const configuredCount = (['gemini', 'groq', 'openrouter'] as const).filter(
    (id) => byokConfig.keys[id].apiKey.trim().length > 0
  ).length;

  const updateProviderField = (
    id: ConcreteAIProviderId,
    field: 'apiKey' | 'model',
    value: string
  ) => {
    onChangeByokConfig({
      ...byokConfig,
      keys: {
        ...byokConfig.keys,
        [id]: {
          ...byokConfig.keys[id],
          [field]: value,
        },
      },
    });
    if (field === 'apiKey') {
      setTestStates((prev) => ({ ...prev, [id]: { status: 'idle' } }));
    }
  };

  const handleTestKey = async (id: ConcreteAIProviderId) => {
    const entry = byokConfig.keys[id];
    if (!entry.apiKey.trim()) return;

    setTestStates((prev) => ({ ...prev, [id]: { status: 'testing' } }));
    try {
      const res = await fetch('/api/ai/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: id,
          apiKey: entry.apiKey.trim(),
          model: entry.model.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        const errMsg = data.error || t.config.testFailed;
        setTestStates((prev) => ({
          ...prev,
          [id]: { status: 'error', message: errMsg },
        }));
        onNotify?.(errMsg, 'error');
        return;
      }
      const okMsg = `${t.config.connected} (${data.model})`;
      setTestStates((prev) => ({
        ...prev,
        [id]: { status: 'ok', message: okMsg },
      }));
      onNotify?.(okMsg, 'success');
    } catch (err) {
      const errMsg = (err as Error).message;
      setTestStates((prev) => ({
        ...prev,
        [id]: { status: 'error', message: errMsg },
      }));
      onNotify?.(errMsg, 'error');
    }
  };

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    onClearKeys();
    setConfirmClear(false);
    setTestStates({
      gemini: { status: 'idle' },
      groq: { status: 'idle' },
      openrouter: { status: 'idle' },
    });
    onNotify?.(t.config.clearedNotice, 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-4xl space-y-8 pb-12"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {t.config.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.config.subtitle}
          </p>
        </div>
        <button
          type="button"
          disabled={configuredCount === 0}
          onClick={handleClearClick}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 ${
            confirmClear
              ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-200'
              : 'border-slate-300 text-slate-700 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300'
          }`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{confirmClear ? t.config.confirmClear : t.config.clearAll}</span>
        </button>
      </header>

      {/* Privacy & Ephemeral Notice */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-300">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1">
            <p className="font-medium text-slate-900 dark:text-white">
              {t.config.privacyTitle}
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.config.privacyDesc}
            </p>
          </div>
        </div>
      </div>

      {/* Routing Preference */}
      <section className="grid gap-4 rounded-lg border border-slate-200 p-5 sm:grid-cols-2 dark:border-slate-800">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.config.defaultProviderLabel}
          </label>
          <select
            value={byokConfig.preferredProvider}
            onChange={(e) =>
              onChangeByokConfig({
                ...byokConfig,
                preferredProvider: e.target.value as AIProviderId,
              })
            }
            className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-white"
          >
            <option value="auto">{t.config.autoOption}</option>
            <option value="gemini">Google Gemini</option>
            <option value="groq">Groq</option>
            <option value="openrouter">OpenRouter</option>
            <option value="deterministic">{t.config.deterministicOption}</option>
          </select>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {configuredCount === 0
              ? t.config.noneAddedHint
              : `${configuredCount} / 3 ${t.config.keysReadyHint}`}
          </p>
        </div>

        <div className="flex flex-col justify-center">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={byokConfig.useOnlyOwnKeys}
              onChange={(e) =>
                onChangeByokConfig({
                  ...byokConfig,
                  useOnlyOwnKeys: e.target.checked,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-600"
            />
            <span>
              <span className="block font-medium text-slate-900 dark:text-white">
                {t.config.ownKeysOnlyLabel}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                {t.config.ownKeysOnlyDesc}
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* Provider Key Cards */}
      <section className="space-y-4">
        {PROVIDER_META.map((meta, i) => {
          const entry = byokConfig.keys[meta.id];
          const hasUserKey = entry.apiKey.trim().length > 0;
          const serverConfigured = Boolean(
            providerStatus?.providers.find((p) => p.id === meta.id)?.configured
          );
          const testState = testStates[meta.id];

          return (
            <motion.div
              key={meta.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-lg border border-slate-200 p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                    {meta.label}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t.config.providerDescriptions[meta.id]}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span
                    className={
                      hasUserKey
                        ? 'font-medium text-emerald-700 dark:text-emerald-400'
                        : serverConfigured && !byokConfig.useOnlyOwnKeys
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {hasUserKey
                      ? t.config.userKeyActive
                      : serverConfigured && !byokConfig.useOnlyOwnKeys
                        ? t.config.platformFallback
                        : t.config.notConfigured}
                  </span>
                  <a
                    href={meta.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400"
                  >
                    {t.config.getKey}
                  </a>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t.config.apiKeyLabel}
                  </label>
                  <div className="relative mt-1">
                    <input
                      dir="ltr"
                      type={visibleKeys[meta.id] ? 'text' : 'password'}
                      autoComplete="off"
                      spellCheck={false}
                      value={entry.apiKey}
                      onChange={(e) => updateProviderField(meta.id, 'apiKey', e.target.value)}
                      placeholder={meta.keyPlaceholder}
                      className="w-full rounded-md border border-slate-300 bg-white py-2 pe-10 ps-3 text-start font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleKeys((prev) => ({
                          ...prev,
                          [meta.id]: !prev[meta.id],
                        }))
                      }
                      aria-label={visibleKeys[meta.id] ? t.config.hideKey : t.config.showKey}
                      className="absolute end-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      {visibleKeys[meta.id] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t.config.modelLabel}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    value={entry.model}
                    onChange={(e) => updateProviderField(meta.id, 'model', e.target.value)}
                    placeholder={meta.defaultModel}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  {testState.status === 'ok' && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{testState.message}</span>
                    </span>
                  )}
                  {testState.status === 'error' && (
                    <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{testState.message}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {hasUserKey && (
                    <button
                      type="button"
                      onClick={() => updateProviderField(meta.id, 'apiKey', '')}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {t.config.remove}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!hasUserKey || testState.status === 'testing'}
                    onClick={() => handleTestKey(meta.id)}
                    className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {testState.status === 'testing' ? t.config.testing : t.config.testKey}
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </section>
    </motion.div>
  );
}
