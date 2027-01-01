import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function MarkdownContent({ content, isStreaming = false }) {
  return (
    <div className={`study-prose ${isStreaming ? "streaming-caret" : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || ""}</ReactMarkdown>
    </div>
  );
}
