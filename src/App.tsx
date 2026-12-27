export default function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-950 px-6 py-16 text-neutral-100">
      <section className="w-full max-w-lg border border-neutral-800 bg-neutral-900/60 p-8 sm:p-10">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-400">
          Repository Workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          MCPForge
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-neutral-300">
          The imported repository <span className="font-mono text-neutral-200">abdelrahmanaede-eng/MCPForge</span> only contained a <span className="font-mono text-neutral-200">README.md</span> file, so there was no <span className="font-mono text-neutral-200">package.json</span> to install from.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-neutral-400">
          A minimal project setup is now in place so dependencies install and the app starts cleanly. Push your source code to GitHub and re-import, or describe what you want MCPForge to do to build it here.
        </p>
      </section>
    </main>
  );
}
