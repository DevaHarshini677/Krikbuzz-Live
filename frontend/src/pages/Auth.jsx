import { useState } from "react";
import { Activity, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getError } from "../services/api";

export default function Auth({ onClose }) {
  const { authenticate } = useAuth();

  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await authenticate(
        signup
          ? { name, email, password }
          : { email, password },
        signup
      );

      onClose();
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-overlay">
      <section
        className="auth-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <button
          className="close-button"
          onClick={onClose}
          aria-label="Close login"
        >
          <X size={22} />
        </button>

        <div className="auth-logo">
          <Activity size={32} />
        </div>

        <h2 id="auth-title">
          {signup ? "Join Krikbuzz Live" : "Welcome back"}
        </h2>

        <p>
          Predict, compete and celebrate every delivery.
        </p>

        <form onSubmit={submit}>
          {signup && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                autoComplete="name"
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              autoFocus
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={signup ? 8 : 1}
              autoComplete={
                signup ? "new-password" : "current-password"
              }
            />
          </label>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <button
            className="primary-button full-width"
            disabled={busy}
          >
            {busy
              ? "Please wait..."
              : signup
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <button
          className="text-button"
          onClick={() => {
            setSignup(!signup);
            setError("");
          }}
        >
          {signup
            ? "Already registered? Sign in"
            : "New here? Create an account"}
        </button>
      </section>
    </div>
  );
}
