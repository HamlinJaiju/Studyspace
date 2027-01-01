import { useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import MarkdownContent from "./MarkdownContent";
import { formatLatency } from "../utils/format";

export default function OverviewView({
  documentInfo,
  overviewState,
  onGenerate,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!overviewState.content) return;
    try {
      await navigator.clipboard.writeText(overviewState.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!overviewState.content) return;
    const blob = new Blob([overviewState.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const base = (documentInfo?.filename || "study-overview").replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${base}-overview.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!documentInfo?.loaded) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-paper-300 bg-white p-8 text-center shadow-soft dark:border-obsidian-700 dark:bg-obsidian-800">
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-accent-500" />
          <h3 className="font-serif text-xl font-medium text-ink dark:text-white">
            No document loaded
          </h3>
          <p className="mt-2 text-sm text-ink-muted dark:text-gray-400">
            Upload a PDF or PowerPoint in the sidebar to generate a structured
            exam-preparation overview.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-600 dark:text-accent-400">
              Exam Prep Summary
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-ink dark:text-white">
              Document Overview
            </h2>
            <p className="mt-1 text-sm text-ink-muted dark:text-gray-400">
              Synthesizes main topics, key definitions, and revision concepts from{" "}
              <span className="font-medium text-ink dark:text-gray-200">
                {documentInfo.filename}
              </span>
              .
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {overviewState.content && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-paper-200/70 hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300 dark:hover:bg-obsidian-700 dark:hover:text-white"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-paper-300 bg-white px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-paper-200/70 hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300 dark:hover:bg-obsidian-700 dark:hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .md
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onGenerate(Boolean(overviewState.content))}
              disabled={overviewState.loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent-400 px-3.5 py-2 text-xs font-semibold text-ink shadow-sm ring-1 ring-accent-500/30 transition-colors hover:bg-accent-500 disabled:cursor-not-allowed disabled:opacity-65 dark:bg-accent-400 dark:text-obsidian-950 dark:hover:bg-accent-300"
            >
              {overviewState.loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : overviewState.content ? (
                <RefreshCw className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {overviewState.loading
                ? "Generating…"
                : overviewState.content
                ? "Regenerate"
                : "Generate Overview"}
            </button>
          </div>
        </div>

        {/* Content card */}
        {overviewState.error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{overviewState.error}</span>
          </div>
        )}

        {overviewState.loading ? (
          <div className="rounded-2xl border border-paper-300 bg-white px-6 py-14 text-center shadow-soft dark:border-obsidian-700 dark:bg-obsidian-800">
            <Loader2 className="mx-auto mb-4 h-7 w-7 animate-spin text-accent-600 dark:text-accent-400" />
            <h3 className="font-serif text-xl font-medium text-ink dark:text-white">
              Reading through all {documentInfo.chunk_count} chunks…
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted dark:text-gray-400">
              Your backend runs a batched map-reduce summary using local Ollama.
              This typically takes 15–45 seconds depending on document length.
            </p>
          </div>
        ) : overviewState.content ? (
          <article className="animate-fade-up rounded-2xl border border-paper-300 bg-white px-6 py-7 shadow-soft sm:px-8 dark:border-obsidian-700 dark:bg-obsidian-800">
            <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-paper-200 pb-4 text-[11px] dark:border-obsidian-700">
              <span className="rounded-md bg-accent-50 px-2 py-0.5 font-mono font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">
                {overviewState.model}
              </span>
              {overviewState.cached && (
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Cached
                </span>
              )}
              {!overviewState.cached && overviewState.latencyMs > 0 && (
                <span className="font-mono text-ink-subtle dark:text-gray-400">
                  Generated in {formatLatency(overviewState.latencyMs)}
                </span>
              )}
            </div>
            <MarkdownContent content={overviewState.content} />
          </article>
        ) : (
          <div className="rounded-2xl border border-dashed border-paper-400 bg-paper-50 px-6 py-14 text-center dark:border-obsidian-600 dark:bg-obsidian-850/60">
            <Sparkles className="mx-auto mb-3 h-7 w-7 text-accent-500" />
            <h3 className="font-serif text-xl font-medium text-ink dark:text-white">
              Ready to build your study guide
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted dark:text-gray-400">
              Creates a structured revision sheet covering main topics, subtopics,
              key definitions, and exam focus points while preserving page citations.
            </p>
            <p className="mt-4 font-mono text-[11px] text-ink-subtle dark:text-gray-500">
              Powered by generate_document_overview() in src/generation.py
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
