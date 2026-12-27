import { Trophy } from "lucide-react";

export default function Leaderboard({ entries }) {
  return (
    <section className="panel">
      <div className="section-header">
        <h2><Trophy size={20} /> Leaderboard</h2>
        <span className="muted">Fan rankings</span>
      </div>

      {!entries.length ? (
        <p className="empty">
          No rankings yet. Make a prediction to earn points!
        </p>
      ) : (
        <div className="leaderboard-list">
          {entries.slice(0, 10).map(entry => (
            <div className="leaderboard-row" key={entry.user_id}>
              <span className={`rank rank-${entry.rank}`}>
                {entry.rank}
              </span>

              <div className="leaderboard-user">
                <strong>{entry.name}</strong>
                <small>{entry.predictions} predictions</small>
              </div>

              <strong className="points">{entry.points} pts</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
