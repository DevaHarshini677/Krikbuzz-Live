import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import { matchAPI, getError } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Predictions({ match, balls, onLogin }) {
  const { user } = useAuth();

  const [selected, setSelected] = useState("");
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const innings = match?.innings || 1;
  const legal = match?.legal_balls || 0;

  let targetInnings = innings;
  let targetOver = Math.floor(legal / 6) + 1;

  const started = balls.some(
    b => b.innings === innings && b.over === targetOver
  );

  if (legal >= 120 || match?.wickets >= 10) {
    targetInnings++;
    targetOver = 1;
  } else {
    if (started) targetOver++;

    if (targetOver > 20) {
      targetInnings++;
      targetOver = 1;
    }
  }

  const existing = history.find(
    p => p.innings === targetInnings && p.over === targetOver
  );

  useEffect(() => {
    setSelected("");
    setError("");
  }, [targetInnings, targetOver]);

  useEffect(() => {
    let active = true;

    if (!user) {
      setHistory([]);
      return;
    }

    matchAPI.predictions("demo")
      .then(res => {
        if (active) setHistory(res.data.predictions);
      })
      .catch(err => {
        if (active) setError(getError(err));
      });

    return () => { active = false; };
  }, [user, targetInnings, targetOver]);

  async function submit() {
    if (!user) {
      onLogin();
      return;
    }

    setBusy(true);
    setError("");

    try {
      const res = await matchAPI.predict("demo", {
        innings: targetInnings,
        over: targetOver,
        bucket: selected,
      });

      setHistory(old => [res.data, ...old]);
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="section-header">
        <h2><Target size={20} /> Predict next over</h2>
      </div>

      <p className="muted">
        Innings {targetInnings} | Over {targetOver}
      </p>

      <p>How many runs will be scored?</p>

      <div className="prediction-options">
        {["0-5", "6-10", "11+"].map(bucket => (
          <button
            key={bucket}
            className={`bucket ${selected === bucket || existing?.bucket === bucket ? "selected" : ""}`}
            disabled={!!existing || busy}
            aria-pressed={selected === bucket || existing?.bucket === bucket}
            onClick={() => setSelected(bucket)}
          >
            <strong>{bucket}</strong>
            <small>Runs</small>
          </button>
        ))}
      </div>

      {existing ? (
        <p className="success-message" role="status">
          Prediction locked: {existing.bucket} runs
        </p>
      ) : (
        <button
          className="primary-button full-width"
          disabled={!match || busy || (user && !selected)}
          onClick={submit}
        >
          {busy ? "Submitting..." : user ? "Lock prediction" : "Sign in to predict"}
        </button>
      )}

      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="prediction-rewards">
        <span>Correct: +10 pts</span>
        <span>Adjacent: +3 pts</span>
      </div>

      {history.length > 0 && (
        <div className="prediction-history">
          <h3>Your predictions</h3>
          {history.slice(0, 4).map(p => (
            <div className="history-row" key={`${p.innings}-${p.over}`}>
              <span>Inn {p.innings}, Over {p.over}: {p.bucket}</span>
              <strong>{p.scored ? `${p.points} pts` : "Pending"}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
