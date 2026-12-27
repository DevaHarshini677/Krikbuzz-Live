import { Radio, Sparkles } from "lucide-react";
import { ballLabel } from "./Scoreboard";

export default function Commentary({ balls }) {
  return (
    <section className="panel">
      <div className="section-header">
        <h2><Radio size={20} /> Live commentary</h2>
        <span className="ai-tag">
          <Sparkles size={14} /> AI Enhanced
        </span>
      </div>

      <div className="commentary-list">
        {!balls.length && (
          <p className="empty">Waiting for the first delivery...</p>
        )}

        {balls.slice(-30).reverse().map(ball => (
          <article className="commentary-item" key={ball.seq}>
            <div className={`ball-chip ${ball.is_wicket ? "wicket" : ball.runs >= 4 ? "boundary" : ""}`}>
              {ballLabel(ball)}
            </div>

            <div>
              <small className="muted">
                Innings {ball.innings} | Over {ball.over},
                ball {ball.ball_number}
              </small>

              <p>{ball.commentary || "Commentary loading..."}</p>

              <small className="muted">
                {ball.bowler} to {ball.batsman}
              </small>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
