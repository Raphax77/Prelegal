"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  ndaChatApi,
  type NdaChatMessage,
} from "@/lib/api";
import type { NdaFormValues } from "@/lib/nda-document";

const FIRST_MESSAGE =
  "Tell me what the NDA is for and share any terms the parties have already agreed on. I’ll ask about anything that’s missing.";

interface NdaChatProps {
  values: NdaFormValues;
  completedFieldCount: number;
  onValuesChange: (
    values: NdaFormValues,
    valuesAtRequest: NdaFormValues,
  ) => void;
}

export function NdaChat({
  values,
  completedFieldCount,
  onValuesChange,
}: NdaChatProps) {
  const [messages, setMessages] = useState<NdaChatMessage[]>([
    { role: "assistant", content: FIRST_MESSAGE },
  ]);
  const [message, setMessage] = useState("");
  const [aiDisclosureAccepted, setAiDisclosureAccepted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endOfTranscript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfTranscript.current?.scrollIntoView({ block: "end" });
  }, [messages, isSending]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedMessage = message;
    const content = submittedMessage.trim();
    if (!content || !aiDisclosureAccepted || isSending) return;

    const valuesAtRequest = { ...values };
    setIsSending(true);
    setError(null);
    try {
      const response = await ndaChatApi.turn(
        content,
        messages.slice(-12),
        valuesAtRequest,
        aiDisclosureAccepted,
      );
      setMessages((current) => [
        ...current,
        { role: "user", content },
        { role: "assistant", content: response.reply },
      ]);
      onValuesChange(response.values, valuesAtRequest);
      setMessage((current) => current === submittedMessage ? "" : current);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The assistant could not respond. Try again or edit the fields manually.",
      );
    } finally {
      setIsSending(false);
    }
  }

  function startNewChat() {
    setMessages([{ role: "assistant", content: FIRST_MESSAGE }]);
    setMessage("");
    setError(null);
  }

  return (
    <section className="chat-panel no-print" aria-labelledby="chat-heading">
      <header className="chat-heading">
        <div>
          <p className="section-kicker">Draft by conversation</p>
          <h2 id="chat-heading">Talk through the terms</h2>
        </div>
        <span className="chat-progress" aria-live="polite">
          {completedFieldCount} of 7 fields
        </span>
      </header>

      <div
        className="chat-transcript"
        role="log"
        aria-label="Mutual NDA drafting conversation"
        aria-live="polite"
      >
        {messages.map((item, index) => (
          <article
            className={`chat-message chat-message--${item.role}`}
            key={`${item.role}-${index}`}
          >
            <span>{item.role === "assistant" ? "Prelegal assistant" : "You"}</span>
            <p>{item.content}</p>
          </article>
        ))}
        {isSending && (
          <p className="chat-pending" role="status">
            The assistant is reviewing your details…
          </p>
        )}
        <div ref={endOfTranscript} />
      </div>

      {error && <p className="inline-error chat-error" role="alert">{error}</p>}

      <p className="chat-data-notice">
        Chat messages and current NDA details are sent to OpenRouter for processing
        with Cerebras inference. Prelegal does not save this chat, but third-party
        data policies may apply. Avoid unnecessary confidential or personal details.
      </p>
      <label className="chat-consent">
        <input
          type="checkbox"
          checked={aiDisclosureAccepted}
          onChange={(event) => setAiDisclosureAccepted(event.currentTarget.checked)}
        />
        <span>I understand these details will be sent to an external AI service.</span>
      </label>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <label htmlFor="nda-chat-message">Your message</label>
        <textarea
          id="nda-chat-message"
          rows={3}
          maxLength={2000}
          value={message}
          onChange={(event) => setMessage(event.currentTarget.value)}
          placeholder="Describe the relationship or add a term…"
          aria-describedby="nda-chat-guidance nda-chat-count"
        />
        <div className="chat-compose-footer">
          <span id="nda-chat-guidance">The assistant will ask about missing details.</span>
          <span id="nda-chat-count">{message.length} / 2,000</span>
        </div>
        <button
          className="chat-send-button"
          type="submit"
          disabled={!message.trim() || !aiDisclosureAccepted || isSending}
        >
          {isSending ? "Sending…" : "Send message"}
        </button>
      </form>

      <button
        className="chat-reset-button"
        type="button"
        disabled={isSending}
        onClick={startNewChat}
      >
        Start new chat <span>· keeps the current NDA fields</span>
      </button>
    </section>
  );
}
