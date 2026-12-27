import { useEffect, useRef, useState } from "react";
import { MessagesSquare, Send, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { matchAPI, getError } from "../services/api";

export default function FanChat({ messages, onLogin, onMessage }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = useRef(null);

  useEffect(() => {
    if (list.current) {
      list.current.scrollTop = list.current.scrollHeight;
    }
  }, [messages]);

  async function submit(event) {
    event.preventDefault();

    if (!user) {
      onLogin();
      return;
    }

    if (!text.trim()) return;

    setBusy(true);
    setError("");

    try {
      const response = await matchAPI.sendChat("demo", text.trim());
      onMessage(response.data);
      setText("");
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="section-header">
        <h2><MessagesSquare size={20} /> Fan chat</h2>
        <span className="ai-tag">
          <ShieldCheck size={14} /> Moderated
        </span>
      </div>

      <div className="chat-list" ref={list} role="log" aria-label="Fan messages">
        {!messages.length && (
          <p className="empty">Start the conversation!</p>
        )}

        {messages.map(message => (
          <article className="chat-message" key={message.id}>
            <div className="avatar">
              {message.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{message.name}</strong>
              <p>{message.text}</p>
            </div>
          </article>
        ))}
      </div>

      {user ? (
        <form className="inline-form" onSubmit={submit}>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Share your thoughts..."
            aria-label="Chat message"
            maxLength={500}
          />
          <button
            className="primary-button"
            disabled={busy || !text.trim()}
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </form>
      ) : (
        <button className="secondary-button full-width" onClick={onLogin}>
          Sign in to join the conversation
        </button>
      )}

      {busy && <small role="status">Checking message safety...</small>}
      {error && <p className="error-message" role="alert">{error}</p>}

      <small className="muted">
        AI-moderated community. Maximum 5 messages per 10 seconds.
      </small>
    </section>
  );
}
