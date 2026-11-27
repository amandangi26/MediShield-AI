"use client";

import { Bot, FileText, Loader2, Send } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import type { ChatSource, ReferralAuth } from "@/lib/types";

interface Message {
  role: "user" | "assistant";
  text: string;
  sources?: ChatSource[];
  error?: boolean;
}

interface Props {
  patientId: string;
  patientName: string;
  /** Referral viewers authorise each request with token + Aadhaar instead of a hospital session. */
  referralAuth?: ReferralAuth;
}

const QUICK_PROMPTS = [
  "Last 24h injections?",
  "Any abnormal reports or alerts?",
  "What medicines were given and when?",
  "What did the patient eat today?",
];

/** Renders the reply with [Title - timestamp] citations highlighted. */
function ReplyText({ text }: { text: string }) {
  const parts = text.replace(/\*\*/g, "").split(/(\[[^\]\n]+\])/g);
  return (
    <>
      {parts.map((part, index) =>
        /^\[[^\]\n]+\]$/.test(part) ? (
          <span key={index} className="rounded bg-teal-50 px-1 py-0.5 text-[0.8em] font-semibold text-medteal">
            {part}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        )
      )}
    </>
  );
}

export default function ClinicalRagChatbot({ patientId, patientName, referralAuth }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function ask(question: string) {
    const message = question.trim();
    if (!message || busy) return;
    setInput("");
    setMessages((list) => [...list, { role: "user", text: message }]);
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patientId, message, ...(referralAuth ?? {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The assistant could not answer.");
      setMessages((list) => [
        ...list,
        { role: "assistant", text: String(data.reply ?? ""), sources: (data.sources ?? []) as ChatSource[] },
      ]);
    } catch (err) {
      setMessages((list) => [
        ...list,
        {
          role: "assistant",
          error: true,
          text: `Could not get an answer: ${err instanceof Error ? err.message : "unknown error"}`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  return (
    <aside className="card flex h-[600px] flex-col lg:h-[calc(100vh-6rem)]">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Bot className="h-5 w-5 text-medteal" />
          Clinical Assistant
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Answers only from {patientName}&apos;s file, with record citations.
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            Ask about this patient&apos;s injections, medicines, reports, meals or alerts. If something is not
            in the file, the assistant says so instead of guessing.
          </div>
        )}

        {messages.map((message, index) =>
          message.role === "user" ? (
            <div key={index} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-navy px-3 py-2 text-sm text-white">
                {message.text}
              </p>
            </div>
          ) : (
            <div key={index} className="max-w-[92%]">
              <div
                className={`whitespace-pre-wrap rounded-2xl rounded-bl-sm border px-3 py-2 text-sm leading-relaxed ${
                  message.error ? "border-amber-200 bg-amber-50 text-amber-900" : "border-slate-200 bg-white"
                }`}
              >
                <ReplyText text={message.text} />
              </div>
              {message.sources && message.sources.length > 0 && (
                <details className="mt-1 text-xs text-slate-500">
                  <summary className="flex cursor-pointer list-none items-center gap-1 font-medium hover:text-navy">
                    <FileText className="h-3.5 w-3.5" />
                    {message.sources.length} record{message.sources.length === 1 ? "" : "s"} retrieved
                  </summary>
                  <ul className="mt-1 space-y-1">
                    {message.sources.map((source) => (
                      <li
                        key={source.record_id}
                        className="break-words rounded border border-slate-200 bg-slate-50 px-2 py-1 leading-snug"
                      >
                        {source.content}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )
        )}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Searching the patient file…
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void ask(prompt)}
              disabled={busy}
              className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-medteal hover:text-medteal disabled:opacity-60"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            className="input"
            placeholder="Ask about this patient…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            aria-label="Question for the clinical assistant"
          />
          <button type="submit" className="btn btn-primary shrink-0 px-3" disabled={busy || !input.trim()} aria-label="Send">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}
