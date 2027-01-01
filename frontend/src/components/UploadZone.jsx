import { useRef, useState } from "react";
import { UploadCloud, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const ALLOWED_EXTS = [".pdf", ".pptx"];

export default function UploadZone({ onUpload, isUploading, compact = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");
  const [stageMessage, setStageMessage] = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    setLocalError("");
    const lower = file.name.toLowerCase();
    const valid = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!valid) {
      setLocalError("Only .pdf and .pptx study materials are supported.");
      return;
    }

    setStageMessage("Extracting text & building embeddings…");
    try {
      await onUpload(file);
      setStageMessage("Indexed and ready");
      setTimeout(() => setStageMessage(""), 2500);
    } catch (err) {
      setLocalError(err.message || "Upload failed. Please try again.");
      setStageMessage("");
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleFile(file);
  };

  const onSelect = (event) => {
    const file = event.target.files?.[0];
    handleFile(file);
    event.target.value = "";
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !isUploading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isUploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isUploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={[
          "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed text-center transition-all duration-200",
          compact ? "px-4 py-4" : "px-8 py-10",
          dragging
            ? "border-accent-500 bg-accent-50/70 dark:border-accent-400 dark:bg-accent-500/10"
            : "border-paper-400 bg-paper-50/80 hover:border-accent-400 hover:bg-white dark:border-obsidian-600 dark:bg-obsidian-850/70 dark:hover:border-accent-400/70 dark:hover:bg-obsidian-800",
          isUploading ? "pointer-events-none opacity-85" : "",
        ].join(" ")}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.pptx"
          onChange={onSelect}
          className="hidden"
        />

        <div
          className={[
            "flex items-center justify-center rounded-xl transition-colors",
            compact ? "mb-2 h-9 w-9" : "mb-4 h-12 w-12",
            "bg-accent-50 text-accent-600 group-hover:bg-accent-100 dark:bg-accent-500/15 dark:text-accent-300 dark:group-hover:bg-accent-500/25",
          ].join(" ")}
        >
          {isUploading ? (
            <Loader2 className={compact ? "h-4 w-4 animate-spin" : "h-6 w-6 animate-spin"} />
          ) : (
            <UploadCloud className={compact ? "h-4 w-4" : "h-6 w-6"} />
          )}
        </div>

        <p
          className={[
            "font-medium text-ink dark:text-gray-100",
            compact ? "text-xs" : "text-sm",
          ].join(" ")}
        >
          {isUploading
            ? "Processing study material…"
            : compact
            ? "Drop PDF or PPTX to replace"
            : "Drop your lecture notes or slides here"}
        </p>

        <p
          className={[
            "mt-1 text-ink-subtle dark:text-gray-400",
            compact ? "text-[11px]" : "text-xs",
          ].join(" ")}
        >
          {isUploading
            ? "PyMuPDF / python-pptx → all-MiniLM-L6-v2"
            : "Supports PDF and PowerPoint (.pptx) up to 50 MB"}
        </p>
      </div>

      {stageMessage && !localError && !isUploading && (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {stageMessage}
        </p>
      )}

      {localError && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{localError}</span>
        </p>
      )}
    </div>
  );
}
