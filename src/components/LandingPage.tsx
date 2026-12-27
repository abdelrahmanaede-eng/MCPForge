import { motion } from 'framer-motion';
import { ArrowRight, Code2, Lock, Mail, Server, ShieldCheck } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { Locale, ThemeMode } from '../lib/types';

interface LandingPageProps {
  t: Translations;
  locale: Locale;
  theme: ThemeMode;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onOpenDashboard: () => void;
  onNewProject: () => void;
  onOpenDocs: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function LandingPage({
  t,
  locale,
  theme,
  onToggleLocale,
  onToggleTheme,
  onOpenDashboard,
  onNewProject,
  onOpenDocs,
}: LandingPageProps) {
  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#0a0b0d] dark:text-slate-100">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0a0b0d]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-lg font-semibold tracking-tight text-slate-950 whitespace-nowrap shrink-0 dark:text-white"
          >
            {t.brand}
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400">
            <a
              href="#how-it-works"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 dark:hover:text-white"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="#security"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 dark:hover:text-white"
            >
              {t.nav.security}
            </a>
            <button
              type="button"
              onClick={onOpenDocs}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 dark:hover:text-white"
            >
              {t.nav.docs}
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 dark:hover:text-white"
            >
              {t.nav.dashboard}
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            {t.nav.openWorkspace}
          </button>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="flex flex-col justify-center lg:col-span-7"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.landing.eyebrow}
              </p>
              <h1
                className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t.landing.heroSubtitle}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onNewProject}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <span>{t.landing.ctaPrimary}</span>
                  <ArrowRight className={`h-4 w-4 ${locale === 'ar' ? 'rotate-180' : ''}`} />
                </motion.button>
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.landing.ctaSecondary}
                </button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{t.landing.featureStripStdio}</span>
                <span aria-hidden="true">·</span>
                <span>{t.landing.featureStripNoSecrets}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onToggleLocale}
                  className="font-medium text-slate-700 underline underline-offset-4 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {t.common.language}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="font-medium text-slate-700 underline underline-offset-4 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {theme === 'dark' ? t.common.lightMode : t.common.darkMode}
                </button>
              </div>
            </motion.div>

            {/* Clean architectural flow preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#111317] lg:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="font-mono" dir="ltr">northwind-erp-mcp</span>
                <span className="font-mono" dir="ltr">{t.landing.previewRuntime}</span>
              </div>

              <div className="my-5 space-y-3 font-mono text-xs">
                {[
                  { name: 'get_customer_details', status: t.landing.previewReadOnly, cls: 'text-emerald-700 dark:text-emerald-400' },
                  { name: 'list_customer_orders', status: t.landing.previewReadOnly, cls: 'text-emerald-700 dark:text-emerald-400' },
                  { name: 'create_sales_order', status: t.landing.previewWriteDisabled, cls: 'text-amber-700 dark:text-amber-400' },
                  { name: 'delete_order', status: t.landing.previewDeleteDisabled, cls: 'text-rose-700 dark:text-rose-400' },
                ].map((row, i) => (
                  <motion.div
                    key={row.name}
                    initial={{ opacity: 0, x: locale === 'ar' ? -8 : 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: 0.16 + i * 0.06, ease: EASE }}
                    className={`flex items-center justify-between gap-2 ${
                      i < 3 ? 'border-b border-slate-200/80 pb-2.5 dark:border-slate-800/80' : ''
                    }`}
                  >
                    <span dir="ltr" className="text-slate-800 dark:text-slate-200">
                      {row.name}
                    </span>
                    <span className={row.cls}>{row.status}</span>
                  </motion.div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <p dir="ltr" className="font-mono text-start text-slate-800 dark:text-slate-200">
                  uv sync &amp;&amp; uv run python -m northwind_erp_mcp
                </p>
                <p className="mt-1.5">{t.landing.previewNote}</p>
              </div>
            </motion.div>
          </div>

          {/* 4-column specs strip below hero split */}
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-4 dark:border-slate-800">
            {[
              { value: '9', label: t.landing.metrics.steps },
              { value: '3 + 1', label: t.landing.metrics.providers },
              { value: '6', label: t.landing.metrics.auth },
              { value: '5', label: t.landing.metrics.clients },
            ].map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.18 + i * 0.05, ease: EASE }}
              >
                <p className="text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-slate-200 bg-slate-50/70 py-20 dark:border-slate-800/80 dark:bg-[#0e1014]"
        >
          <div className="mx-auto max-w-6xl px-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                {t.landing.howTitle}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t.landing.howSubtitle}
              </p>
            </motion.div>

            <div className="mt-12 grid gap-8 md:grid-cols-4">
              {t.landing.howSteps.map((step, i) => (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: i * 0.06, ease: EASE }}
                  className="border-t border-slate-300 pt-5 dark:border-slate-700"
                >
                  <span className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                    {step.num}.
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities asymmetric bento */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl"
          >
            {t.landing.featuresTitle}
          </motion.h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="rounded-lg border border-slate-200 p-7 transition-colors hover:border-slate-300 md:col-span-2 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <Code2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                {t.landing.feat1Title}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t.landing.feat1Desc}
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
              className="rounded-lg border border-slate-200 p-7 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <Server className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                {t.landing.feat2Title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t.landing.feat2Desc}
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.1, ease: EASE }}
              className="rounded-lg border border-slate-200 p-7 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                {t.landing.feat3Title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t.landing.feat3Desc}
              </p>
            </motion.div>
            <motion.div
              id="security"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.14, ease: EASE }}
              className="rounded-lg border border-slate-200 p-7 transition-colors hover:border-slate-300 md:col-span-2 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                {t.landing.securityTitle}
              </h3>
              <ul className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2 dark:text-slate-400">
                {t.landing.securityPoints.map((pt) => (
                  <li key={pt}>• {pt}</li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>

        {/* Client Compatibility */}
        <section className="border-t border-slate-200 py-20 dark:border-slate-800/80">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {t.landing.clientsTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              {t.landing.clientsSubtitle}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {t.landing.clientItems.map((client) => (
                <div
                  key={client.name}
                  className="border-t border-slate-200 pt-4 dark:border-slate-800"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {client.name}
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {client.format}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-12">
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onNewProject}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <span>{t.landing.ctaPrimary}</span>
                <ArrowRight className={`h-4 w-4 ${locale === 'ar' ? 'rotate-180' : ''}`} />
              </motion.button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="font-medium text-slate-700 dark:text-slate-300">
              {t.creator.ownedBy}
            </p>
            <p className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${t.creator.email}`}
                className="inline-flex items-center gap-1.5 font-mono text-slate-600 hover:text-blue-600 hover:underline underline-offset-4 dark:text-slate-400 dark:hover:text-blue-400"
              >
                <Mail className="h-3.5 w-3.5" />
                <span dir="ltr">{t.creator.email}</span>
              </a>
              <span aria-hidden="true">·</span>
              <span>© {new Date().getFullYear()} {t.brand}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {t.nav.dashboard}
            </button>
            <button
              type="button"
              onClick={onOpenDocs}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {t.nav.docs}
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {t.common.language}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? t.common.lightMode : t.common.darkMode}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
