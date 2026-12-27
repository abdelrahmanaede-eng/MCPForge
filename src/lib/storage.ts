import type { StoredProjectSummary } from './types';

const STORAGE_KEY = 'mcpforge_projects_v1';
const PREFS_KEY = 'mcpforge_prefs_v1';

export interface UserPrefs {
  theme: 'light' | 'dark';
  locale: 'en' | 'ar';
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { theme: 'dark', locale: 'en' };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      locale: parsed.locale === 'ar' ? 'ar' : 'en',
    };
  } catch {
    return { theme: 'dark', locale: 'en' };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStoredProjects(): StoredProjectSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as StoredProjectSummary[];
  } catch {
    return [];
  }
}

export function saveStoredProjects(projects: StoredProjectSummary[]): void {
  try {
    // Security invariant: strip any sensitive custom header values before saving
    const sanitized = projects.slice(0, 30).map((p) => ({
      ...p,
      config: {
        ...p.config,
        customHeaders: (p.config.customHeaders || []).filter(
          (h) => !/(authorization|cookie|token|api[-_]?key|secret|password)/i.test(h.name)
        ),
      },
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }
}
