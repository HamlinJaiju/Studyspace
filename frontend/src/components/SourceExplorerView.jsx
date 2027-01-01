import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Layers, Loader2, Search } from "lucide-react";
import { fetchChunks } from "../services/api";
import { sourceBadgeLabel } from "../utils/format";

export default function SourceExplorerView({ documentInfo }) {
  const [chunks, setChunks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);

  useEffect(() => {
    if (!documentInfo?.loaded) {
      setChunks([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    fetchChunks()
      .then((data) => {
        if (active) setChunks(data.chunks || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load chunks.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [documentInfo?.loaded, documentInfo?.document_id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chunks;
    return chunks.filter(
      (c) =>
        (c.text || "").toLowerCase().includes(q) ||
        String(c.page_number).includes(q)
    );
  }, [chunks, query]);

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // ignore
    }
  };

  if (!documentInfo?.loaded) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-paper-300 bg-white p-8 text-center shadow-soft dark:border-obsidian-700 dark:bg-obsidian-800">
          <Layers className="mx-auto mb-3 h-8 w-8 text-accent-500" />
          <h3 className="font-serif text-xl font-medium text-ink dark:text-white">
            No indexed chunks yet
          </h3>
          <p className="mt-2 text-sm text-ink-muted dark:text-gray-400">
            Upload a document to inspect the extracted pages and chunks stored in
            your NumPy vector store.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-accent-600 dark:text-accent-400">
              Vector Store Inspector
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-ink dark:text-white">
              Source Explorer
            </h2>
            <p className="mt-1 text-sm text-ink-muted dark:text-gray-400">
              Showing {filtered.length} of {chunks.length} indexed chunks from{" "}
              <span className="font-medium text-ink dark:text-gray-200">
                {documentInfo.filename}
              </span>
              .
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle dark:text-gray-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter chunks or page…"
              className="w-full rounded-xl border border-paper-300 bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent-400 focus:outline-none dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-accent-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-ink-muted dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent-500" />
            Loading indexed chunks…
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-paper-400 py-12 text-center text-sm text-ink-muted dark:border-obsidian-600 dark:text-gray-400">
            No chunks match “{query}”.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((chunk) => (
              <div
                key={chunk.index}
                className="flex flex-col rounded-2xl border border-paper-300 bg-white p-4 shadow-soft transition-colors hover:border-paper-400 dark:border-obsidian-700 dark:bg-obsidian-800 dark:hover:border-obsidian-600"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-accent-50 px-2 py-0.5 font-mono text-[11px] font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">
                      {sourceBadgeLabel(chunk.source_type, chunk.page_number)}
                    </span>
                    <span className="font-mono text-[10.5px] text-ink-subtle dark:text-gray-500">
                      Chunk #{chunk.index}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(chunk.text, chunk.index)}
                    className="rounded-md p-1 text-ink-subtle transition-colors hover:bg-paper-200 hover:text-ink dark:text-gray-400 dark:hover:bg-obsidian-700 dark:hover:text-gray-200"
                    title="Copy chunk text"
                  >
                    {copiedIdx === chunk.index ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <p className="flex-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-muted dark:text-gray-300">
                  {(chunk.text || "").replace(/\u000b/g, " ")}
                </p>

                <p className="mt-3 border-t border-paper-200 pt-2 font-mono text-[10.5px] text-ink-subtle dark:border-obsidian-700 dark:text-gray-500">
                  {(chunk.text || "").length} chars
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
