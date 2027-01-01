export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatLatency(ms) {
  if (ms == null) return "";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function formatSimilarity(score) {
  const pct = Math.max(0, Math.min(100, Math.round((score || 0) * 100)));
  return pct;
}

export function formatRelativeDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function unitLabel(sourceType, count = 2) {
  const singular = sourceType === "pptx" ? "slide" : "page";
  return count === 1 ? singular : `${singular}s`;
}

export function sourceBadgeLabel(sourceType, pageNumber) {
  const label = sourceType === "pptx" ? "Slide" : "Page";
  return `${label} ${pageNumber}`;
}
