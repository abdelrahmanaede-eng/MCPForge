import { useState, type ChangeEvent, type DragEvent } from 'react';
import { FileUp, Globe, ListPlus, Plus, Trash2 } from 'lucide-react';
import type { Translations } from '../../lib/i18n';
import type { ManualEndpointInput } from '../../lib/openapi/parser';
import { SAMPLE_SPECS } from '../../lib/sample-specs';
import { toSnakeCaseIdentifier } from '../../lib/security';
import type {
  ApiProjectConfig,
  AuthType,
  HttpMethod,
  NormalizedOpenAPI,
  TransportMode,
} from '../../lib/types';

interface Step1Props {
  t: Translations;
  spec: NormalizedOpenAPI | null;
  onSpecLoaded: (spec: NormalizedOpenAPI, specUrl?: string) => void;
}

export function StepImport({ t, spec, onSpecLoaded }: Step1Props) {
  const [mode, setMode] = useState<'upload' | 'paste' | 'url' | 'manual'>('upload');
  const [pasteText, setPasteText] = useState('');
  const [specUrl, setSpecUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [manualTitle, setManualTitle] = useState('Custom Business API');
  const [manualBaseUrl, setManualBaseUrl] = useState('https://api.example.com');
  const [manualEndpoints, setManualEndpoints] = useState<ManualEndpointInput[]>([
    {
      method: 'GET',
      path: '/items',
      summary: 'List items',
      description: 'Retrieve a list of items.',
      tag: 'Items',
      requiresAuth: true,
      parameters: [
        { name: 'limit', in: 'query', type: 'integer', required: false, description: 'Maximum items to return' },
      ],
    },
    {
      method: 'GET',
      path: '/items/{id}',
      summary: 'Get item by ID',
      description: 'Fetch a single item record.',
      tag: 'Items',
      requiresAuth: true,
      parameters: [
        { name: 'id', in: 'path', type: 'string', required: true, description: 'Item identifier' },
      ],
    },
  ]);

  const parseContent = async (content: string, sourceType?: 'json' | 'yaml') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/spec/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, sourceType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse specification.');
      onSpecLoaded(data.spec as NormalizedOpenAPI);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const processFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setError(t.wizard.import.fileTooLarge);
      return;
    }
    const text = await file.text();
    const isYaml = /\.ya?ml$/i.test(file.name);
    await parseContent(text, isYaml ? 'yaml' : 'json');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleUrlImport = async () => {
    if (!specUrl.trim()) {
      setError(t.wizard.import.urlRequired);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/spec/import-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: specUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not import URL.');
      onSpecLoaded(data.spec as NormalizedOpenAPI, data.finalUrl || specUrl.trim());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualBuild = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/spec/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meta: {
            title: manualTitle.trim() || 'Custom API',
            description: 'Manually defined REST API specification.',
            version: '1.0.0',
            baseUrl: manualBaseUrl.trim(),
          },
          endpoints: manualEndpoints,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not build manual specification.');
      onSpecLoaded(data.spec as NormalizedOpenAPI);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sample presets */}
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.wizard.import.sampleTitle}
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {SAMPLE_SPECS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={loading}
              onClick={() => parseContent(preset.content, preset.format)}
              className="rounded-lg border border-slate-200 p-4 text-start transition-colors hover:border-blue-500 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:hover:border-blue-500 dark:hover:bg-slate-900/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {preset.label}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {preset.format.toUpperCase()}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {preset.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Mode segmented tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
        {[
          { id: 'upload', label: t.wizard.import.tabUpload, icon: FileUp },
          { id: 'paste', label: t.wizard.import.tabPaste, icon: FileUp },
          { id: 'url', label: t.wizard.import.tabUrl, icon: Globe },
          { id: 'manual', label: t.wizard.import.tabManual, icon: ListPlus },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as typeof mode);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {mode === 'upload' && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 text-center transition-colors ${
            dragActive
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/25'
              : 'border-slate-300 hover:border-blue-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-blue-500 dark:hover:bg-slate-900/40'
          }`}
        >
          <FileUp className={`h-6 w-6 ${dragActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
          <span className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
            {dragActive ? t.wizard.import.uploadDropActive : t.wizard.import.uploadTitle}
          </span>
          <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.wizard.import.uploadHint}
          </span>
          <input
            type="file"
            accept=".json,.yaml,.yml,application/json,text/yaml"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      )}

      {mode === 'paste' && (
        <div className="space-y-3">
          <textarea
            dir="ltr"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={10}
            placeholder='{"openapi": "3.0.3", "info": {"title": "My API", "version": "1.0.0"}, "paths": { ... }}'
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-start font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-slate-100"
          />
          <button
            type="button"
            disabled={loading || !pasteText.trim()}
            onClick={() => parseContent(pasteText)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? t.wizard.import.parsing : t.wizard.import.parseButton}
          </button>
        </div>
      )}

      {mode === 'url' && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-5 dark:border-slate-800">
          <label className="block text-sm font-medium text-slate-900 dark:text-white">
            {t.wizard.import.urlLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              dir="ltr"
              type="url"
              value={specUrl}
              onChange={(e) => setSpecUrl(e.target.value)}
              placeholder="https://petstore3.swagger.io/api/v3/openapi.json"
              className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-start text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
            <button
              type="button"
              disabled={loading}
              onClick={handleUrlImport}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loading ? t.wizard.import.fetching : t.wizard.import.fetchButton}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.wizard.import.urlSecurityNote}
          </p>
        </div>
      )}

      {mode === 'manual' && (
        <div className="space-y-4 rounded-lg border border-slate-200 p-5 dark:border-slate-800">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.wizard.import.manualTitleLabel}
              </label>
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.wizard.import.manualBaseUrlLabel}
              </label>
              <input
                dir="ltr"
                type="url"
                value={manualBaseUrl}
                onChange={(e) => setManualBaseUrl(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            {manualEndpoints.map((ep, idx) => (
              <div
                key={idx}
                className="grid items-center gap-2 rounded-md border border-slate-200 p-3 sm:grid-cols-12 dark:border-slate-800"
              >
                <select
                  value={ep.method}
                  onChange={(e) => {
                    const next = [...manualEndpoints];
                    next[idx] = { ...ep, method: e.target.value as HttpMethod };
                    setManualEndpoints(next);
                  }}
                  className="rounded border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs sm:col-span-2 dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                >
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <input
                  dir="ltr"
                  type="text"
                  value={ep.path}
                  onChange={(e) => {
                    const next = [...manualEndpoints];
                    next[idx] = { ...ep, path: e.target.value };
                    setManualEndpoints(next);
                  }}
                  placeholder="/resource/{id}"
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-start font-mono text-xs sm:col-span-4 dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                />
                <input
                  type="text"
                  value={ep.summary}
                  onChange={(e) => {
                    const next = [...manualEndpoints];
                    next[idx] = { ...ep, summary: e.target.value };
                    setManualEndpoints(next);
                  }}
                  placeholder={t.wizard.import.endpointSummaryPlaceholder}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-5 dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setManualEndpoints(manualEndpoints.filter((_, i) => i !== idx))
                  }
                  disabled={manualEndpoints.length <= 1}
                  className="justify-self-end rounded p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30 sm:col-span-1"
                  aria-label={t.wizard.import.removeEndpoint}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setManualEndpoints([
                  ...manualEndpoints,
                  { method: 'GET', path: '/new-endpoint', summary: 'New endpoint', tag: 'General', requiresAuth: true },
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.wizard.import.addEndpoint}</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleManualBuild}
              className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? t.wizard.import.building : t.wizard.import.buildManual}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {spec && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50/60 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                {t.wizard.import.loadedPrefix} {spec.title}
              </p>
              <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                {spec.summary.totalEndpoints} {t.wizard.import.endpointsCount} · OpenAPI {spec.specVersion} · {t.wizard.import.sourceLabel} {spec.sourceType}
              </p>
            </div>
            <span dir="ltr" className="font-mono text-xs text-emerald-800 dark:text-emerald-300">
              {spec.baseUrl || t.wizard.import.baseUrlPending}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

interface Step2Props {
  t: Translations;
  config: ApiProjectConfig;
  onChange: (next: ApiProjectConfig) => void;
}

export function StepConfiguration({ t, config, onChange }: Step2Props) {
  const update = (patch: Partial<ApiProjectConfig>) => onChange({ ...config, ...patch });

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.projectName}
        </label>
        <input
          type="text"
          value={config.projectName}
          onChange={(e) => update({ projectName: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.apiName}
        </label>
        <input
          type="text"
          value={config.apiName}
          onChange={(e) => update({ apiName: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.apiDescription}
        </label>
        <textarea
          rows={2}
          value={config.apiDescription}
          onChange={(e) => update({ apiDescription: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.baseUrl}
        </label>
        <input
          dir="ltr"
          type="url"
          value={config.baseUrl}
          onChange={(e) => update({ baseUrl: e.target.value })}
          placeholder="https://api.example.com/v1"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.serverName}
        </label>
        <input
          dir="ltr"
          type="text"
          value={config.serverName}
          onChange={(e) => {
            const serverName = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
            update({
              serverName,
              packageName: toSnakeCaseIdentifier(serverName, 'generated_server'),
            });
          }}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.packageName}
        </label>
        <input
          dir="ltr"
          type="text"
          value={config.packageName}
          onChange={(e) =>
            update({ packageName: toSnakeCaseIdentifier(e.target.value, 'generated_server') })
          }
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.apiVersion}
        </label>
        <input
          dir="ltr"
          type="text"
          value={config.apiVersion}
          onChange={(e) => update({ apiVersion: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.timeout}
        </label>
        <input
          dir="ltr"
          type="number"
          min={5}
          max={120}
          value={config.timeoutSeconds}
          onChange={(e) =>
            update({ timeoutSeconds: Math.min(120, Math.max(5, Number(e.target.value) || 30)) })
          }
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm tabular-nums dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.transport}
        </label>
        <select
          value={config.transportMode}
          onChange={(e) => update({ transportMode: e.target.value as TransportMode })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        >
          <option value="stdio">{t.wizard.settings.transportStdio}</option>
          <option value="both">{t.wizard.settings.transportBoth}</option>
          <option value="streamable-http">{t.wizard.settings.transportHttp}</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.tenantId}
        </label>
        <input
          dir="ltr"
          type="text"
          value={config.tenantId}
          onChange={(e) => update({ tenantId: e.target.value })}
          placeholder="org-acme"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.wizard.settings.notes}
        </label>
        <textarea
          rows={2}
          value={config.apiNotes}
          onChange={(e) => update({ apiNotes: e.target.value })}
          placeholder={t.wizard.settings.notesPlaceholder}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
        />
      </div>
    </div>
  );
}

interface Step3Props {
  t: Translations;
  config: ApiProjectConfig;
  onChange: (next: ApiProjectConfig) => void;
}

const AUTH_ENV_VARS: Record<AuthType, string> = {
  none: 'API_AUTH_TYPE=none',
  bearer: 'API_TOKEN',
  api_key_header: 'API_KEY, API_KEY_HEADER_NAME',
  api_key_query: 'API_KEY, API_KEY_QUERY_NAME',
  basic: 'API_USERNAME, API_PASSWORD',
  oauth2_client_credentials: 'OAUTH_TOKEN_URL, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET',
};

const AUTH_IDS: AuthType[] = [
  'none',
  'bearer',
  'api_key_header',
  'api_key_query',
  'basic',
  'oauth2_client_credentials',
];

export function StepAuthentication({ t, config, onChange }: Step3Props) {
  const updateAuth = (patch: Partial<ApiProjectConfig['auth']>) =>
    onChange({ ...config, auth: { ...config.auth, ...patch } });

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-300">
        {t.wizard.auth.notice}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {AUTH_IDS.map((id) => {
          const active = config.auth.type === id;
          const opt = t.wizard.auth.options[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => updateAuth({ type: id })}
              className={`rounded-lg border p-4 text-start transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/50'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {opt.title}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {opt.desc}
              </p>
              <p dir="ltr" className="mt-2 text-start font-mono text-[11px] text-slate-600 dark:text-slate-400">
                {t.wizard.auth.envPrefix} {AUTH_ENV_VARS[id]}
              </p>
            </button>
          );
        })}
      </div>

      {config.auth.type === 'api_key_header' && (
        <div className="max-w-sm">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.wizard.auth.headerName}
          </label>
          <input
            dir="ltr"
            type="text"
            value={config.auth.headerName}
            onChange={(e) => updateAuth({ headerName: e.target.value })}
            placeholder="X-API-Key"
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
          />
        </div>
      )}

      {config.auth.type === 'api_key_query' && (
        <div className="max-w-sm">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.wizard.auth.queryName}
          </label>
          <input
            dir="ltr"
            type="text"
            value={config.auth.queryParamName}
            onChange={(e) => updateAuth({ queryParamName: e.target.value })}
            placeholder="api_key"
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
          />
        </div>
      )}

      {config.auth.type === 'oauth2_client_credentials' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.wizard.auth.oauthTokenUrl}
            </label>
            <input
              dir="ltr"
              type="url"
              value={config.auth.oauthTokenUrl}
              onChange={(e) => updateAuth({ oauthTokenUrl: e.target.value })}
              placeholder="https://auth.example.com/oauth/token"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.wizard.auth.oauthScopes}
            </label>
            <input
              dir="ltr"
              type="text"
              value={config.auth.oauthScopes}
              onChange={(e) => updateAuth({ oauthScopes: e.target.value })}
              placeholder="read:orders read:customers"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-sm dark:border-slate-700 dark:bg-[#111317] dark:text-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
