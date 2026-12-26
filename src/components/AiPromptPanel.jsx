import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles, Wand2, Zap } from 'lucide-react';
import { QUICK_PROMPTS } from '../utils/defaults.js';

export default function AiPromptPanel({
  prompt,
  onPromptChange,
  onGenerate,
  isGenerating,
  aiStatus,
}) {
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isGenerating) {
      e.preventDefault();
      onGenerate(prompt);
    }
  };

  return (
    <section
      className={`rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 dark:bg-slate-900 ${
        isGenerating
          ? 'ai-generating-ring border-indigo-400 dark:border-indigo-500'
          : 'border-slate-200/90 dark:border-slate-800'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Input Bahasa Natural (AI)
            </h2>
          </div>
        </div>

        {aiStatus?.source === 'gemini' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70">
            <CheckCircle2 className="h-3 w-3" />
            Gemini AI Live
          </span>
        )}
        {aiStatus?.source === 'demo' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70">
            <AlertTriangle className="h-3 w-3" />
            Mode Demo (Fallback)
          </span>
        )}
      </div>

      <textarea
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={3}
        maxLength={2000}
        disabled={isGenerating}
        placeholder='Contoh: "Buatkan invoice jasa bikin landing page 750rb untuk Toko Berkah, DP 50%, jatuh tempo 3 hari lagi."'
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
      />

      {/* Quick Prompts */}
      <div className="mt-3">
        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Zap className="h-3 w-3 text-amber-500" />
          Contoh cepat (klik untuk langsung coba):
        </p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isGenerating}
              onClick={() => {
                onPromptChange(preset.prompt);
                onGenerate(preset.prompt);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Warning banner when running in Demo fallback or error */}
      {aiStatus?.message && aiStatus?.source === 'demo' && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{aiStatus.message}</span>
        </div>
      )}

      {aiStatus?.source === 'error' && aiStatus?.message && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs leading-relaxed text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
          <span className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{aiStatus.message}</span>
          </span>
          {aiStatus.canUseDemoFallback && (
            <button
              type="button"
              onClick={() => onGenerate(prompt, { useDemo: true })}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-700"
            >
              Coba Mode Demo
            </button>
          )}
        </div>
      )}

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Tekan <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">Ctrl+Enter</kbd> untuk proses cepat
        </span>

        <button
          type="button"
          disabled={isGenerating || prompt.trim().length < 3}
          onClick={() => onGenerate(prompt)}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-55 dark:bg-indigo-500 dark:hover:bg-indigo-400"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses AI...
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              Buat dengan AI
            </>
          )}
        </button>
      </div>
    </section>
  );
}
