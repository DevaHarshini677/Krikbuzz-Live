import { useState } from "react";
import { Sparkles, Send } from "lucide-react";
import { matchAPI, getError } from "../services/api";

const suggestions = [
  "Who is the top scorer?",
  "What is the current run rate?",
  "What is the current score?",
  "What happened on the last ball?",
];

export default function AskMatch() {
  const [question, setQuestion] = useState("");
  const [conversation, setConversation] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(value) {
    if (!value.trim() || busy) return;

    setBusy(true);
    setError("");

    try {
      const response = await matchAPI.ask("demo", value.trim());

      setConversation(old => [
        ...old,
        {
          question: value,
          answer: response.data.answer,
          seq: response.data.as_of_seq,
        },
      ]);

      setQuestion("");
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel ai-panel">
      <div className="section-header">
        <h2><Sparkles size={21} /> Ask the Match</h2>
        <span className="ai-tag">Gemini AI</span>
      </div>

      <p className="muted">
        Get answers grounded in recorded match statistics.
      </p>

      <div className="suggestions">
        {suggestions.map(item => (
          <button
            className="suggestion"
            key={item}
            disabled={busy}
            onClick={() => ask(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="ai-conversation" aria-live="polite">
        {conversation.map((item, index) => (
          <div className="qa-pair" key={index}>
            <div className="question-bubble">{item.question}</div>
            <div className="answer-bubble">
              <Sparkles size={17} />
              <div>
                <p>{item.answer}</p>
                <small className="muted">
                  Source: match data | Ball #{item.seq}
                </small>
              </div>
            </div>
          </div>
        ))}
      </div>

      <form className="inline-form" onSubmit={e => {
        e.preventDefault();
        ask(question);
      }}>
        <input
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="Ask about this match..."
          aria-label="Question about the match"
          maxLength={500}
        />
        <button
          className="primary-button"
          disabled={busy || !question.trim()}
          aria-label="Ask question"
        >
          <Send size={18} />
        </button>
      </form>

      {busy && <p className="muted" role="status">Analyzing match data...</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
    </section>
  );
}
