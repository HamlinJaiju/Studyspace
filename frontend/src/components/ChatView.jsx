import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  BookMarked,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  Square,
  AlertCircle,
  Loader2,
} from "lucide-react";
import MarkdownContent from "./MarkdownContent";
import SourceCard from "./SourceCard";
import UploadZone from "./UploadZone";
import { formatLatency } from "../utils/format";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-subtle transition-colors hover:bg-paper-200 hover:text-ink dark:text-gray-400 dark:hover:bg-obsidian-800 dark:hover:text-gray-200"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-500" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          Copy
        </>
      )}
    </button>
  );
}

function AssistantMessage({ message, onRetry }) {
  const hasSources = Array.isArray(message.sources) && message.sources.length > 0;

  return (
    <article className="animate-fade-up flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent-400 text-ink dark:bg-accent-400 dark:text-obsidian-950">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <span className="text-xs font-semibold text-ink dark:text-gray-100">
          Study Assistant
        </span>
        {message.model && (
          <span className="rounded-md bg-paper-200 px-1.5 py-0.5 font-mono text-[10.5px] text-ink-subtle dark:bg-obsidian-800 dark:text-gray-400">
            {message.model}
          </span>
        )}
        {!message.streaming && message.latencyMs != null && (
          <span className="font-mono text-[10.5px] text-ink-subtle dark:text-gray-500">
            {formatLatency(message.latencyMs)}
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-paper-300 bg-white px-5 py-4 shadow-soft dark:border-obsidian-700 dark:bg-obsidian-800">
        {message.error ? (
          <div className="flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p>{message.error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  Try again
                </button>
              )}
            </div>
          </div>
        ) : message.content ? (
          <MarkdownContent
            content={message.content}
            isStreaming={Boolean(message.streaming)}
          />
        ) : (
          <div className="flex items-center gap-2 py-1 text-sm text-ink-subtle dark:text-gray-400">
            <Loader2 className="h-4 w-4 animate-spin text-accent-500" />
            <span>Searching notes and drafting explanation…</span>
          </div>
        )}

        {!message.streaming && message.content && !message.error && (
          <div className="mt-3 flex items-center justify-end border-t border-paper-200 pt-2 dark:border-obsidian-700/70">
            <CopyButton text={message.content} />
          </div>
        )}
      </div>

      {hasSources && (
        <div className="space-y-2 pl-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle dark:text-gray-400">
            <BookMarked className="h-3 w-3" />
            <span>
              {message.sources.length}{" "}
              {message.sources.length === 1 ? "Source Cited" : "Sources Cited"}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {message.sources.map((src, idx) => (
              <SourceCard
                key={`${message.id}-src-${idx}-${src.page_number}`}
                source={src}
                index={idx}
              />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function ChatView({
  documentInfo,
  messages,
  suggestions,
  isGenerating,
  isUploading,
  onUpload,
  onAsk,
  onStop,
  onRetryLast,
}) {
  const [input, setInput] = useState("");
  const endRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isGenerating]);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const handleSubmit = (event) => {
    event?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !documentInfo?.loaded || isGenerating) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onAsk(trimmed);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const hasDoc = Boolean(documentInfo?.loaded);

  return (
    <div className="flex h-full flex-col">
      {/* Scrollable conversation area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-3xl">
          {!hasDoc ? (
            <div className="animate-fade-up flex min-h-[60vh] flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-paper-300 bg-white px-3 py-1 font-mono text-[11px] text-ink-muted shadow-sm dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                Private · Local-first RAG
              </div>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl dark:text-white">
                Understand your notes,
                <br />
                <span className="italic text-accent-700 dark:text-accent-400">
                  grounded in every page.
                </span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted dark:text-gray-400">
                Upload a PDF or PowerPoint deck to ask questions with exact page
                citations and generate exam-ready study summaries using your local
                Ollama model.
              </p>

              <div className="mt-8 w-full max-w-lg">
                <UploadZone onUpload={onUpload} isUploading={isUploading} />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-ink-subtle dark:text-gray-500">
                <span>1. Extract (PyMuPDF / python-pptx)</span>
                <span className="opacity-40">•</span>
                <span>2. Embed (MiniLM-L6-v2)</span>
                <span className="opacity-40">•</span>
                <span>3. Cite & Explain (llama3.2:3b)</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="animate-fade-up flex min-h-[58vh] flex-col items-center justify-center py-8 text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent-300 bg-accent-100 px-3 py-1 text-[11.5px] font-medium text-accent-800 dark:border-accent-400/30 dark:bg-accent-400/15 dark:text-accent-300">
                <Sparkles className="h-3 w-3" />
                Ready to study: {documentInfo.filename}
              </div>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-[34px] dark:text-white">
                What would you like to understand?
              </h2>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-ink-muted dark:text-gray-400">
                {documentInfo.preview_title
                  ? `Currently studying "${documentInfo.preview_title}". Ask anything and I'll answer strictly from your indexed material with page citations.`
                  : "Ask any question about your uploaded notes and I'll answer with page citations."}
              </p>

              {suggestions.length > 0 && (
                <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => onAsk(suggestion)}
                      className="group rounded-xl border border-paper-300 bg-white px-4 py-3 text-left text-[13px] leading-snug text-ink-muted shadow-soft transition-all hover:-translate-y-0.5 hover:border-accent-300 hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300 dark:hover:border-accent-500/50 dark:hover:text-white"
                    >
                      <span className="line-clamp-2">{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-8 pb-4">
              {messages.map((message, idx) =>
                message.role === "user" ? (
                  <div
                    key={message.id}
                    className="animate-fade-up flex justify-end"
                  >
                    <div className="max-w-[82%] rounded-2xl rounded-br-md bg-ink px-4 py-3 text-[14.5px] leading-relaxed text-paper-50 shadow-sm dark:bg-accent-400 dark:text-obsidian-950 dark:font-medium">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <AssistantMessage
                    key={message.id}
                    message={message}
                    onRetry={
                      idx === messages.length - 1 ? onRetryLast : undefined
                    }
                  />
                )
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom floating composer */}
      <div className="border-t border-paper-300/70 bg-paper-100/85 px-4 py-3.5 backdrop-blur-md dark:border-obsidian-800 dark:bg-obsidian-900/85 sm:px-6 lg:px-10">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-paper-300 bg-white p-2 shadow-composer transition-colors focus-within:border-accent-400 dark:border-obsidian-700 dark:bg-obsidian-800 dark:shadow-composer-dark dark:focus-within:border-accent-500/70">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                adjustHeight();
              }}
              onKeyDown={handleKeyDown}
              disabled={!hasDoc}
              placeholder={
                hasDoc
                  ? "Ask a question about your notes… (Enter to send, Shift+Enter for new line)"
                  : "Upload a PDF or PPTX first to start asking questions…"
              }
              className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-[14.5px] leading-relaxed text-ink placeholder:text-ink-subtle/80 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-gray-100 dark:placeholder:text-gray-500"
            />
            {isGenerating ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white transition-colors hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!hasDoc || !input.trim()}
                title="Send question"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-400 text-ink shadow-sm transition-all hover:bg-accent-500 disabled:cursor-not-allowed disabled:bg-paper-200 disabled:text-ink-subtle disabled:shadow-none dark:bg-accent-400 dark:text-obsidian-950 dark:hover:bg-accent-300 dark:disabled:bg-obsidian-700 dark:disabled:text-gray-500"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
              </button>
            )}
          </div>
          <p className="mt-1.5 text-center text-[11px] text-ink-subtle dark:text-gray-500">
            Answers are strictly grounded in your uploaded study material. Always verify key exam details with source pages.
          </p>
        </form>
      </div>
    </div>
  );
}
