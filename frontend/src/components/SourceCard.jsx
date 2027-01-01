import { useState } from "react";
import { ChevronDown, ChevronUp, FileText, Presentation } from "lucide-react";
import { formatSimilarity, sourceBadgeLabel } from "../utils/format";

export default function SourceCard({ source, index }) {
  const [expanded, setExpanded] = useState(false);
  const pct = formatSimilarity(source.similarity);
  const Icon = source.source_type === "pptx" ? Presentation : FileText;
  const label = sourceBadgeLabel(source.source_type, source.page_number);

  const barTone =
    pct >= 65
      ? "bg-emerald-500"
      : pct >= 40
      ? "bg-accent-500"
      : "bg-amber-500";

  const cleanText = (source.text || "").replace(/\u000b/g, " ").trim();
  const isLong = cleanText.length > 155;
  const snippet = expanded || !isLong ? cleanText : `${cleanText.slice(0, 155).trimEnd()}…`;

  return (
    <div className="rounded-xl border border-paper-300 bg-paper-50 transition-colors hover:border-paper-400 dark:border-obsidian-700 dark:bg-obsidian-850 dark:hover:border-obsidian-600">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent-50 text-[11px] font-mono font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">
            {index + 1}
          </span>
          <Icon className="h-3.5 w-3.5 shrink-0 text-ink-subtle dark:text-gray-400" />
          <span className="truncate text-xs font-medium text-ink dark:text-gray-200">
            {label}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-paper-300 dark:bg-obsidian-700">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-8 text-right font-mono text-[11px] text-ink-muted dark:text-gray-400">
              {pct}%
            </span>
          </div>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-ink-subtle dark:text-gray-500" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-ink-subtle dark:text-gray-500" />
          )}
        </div>
      </button>

      <div className="border-t border-paper-300/70 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-muted dark:border-obsidian-700/70 dark:text-gray-300">
        <p className="whitespace-pre-line">{snippet}</p>
        {isLong && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="mt-1.5 text-[11.5px] font-medium text-accent-600 hover:underline dark:text-accent-400"
          >
            Read full excerpt
          </button>
        )}
      </div>
    </div>
  );
}
