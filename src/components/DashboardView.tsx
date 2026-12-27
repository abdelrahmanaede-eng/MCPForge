import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Copy,
  Download,
  Mail,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { ProvidersStatusResponse, StoredProjectSummary } from '../lib/types';

interface DashboardViewProps {
  t: Translations;
  projects: StoredProjectSummary[];
  providerStatus: ProvidersStatusResponse | null;
  onNewProject: () => void;
  onOpenProject: (project: StoredProjectSummary) => void;
  onDuplicateProject: (project: StoredProjectSummary) => void;
  onImportProject: (project: StoredProjectSummary) => void;
  onDeleteProject: (id: string) => void;
  onOpenConfiguration?: () => void;
  onOpenDocs: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

type StatusFilter = 'all' | StoredProjectSummary['status'];

export function DashboardView({
  t,
  projects,
  providerStatus,
  onNewProject,
  onOpenProject,
  onDuplicateProject,
  onImportProject,
  onDeleteProject,
  onOpenConfiguration,
  onOpenDocs,
  onNotify,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalEndpoints = projects.reduce((sum, p) => sum + p.endpointCount, 0);
  const totalTools = projects.reduce((sum, p) => sum + p.toolCount, 0);
  const totalEnabled = projects.reduce((sum, p) => sum + p.enabledToolCount, 0);
  const exportedCount = projects.filter((p) => p.status === 'exported').length;

  const statusLabel = (s: StoredProjectSummary['status']) => {
    if (s === 'draft') return t.dashboard.statusDraft;
    if (s === 'analyzed') return t.dashboard.statusAnalyzed;
    if (s === 'generated') return t.dashboard.statusGenerated;
    return t.dashboard.statusExported;
  };

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.projectName.toLowerCase().includes(q) ||
        p.apiName.toLowerCase().includes(q) ||
        p.serverName.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const handleExportBackup = (project: StoredProjectSummary) => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.serverName || 'mcp-project'}-backup.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify?.(`${project.serverName}-backup.json`, 'success');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Partial<StoredProjectSummary>;
      if (
        !parsed ||
        typeof parsed.projectName !== 'string' ||
        !parsed.config ||
        !Array.isArray(parsed.tools)
      ) {
        onNotify?.(t.dashboard.importError, 'error');
        return;
      }
      const now = new Date().toISOString();
      const imported: StoredProjectSummary = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        projectName: parsed.projectName,
        apiName: parsed.apiName || parsed.config.apiName || parsed.projectName,
        apiDescription: parsed.apiDescription || parsed.config.apiDescription || '',
        baseUrl: parsed.baseUrl || parsed.config.baseUrl || '',
        serverName: parsed.serverName || parsed.config.serverName || 'imported-mcp',
        endpointCount: parsed.spec?.summary.totalEndpoints ?? parsed.endpointCount ?? 0,
        toolCount: parsed.tools.length,
        enabledToolCount: parsed.tools.filter((tl) => tl.enabled).length,
        authType: parsed.config.auth?.type || 'bearer',
        transportMode: parsed.config.transportMode || 'both',
        lastProviderUsed: parsed.lastProviderUsed || 'none',
        status: parsed.status || 'draft',
        createdAt: now,
        updatedAt: now,
        config: parsed.config,
        spec: parsed.spec || null,
        tools: parsed.tools,
        aiAnalysis: parsed.aiAnalysis || null,
      };
      onImportProject(imported);
      onNotify?.(t.dashboard.importSuccess, 'success');
    } catch {
      onNotify?.(t.dashboard.importError, 'error');
    }
  };

  const handleDeleteClick = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => {
        setConfirmDeleteId((cur) => (cur === id ? null : cur));
      }, 3000);
      return;
    }
    setConfirmDeleteId(null);
    onDeleteProject(id);
    onNotify?.(t.dashboard.deleteSuccess, 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.dashboard.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t.dashboard.importJson}</span>
          </button>
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{t.dashboard.newProject}</span>
          </motion.button>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.recentProjects}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
            {projects.length}
          </p>
        </div>
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.endpointLabel}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
            {totalEndpoints}
          </p>
        </div>
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.toolLabel}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
            {totalEnabled} / {totalTools}
          </p>
        </div>
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.exportedLabel}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
            {exportedCount}
          </p>
        </div>
      </div>

      {/* Projects Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">
            {t.dashboard.recentProjects}
          </h2>
          {projects.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute start-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.dashboard.searchPlaceholder}
                  className="w-56 rounded-md border border-slate-300 bg-white py-1.5 ps-8 pe-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111317] dark:text-white"
                />
              </div>
              <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                {(
                  [
                    { id: 'all', label: t.dashboard.filterAll },
                    { id: 'draft', label: t.dashboard.statusDraft },
                    { id: 'analyzed', label: t.dashboard.statusAnalyzed },
                    { id: 'generated', label: t.dashboard.statusGenerated },
                    { id: 'exported', label: t.dashboard.statusExported },
                  ] as Array<{ id: StatusFilter; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-700">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.dashboard.noProjects}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {t.dashboard.noProjectsHint}
            </p>
            <button
              type="button"
              onClick={onNewProject}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              <span>{t.dashboard.newProject}</span>
            </button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-6 py-10 text-center dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.dashboard.noMatches}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.noMatchesHint}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[680px] border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-400">
                  <th className="px-4 py-3 text-start">{t.dashboard.colProject}</th>
                  <th className="px-4 py-3 text-start">{t.dashboard.colAuth}</th>
                  <th className="px-4 py-3 text-end">{t.dashboard.colEndpoints}</th>
                  <th className="px-4 py-3 text-end">{t.dashboard.colEnabledTools}</th>
                  <th className="px-4 py-3 text-start">{t.dashboard.colState}</th>
                  <th className="px-4 py-3 text-end">{t.dashboard.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {project.projectName}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {project.serverName} · {project.apiName}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {project.authType}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-slate-700 dark:text-slate-300">
                      {project.endpointCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-slate-700 dark:text-slate-300">
                      {project.enabledToolCount} / {project.toolCount}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {statusLabel(project.status)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project)}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {t.dashboard.openProject}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDuplicateProject(project);
                            onNotify?.(t.dashboard.duplicateSuccess, 'success');
                          }}
                          title={t.dashboard.duplicateProject}
                          aria-label={`${t.dashboard.duplicateProject} ${project.projectName}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportBackup(project)}
                          title={t.dashboard.exportJson}
                          aria-label={`${t.dashboard.exportJson} ${project.projectName}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(project.id)}
                          aria-label={`${t.dashboard.deleteProject} ${project.projectName}`}
                          className={`inline-flex items-center gap-1 rounded p-1.5 text-xs font-medium transition-colors ${
                            confirmDeleteId === project.id
                              ? 'bg-rose-50 px-2 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {confirmDeleteId === project.id && (
                            <span>{t.dashboard.confirmDelete}</span>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Provider Availability */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-6 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              {t.dashboard.providers}
            </h2>
            {onOpenConfiguration && (
              <button
                type="button"
                onClick={onOpenConfiguration}
                className="text-xs font-medium text-blue-600 hover:underline underline-offset-4 whitespace-nowrap dark:text-blue-400"
              >
                {t.dashboard.configuration}
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.providersHint}
          </p>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {(
              providerStatus?.providers || [
                {
                  id: 'gemini',
                  label: 'Google Gemini',
                  configured: false,
                  model: 'gemini-helium',
                  mode: 'byok_only' as const,
                },
                {
                  id: 'groq',
                  label: 'Groq',
                  configured: false,
                  model: 'llama-3.3-70b-versatile',
                  mode: 'byok_only' as const,
                },
                {
                  id: 'openrouter',
                  label: 'OpenRouter',
                  configured: false,
                  model: 'openai/gpt-4o-mini',
                  mode: 'byok_only' as const,
                },
              ]
            ).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 py-3 text-sm">
                <div className="min-w-0">
                  <span className="font-medium text-slate-900 dark:text-white">{p.label}</span>
                  <span dir="ltr" className="ms-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {p.model}
                  </span>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    p.configured
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p.configured ? t.dashboard.platformConfigured : t.dashboard.byokOrDeterministic}
                </span>
              </div>
            ))}
          </div>
          {providerStatus && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.rateLimiterPrefix}{' '}
              {providerStatus.rateLimitMode === 'external'
                ? t.dashboard.rateLimiterExternal
                : t.dashboard.rateLimiterMemory}
              {providerStatus.adminPasscodeRequired
                ? ` · ${t.dashboard.passcodeProtected}`
                : ''}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-slate-200 p-6 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              {t.dashboard.standaloneTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.dashboard.standaloneDescPrefix}{' '}
              <code dir="ltr" className="font-mono text-xs">
                uv run python -m &lt;package&gt;
              </code>{' '}
              {t.dashboard.standaloneDescSuffix}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDocs}
            className="mt-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-blue-600 hover:underline underline-offset-4 dark:text-blue-400"
          >
            <span>{t.dashboard.readGuide}</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Quiet owner footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>{t.creator.ownedBy}</span>
        <a
          href={`mailto:${t.creator.email}`}
          className="inline-flex items-center gap-1.5 font-mono hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400"
        >
          <Mail className="h-3.5 w-3.5" />
          <span dir="ltr">{t.creator.email}</span>
        </a>
      </footer>
    </motion.div>
  );
}
