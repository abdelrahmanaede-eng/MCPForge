import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Play,
  Terminal,
  XCircle,
} from 'lucide-react';
import { generateClientConfigs } from '../../lib/generator/client-configs';
import type { Translations } from '../../lib/i18n';
import type {
  ApiProjectConfig,
  ClientTarget,
  GeneratedFile,
  ToolDefinition,
  ValidationReport,
} from '../../lib/types';

interface Step7Props {
  t: Translations;
  files: GeneratedFile[];
  generating: boolean;
  error: string | null;
  onGenerate: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function StepGenerate({ t, files, generating, error, onGenerate, onNotify }: Step7Props) {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'README.md');
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) || files[0] || null;

  const copyFile = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    onNotify?.(t.common.copied, 'success');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t.wizard.generate.intro}
        </p>
        <button
          type="button"
          disabled={generating}
          onClick={onGenerate}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {generating
            ? t.wizard.generate.generating
            : files.length > 0
              ? t.wizard.generate.regenerate
              : t.wizard.generate.generate}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {files.length > 0 ? (
        <div className="grid overflow-hidden rounded-lg border border-slate-200 lg:grid-cols-12 dark:border-slate-800">
          <aside className="max-h-[520px] overflow-y-auto border-b border-slate-200 bg-slate-50 lg:col-span-4 lg:border-b-0 lg:border-e dark:border-slate-800 dark:bg-[#111317]">
            <div className="px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.wizard.generate.filesTitle} ({files.length})
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {files.map((file) => {
                const active = activeFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`flex w-full items-center gap-2 px-4 py-2 text-start font-mono text-xs transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span dir="ltr" className="truncate">{file.path}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex flex-col lg:col-span-8">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[#0a0b0d]">
              <span dir="ltr" className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
                {activeFile?.path}
              </span>
              <button
                type="button"
                onClick={copyFile}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t.common.copied : t.common.copy}</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="max-h-[475px] flex-1 overflow-auto bg-slate-950 p-4 text-start font-mono text-xs leading-relaxed text-slate-100"
            >
              {activeFile?.content}
            </pre>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-700">
          {t.wizard.generate.emptyHint}
        </div>
      )}
    </div>
  );
}

interface Step8Props {
  t: Translations;
  config: ApiProjectConfig;
  tools: ToolDefinition[];
  validation: ValidationReport | null;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function StepValidation({ t, config, tools, validation, onNotify }: Step8Props) {
  const enabledTools = useMemo(() => tools.filter((tl) => tl.enabled), [tools]);
  const [selectedToolId, setSelectedToolId] = useState<string>(enabledTools[0]?.id || '');
  const [argValues, setArgValues] = useState<Record<string, string>>({});
  const [simResult, setSimResult] = useState<string | null>(null);
  const [curlSnippet, setCurlSnippet] = useState<string | null>(null);
  const [curlCopied, setCurlCopied] = useState(false);

  const selectedTool =
    enabledTools.find((tl) => tl.id === selectedToolId) || enabledTools[0] || null;

  const buildCurl = (method: string, url: string, body: Record<string, unknown>) => {
    const parts = [`curl -X ${method} "${url}"`];
    if (config.auth.type === 'bearer') {
      parts.push(`  -H "Authorization: Bearer $API_TOKEN"`);
    } else if (config.auth.type === 'api_key_header') {
      parts.push(`  -H "${config.auth.headerName || 'X-API-Key'}: $API_KEY"`);
    } else if (config.auth.type === 'basic') {
      parts.push(`  -u "$API_USERNAME:$API_PASSWORD"`);
    }
    if (Object.keys(body).length > 0) {
      parts.push(`  -H "Content-Type: application/json"`);
      parts.push(`  -d '${JSON.stringify(body)}'`);
    }
    return parts.join(' \\\n');
  };

  const runDryValidation = () => {
    if (!selectedTool) return;
    const errors: string[] = [];
    const mapping = selectedTool.mappings[0];
    let renderedPath = mapping?.path || '/';
    const query: Record<string, string> = {};
    const body: Record<string, unknown> = {};

    for (const p of selectedTool.parameters) {
      const raw = (argValues[p.name] || '').trim();
      if (p.required && !raw) {
        errors.push(`Missing required parameter "${p.name}" (${p.type}).`);
        continue;
      }
      if (!raw) continue;
      if (p.type === 'integer' && !/^-?\d+$/.test(raw)) {
        errors.push(`Parameter "${p.name}" must be an integer.`);
      } else if (p.type === 'number' && Number.isNaN(Number(raw))) {
        errors.push(`Parameter "${p.name}" must be a number.`);
      } else if (p.type === 'boolean' && !['true', 'false'].includes(raw.toLowerCase())) {
        errors.push(`Parameter "${p.name}" must be "true" or "false".`);
      }

      if (p.location === 'path') {
        renderedPath = renderedPath.replace(`{${p.name}}`, encodeURIComponent(raw));
      } else if (p.location === 'query') {
        query[p.name] = raw;
      } else if (p.location === 'body') {
        body[p.name] = p.type === 'integer' ? Number(raw) : raw;
      }
    }

    if (errors.length > 0) {
      setSimResult(JSON.stringify({ valid: false, errors }, null, 2));
      setCurlSnippet(null);
      return;
    }

    const base = (config.baseUrl || 'https://api.example.com').replace(/\/+$/, '');
    const qs = new URLSearchParams(query).toString();
    const finalUrl = `${base}${renderedPath}${qs ? `?${qs}` : ''}`;
    const method = mapping?.method || 'GET';

    setSimResult(
      JSON.stringify(
        {
          valid: true,
          dryRunOnly: true,
          pinnedOrigin: base,
          plannedRequest: {
            method,
            url: finalUrl,
            authMode: config.auth.type,
            ...(Object.keys(body).length > 0 ? { jsonBody: body } : {}),
          },
          note: 'Simulated locally using schema validation. No live business API request was sent.',
        },
        null,
        2
      )
    );
    setCurlSnippet(buildCurl(method, finalUrl, body));
  };

  const handleCopyCurl = async () => {
    if (!curlSnippet) return;
    await navigator.clipboard.writeText(curlSnippet);
    setCurlCopied(true);
    onNotify?.(t.wizard.validation.curlCopied, 'success');
    setTimeout(() => setCurlCopied(false), 1500);
  };

  return (
    <div className="space-y-8">
      {validation && (
        <section className="space-y-4">
          <div className="grid grid-cols-3 gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.wizard.validation.passed}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {validation.passedCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.wizard.validation.warnings}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {validation.warningCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.wizard.validation.errors}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                {validation.errorCount}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {validation.checks.map((c) => (
              <div key={c.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                {c.status === 'pass' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : c.status === 'warn' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900 dark:text-white">{c.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Tool Playground (Dry-Run Schema Validator + cURL preview) */}
      <section className="space-y-4 rounded-lg border border-slate-200 p-5 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-950 dark:text-white">
            {t.wizard.validation.playgroundTitle}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.wizard.validation.playgroundDesc}
          </p>
        </div>

        {enabledTools.length === 0 ? (
          <p className="text-sm text-slate-500">{t.wizard.validation.noEnabledTools}</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t.wizard.validation.selectTool}
                </label>
                <select
                  dir="ltr"
                  value={selectedTool?.id || ''}
                  onChange={(e) => {
                    setSelectedToolId(e.target.value);
                    setArgValues({});
                    setSimResult(null);
                    setCurlSnippet(null);
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-start font-mono text-xs dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                >
                  {enabledTools.map((tl) => (
                    <option key={tl.id} value={tl.id}>
                      {tl.name} ({tl.mappings[0]?.method} {tl.mappings[0]?.path})
                    </option>
                  ))}
                </select>
              </div>

              {selectedTool?.parameters.map((p) => (
                <div key={p.name}>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    <span dir="ltr" className="font-mono font-medium text-slate-900 dark:text-white">
                      {p.name}
                    </span>
                    {p.required ? ' *' : ''} · {p.type} · {p.location}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    value={argValues[p.name] || ''}
                    onChange={(e) =>
                      setArgValues({ ...argValues, [p.name]: e.target.value })
                    }
                    placeholder={p.description}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-start font-mono text-xs dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={runDryValidation}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{t.wizard.validation.validateBtn}</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t.wizard.validation.outputLabel}
                </p>
                <pre
                  dir="ltr"
                  className="mt-1 min-h-[160px] overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 text-start font-mono text-xs text-slate-100 dark:border-slate-800"
                >
                  {simResult || t.wizard.validation.outputPlaceholder}
                </pre>
              </div>
              {curlSnippet && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                      <Terminal className="h-3.5 w-3.5" />
                      <span>{t.wizard.validation.curlLabel}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCurl}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {curlCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{curlCopied ? t.common.copied : t.wizard.validation.copyCurl}</span>
                    </button>
                  </div>
                  <pre
                    dir="ltr"
                    className="mt-1 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-start font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-200"
                  >
                    {curlSnippet}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface Step9Props {
  t: Translations;
  config: ApiProjectConfig;
  tools: ToolDefinition[];
  validation: ValidationReport | null;
  exporting: boolean;
  error: string | null;
  onExportZip: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function StepExport({
  t,
  config,
  tools,
  validation,
  exporting,
  error,
  onExportZip,
  onNotify,
}: Step9Props) {
  const configs = useMemo(() => generateClientConfigs(config), [config]);
  const [clientId, setClientId] = useState<ClientTarget>('claude_desktop');
  const [copied, setCopied] = useState(false);
  const [cmdCopied, setCmdCopied] = useState(false);

  const activeClient = configs.find((c) => c.id === clientId) || configs[0];
  const enabledCount = tools.filter((tl) => tl.enabled).length;

  const setupCommands = `cd ${config.serverName}
uv sync
uv run python setup_wizard.py
uv run python -m unittest discover -s tests
uv run python -m ${config.packageName}`;

  const copySnippet = async () => {
    await navigator.clipboard.writeText(activeClient.json);
    setCopied(true);
    onNotify?.(t.common.copied, 'success');
    setTimeout(() => setCopied(false), 1500);
  };

  const copyCommands = async () => {
    await navigator.clipboard.writeText(setupCommands);
    setCmdCopied(true);
    onNotify?.(t.common.copied, 'success');
    setTimeout(() => setCmdCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#111317]">
        <div>
          <h3 dir="ltr" className="text-start text-lg font-semibold text-slate-950 dark:text-white">
            {config.serverName}.zip
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {enabledCount} {t.wizard.export.enabledTools} · {t.wizard.export.authLabel} {config.auth.type} · {t.wizard.export.zeroCreds}
          </p>
        </div>
        <button
          type="button"
          disabled={exporting || Boolean(validation && validation.secretFindings.length > 0)}
          onClick={onExportZip}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? t.wizard.export.packaging : t.wizard.export.exportZip}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 p-5 dark:border-slate-800">
        <h4 className="text-sm font-semibold text-slate-950 dark:text-white">
          {t.wizard.export.connectTitle}
        </h4>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.wizard.export.connectNote}
        </p>

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {configs.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setClientId(c.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                clientId === c.id
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span dir="ltr" className="font-mono">{activeClient.configPath}</span>
            <button
              type="button"
              onClick={copySnippet}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.common.copied : t.wizard.export.copyJson}</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{activeClient.note}</p>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-md bg-slate-950 p-4 text-start font-mono text-xs text-slate-100"
          >
            {activeClient.json}
          </pre>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 p-5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t.wizard.export.nextSteps}
          </p>
          <button
            type="button"
            onClick={copyCommands}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {cmdCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{cmdCopied ? t.common.copied : t.wizard.export.copyCommands}</span>
          </button>
        </div>
        <pre
          dir="ltr"
          className="mt-2 overflow-x-auto rounded bg-slate-50 p-3 text-start font-mono text-slate-800 dark:bg-[#111317] dark:text-slate-200"
        >
          {setupCommands}
        </pre>
      </div>
    </div>
  );
}
