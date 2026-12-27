import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Save, Zap } from 'lucide-react';
import {
  applyAISuggestionsToTools,
  generateDeterministicTools,
} from '../lib/generator/deterministic-tools';
import type { Translations } from '../lib/i18n';
import { toSnakeCaseIdentifier } from '../lib/security';
import type {
  AIAnalysisResult,
  AIProviderId,
  ApiProjectConfig,
  ByokSessionConfig,
  ConcreteAIProviderId,
  GeneratedFile,
  Locale,
  NormalizedOpenAPI,
  ProvidersStatusResponse,
  StoredProjectSummary,
  ToolDefinition,
  ValidationReport,
} from '../lib/types';
import { StepAnalysis, StepProvider, StepToolReview } from './wizard/StepAnalysisAndTools';
import { StepExport, StepGenerate, StepValidation } from './wizard/StepGenerateAndExport';
import { StepAuthentication, StepConfiguration, StepImport } from './wizard/StepImport';

interface WizardViewProps {
  t: Translations;
  locale: Locale;
  initialProject: StoredProjectSummary | null;
  providerStatus: ProvidersStatusResponse | null;
  byokConfig: ByokSessionConfig;
  onOpenConfiguration: () => void;
  onSaveProject: (project: StoredProjectSummary) => void;
  onExit: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

function makeDefaultConfig(spec?: NormalizedOpenAPI | null): ApiProjectConfig {
  const baseName = spec?.title || 'my-api';
  const serverName = `${baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'api'}-mcp`;
  return {
    projectName: spec?.title || 'New MCP Project',
    apiName: spec?.title || 'My REST API',
    apiDescription: spec?.description || '',
    baseUrl: spec?.baseUrl || '',
    apiVersion: spec?.version || '1.0.0',
    specUrl: '',
    serverName,
    packageName: toSnakeCaseIdentifier(serverName, 'generated_server'),
    timeoutSeconds: 30,
    customHeaders: [],
    apiNotes: '',
    tenantId: '',
    apiRestrictions: '',
    transportMode: 'both',
    httpPort: 8000,
    auth: {
      type: 'bearer',
      headerName: 'X-API-Key',
      queryParamName: 'api_key',
      tokenPrefix: 'Bearer',
      oauthTokenUrl: '',
      oauthScopes: '',
    },
  };
}

export function WizardView({
  t,
  locale,
  initialProject,
  providerStatus,
  byokConfig,
  onOpenConfiguration,
  onSaveProject,
  onExit,
  onNotify,
}: WizardViewProps) {
  const [step, setStep] = useState(initialProject?.spec ? 4 : 0);
  const [direction, setDirection] = useState(1);
  const [projectId] = useState(
    () => initialProject?.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const [createdAt] = useState(() => initialProject?.createdAt || new Date().toISOString());

  const [spec, setSpec] = useState<NormalizedOpenAPI | null>(initialProject?.spec || null);
  const [config, setConfig] = useState<ApiProjectConfig>(
    initialProject?.config || makeDefaultConfig(null)
  );
  const [tools, setTools] = useState<ToolDefinition[]>(initialProject?.tools || []);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(
    initialProject?.aiAnalysis || null
  );

  // Ephemeral AI keys — kept strictly in React memory, never saved to localStorage
  const [selectedProvider, setSelectedProvider] = useState<AIProviderId>(
    byokConfig.preferredProvider || 'auto'
  );
  const [byokApiKey, setByokApiKey] = useState('');
  const [modelOverride, setModelOverride] = useState('');
  const [platformPasscode, setPlatformPasscode] = useState('');

  const [files, setFiles] = useState<GeneratedFile[]>([]);
  const [validation, setValidation] = useState<ValidationReport | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const goToStep = (next: number) => {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  const persistSnapshot = (
    status: StoredProjectSummary['status'],
    override?: {
      nextConfig?: ApiProjectConfig;
      nextSpec?: NormalizedOpenAPI | null;
      nextTools?: ToolDefinition[];
      nextAnalysis?: AIAnalysisResult | null;
    },
    silent = false
  ) => {
    const c = override?.nextConfig ?? config;
    const s = override?.nextSpec ?? spec;
    const tl = override?.nextTools ?? tools;
    const an = override?.nextAnalysis ?? aiAnalysis;
    onSaveProject({
      id: projectId,
      projectName: c.projectName,
      apiName: c.apiName,
      apiDescription: c.apiDescription,
      baseUrl: c.baseUrl,
      serverName: c.serverName,
      endpointCount: s?.summary.totalEndpoints ?? 0,
      toolCount: tl.length,
      enabledToolCount: tl.filter((x) => x.enabled).length,
      authType: c.auth.type,
      transportMode: c.transportMode,
      lastProviderUsed: an?.providerUsed || 'none',
      status,
      createdAt,
      updatedAt: new Date().toISOString(),
      config: c,
      spec: s,
      tools: tl,
      aiAnalysis: an,
    });
    if (!silent) {
      setSavedNotice(true);
      onNotify?.(t.wizard.saved, 'success');
      setTimeout(() => setSavedNotice(false), 1800);
    }
  };

  const handleSpecLoaded = (loadedSpec: NormalizedOpenAPI, importedUrl?: string) => {
    setSpec(loadedSpec);
    const derived = makeDefaultConfig(loadedSpec);
    const scheme = loadedSpec.summary.securitySchemes[0];
    if (scheme) {
      if (scheme.type === 'apiKey' && scheme.in === 'header') {
        derived.auth.type = 'api_key_header';
        derived.auth.headerName = scheme.paramName || 'X-API-Key';
      } else if (scheme.type === 'apiKey' && scheme.in === 'query') {
        derived.auth.type = 'api_key_query';
        derived.auth.queryParamName = scheme.paramName || 'api_key';
      } else if (scheme.type === 'http' && scheme.scheme === 'basic') {
        derived.auth.type = 'basic';
      } else if (scheme.type === 'http' && scheme.scheme === 'bearer') {
        derived.auth.type = 'bearer';
      } else if (scheme.type === 'oauth2') {
        derived.auth.type = 'oauth2_client_credentials';
      }
    } else if (loadedSpec.endpoints.every((e) => !e.requiresAuth)) {
      derived.auth.type = 'none';
    }
    if (importedUrl) derived.specUrl = importedUrl;

    const initialTools = generateDeterministicTools(loadedSpec);
    setConfig(derived);
    setTools(initialTools);
    setAiAnalysis(null);
    setFiles([]);
    setValidation(null);
    persistSnapshot(
      'draft',
      {
        nextConfig: derived,
        nextSpec: loadedSpec,
        nextTools: initialTools,
        nextAnalysis: null,
      },
      true
    );
    onNotify?.(`${t.wizard.import.loadedPrefix} ${loadedSpec.title}`, 'success');
  };

  const handleRunAnalysis = async () => {
    if (!spec) return;
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const byokKeys: Partial<Record<ConcreteAIProviderId, { apiKey?: string; model?: string }>> = {};
      for (const pid of ['gemini', 'groq', 'openrouter'] as const) {
        const entry = byokConfig.keys[pid];
        if (entry?.apiKey.trim()) {
          byokKeys[pid] = {
            apiKey: entry.apiKey.trim(),
            model: entry.model.trim() || undefined,
          };
        }
      }
      const hasAnyConfiguredUserKey =
        Boolean(byokApiKey.trim()) || Object.keys(byokKeys).length > 0;

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (byokApiKey.trim()) headers['X-BYOK-API-Key'] = byokApiKey.trim();
      if (!hasAnyConfiguredUserKey && !byokConfig.useOnlyOwnKeys && platformPasscode.trim()) {
        headers['X-Platform-Passcode'] = platformPasscode.trim();
      }

      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          spec,
          provider: selectedProvider,
          modelOverride: modelOverride.trim() || undefined,
          byokKeys: Object.keys(byokKeys).length > 0 ? byokKeys : undefined,
          useOnlyOwnKeys: byokConfig.useOnlyOwnKeys,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      const analysis = data.analysis as AIAnalysisResult;
      const baseTools = generateDeterministicTools(spec);
      const mergedTools = applyAISuggestionsToTools(baseTools, analysis);

      setAiAnalysis(analysis);
      setTools(mergedTools);
      persistSnapshot('analyzed', { nextTools: mergedTools, nextAnalysis: analysis }, true);
      goToStep(4);
    } catch (err) {
      setAnalysisError((err as Error).message);
      onNotify?.((err as Error).message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/mcp/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, tools }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed.');
      setFiles(data.files as GeneratedFile[]);
      setValidation(data.validation as ValidationReport);
      persistSnapshot('generated', undefined, true);
    } catch (err) {
      setGenError((err as Error).message);
      onNotify?.((err as Error).message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleQuickGenerate = async () => {
    if (!spec) return;
    goToStep(6);
    await handleGenerate();
  };

  const handleExportZip = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const res = await fetch('/api/mcp/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, tools }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Export failed.' }));
        throw new Error(data.error || 'Export failed.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.serverName || 'generated-mcp-server'}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      persistSnapshot('exported', undefined, true);
      onNotify?.(t.wizard.export.exportSuccess, 'success');
    } catch (err) {
      setExportError((err as Error).message);
      onNotify?.((err as Error).message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const goNext = async () => {
    if (step === 0 && !spec) return;
    const nextStep = Math.min(8, step + 1);
    goToStep(nextStep);
    if (nextStep === 6 && files.length === 0) {
      await handleGenerate();
    }
  };

  const stepTitles = [
    t.wizard.step1Title,
    t.wizard.step2Title,
    t.wizard.step3Title,
    t.wizard.step4Title,
    t.wizard.step5Title,
    t.wizard.step6Title,
    t.wizard.step7Title,
    t.wizard.step8Title,
    t.wizard.step9Title,
  ];

  const progressPct = Math.round(((step + 1) / 9) * 100);
  const slideOffset = direction * (locale === 'ar' ? -18 : 18);

  return (
    <div className="space-y-6">
      {/* Header bar with progress bar */}
      <div className="space-y-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
              {t.wizard.stepCounter} {step + 1} / 9 · {config.projectName} · {progressPct}%
            </p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {stepTitles[step]}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {spec && step < 6 && (
              <button
                type="button"
                onClick={handleQuickGenerate}
                title={t.wizard.quickGenerateHint}
                className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{t.wizard.quickGenerate}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => persistSnapshot(files.length > 0 ? 'generated' : 'draft')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savedNotice ? t.wizard.saved : t.wizard.saveDraft}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:text-white"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>

        {/* Smooth GPU progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/80">
          <motion.div
            className="h-full origin-start rounded-full bg-blue-600 dark:bg-blue-500"
            initial={false}
            animate={{ scaleX: (step + 1) / 9 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: locale === 'ar' ? 'right center' : 'left center' }}
          />
        </div>
      </div>

      {/* Horizontal Stepper */}
      <nav aria-label="Wizard steps" className="overflow-x-auto pb-1">
        <ol className="flex min-w-max items-center gap-1">
          {t.wizard.steps.map((label, idx) => {
            const active = idx === step;
            const disabled = idx > 0 && !spec;
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={async () => {
                    goToStep(idx);
                    if (idx === 6 && files.length === 0 && spec) {
                      await handleGenerate();
                    }
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
                    active
                      ? 'bg-blue-600 text-white'
                      : idx < step
                        ? 'text-slate-900 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="font-mono">{idx + 1}.</span> {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Animated active step panel */}
      <div className="min-h-[380px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: slideOffset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -slideOffset }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {step === 0 && <StepImport t={t} spec={spec} onSpecLoaded={handleSpecLoaded} />}
            {step === 1 && <StepConfiguration t={t} config={config} onChange={setConfig} />}
            {step === 2 && <StepAuthentication t={t} config={config} onChange={setConfig} />}
            {step === 3 && (
              <StepProvider
                t={t}
                selectedProvider={selectedProvider}
                onSelectProvider={setSelectedProvider}
                byokApiKey={byokApiKey}
                onByokChange={setByokApiKey}
                modelOverride={modelOverride}
                onModelOverrideChange={setModelOverride}
                platformPasscode={platformPasscode}
                onPlatformPasscodeChange={setPlatformPasscode}
                providerStatus={providerStatus}
                byokConfig={byokConfig}
                onOpenConfiguration={onOpenConfiguration}
                analyzing={analyzing}
                error={analysisError}
                onRunAnalysis={handleRunAnalysis}
              />
            )}
            {step === 4 && spec && <StepAnalysis t={t} spec={spec} aiAnalysis={aiAnalysis} />}
            {step === 5 && <StepToolReview t={t} tools={tools} onChangeTools={setTools} />}
            {step === 6 && (
              <StepGenerate
                t={t}
                files={files}
                generating={generating}
                error={genError}
                onGenerate={handleGenerate}
                onNotify={onNotify}
              />
            )}
            {step === 7 && (
              <StepValidation
                t={t}
                config={config}
                tools={tools}
                validation={validation}
                onNotify={onNotify}
              />
            )}
            {step === 8 && (
              <StepExport
                t={t}
                config={config}
                tools={tools}
                validation={validation}
                exporting={exporting}
                error={exportError}
                onExportZip={handleExportZip}
                onNotify={onNotify}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer navigation */}
      <div className="flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => (step === 0 ? onExit() : goToStep(step - 1))}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className={`h-4 w-4 ${locale === 'ar' ? 'rotate-180' : ''}`} />
          <span>{step === 0 ? t.nav.dashboard : t.wizard.back}</span>
        </button>

        {step < 8 && (
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            disabled={step === 0 && !spec}
            onClick={goNext}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <span>{t.wizard.next}</span>
            <ArrowRight className={`h-4 w-4 ${locale === 'ar' ? 'rotate-180' : ''}`} />
          </motion.button>
        )}
      </div>
    </div>
  );
}
