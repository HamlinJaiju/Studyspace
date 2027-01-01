import {
  BookOpen,
  FileText,
  Layers,
  MessageSquareText,
  Moon,
  Presentation,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import UploadZone from "./UploadZone";
import { formatBytes, formatRelativeDate, unitLabel } from "../utils/format";

const NAV_ITEMS = [
  { id: "ask", label: "Ask & Study", icon: MessageSquareText },
  { id: "overview", label: "Exam Overview", icon: Sparkles },
  { id: "chunks", label: "Source Explorer", icon: Layers },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  documentInfo,
  health,
  isUploading,
  onUpload,
  onClearDocument,
  onRefreshHealth,
  topK,
  onChangeTopK,
  streamEnabled,
  onToggleStream,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}) {
  const DocIcon = documentInfo?.source_type === "pptx" ? Presentation : FileText;

  const ollamaDot = health?.ollama_connected
    ? health?.model_available
      ? "bg-emerald-500"
      : "bg-amber-500"
    : "bg-rose-500";

  const ollamaLabel = !health
    ? "Checking…"
    : !health.ollama_connected
    ? "Ollama offline"
    : !health.model_available
    ? "Model missing"
    : health.ollama_model;

  const sidebarContent = (
    <aside className="flex h-full w-[292px] flex-col border-r border-paper-300 bg-paper-50 dark:border-obsidian-700 dark:bg-obsidian-950">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-400 text-ink shadow-sm ring-1 ring-accent-500/30 dark:bg-accent-400 dark:text-obsidian-950">
            <BookOpen className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="font-serif text-[17px] font-medium leading-tight tracking-tight text-ink dark:text-white">
              Study Assistant
            </h1>
            <p className="font-mono text-[10.5px] tracking-wide text-ink-subtle dark:text-gray-500">
              LOCAL RAG · OLLAMA
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-ink-subtle hover:bg-paper-200 dark:text-gray-400 dark:hover:bg-obsidian-800 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="px-3 pb-3">
        <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-subtle dark:text-gray-500">
          Workspace
        </p>
        <div className="space-y-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  onCloseMobile();
                }}
                className={[
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all",
                  active
                    ? "bg-accent-100/80 text-accent-800 shadow-sm ring-1 ring-accent-300/80 dark:bg-accent-400/15 dark:text-accent-300 dark:ring-accent-400/30"
                    : "text-ink-muted hover:bg-paper-200/70 hover:text-ink dark:text-gray-400 dark:hover:bg-obsidian-850 dark:hover:text-gray-200",
                ].join(" ")}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-accent-600 dark:text-accent-400" : "opacity-75"
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Document & Upload */}
      <div className="flex-1 overflow-y-auto border-t border-paper-300/80 px-4 py-3 dark:border-obsidian-800">
        <p className="mb-2 px-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-subtle dark:text-gray-500">
          Study Material
        </p>

        {documentInfo?.loaded ? (
          <div className="mb-2.5 rounded-2xl border border-paper-300 bg-white p-3 shadow-soft dark:border-obsidian-700 dark:bg-obsidian-800">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-300">
                  <DocIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink dark:text-white">
                    {documentInfo.filename}
                  </p>
                  <p className="font-mono text-[10.5px] uppercase text-ink-subtle dark:text-gray-400">
                    {documentInfo.source_type || "doc"} ·{" "}
                    {formatBytes(documentInfo.file_size_bytes)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClearDocument}
                title="Remove indexed document"
                className="rounded-lg p-1 text-ink-subtle transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-gray-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {documentInfo.preview_title && (
              <p className="mt-2.5 line-clamp-2 border-t border-paper-200 pt-2 text-[11.5px] leading-snug text-ink-muted dark:border-obsidian-700 dark:text-gray-300">
                {documentInfo.preview_title}
              </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-paper-100 px-2.5 py-1.5 dark:bg-obsidian-900/70">
                <p className="font-mono text-[13px] font-medium text-ink dark:text-gray-100">
                  {documentInfo.page_count}
                </p>
                <p className="text-[10.5px] text-ink-subtle dark:text-gray-400">
                  {unitLabel(documentInfo.source_type, documentInfo.page_count)}
                </p>
              </div>
              <div className="rounded-lg bg-paper-100 px-2.5 py-1.5 dark:bg-obsidian-900/70">
                <p className="font-mono text-[13px] font-medium text-ink dark:text-gray-100">
                  {documentInfo.chunk_count}
                </p>
                <p className="text-[10.5px] text-ink-subtle dark:text-gray-400">
                  chunks indexed
                </p>
              </div>
            </div>

            {documentInfo.processed_at && (
              <p className="mt-2 text-[10.5px] text-ink-subtle dark:text-gray-500">
                Indexed {formatRelativeDate(documentInfo.processed_at)}
              </p>
            )}
          </div>
        ) : (
          <div className="mb-3 rounded-xl border border-paper-300 bg-white px-3.5 py-3 text-xs text-ink-muted dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-400">
            No study material loaded yet. Upload a PDF or PowerPoint below to start.
          </div>
        )}

        <UploadZone onUpload={onUpload} isUploading={isUploading} compact />

        {/* Retrieval settings */}
        <div className="mt-4 border-t border-paper-300/80 pt-3 dark:border-obsidian-800">
          <div className="mb-2.5 flex items-center gap-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-subtle dark:text-gray-500">
            <SlidersHorizontal className="h-3 w-3" />
            <span>Retrieval</span>
          </div>

          <div className="space-y-3 px-1">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-ink-muted dark:text-gray-300">
                  Sources per answer
                </span>
                <span className="font-mono text-[11.5px] font-medium text-accent-700 dark:text-accent-300">
                  top-{topK}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={1}
                value={topK}
                onChange={(e) => onChangeTopK(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-paper-300 accent-accent-600 dark:bg-obsidian-700 dark:accent-accent-400"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between text-xs">
              <span className="text-ink-muted dark:text-gray-300">
                Stream responses
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={streamEnabled}
                onClick={onToggleStream}
                className={[
                  "relative h-5 w-9 rounded-full transition-colors",
                  streamEnabled
                    ? "bg-accent-500 dark:bg-accent-400"
                    : "bg-paper-400 dark:bg-obsidian-700",
                ].join(" ")}
              >
                <span
                  className={[
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                    streamEnabled ? "left-[18px]" : "left-0.5",
                  ].join(" ")}
                />
              </button>
            </label>
          </div>
        </div>
      </div>

      {/* Status & theme footer */}
      <div className="border-t border-paper-300 px-4 py-3 dark:border-obsidian-800">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRefreshHealth}
            title="Refresh Ollama & backend status"
            className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-paper-200/70 dark:hover:bg-obsidian-800"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${ollamaDot}`} />
            <span className="truncate font-mono text-[11px] text-ink-muted dark:text-gray-300">
              {ollamaLabel}
            </span>
            <RefreshCw className="h-3 w-3 shrink-0 text-ink-subtle opacity-60" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-paper-300 bg-white text-ink-muted transition-colors hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300 dark:hover:text-white"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-obsidian-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
