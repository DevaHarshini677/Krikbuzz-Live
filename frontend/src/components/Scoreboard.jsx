import { useEffect, useState } from "react";
import { Activity, TrendingUp } from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export function ballLabel(ball) {
  if (ball.is_wicket) return "W";
  if (!ball.is_legal) return "EX";
  return String(ball.runs + ball.extras);
}

export default function Scoreboard({ match, balls }) {
  const [scorecard, setScorecard] = useState(null);
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState("");

  const matchId = match?.id;

  useEffect(() => {
    if (!matchId) return;

    let active = true;
    let pending = false;

    async function loadScorecard() {
      if (pending) return;
      pending = true;

      try {
        const response = await fetch(
          `${API_URL}/api/matches/${matchId}/scorecard`
        );

        if (!response.ok) {
          throw new Error("Scorecard unavailable");
        }

        const data = await response.json();

        if (active) {
          setScorecard(data);
          setError("");
        }
      } catch {
        if (active) {
          setError("Unable to refresh scorecard.");
        }
      } finally {
        pending = false;
      }
    }

    loadScorecard();

    const timer = setInterval(loadScorecard, 3000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [matchId]);

  if (!match) {
    return (
      <section className="panel">
        Loading live scoreboard...
      </section>
    );
  }

  const innings = scorecard?.innings || [];

  const current =
    innings.find(i => i.innings === selected) ||
    innings.find(i => i.innings === match.innings);

  const recent = balls
    .filter(b => b.innings === match.innings)
    .slice(-6);

  const flag = team =>
    team === "India" ? "🇮🇳" :
    team === "Australia" ? "🇦🇺" : "";

  return (
    <section className="scoreboard">
      <div className="section-header">
        <span className="live-badge">
          <Activity size={16} /> LIVE MATCH
        </span>
        <span className="muted">T20 | Simulated match</span>
      </div>

      <h2>{match.team_a} vs {match.team_b}</h2>

      <div className="team-score-list">
        {[match.team_a, match.team_b].map(team => {
          const card = innings.find(i => i.team === team);
          const live = team === match.batting_team;

          return (
            <div
              key={team}
              className={`team-score-row ${live ? "active-team" : ""}`}
            >
              <div>
                <strong>{flag(team)} {team}</strong>
                <small>
                  {live ? "Current innings" :
                    card?.status === "completed"
                    ? "Innings completed"
                    : "Yet to bat"}
                </small>
              </div>

              <div className="team-total">
                {live
                  ? `${match.runs}/${match.wickets}`
                  : card?.status === "completed"
                  ? `${card.runs}/${card.wickets}`
                  : "--"}

                <small>
                  {live
                    ? `(${match.overs} ov)`
                    : card?.status === "completed"
                    ? `(${card.overs} ov)`
                    : ""}
                </small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="score-metrics">
        <div className="stat-box">
          <TrendingUp size={20} />
          <span>Current run rate</span>
          <strong>{Number(match.run_rate).toFixed(2)}</strong>
        </div>

        <div className="stat-box">
          <span>Legal deliveries</span>
          <strong>{match.legal_balls}/120</strong>
        </div>

        <div className="stat-box">
          <span>Innings</span>
          <strong>{match.innings}</strong>
        </div>
      </div>

      <div className="score-footer">
        <div>
          <small>RECENT DELIVERIES</small>

          <div className="ball-list">
            {recent.map(ball => (
              <span
                key={ball.seq}
                className={`ball-chip ${
                  ball.is_wicket ? "wicket" :
                  ball.runs >= 4 ? "boundary" : ""
                }`}
                aria-label={`Delivery ${ball.seq}: ${ballLabel(ball)}`}
              >
                {ballLabel(ball)}
              </span>
            ))}
          </div>
        </div>

        <span className="muted">
          Ball #{match.last_seq}
        </span>
      </div>

      <div className="full-scorecard">
        <button
          className="scorecard-toggle"
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
        >
          {expanded ? "Hide full scorecard" : "Show full scorecard"}
          <span>{expanded ? "−" : "+"}</span>
        </button>

        {expanded && (
          <>
            {error && <p role="status">{error}</p>}

            <div className="innings-tabs">
              {innings.map(i => (
                <button
                  key={i.innings}
                  className={current?.innings === i.innings
                    ? "selected-innings" : ""}
                  onClick={() => setSelected(i.innings)}
                  aria-pressed={current?.innings === i.innings}
                >
                  {flag(i.team)} {i.team}
                </button>
              ))}
            </div>

            {!current ? (
              <p className="muted">Loading scorecard...</p>
            ) : (
              <>
                <h3>Batting</h3>

                <div className="score-table-wrap">
                  <table className="score-table">
                    <thead>
                      <tr>
                        <th scope="col">Batter</th>
                        <th scope="col">R</th>
                        <th scope="col">B</th>
                        <th scope="col">4s</th>
                        <th scope="col">6s</th>
                        <th scope="col">SR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.batting.map(b => (
                        <tr key={b.name}>
                          <td>
                            <strong>{b.name}</strong>
                            <small>{b.out ? "Out" : "Not out"}</small>
                          </td>
                          <td>{b.runs}</td>
                          <td>{b.balls}</td>
                          <td>{b.fours}</td>
                          <td>{b.sixes}</td>
                          <td>{b.strike_rate.toFixed(2)}</td>
                        </tr>
                      ))}

                      {!current.batting.length && (
                        <tr>
                          <td colSpan={6}>Yet to bat</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="innings-total">
                  <span>Extras: {current.extras}</span>
                  <strong>
                    Total: {current.runs}/{current.wickets}
                    {" "}({current.overs} ov)
                  </strong>
                </div>

                <h3>Bowling</h3>

                <div className="score-table-wrap">
                  <table className="score-table">
                    <thead>
                      <tr>
                        <th scope="col">Bowler</th>
                        <th scope="col">O</th>
                        <th scope="col">R</th>
                        <th scope="col">W</th>
                        <th scope="col">ECO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.bowling.map(b => (
                        <tr key={b.name}>
                          <td><strong>{b.name}</strong></td>
                          <td>{b.overs}</td>
                          <td>{b.runs}</td>
                          <td>{b.wickets}</td>
                          <td>{b.economy.toFixed(2)}</td>
                        </tr>
                      ))}

                      {!current.bowling.length && (
                        <tr>
                          <td colSpan={5}>No deliveries yet</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
