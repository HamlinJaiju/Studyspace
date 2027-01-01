const API_BASE = "/api";

async function parseError(response) {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg;
    }
    if (typeof data?.message === "string") return data.message;
  } catch {
    // ignore JSON parse errors
  }
  return `Request failed (${response.status})`;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return response.json();
}

export function fetchHealth() {
  return request("/health");
}

export function fetchDocument() {
  return request("/document");
}

export function fetchChunks() {
  return request("/chunks");
}

export function fetchSuggestions() {
  return request("/suggestions");
}

export function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/upload", {
    method: "POST",
    body: formData,
  });
}

export function clearDocument() {
  return request("/document", { method: "DELETE" });
}

export function askQuestion(question, topK = 3, signal) {
  return request("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, top_k: topK }),
    signal,
  });
}

export function fetchOverview(refresh = false, signal) {
  return request("/overview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
    signal,
  });
}

/**
 * Consume Server-Sent Events from POST /api/ask/stream.
 * Emits { sources, model }, tokens, completion metadata, or errors.
 */
export async function streamAskQuestion(
  question,
  topK = 3,
  { onSources, onToken, onDone, onError, signal } = {}
) {
  const response = await fetch(`${API_BASE}/ask/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, top_k: topK }),
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Streaming is not supported by this browser.");
  }

  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  const processBlock = (block) => {
    const trimmed = block.trim();
    if (!trimmed) return;
    let eventName = "message";
    const dataLines = [];
    for (const line of trimmed.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;
    let payload;
    try {
      payload = JSON.parse(dataLines.join("\n"));
    } catch {
      return;
    }

    if (eventName === "sources") {
      onSources?.(payload);
    } else if (eventName === "token") {
      onToken?.(payload.token || "");
    } else if (eventName === "done") {
      onDone?.(payload);
    } else if (eventName === "error") {
      const err = new Error(payload.message || "Streaming error");
      onError?.(err);
      throw err;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex;
    while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, sepIndex);
      buffer = buffer.slice(sepIndex + 2);
      processBlock(block);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }
}
