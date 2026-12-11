'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Bot,
  User,
} from 'lucide-react';

interface ToolCall {
  tool: string;
  args: Record<string, unknown>;
  summary: string;
  ok: boolean;
  evidence?: unknown;
  link?: string | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[] | null;
  createdAt: string;
}

const TOOL_LABEL: Record<string, string> = {
  fetch_recent_commits: 'Fetched recent commits',
  fetch_pull_requests: 'Fetched pull requests',
  fetch_workflow_runs: 'Fetched workflow runs',
  compare_deployments: 'Compared deployments',
  query_signoz_logs: 'Queried SigNoz logs',
  query_signoz_traces: 'Queried SigNoz traces',
  open_signoz_trace: 'Opened SigNoz trace',
};

const SUGGESTIONS = [
  'Why did the last deployment fail?',
  'Compare the latest deployment to the previous one',
  'Are there any error spikes in the last hour?',
  'Summarize open pull requests',
];

export default function AIAnalystChat({ repositoryId }: { repositoryId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/repositories/${repositoryId}/chat`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages || []))
      .catch(() => {})
      .finally(() => setHistoryLoaded(true));
  }, [repositoryId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setInput('');
    setMessages((prev) => [
      ...prev,
      { id: `local-${Date.now()}`, role: 'user', content: trimmed, createdAt: new Date().toISOString() },
    ]);
    setLoading(true);

    try {
      const res = await fetch(`/api/repositories/${repositoryId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analyst failed to respond');

      setMessages((prev) => [
        ...prev,
        {
          id: `reply-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          toolCalls: data.toolCalls,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? `Investigation failed: ${err.message}` : 'Investigation failed.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white flex flex-col h-[560px] overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100 bg-slate-50/60">
        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">AI analyst workspace</p>
          <p className="text-xs text-slate-400">Investigates with real tools — every claim is grounded in evidence</p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {!historyLoaded ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">Loading conversation…</div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-center px-6">
            <Bot className="w-8 h-8 text-slate-200" />
            <p className="text-sm text-slate-500">
              Ask the analyst anything about this repository&apos;s releases, commits, or runtime behavior.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-lg transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages
            .filter((m) => m.role !== 'tool')
            .map((m) => <ChatBubble key={m.id} message={m} />)
        )}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400 pl-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Investigating — pulling GitHub and SigNoz evidence…
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t border-slate-100 p-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the analyst about a deployment, PR, or error…"
          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition disabled:opacity-40 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] ${isUser ? 'order-2' : ''}`}>
        <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-400">
          {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
          {isUser ? 'You' : 'Analyst'}
        </div>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser ? 'bg-slate-900 text-white' : 'bg-slate-50 border border-slate-200 text-slate-700'
          }`}
        >
          {message.content}
        </div>
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <ToolTrail toolCalls={message.toolCalls} />
        )}
      </div>
    </div>
  );
}

function ToolTrail({ toolCalls }: { toolCalls: ToolCall[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 transition"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {toolCalls.length} evidence step{toolCalls.length > 1 ? 's' : ''} — what the analyst checked
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          {toolCalls.map((call, i) => (
            <div key={i} className="flex items-start gap-2 text-xs bg-white border border-slate-200 rounded-lg px-3 py-2">
              {call.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <span className="text-slate-700 font-medium">{TOOL_LABEL[call.tool] || call.tool}</span>
                <span className="text-slate-500"> — {call.summary}</span>
                {call.link && (
                  <a
                    href={call.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 inline-flex items-center gap-1 text-blue-600 hover:text-blue-700"
                  >
                    <ExternalLink className="w-3 h-3" /> verify in SigNoz
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
