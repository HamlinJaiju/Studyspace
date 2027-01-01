import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Trash2 } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import OverviewView from "./components/OverviewView";
import SourceExplorerView from "./components/SourceExplorerView";
import WoofyPet from "./components/WoofyPet";
import {
  askQuestion,
  clearDocument,
  fetchDocument,
  fetchHealth,
  fetchOverview,
  fetchSuggestions,
  streamAskQuestion,
  uploadDocument,
} from "./services/api";

const THEME_KEY = "study-assistant-theme";
const CHAT_STORAGE_PREFIX = "study-assistant-chat-";

const TAB_TITLES = {
  ask: "Ask & Study",
  overview: "Exam Overview",
  chunks: "Source Explorer",
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const [activeTab, setActiveTab] = useState("ask");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [documentInfo, setDocumentInfo] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  const [topK, setTopK] = useState(3);
  const [streamEnabled, setStreamEnabled] = useState(true);

  const [messages, setMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef(null);
  const lastQuestionRef = useRef("");

  const [overviewState, setOverviewState] = useState({
    loading: false,
    content: "",
    error: "",
    cached: false,
    model: "",
    latencyMs: 0,
  });

  // Sync theme class
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      setHealth({
        status: "degraded",
        document_loaded: false,
        ollama_connected: false,
        ollama_model: "offline",
        model_available: false,
        embedding_model: "all-MiniLM-L6-v2",
        embedding_ready: false,
      });
    }
  }, []);

  const loadDocumentState = useCallback(async () => {
    try {
      const doc = await fetchDocument();
      setDocumentInfo(doc);
      if (doc.loaded) {
        const sug = await fetchSuggestions().catch(() => ({ suggestions: [] }));
        setSuggestions(sug.suggestions || []);

        // Restore persisted chat for this document
        if (doc.document_id) {
          try {
            const raw = localStorage.getItem(`${CHAT_STORAGE_PREFIX}${doc.document_id}`);
            if (raw) setMessages(JSON.parse(raw));
            else setMessages([]);
          } catch {
            setMessages([]);
          }
        }

        // Hydrate cached overview immediately if backend already has it
        if (doc.has_overview) {
          fetchOverview(false)
            .then((ov) =>
              setOverviewState({
                loading: false,
                content: ov.overview,
                error: "",
                cached: ov.cached,
                model: ov.model,
                latencyMs: ov.latency_ms,
              })
            )
            .catch(() => {});
        }
      } else {
        setSuggestions([]);
        setMessages([]);
      }
    } catch {
      setDocumentInfo({ loaded: false });
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    loadDocumentState();
    const timer = setInterval(refreshHealth, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth, loadDocumentState]);

  // Persist non-streaming chat messages per document
  useEffect(() => {
    if (!documentInfo?.document_id || isGenerating) return;
    try {
      localStorage.setItem(
        `${CHAT_STORAGE_PREFIX}${documentInfo.document_id}`,
        JSON.stringify(messages)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [messages, documentInfo?.document_id, isGenerating]);

  const handleUpload = async (file) => {
    setIsUploading(true);
    try {
      const result = await uploadDocument(file);
      setDocumentInfo(result.document);
      setMessages([]);
      setOverviewState({
        loading: false,
        content: "",
        error: "",
        cached: false,
        model: "",
        latencyMs: 0,
      });
      const sug = await fetchSuggestions().catch(() => ({ suggestions: [] }));
      setSuggestions(sug.suggestions || []);
      setActiveTab("ask");
      refreshHealth();
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearDocument = async () => {
    if (!window.confirm("Remove the currently indexed study material?")) return;
    try {
      const prevId = documentInfo?.document_id;
      const doc = await clearDocument();
      setDocumentInfo(doc);
      setMessages([]);
      setSuggestions([]);
      setOverviewState({
        loading: false,
        content: "",
        error: "",
        cached: false,
        model: "",
        latencyMs: 0,
      });
      if (prevId) {
        localStorage.removeItem(`${CHAT_STORAGE_PREFIX}${prevId}`);
      }
      refreshHealth();
    } catch {
      // ignore
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false } : m))
    );
  };

  const handleAsk = async (question) => {
    if (!question.trim() || !documentInfo?.loaded || isGenerating) return;
    lastQuestionRef.current = question;

    const userMsg = {
      id: makeId(),
      role: "user",
      content: question,
    };
    const assistantId = makeId();
    const placeholder = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      model: health?.ollama_model || "llama3.2:3b",
      streaming: true,
      error: "",
      latencyMs: null,
    };

    setMessages((prev) => [...prev, userMsg, placeholder]);
    setIsGenerating(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (streamEnabled) {
        await streamAskQuestion(question, topK, {
          signal: controller.signal,
          onSources: ({ sources, model }) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, sources: sources || [], model: model || m.model }
                  : m
              )
            );
          },
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: (m.content || "") + token }
                  : m
              )
            );
          },
          onDone: ({ latency_ms, model }) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      streaming: false,
                      latencyMs: latency_ms,
                      model: model || m.model,
                    }
                  : m
              )
            );
          },
          onError: (err) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, streaming: false, error: err.message }
                  : m
              )
            );
          },
        });
      } else {
        const res = await askQuestion(question, topK, controller.signal);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: res.answer,
                  sources: res.sources || [],
                  model: res.model,
                  latencyMs: res.latency_ms,
                  streaming: false,
                }
              : m
          )
        );
      }
    } catch (err) {
      if (err.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, streaming: false } : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  streaming: false,
                  error: err.message || "Something went wrong while answering.",
                }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleRetryLast = () => {
    const q = lastQuestionRef.current;
    if (!q || isGenerating) return;
    setMessages((prev) => prev.slice(0, -2));
    setTimeout(() => handleAsk(q), 0);
  };

  const handleClearChat = () => {
    if (isGenerating) handleStop();
    setMessages([]);
    if (documentInfo?.document_id) {
      localStorage.removeItem(`${CHAT_STORAGE_PREFIX}${documentInfo.document_id}`);
    }
  };

  const handleGenerateOverview = async (refresh = false) => {
    setOverviewState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const ov = await fetchOverview(refresh);
      setOverviewState({
        loading: false,
        content: ov.overview,
        error: "",
        cached: ov.cached,
        model: ov.model,
        latencyMs: ov.latency_ms,
      });
    } catch (err) {
      setOverviewState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || "Failed to generate document overview.",
      }));
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-paper-100 text-ink dark:bg-obsidian-900 dark:text-gray-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        documentInfo={documentInfo}
        health={health}
        isUploading={isUploading}
        onUpload={handleUpload}
        onClearDocument={handleClearDocument}
        onRefreshHealth={refreshHealth}
        topK={topK}
        onChangeTopK={setTopK}
        streamEnabled={streamEnabled}
        onToggleStream={() => setStreamEnabled((v) => !v)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-paper-300/80 bg-paper-100/90 px-4 backdrop-blur-sm sm:px-6 dark:border-obsidian-800 dark:bg-obsidian-900/90">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-200 lg:hidden dark:text-gray-300 dark:hover:bg-obsidian-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="truncate font-medium text-[14.5px] text-ink dark:text-white">
              {TAB_TITLES[activeTab]}
            </h2>
            {documentInfo?.loaded && (
              <span className="hidden truncate rounded-full border border-paper-300 bg-white px-2.5 py-0.5 text-[11.5px] text-ink-muted sm:inline-block dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300">
                {documentInfo.filename}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "ask" && messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-paper-300 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-paper-200/70 hover:text-ink dark:border-obsidian-700 dark:bg-obsidian-800 dark:text-gray-300 dark:hover:bg-obsidian-700 dark:hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear chat</span>
              </button>
            )}
          </div>
        </header>

        {/* Active view */}
        <main className="min-h-0 flex-1">
          {activeTab === "ask" && (
            <ChatView
              documentInfo={documentInfo}
              messages={messages}
              suggestions={suggestions}
              isGenerating={isGenerating}
              isUploading={isUploading}
              onUpload={handleUpload}
              onAsk={handleAsk}
              onStop={handleStop}
              onRetryLast={handleRetryLast}
            />
          )}

          {activeTab === "overview" && (
            <OverviewView
              documentInfo={documentInfo}
              overviewState={overviewState}
              onGenerate={handleGenerateOverview}
            />
          )}

          {activeTab === "chunks" && (
            <SourceExplorerView documentInfo={documentInfo} />
          )}
        </main>
      </div>

      {/* Digital pet companion */}
      <WoofyPet
        isGenerating={isGenerating}
        isUploading={isUploading}
        documentLoaded={Boolean(documentInfo?.loaded)}
      />
    </div>
  );
}
