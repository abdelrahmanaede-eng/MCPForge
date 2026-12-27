import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Mail } from 'lucide-react';
import type { Translations } from '../lib/i18n';

interface DocsViewProps {
  t: Translations;
  onStartProject: () => void;
  onNotify?: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const QUICKSTART_COMMANDS = `unzip my-api-mcp.zip
cd my-api-mcp

# 1. Install dependencies (Python >= 3.11)
uv sync

# 2. Configure API credentials locally (writes .env with 0600 mode)
uv run python setup_wizard.py

# 3. Verify configuration safely (no destructive API calls)
uv run python smoke_test.py

# 4. Run unit tests (mocked HTTP transport)
uv run python -m unittest discover -s tests

# 5. Start the MCP server (STDIO transport)
uv run python -m my_api_mcp`;

export function DocsView({ t, onStartProject, onNotify }: DocsViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(QUICKSTART_COMMANDS);
    setCopied(true);
    onNotify?.(t.common.copied, 'success');
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-3xl space-y-10 pb-12"
    >
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.brand} · {t.docs.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
          {t.docs.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t.docs.subtitle}
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
          {t.docs.s1Title}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.docs.s1P1}
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.docs.s1P2}
        </p>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-8 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
            {t.docs.s2Title}
          </h2>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? t.common.copied : t.docs.copyCommands}</span>
          </button>
        </div>
        <pre
          dir="ltr"
          className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-start font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#111317] dark:text-slate-200"
        >
          {QUICKSTART_COMMANDS}
        </pre>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-8 dark:border-slate-800">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
          {t.docs.s3Title}
        </h2>
        <ul className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.docs.s3Items.map((item) => (
            <li key={item}>• {item}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-8 dark:border-slate-800">
        <h2 className="text-lg font-semibold text-slate-950 dark:text-white">
          {t.docs.s4Title}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.docs.s4Body}
        </p>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8 dark:border-slate-800">
        <button
          type="button"
          onClick={onStartProject}
          className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          {t.dashboard.newProject}
        </button>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium text-slate-700 dark:text-slate-300">
            {t.creator.builtBy} {t.creator.name}
          </p>
          <a
            href={`mailto:${t.creator.email}`}
            className="mt-1 inline-flex items-center gap-1.5 font-mono hover:text-blue-600 hover:underline underline-offset-4 dark:hover:text-blue-400"
          >
            <Mail className="h-3.5 w-3.5" />
            <span dir="ltr">{t.creator.email}</span>
          </a>
        </div>
      </section>
    </motion.article>
  );
}
