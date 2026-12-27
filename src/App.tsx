import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  BookOpen,
  Globe,
  KeyRound,
  LayoutDashboard,
  Mail,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react';
import { ConfigurationView } from './components/ConfigurationView';
import { DashboardView } from './components/DashboardView';
import { DocsView } from './components/DocsView';
import { LandingPage } from './components/LandingPage';
import { ToastViewport, type ToastMessage } from './components/Toast';
import { WizardView } from './components/WizardView';
import { TRANSLATIONS } from './lib/i18n';
import {
  loadPrefs,
  loadStoredProjects,
  savePrefs,
  saveStoredProjects,
} from './lib/storage';
import type {
  ByokSessionConfig,
  Locale,
  ProvidersStatusResponse,
  StoredProjectSummary,
  ThemeMode,
} from './lib/types';

type View = 'landing' | 'dashboard' | 'wizard' | 'configuration' | 'docs';

function createEmptyByokConfig(): ByokSessionConfig {
  return {
    keys: {
      gemini: { apiKey: '', model: '' },
      groq: { apiKey: '', model: '' },
      openrouter: { apiKey: '', model: '' },
    },
    preferredProvider: 'auto',
    useOnlyOwnKeys: true,
  };
}

export default function App() {
  const [prefs, setPrefs] = useState<{ theme: ThemeMode; locale: Locale }>(() => loadPrefs());
  const [view, setView] = useState<View>('landing');
  const [projects, setProjects] = useState<StoredProjectSummary[]>(() => loadStoredProjects());
  const [activeProject, setActiveProject] = useState<StoredProjectSummary | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProvidersStatusResponse | null>(null);
  // Ephemeral BYOK keys held strictly in React state (never stored in localStorage)
  const [byokConfig, setByokConfig] = useState<ByokSessionConfig>(() => createEmptyByokConfig());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = TRANSLATIONS[prefs.locale];

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const userKeysCount = (['gemini', 'groq', 'openrouter'] as const).filter(
    (id) => byokConfig.keys[id].apiKey.trim().length > 0
  ).length;

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = prefs.locale === 'ar' ? 'rtl' : 'ltr';
    root.lang = prefs.locale;
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    saveStoredProjects(projects);
  }, [projects]);

  useEffect(() => {
    fetch('/api/providers/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setProviderStatus(data as ProvidersStatusResponse);
      })
      .catch(() => {
        // leave null if offline
      });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const toggleTheme = () =>
    setPrefs((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));

  const toggleLocale = () =>
    setPrefs((prev) => ({ ...prev, locale: prev.locale === 'en' ? 'ar' : 'en' }));

  const startNewProject = () => {
    setActiveProject(null);
    setView('wizard');
    setSidebarOpen(false);
  };

  const openProject = (project: StoredProjectSummary) => {
    setActiveProject(project);
    setView('wizard');
    setSidebarOpen(false);
  };

  const saveProject = (updated: StoredProjectSummary) => {
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === updated.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });
  };

  const duplicateProject = (project: StoredProjectSummary) => {
    const now = new Date().toISOString();
    const copy: StoredProjectSummary = {
      ...project,
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      projectName: `${project.projectName} (Copy)`,
      config: {
        ...project.config,
        projectName: `${project.config.projectName} (Copy)`,
      },
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [copy, ...prev]);
  };

  const importProject = (project: StoredProjectSummary) => {
    setProjects((prev) => [project, ...prev]);
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeProject?.id === id) setActiveProject(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <LandingPage
              t={t}
              locale={prefs.locale}
              theme={prefs.theme}
              onToggleLocale={toggleLocale}
              onToggleTheme={toggleTheme}
              onOpenDashboard={() => setView('dashboard')}
              onNewProject={startNewProject}
              onOpenDocs={() => setView('docs')}
            />
          </motion.div>
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen bg-white text-slate-900 dark:bg-[#0a0b0d] dark:text-slate-100"
          >
            <div className="flex min-h-screen">
              {/* Sidebar */}
              <aside
                className={`fixed inset-y-0 start-0 z-40 flex w-64 flex-col border-e border-slate-200 bg-slate-50 transition-transform lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-[#0f1115] ${
                  sidebarOpen
                    ? 'translate-x-0'
                    : prefs.locale === 'ar'
                      ? 'translate-x-full'
                      : '-translate-x-full'
                }`}
              >
                <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setView('landing')}
                    className="text-base font-semibold tracking-tight text-slate-950 whitespace-nowrap dark:text-white"
                  >
                    {t.brand}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded p-1 text-slate-500 lg:hidden"
                    aria-label={t.common.close}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto p-3 text-sm">
                  <button
                    type="button"
                    onClick={startNewProject}
                    className="mb-3 flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.dashboard.newProject}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('dashboard');
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-start font-medium transition-colors ${
                      view === 'dashboard'
                        ? 'bg-slate-200/80 text-slate-950 dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.nav.dashboard}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('configuration');
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-start font-medium transition-colors ${
                      view === 'configuration'
                        ? 'bg-slate-200/80 text-slate-950 dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      <KeyRound className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.dashboard.configuration}</span>
                    </span>
                    {userKeysCount > 0 && (
                      <span className="font-mono text-[11px] text-emerald-700 tabular-nums dark:text-emerald-400">
                        {userKeysCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('docs');
                      setSidebarOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-start font-medium transition-colors ${
                      view === 'docs'
                        ? 'bg-slate-200/80 text-slate-950 dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.dashboard.docs}</span>
                  </button>

                  {projects.length > 0 && (
                    <div className="pt-5">
                      <p className="px-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {t.dashboard.recentProjects}
                      </p>
                      <div className="mt-1.5 space-y-0.5">
                        {projects.slice(0, 8).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => openProject(p)}
                            className={`block w-full truncate rounded-md px-3 py-1.5 text-start text-xs transition-colors ${
                              view === 'wizard' && activeProject?.id === p.id
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                : 'text-slate-600 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            {p.projectName}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </nav>

                {/* Creator & owner attribution */}
                <div className="border-t border-slate-200 px-4 py-3 text-[11px] dark:border-slate-800">
                  <p className="truncate font-medium text-slate-700 dark:text-slate-300">
                    {t.creator.name}
                  </p>
                  <a
                    href={`mailto:${t.creator.email}`}
                    className="mt-0.5 flex items-center gap-1 truncate font-mono text-slate-500 hover:text-blue-600 hover:underline underline-offset-2 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    <Mail className="h-3 w-3 shrink-0" />
                    <span dir="ltr" className="truncate">{t.creator.email}</span>
                  </a>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs dark:border-slate-800">
                  <button
                    type="button"
                    onClick={toggleLocale}
                    className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-950 whitespace-nowrap dark:text-slate-400 dark:hover:text-white"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>{t.common.language}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-950 whitespace-nowrap dark:text-slate-400 dark:hover:text-white"
                  >
                    {prefs.theme === 'dark' ? (
                      <Sun className="h-3.5 w-3.5" />
                    ) : (
                      <Moon className="h-3.5 w-3.5" />
                    )}
                    <span>{prefs.theme === 'dark' ? t.common.lightMode : t.common.darkMode}</span>
                  </button>
                </div>
              </aside>

              {sidebarOpen && (
                <div
                  onClick={() => setSidebarOpen(false)}
                  className="fixed inset-0 z-30 bg-black/40 lg:hidden"
                />
              )}

              {/* Main workspace viewport */}
              <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-14 items-center justify-between border-b border-slate-200 px-6 lg:hidden dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className="rounded p-1.5 text-slate-600 dark:text-slate-300"
                    aria-label={t.common.openMenu}
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('landing')}
                    className="text-sm font-semibold text-slate-950 dark:text-white"
                  >
                    {t.brand}
                  </button>
                  <div className="w-8" />
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
                  <AnimatePresence mode="wait">
                    {view === 'dashboard' && (
                      <DashboardView
                        key="dashboard"
                        t={t}
                        projects={projects}
                        providerStatus={providerStatus}
                        onNewProject={startNewProject}
                        onOpenProject={openProject}
                        onDuplicateProject={duplicateProject}
                        onImportProject={importProject}
                        onDeleteProject={deleteProject}
                        onOpenConfiguration={() => setView('configuration')}
                        onOpenDocs={() => setView('docs')}
                        onNotify={notify}
                      />
                    )}
                    {view === 'configuration' && (
                      <ConfigurationView
                        key="configuration"
                        t={t}
                        byokConfig={byokConfig}
                        onChangeByokConfig={setByokConfig}
                        providerStatus={providerStatus}
                        onClearKeys={() => setByokConfig(createEmptyByokConfig())}
                        onNotify={notify}
                      />
                    )}
                    {view === 'wizard' && (
                      <WizardView
                        key={activeProject?.id || 'new'}
                        t={t}
                        locale={prefs.locale}
                        initialProject={activeProject}
                        providerStatus={providerStatus}
                        byokConfig={byokConfig}
                        onOpenConfiguration={() => setView('configuration')}
                        onSaveProject={saveProject}
                        onExit={() => setView('dashboard')}
                        onNotify={notify}
                      />
                    )}
                    {view === 'docs' && (
                      <DocsView
                        key="docs"
                        t={t}
                        onStartProject={startNewProject}
                        onNotify={notify}
                      />
                    )}
                  </AnimatePresence>
                </main>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ToastViewport toast={toast} />
    </MotionConfig>
  );
}
