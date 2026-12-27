import { useMemo, useState } from 'react';
import { AlertTriangle, Check, KeyRound, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import type { Translations } from '../../lib/i18n';
import { toSnakeCaseIdentifier } from '../../lib/security';
import type {
  AIAnalysisResult,
  AIProviderId,
  ByokSessionConfig,
  ConcreteAIProviderId,
  NormalizedEndpoint,
  NormalizedOpenAPI,
  ProvidersStatusResponse,
  RiskCategory,
  ToolDefinition,
} from '../../lib/types';

interface Step4Props {
  t: Translations;
  selectedProvider: AIProviderId;
  onSelectProvider: (id: AIProviderId) => void;
  byokApiKey: string;
  onByokChange: (key: string) => void;
  modelOverride: string;
  onModelOverrideChange: (model: string) => void;
  platformPasscode: string;
  onPlatformPasscodeChange: (passcode: string) => void;
  providerStatus: ProvidersStatusResponse | null;
  byokConfig: ByokSessionConfig;
  onOpenConfiguration: () => void;
  analyzing: boolean;
  error: string | null;
  onRunAnalysis: () => void;
}

export function StepProvider({
  t,
  selectedProvider,
  onSelectProvider,
  byokApiKey,
  onByokChange,
  modelOverride,
  onModelOverrideChange,
  platformPasscode,
  onPlatformPasscodeChange,
  providerStatus,
  byokConfig,
  onOpenConfiguration,
  analyzing,
  error,
  onRunAnalysis,
}: Step4Props) {
  const activeUserProviders = (['gemini', 'groq', 'openrouter'] as const).filter(
    (id) => byokConfig.keys[id].apiKey.trim().length > 0
  );
  const hasAnyUserKey = activeUserProviders.length > 0 || byokApiKey.trim().length > 0;
  const providerLabelMap: Record<ConcreteAIProviderId, string> = {
    gemini: 'Gemini',
    groq: 'Groq',
    openrouter: 'OpenRouter',
  };

  const getConcreteStatus = (id: ConcreteAIProviderId) => {
    if (byokConfig.keys[id].apiKey.trim().length > 0) return t.wizard.provider.statusYourKey;
    return byokConfig.useOnlyOwnKeys
      ? t.wizard.provider.statusAddConfig
      : t.wizard.provider.statusPlatform;
  };

  const providerList: Array<{
    id: AIProviderId;
    title: string;
    desc: string;
    status?: string;
  }> = [
    {
      id: 'auto',
      title: byokConfig.useOnlyOwnKeys ? t.wizard.provider.autoTitleOwn : t.wizard.provider.autoTitleAll,
      desc: byokConfig.useOnlyOwnKeys ? t.wizard.provider.autoDescOwn : t.wizard.provider.autoDescAll,
      status:
        activeUserProviders.length > 0
          ? `${activeUserProviders.length} ${t.wizard.provider.statusReadyKeys}`
          : !byokConfig.useOnlyOwnKeys && providerStatus?.platformDefaultAvailable
            ? t.wizard.provider.statusPlatformReady
            : t.wizard.provider.statusDetFallback,
    },
    {
      id: 'gemini',
      title: 'Google Gemini',
      desc: t.wizard.provider.geminiDesc,
      status: getConcreteStatus('gemini'),
    },
    {
      id: 'groq',
      title: 'Groq',
      desc: t.wizard.provider.groqDesc,
      status: getConcreteStatus('groq'),
    },
    {
      id: 'openrouter',
      title: 'OpenRouter',
      desc: t.wizard.provider.openrouterDesc,
      status: getConcreteStatus('openrouter'),
    },
    {
      id: 'deterministic',
      title: t.wizard.provider.detTitle,
      desc: t.wizard.provider.detDesc,
      status: t.wizard.provider.statusAlways,
    },
  ];

  const isConcreteProvider =
    selectedProvider === 'gemini' ||
    selectedProvider === 'groq' ||
    selectedProvider === 'openrouter';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-300">
        <div className="space-y-1">
          <p>{t.wizard.provider.notice}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeUserProviders.length > 0
              ? `${t.wizard.provider.activeKeysPrefix} ${activeUserProviders.map((id) => providerLabelMap[id]).join(', ')}`
              : t.wizard.provider.noKeysYet}
            {' · '}
            {byokConfig.useOnlyOwnKeys
              ? t.wizard.provider.ownKeysOn
              : t.wizard.provider.platformFallbackOn}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenConfiguration}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-[#0a0b0d] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>{t.wizard.provider.openConfig}</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {providerList.map((p) => {
          const active = selectedProvider === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProvider(p.id)}
              className={`rounded-lg border p-4 text-start transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {p.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {p.status}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {p.desc}
              </p>
            </button>
          );
        })}
      </div>

      {isConcreteProvider && (
        <div className="grid gap-4 rounded-lg border border-slate-200 p-5 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.wizard.provider.overrideKeyLabel}
            </label>
            <input
              dir="ltr"
              type="password"
              autoComplete="off"
              value={byokApiKey}
              onChange={(e) => onByokChange(e.target.value)}
              placeholder={
                byokConfig.keys[selectedProvider].apiKey.trim()
                  ? t.wizard.provider.overrideKeyHasConfig
                  : t.wizard.provider.overrideKeyEmpty
              }
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.wizard.provider.overrideModelLabel}
            </label>
            <input
              dir="ltr"
              type="text"
              value={modelOverride}
              onChange={(e) => onModelOverrideChange(e.target.value)}
              placeholder={
                byokConfig.keys[selectedProvider].model.trim() ||
                t.wizard.provider.overrideModelPlaceholder
              }
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
          </div>
        </div>
      )}

      {providerStatus?.adminPasscodeRequired &&
        !hasAnyUserKey &&
        !byokConfig.useOnlyOwnKeys &&
        selectedProvider !== 'deterministic' && (
          <div className="max-w-sm">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.wizard.provider.passcodeLabel}
            </label>
            <input
              type="password"
              value={platformPasscode}
              onChange={(e) => onPlatformPasscodeChange(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
          </div>
        )}

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={analyzing}
        onClick={onRunAnalysis}
        className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
      >
        {analyzing
          ? t.wizard.provider.analyzing
          : selectedProvider === 'deterministic'
            ? t.wizard.provider.runDet
            : t.wizard.provider.runAi}
      </button>
    </div>
  );
}

interface Step5Props {
  t: Translations;
  spec: NormalizedOpenAPI;
  aiAnalysis: AIAnalysisResult | null;
}

export function StepAnalysis({ t, spec, aiAnalysis }: Step5Props) {
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [selectedEndpoint, setSelectedEndpoint] = useState<NormalizedEndpoint | null>(
    spec.endpoints[0] || null
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spec.endpoints.filter((ep) => {
      if (methodFilter !== 'ALL' && ep.method !== methodFilter) return false;
      if (!q) return true;
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.summary.toLowerCase().includes(q) ||
        ep.operationId.toLowerCase().includes(q) ||
        ep.tags.some((tg) => tg.toLowerCase().includes(q))
      );
    });
  }, [spec.endpoints, query, methodFilter]);

  const s = spec.summary;

  return (
    <div className="space-y-6">
      {aiAnalysis && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#111317]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {t.wizard.analysis.analyzerLabel}{' '}
              <strong className="text-slate-900 dark:text-white">{aiAnalysis.providerUsed}</strong>{' '}
              · <span dir="ltr" className="font-mono">{aiAnalysis.modelUsed}</span>
            </span>
            {aiAnalysis.fallbackOccurred && (
              <span className="text-amber-700 dark:text-amber-400">
                {t.wizard.analysis.fallbackActivated}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
            {aiAnalysis.summary}
          </p>
          {aiAnalysis.fallbackReason && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              {aiAnalysis.fallbackReason}
            </p>
          )}
        </div>
      )}

      {/* Metrics grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {[
          { label: t.wizard.analysis.total, value: s.totalEndpoints },
          { label: 'GET', value: s.methodCounts.GET },
          { label: 'POST', value: s.methodCounts.POST },
          { label: t.wizard.analysis.putPatch, value: s.methodCounts.PUT + s.methodCounts.PATCH },
          { label: 'DELETE', value: s.methodCounts.DELETE },
          { label: t.wizard.analysis.destructive, value: s.dangerousCount },
        ].map((item) => (
          <div key={item.label} className="border-b border-slate-200 pb-3 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950 dark:text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
        <span>{t.wizard.analysis.tags} {s.tags.join(', ') || '—'}</span>
        <span aria-hidden="true">·</span>
        <span>{t.wizard.analysis.missingDesc} {s.missingDescriptionCount}</span>
        <span aria-hidden="true">·</span>
        <span>{t.wizard.analysis.incompleteSchemas} {s.incompleteSchemaCount}</span>
        <span aria-hidden="true">·</span>
        <span>{t.wizard.analysis.requiresReview} {s.requiresReviewCount}</span>
      </div>

      {/* Filter & Endpoint explorer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.wizard.analysis.searchPlaceholder}
            className="w-full rounded-md border border-slate-300 bg-white py-2 ps-9 pe-3 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
          />
        </div>
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`rounded px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap ${
                methodFilter === m
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m === 'ALL' ? t.wizard.analysis.all : m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="max-h-[420px] divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200 lg:col-span-7 dark:divide-slate-800 dark:border-slate-800">
          {filtered.map((ep) => {
            const active = selectedEndpoint?.id === ep.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => setSelectedEndpoint(ep)}
                className={`w-full px-4 py-3 text-start transition-colors ${
                  active
                    ? 'bg-blue-50/70 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span dir="ltr" className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    {ep.method} {ep.path}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      ep.riskCategory === 'destructive'
                        ? 'text-rose-700 dark:text-rose-400'
                        : ep.riskCategory === 'write'
                          ? 'text-amber-700 dark:text-amber-400'
                          : ep.riskCategory === 'requires_review'
                            ? 'text-orange-700 dark:text-orange-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {ep.riskCategory}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {ep.summary}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              {t.wizard.analysis.noMatch}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-5 lg:col-span-5 dark:border-slate-800">
          {selectedEndpoint ? (
            <div className="space-y-4">
              <div>
                <p dir="ltr" className="text-start font-mono text-xs text-blue-600 dark:text-blue-400">
                  {selectedEndpoint.method} {selectedEndpoint.path}
                </p>
                <h3 className="mt-1 text-base font-semibold text-slate-950 dark:text-white">
                  {selectedEndpoint.operationId}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {selectedEndpoint.description || selectedEndpoint.summary}
                </p>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.wizard.analysis.authLabel}{' '}
                {selectedEndpoint.requiresAuth
                  ? t.wizard.analysis.authRequired
                  : t.wizard.analysis.authNone}
                {' · '}
                {t.wizard.analysis.paginationLabel} {selectedEndpoint.pagination.style}
                {' · '}
                {t.wizard.analysis.riskLabel} {selectedEndpoint.riskCategory}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.wizard.analysis.parameters} ({selectedEndpoint.parameters.length})
                </p>
                {selectedEndpoint.parameters.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">{t.wizard.analysis.noParams}</p>
                ) : (
                  <ul dir="ltr" className="mt-1.5 space-y-1 text-start font-mono text-xs text-slate-600 dark:text-slate-400">
                    {selectedEndpoint.parameters.map((p) => (
                      <li key={`${p.in}:${p.name}`}>
                        {p.in}:{p.name}{p.required ? '*' : ''} ({String(p.schema.type || 'string')})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {selectedEndpoint.issues.length > 0 && (
                <div className="rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                  {selectedEndpoint.issues.join(' ')}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{t.wizard.analysis.selectPrompt}</p>
          )}
        </div>
      </div>
    </div>
  );
}

interface Step6Props {
  t: Translations;
  tools: ToolDefinition[];
  onChangeTools: (next: ToolDefinition[]) => void;
}

export function StepToolReview({ t, tools, onChangeTools }: Step6Props) {
  const [filter, setFilter] = useState<'all' | 'enabled' | 'read_only' | 'write' | 'destructive'>('all');
  const [query, setQuery] = useState('');
  const [expandedSchemaId, setExpandedSchemaId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (filter === 'enabled' && !tool.enabled) return false;
      if (filter === 'read_only' && tool.riskCategory !== 'read_only') return false;
      if (filter === 'write' && tool.riskCategory !== 'write') return false;
      if (filter === 'destructive' && tool.riskCategory !== 'destructive') return false;
      if (!q) return true;
      const m = tool.mappings[0];
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        (m?.path || '').toLowerCase().includes(q)
      );
    });
  }, [tools, filter, query]);

  const updateTool = (id: string, patch: Partial<ToolDefinition>) => {
    onChangeTools(tools.map((tl) => (tl.id === id ? { ...tl, ...patch } : tl)));
  };

  const revertTool = (tool: ToolDefinition) => {
    updateTool(tool.id, {
      name: tool.originalName,
      description: tool.originalDescription,
      enabled: tool.riskCategory === 'read_only',
      reviewStatus: tool.riskCategory === 'read_only' ? 'accepted' : 'pending',
    });
  };

  const enabledCount = tools.filter((tl) => tl.enabled).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {[
            { id: 'all', label: `${t.wizard.tools.all} (${tools.length})` },
            { id: 'enabled', label: `${t.wizard.tools.enabledTab} (${enabledCount})` },
            { id: 'read_only', label: t.wizard.tools.readOnly },
            { id: 'write', label: t.wizard.tools.write },
            { id: 'destructive', label: t.wizard.tools.destructive },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() =>
              onChangeTools(
                tools.map((tl) =>
                  tl.riskCategory === 'read_only' ? { ...tl, enabled: true, reviewStatus: 'accepted' } : tl
                )
              )
            }
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.wizard.tools.enableAllRead}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeTools(
                tools.map((tl) =>
                  tl.riskCategory !== 'read_only' ? { ...tl, enabled: false } : tl
                )
              )
            }
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.wizard.tools.disableAllWrites}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeTools(
                tools.map((tl) => ({
                  ...tl,
                  enabled: tl.riskCategory === 'read_only',
                  reviewStatus: tl.riskCategory === 'read_only' ? 'accepted' : 'pending',
                }))
              )
            }
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.wizard.tools.resetSafe}
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.wizard.tools.searchPlaceholder}
          className="w-full rounded-md border border-slate-300 bg-white py-2 ps-9 pe-3 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>

      <div className="space-y-4">
        {filtered.map((tool) => {
          const mapping = tool.mappings[0];
          const isSchemaOpen = expandedSchemaId === tool.id;
          return (
            <div
              key={tool.id}
              className={`rounded-lg border p-5 transition-colors ${
                tool.enabled
                  ? 'border-slate-300 bg-white dark:border-slate-700 dark:bg-[#111317]'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={tool.enabled}
                        onChange={(e) =>
                          updateTool(tool.id, {
                            enabled: e.target.checked,
                            reviewStatus: e.target.checked ? 'accepted' : 'rejected',
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                      />
                      <span>{tool.enabled ? t.wizard.tools.enabled : t.wizard.tools.disabled}</span>
                    </label>
                    <span dir="ltr" className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {tool.isGroupedOperation && tool.mappings.length > 1
                        ? tool.mappings.map((m) => `${m.method} ${m.path}`).join(' -> ')
                        : `${mapping?.method} ${mapping?.path}`}
                    </span>
                    {tool.isGroupedOperation && tool.mappings.length > 1 && (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        Composite ({tool.mappings.length})
                      </span>
                    )}
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t.wizard.tools.source} {tool.source}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span
                      className={`text-xs font-medium ${
                        tool.riskCategory === 'destructive'
                          ? 'text-rose-700 dark:text-rose-400'
                          : tool.riskCategory === 'write'
                            ? 'text-amber-700 dark:text-amber-400'
                            : tool.riskCategory === 'requires_review'
                              ? 'text-orange-700 dark:text-orange-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {tool.riskCategory}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {t.wizard.tools.toolName}
                      </label>
                      <input
                        dir="ltr"
                        type="text"
                        value={tool.name}
                        onChange={(e) =>
                          updateTool(tool.id, {
                            name: toSnakeCaseIdentifier(e.target.value, tool.originalName),
                            source: 'user',
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-start font-mono text-xs dark:border-slate-700 dark:bg-[#0a0b0d] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {t.wizard.tools.permission}
                      </label>
                      <select
                        value={tool.riskCategory}
                        onChange={(e) =>
                          updateTool(tool.id, {
                            riskCategory: e.target.value as RiskCategory,
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0a0b0d] dark:text-white"
                      >
                        <option value="read_only">{t.wizard.tools.optReadOnly}</option>
                        <option value="write">{t.wizard.tools.optWrite}</option>
                        <option value="destructive">{t.wizard.tools.optDestructive}</option>
                        <option value="requires_review">{t.wizard.tools.optReview}</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {t.wizard.tools.description}
                    </label>
                    <textarea
                      rows={2}
                      value={tool.description}
                      onChange={(e) =>
                        updateTool(tool.id, { description: e.target.value, source: 'user' })
                      }
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0a0b0d] dark:text-white"
                    />
                  </div>

                  {tool.enabled && tool.riskCategory === 'destructive' && (
                    <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-400">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>{t.wizard.tools.destructiveWarn}</span>
                    </div>
                  )}

                  {tool.enabled && tool.riskCategory === 'write' && (
                    <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{t.wizard.tools.writeWarn}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateTool(tool.id, { enabled: true, reviewStatus: 'accepted' })}
                    title={t.wizard.tools.accept}
                    className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-emerald-950/40"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateTool(tool.id, { enabled: false, reviewStatus: 'rejected' })}
                    title={t.wizard.tools.disable}
                    className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => revertTool(tool)}
                    title={t.wizard.tools.revert}
                    className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedSchemaId(isSchemaOpen ? null : tool.id)}
                    className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {isSchemaOpen ? t.wizard.tools.hideSchema : t.wizard.tools.showSchema}
                  </button>
                </div>
              </div>

              {isSchemaOpen && (
                <pre
                  dir="ltr"
                  className="mt-4 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-3 text-start font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-[#0a0b0d] dark:text-slate-200"
                >
                  {JSON.stringify(tool.inputSchema, null, 2)}
                </pre>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
            {t.wizard.tools.noMatch}
          </p>
        )}
      </div>
    </div>
  );
}
